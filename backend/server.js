const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const { ethers } = require('ethers');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
const { Server } = require('socket.io');

// Load environment variables
dotenv.config();

// Import routes
const matchRoutes = require('./routes/matchRoutes');
const gameRoutes = require('./routes/gameRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Import services
const MatchmakingQueue = require('./services/matchmakingQueue');

// Initialize app
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 5000;

// Initialize matchmaking queue
const matchmakingQueue = new MatchmakingQueue(io);

// Cleanup stale queue entries every minute
setInterval(() => {
  matchmakingQueue.cleanupStaleEntries();
}, 60 * 1000);

// Middleware
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());

// Make io and queue available to routes
app.set('io', io);
app.set('matchmakingQueue', matchmakingQueue);

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/micro-arena', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/matches', matchRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date(),
    queueStatus: matchmakingQueue.getAllQueues()
  });
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Join matchmaking queue
  socket.on('queue:join', ({ playerAddress, stakeAmount }) => {
    console.log(`Player ${playerAddress} joining queue for ${stakeAmount} wei`);

    const match = matchmakingQueue.addToQueue(playerAddress, stakeAmount, socket.id);

    if (match) {
      console.log('Match found:', match);
    }
  });

  // Leave matchmaking queue
  socket.on('queue:leave', ({ playerAddress }) => {
    console.log(`Player ${playerAddress} leaving queue`);
    matchmakingQueue.removeFromQueue(playerAddress);
    socket.emit('queue:left', { success: true });
  });

  // Get queue status
  socket.on('queue:status', ({ stakeAmount }) => {
    const status = matchmakingQueue.getQueueStatus(stakeAmount);
    socket.emit('queue:status', status);
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    // Note: We don't auto-remove from queue on disconnect
    // Player might reconnect, and queue entries expire after 5 minutes
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!', message: err.message });
});

// Start server
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server ready`);
});

module.exports = app;
