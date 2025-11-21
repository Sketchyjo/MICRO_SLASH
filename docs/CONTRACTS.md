# Smart Contract Documentation

## MatchManager Contract

**Address (Alfajores):** `[Deployed Address Here]`  
**Address (Mainnet):** `[TBD]`

### Overview

The MatchManager contract handles all match lifecycle operations including creation, joining, resolution, and payouts.

### Key Features

- **cUSD Staking:** Players stake cUSD to create/join matches
- **Deterministic Seeds:** On-chain randomness for fair question selection
- **Oracle Resolution:** Trusted backend resolves matches after both players submit
- **Automatic Payouts:** Winner receives pot minus platform fee
- **ELO Rating:** On-chain skill rating system

### State Variables

\`\`\`solidity
IERC20 public cUSD;                    // cUSD token contract
address public oracle;                  // Backend server address
uint256 public matchCounter;            // Total matches created
uint256 public platformFeePercent = 5;  // 5% platform fee
\`\`\`

### Structs

#### Match
\`\`\`solidity
struct Match {
    uint256 matchId;
    address player1;
    address player2;
    uint256 stakeAmount;
    GameMode gameMode;
    MatchStatus status;
    bytes32 questionHash;
    uint256 seed;
    address winner;
    uint256 player1Score;
    uint256 player2Score;
    uint256 createdAt;
    uint256 resolvedAt;
}
\`\`\`

### Enums

\`\`\`solidity
enum MatchStatus { Open, InProgress, Resolved, Cancelled }
enum GameMode { ReactionFlick, MemoryFlash, PrecisionStopper, SurveyClash }
\`\`\`

### Functions

#### createMatch
\`\`\`solidity
function createMatch(uint256 _stakeAmount, GameMode _gameMode) 
    external 
    nonReentrant 
    returns (uint256)
\`\`\`

Creates a new match with cUSD stake.

**Parameters:**
- `_stakeAmount`: Amount of cUSD to stake (in wei)
- `_gameMode`: Type of game (0-3)

**Returns:** `matchId`

**Emits:** `MatchCreated`

#### joinMatch
\`\`\`solidity
function joinMatch(uint256 _matchId) 
    external 
    nonReentrant
\`\`\`

Join an existing open match.

**Parameters:**
- `_matchId`: ID of match to join

**Emits:** `MatchJoined`

#### resolveMatch
\`\`\`solidity
function resolveMatch(
    uint256 _matchId,
    uint256 _player1Score,
    uint256 _player2Score,
    bytes32 _questionHash
) external onlyOracle nonReentrant
\`\`\`

Oracle resolves match with final scores.

**Access:** Oracle only

**Parameters:**
- `_matchId`: Match to resolve
- `_player1Score`: Player 1's final score
- `_player2Score`: Player 2's final score
- `_questionHash`: Hash of question data for verification

**Emits:** `MatchResolved`, `WinningsClaimed`

#### cancelMatch
\`\`\`solidity
function cancelMatch(uint256 _matchId) 
    external 
    nonReentrant
\`\`\`

Cancel match if no opponent joins within 5 minutes.

**Access:** Match creator only

**Emits:** `MatchCancelled`

#### getMatch
\`\`\`solidity
function getMatch(uint256 _matchId) 
    external 
    view 
    returns (Match memory)
\`\`\`

Get match details.

#### getPlayerStats
\`\`\`solidity
function getPlayerStats(address _player) 
    external 
    view 
    returns (uint256 rating, uint256 wins, uint256 losses)
\`\`\`

Get player statistics.

### Events

\`\`\`solidity
event MatchCreated(uint256 indexed matchId, address indexed player1, uint256 stakeAmount, GameMode gameMode, uint256 seed);
event MatchJoined(uint256 indexed matchId, address indexed player2);
event MatchResolved(uint256 indexed matchId, address indexed winner, uint256 player1Score, uint256 player2Score);
event MatchCancelled(uint256 indexed matchId);
event WinningsClaimed(uint256 indexed matchId, address indexed winner, uint256 amount);
event OracleUpdated(address indexed newOracle);
\`\`\`

### Admin Functions

#### updateOracle
\`\`\`solidity
function updateOracle(address _newOracle) external onlyOwner
\`\`\`

Update oracle address.

#### updatePlatformFee
\`\`\`solidity
function updatePlatformFee(uint256 _newFeePercent) external onlyOwner
\`\`\`

Update platform fee (max 10%).

### ELO Rating System

The contract implements a simplified on-chain ELO rating:

- **Starting Rating:** 1000
- **K-factor:** 32
- **Formula:** `newRating = oldRating + K * (actualScore - expectedScore)`

### Gas Optimization

- Storage packing for Match struct
- Batch operations where possible
- Minimal on-chain computation
- Efficient event logging

### Security Features

- **ReentrancyGuard** on all state-changing functions
- **Ownable** for admin functions
- **Safe ERC20 transfers** with proper error handling
- **Oracle-only resolution** prevents player manipulation
- **Time-locks** on cancellation

### Upgradeability

Current implementation is not upgradeable. For future versions, consider using UUPS or Transparent Proxy pattern.

### Testing

Run tests:
\`\`\`bash
cd contracts
npx hardhat test
\`\`\`

### Verification

Verify on Celoscan:
\`\`\`bash
npx hardhat verify --network alfajores [CONTRACT_ADDRESS] [CUSD_ADDRESS] [ORACLE_ADDRESS]
\`\`\`
