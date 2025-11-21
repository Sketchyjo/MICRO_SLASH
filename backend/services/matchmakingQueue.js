class MatchmakingQueue {
    constructor(io) {
        this.io = io;
        this.queue = new Map(); // stakeAmount -> array of waiting players
        this.playerSockets = new Map(); // address -> socket.id
    }

    /**
     * Add player to matchmaking queue
     * @param {string} playerAddress - Player's wallet address
     * @param {string} stakeAmount - Stake amount in wei
     * @param {string} socketId - Socket.io socket ID
     */
    addToQueue(playerAddress, stakeAmount, socketId) {
        // Store socket mapping
        this.playerSockets.set(playerAddress.toLowerCase(), socketId);

        // Get or create queue for this stake amount
        if (!this.queue.has(stakeAmount)) {
            this.queue.set(stakeAmount, []);
        }

        const queueForStake = this.queue.get(stakeAmount);

        // Check if player already in queue
        const existingIndex = queueForStake.findIndex(
            p => p.address.toLowerCase() === playerAddress.toLowerCase()
        );

        if (existingIndex !== -1) {
            // Update socket ID if player reconnected
            queueForStake[existingIndex].socketId = socketId;
            return null;
        }

        // Add player to queue
        const player = {
            address: playerAddress.toLowerCase(),
            stakeAmount,
            socketId,
            joinedAt: Date.now()
        };

        queueForStake.push(player);

        // Try to match immediately
        if (queueForStake.length >= 2) {
            return this.matchPlayers(stakeAmount);
        }

        // Notify player they're in queue
        this.io.to(socketId).emit('queue:joined', {
            position: queueForStake.length,
            stakeAmount,
            waitingPlayers: queueForStake.length
        });

        return null;
    }

    /**
     * Match two players from the queue
     * @param {string} stakeAmount - Stake amount
     * @returns {object|null} Match data or null
     */
    matchPlayers(stakeAmount) {
        const queueForStake = this.queue.get(stakeAmount);

        if (!queueForStake || queueForStake.length < 2) {
            return null;
        }

        // Take first two players
        const player1 = queueForStake.shift();
        const player2 = queueForStake.shift();

        // Create match data
        const match = {
            player1Address: player1.address,
            player2Address: player2.address,
            stakeAmount,
            matchedAt: Date.now()
        };

        // Notify both players
        this.io.to(player1.socketId).emit('match:found', {
            opponent: player2.address,
            stakeAmount,
            role: 'player1'
        });

        this.io.to(player2.socketId).emit('match:found', {
            opponent: player1.address,
            stakeAmount,
            role: 'player2'
        });

        // Remove from socket mapping
        this.playerSockets.delete(player1.address);
        this.playerSockets.delete(player2.address);

        return match;
    }

    /**
     * Remove player from queue
     * @param {string} playerAddress - Player's wallet address
     */
    removeFromQueue(playerAddress) {
        const lowerAddress = playerAddress.toLowerCase();

        // Find and remove from all queues
        for (const [stakeAmount, queueForStake] of this.queue.entries()) {
            const index = queueForStake.findIndex(
                p => p.address === lowerAddress
            );

            if (index !== -1) {
                queueForStake.splice(index, 1);
                this.playerSockets.delete(lowerAddress);

                // Notify remaining players of updated position
                queueForStake.forEach((player, idx) => {
                    this.io.to(player.socketId).emit('queue:updated', {
                        position: idx + 1,
                        waitingPlayers: queueForStake.length
                    });
                });

                return true;
            }
        }

        return false;
    }

    /**
     * Get queue status for a stake amount
     * @param {string} stakeAmount - Stake amount
     * @returns {object} Queue status
     */
    getQueueStatus(stakeAmount) {
        const queueForStake = this.queue.get(stakeAmount) || [];
        return {
            stakeAmount,
            waitingPlayers: queueForStake.length,
            players: queueForStake.map(p => ({
                address: p.address,
                waitTime: Date.now() - p.joinedAt
            }))
        };
    }

    /**
     * Get all active queues
     * @returns {array} All queue statuses
     */
    getAllQueues() {
        const queues = [];
        for (const stakeAmount of this.queue.keys()) {
            queues.push(this.getQueueStatus(stakeAmount));
        }
        return queues;
    }

    /**
     * Clean up stale queue entries (older than 5 minutes)
     */
    cleanupStaleEntries() {
        const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;

        for (const [stakeAmount, queueForStake] of this.queue.entries()) {
            const staleIndices = [];

            queueForStake.forEach((player, idx) => {
                if (player.joinedAt < fiveMinutesAgo) {
                    staleIndices.push(idx);

                    // Notify player of timeout
                    this.io.to(player.socketId).emit('queue:timeout', {
                        message: 'Removed from queue due to inactivity'
                    });

                    this.playerSockets.delete(player.address);
                }
            });

            // Remove stale entries (reverse order to maintain indices)
            staleIndices.reverse().forEach(idx => {
                queueForStake.splice(idx, 1);
            });
        }
    }
}

module.exports = MatchmakingQueue;
