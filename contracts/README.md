# Survey Clash Smart Contracts

Solidity smart contracts for the Survey Clash dApp on Celo blockchain.

## Contracts

### MatchManager.sol
Main contract handling:
- Match creation with cUSD staking
- Player matchmaking
- Deterministic seed generation for questions
- Oracle-based match resolution
- Automatic payouts
- ELO rating system
- Platform fee collection

## Setup

1. Install dependencies:
\`\`\`bash
cd contracts
npm install
\`\`\`

2. Configure environment:
\`\`\`bash
cp .env.example .env
# Edit .env with your private key and RPC URLs
\`\`\`

3. Compile contracts:
\`\`\`bash
npm run compile
\`\`\`

## Deployment

### Alfajores Testnet (Recommended for testing)
\`\`\`bash
npm run deploy:alfajores
\`\`\`

### Celo Mainnet
\`\`\`bash
npm run deploy:celo
\`\`\`

## Contract Addresses

### cUSD Token
- Mainnet: `0x765DE816845861e75A25fCA122bb6898B8B1282a`
- Alfajores: `0x874069Fa1Eb16D44d622F2e0Ca25eeA172369bC1`

## Key Features

### Deterministic Seed Generation
Each match generates a unique seed using:
- Block timestamp
- Block prevrandao
- Match counter
- Player address

This seed is used by the backend to select questions deterministically.

### ELO Rating System
Simple on-chain ELO implementation:
- Starting rating: 1000
- K-factor: 32
- Updates after each match

### Security Features
- ReentrancyGuard on all state-changing functions
- Oracle-only resolution
- Ownable for admin functions
- Safe ERC20 transfers

## Gas Optimization
- Optimized with 200 runs
- Efficient storage packing
- Minimal on-chain computation
