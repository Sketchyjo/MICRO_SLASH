# Micro-Arena Quick Start

## ✅ Setup Complete!

Your development environment is ready with:
- ✅ Mobile dependencies installed (pnpm)
- ✅ MongoDB configured for local development
- ✅ pnpm workspace setup
- ✅ Environment files created

## 🚀 Start Development

### 1. Start MongoDB (if not running)

```bash
# Check if MongoDB is running
docker ps | grep micro-arena-mongo

# If not running, start it
docker start micro-arena-mongo

# Or create new container if needed
docker run -d --name micro-arena-mongo -p 27017:27017 mongo:7
```

### 2. Start Backend Server

```bash
cd backend
pnpm install  # First time only
pnpm run dev
```

You should see:
```
Server running on port 5000
WebSocket server ready
MongoDB connected
```

### 3. Start Mobile App

```bash
cd mobile
pnpm start
```

Press:
- `i` for iOS simulator
- `a` for Android emulator
- `w` for web browser

## 📝 Next Steps

1. **Deploy Smart Contract**:
   ```bash
   cd contracts
   pnpm install
   # Add your private key to .env
   cp .env.example .env
   # Edit .env with your Alfajores testnet private key
   pnpm run deploy:alfajores
   ```

2. **Update Mobile Config**:
   - Copy deployed contract address
   - Update `mobile/app.json` → `extra.contractAddress`

3. **Get Testnet CELO**:
   - Visit https://faucet.celo.org
   - Get testnet CELO for your wallet

4. **Test Complete Flow**:
   - Connect wallet in mobile app
   - Create a match
   - Join from another device/account
   - Play games and complete match

## 🔧 Useful Commands

### MongoDB
```bash
# Connect to MongoDB shell
mongosh

# Use micro-arena database
use micro-arena

# View matches
db.matches.find().pretty()

# Reset database
db.matches.deleteMany({})
```

### pnpm
```bash
# Install all workspaces
pnpm install

# Install in specific workspace
pnpm --filter mobile install

# Run script in workspace
pnpm --filter backend run dev
```

### Docker
```bash
# View MongoDB logs
docker logs micro-arena-mongo

# Stop MongoDB
docker stop micro-arena-mongo

# Remove MongoDB container
docker rm micro-arena-mongo
```

## 📚 Documentation

- [LOCAL_DEV_SETUP.md](LOCAL_DEV_SETUP.md) - Detailed setup guide
- [MICRO_ARENA_README.md](MICRO_ARENA_README.md) - Complete documentation
- [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) - Project overview

## ⚠️ Troubleshooting

**MongoDB connection failed?**
```bash
docker ps | grep mongo  # Check if running
docker start micro-arena-mongo  # Start if stopped
```

**Port 27017 in use?**
```bash
lsof -i :27017  # Find what's using the port
```

**pnpm errors?**
```bash
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

## 🎮 Ready to Build!

Your Micro-Arena development environment is fully configured and ready to go!
