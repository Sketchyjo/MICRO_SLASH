# Micro-Arena

Production-ready Celo dApp for 1v1 skill-based duels with CELO micro-stakes.

## 🎮 What is Micro-Arena?

A mobile-first blockchain gaming platform where players stake CELO and compete in three skill-based minigames:
- **Reaction Flash**: Tap circles as fast as possible
- **Pattern Rush**: Memorize and repeat color patterns  
- **Stroop Swipe**: Swipe based on color (Stroop effect)

**Lower total score wins!** Winner receives 99% of the pot (1% platform fee).

## 📦 Project Structure

```
micro-arena/
├── contracts/          # Solidity smart contracts
├── backend/            # Node.js + Express + WebSocket server
├── mobile/             # React Native (Expo) mobile app
└── docs/               # Documentation and diagrams
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- pnpm (package manager)
- Docker (for MongoDB)
- Expo CLI (for mobile development)

### 1. Setup Development Environment

```bash
# Run automated setup
./setup-dev.sh

# Or manual setup:
# Start MongoDB
docker run -d --name micro-arena-mongo -p 27017:27017 mongo:7

# Install dependencies
pnpm install
```

### 2. Deploy Smart Contract

```bash
cd contracts
pnpm install
cp .env.example .env
# Edit .env with your Alfajores testnet private key
pnpm run deploy:alfajores
# Copy the deployed contract address
```

### 3. Start Backend Server

```bash
cd backend
pnpm install
pnpm run dev
```

### 4. Run Mobile App

```bash
cd mobile
# Update app.json with contract address
pnpm install
pnpm start
# Press 'i' for iOS or 'a' for Android
```

## 📚 Documentation

- [QUICK_START.md](QUICK_START.md) - Quick reference guide
- [LOCAL_DEV_SETUP.md](LOCAL_DEV_SETUP.md) - Detailed setup instructions
- [MICRO_ARENA_README.md](MICRO_ARENA_README.md) - Complete documentation
- [docs/MATCH_FLOW_DIAGRAM.md](docs/MATCH_FLOW_DIAGRAM.md) - Match flow sequence
- [docs/COMMIT_REVEAL_TIMELINE.md](docs/COMMIT_REVEAL_TIMELINE.md) - Anti-cheat timeline

## 🔑 Key Features

### Smart Contracts
- ✅ Commit-reveal pattern for anti-cheat
- ✅ 1% platform fee
- ✅ Timeout auto-refunds
- ✅ Gas optimized (~300k gas per match)

### Backend
- ✅ Real-time WebSocket matchmaking
- ✅ Deterministic seed generation
- ✅ REST API for match management
- ✅ MongoDB for state tracking

### Mobile App
- ✅ Cross-platform (iOS/Android)
- ✅ Celo wallet integration
- ✅ 3 deterministic minigames
- ✅ On-device commit-reveal hashing

## 🛠️ Development Commands

```bash
# Contracts
pnpm contracts:compile      # Compile contracts
pnpm contracts:deploy       # Deploy to Alfajores

# Backend
pnpm backend:dev           # Start development server

# Mobile
pnpm mobile:start          # Start Expo
pnpm mobile:ios            # Run on iOS
pnpm mobile:android        # Run on Android
```

## 🔒 Security

- Commit-reveal prevents score manipulation
- Deterministic gameplay ensures fairness
- Timeout protection prevents fund locking
- ReentrancyGuard on all contract functions

## 📊 Tech Stack

- **Smart Contracts**: Solidity, Hardhat, OpenZeppelin
- **Backend**: Node.js, Express, Socket.io, MongoDB
- **Mobile**: React Native, Expo, ethers.js
- **Blockchain**: Celo (Alfajores testnet)

## 🎯 Scoring

All games measure time in milliseconds:
- Reaction Flash: Total tap time
- Pattern Rush: Time + 500ms per mistake
- Stroop Swipe: Time + 300ms per mistake

**Lower total score wins!**

## 🌐 Get Testnet CELO

Visit https://faucet.celo.org to get free testnet CELO for development.

## 📄 License

MIT License - see LICENSE file for details

## 🤝 Contributing

This is a production-ready blueprint. Feel free to:
- Add more minigames
- Implement ELO rating system
- Add tournaments and leaderboards
- Deploy to Celo mainnet

---

**Built for the Celo ecosystem** 🌱
