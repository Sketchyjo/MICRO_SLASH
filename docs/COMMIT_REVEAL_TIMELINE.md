# Commit-Reveal Timeline

This document illustrates the timing and phases of the commit-reveal pattern used in Micro-Arena for anti-cheat protection.

## Timeline Diagram

```mermaid
gantt
    title Micro-Arena Match Timeline
    dateFormat HH:mm:ss
    axisFormat %M:%S

    section Match Setup
    Player 1 creates match on-chain          :milestone, m1, 00:00:00, 0s
    Match created, seed generated             :00:00:00, 5s
    Player 1 joins matchmaking queue          :00:00:05, 2s
    Player 2 joins matchmaking queue          :00:00:10, 2s
    Match found, pairing complete             :milestone, m2, 00:00:12, 0s
    Player 2 joins match on-chain             :00:00:12, 8s
    Commit deadline set (T + 10 min)          :milestone, m3, 00:00:20, 0s

    section Gameplay
    Both players play Reaction Flash          :active, 00:00:20, 40s
    Both players play Pattern Rush            :active, 00:01:00, 45s
    Both players play Stroop Swipe            :active, 00:01:45, 35s
    Players calculate total scores            :00:02:20, 5s

    section Commit Phase
    Player 1 generates commit hash            :00:02:25, 3s
    Player 1 submits commit to contract       :crit, 00:02:28, 7s
    Player 1 commit confirmed on-chain        :milestone, m4, 00:02:35, 0s
    Player 2 generates commit hash            :00:02:35, 3s
    Player 2 submits commit to contract       :crit, 00:02:38, 7s
    Player 2 commit confirmed on-chain        :milestone, m5, 00:02:45, 0s
    Both committed, reveal deadline set       :milestone, m6, 00:02:45, 0s

    section Reveal Phase
    Player 1 reveals score + salt             :crit, 00:02:50, 7s
    Player 1 reveal verified on-chain         :milestone, m7, 00:02:57, 0s
    Player 2 reveals score + salt             :crit, 00:03:00, 7s
    Player 2 reveal verified on-chain         :milestone, m8, 00:03:07, 0s

    section Resolution
    Contract compares scores                  :00:03:07, 2s
    Contract determines winner                :milestone, m9, 00:03:09, 0s
    Winner payout executed                    :crit, 00:03:09, 5s
    Platform fee transferred                  :00:03:14, 2s
    Match resolved, results displayed         :milestone, m10, 00:03:16, 0s
```

## Phase Breakdown

### 1. Match Setup (0:00 - 0:20)
**Duration**: ~20 seconds

- Player 1 creates match with stake
- Blockchain generates deterministic seed
- Both players join matchmaking queue
- Player 2 joins match on-chain
- Stakes locked in contract
- **Commit deadline set**: Current time + 10 minutes

**Key Events**:
- `MatchCreated(matchId, player1, stakeAmount, seed)`
- `MatchJoined(matchId, player2, commitDeadline)`

### 2. Gameplay (0:20 - 2:25)
**Duration**: ~2 minutes

Both players independently play three minigames:

1. **Reaction Flash** (40s): Tap circles as they appear
2. **Pattern Rush** (45s): Memorize and repeat color pattern
3. **Stroop Swipe** (35s): Swipe direction based on color

Players calculate their total scores locally.

**No blockchain interaction during this phase**.

### 3. Commit Phase (2:25 - 2:45)
**Duration**: ~20 seconds

**Player 1**:
1. Generate random 32-byte salt
2. Calculate commit hash: `keccak256(score, salt)`
3. Submit commit to smart contract
4. Store salt locally for reveal phase

**Player 2**:
1. Generate random 32-byte salt
2. Calculate commit hash: `keccak256(score, salt)`
3. Submit commit to smart contract
4. Store salt locally for reveal phase

**Key Events**:
- `ScoreCommitted(matchId, player1, commitHash)`
- `ScoreCommitted(matchId, player2, commitHash)`

**After both commits**:
- Contract status changes to `Committed`
- **Reveal deadline set**: Current time + 10 minutes

### 4. Reveal Phase (2:45 - 3:07)
**Duration**: ~22 seconds

**Player 1**:
1. Submit score and salt to contract
2. Contract verifies: `keccak256(score, salt) == storedCommitHash`
3. If valid, score is recorded

**Player 2**:
1. Submit score and salt to contract
2. Contract verifies: `keccak256(score, salt) == storedCommitHash`
3. If valid, score is recorded

**Key Events**:
- `ScoreRevealed(matchId, player1, score)`
- `ScoreRevealed(matchId, player2, score)`

**Invalid Reveal Consequences**:
- If hash doesn't match: transaction reverts
- If player doesn't reveal before deadline: opponent wins by default

### 5. Resolution (3:07 - 3:16)
**Duration**: ~9 seconds

**Contract Logic**:
1. Compare scores: `player1Score` vs `player2Score`
2. Determine winner: **lower score wins**
3. Calculate payouts:
   - Winner: `(stakeAmount * 2) * 0.99`
   - Platform: `(stakeAmount * 2) * 0.01`
4. Execute transfers
5. Update player stats (wins/losses)

**Key Events**:
- `MatchResolved(matchId, winner, player1Score, player2Score, winnerPayout)`

**Special Cases**:
- **Tie** (equal scores): Both players refunded minus half fee each
- **No reveal**: Player who revealed wins full pot

## Timeout Scenarios

### Scenario 1: Opponent Doesn't Join
- **Timeout**: 5 minutes after match creation
- **Action**: Player 1 calls `cancelMatchNoJoin()`
- **Result**: Full stake refunded to Player 1

### Scenario 2: Opponent Doesn't Commit
- **Timeout**: 10 minutes after match joined
- **Action**: Either player calls `claimRefundNoCommit()`
- **Result**: Player who committed gets full pot

### Scenario 3: Opponent Doesn't Reveal
- **Timeout**: 10 minutes after both committed
- **Action**: Player who revealed calls `claimWinNoReveal()`
- **Result**: Revealing player gets full pot minus 1% fee

## Security Properties

### Commitment Binding
Once a player commits a hash, they cannot change their score without:
1. Breaking SHA-256 (computationally infeasible)
2. Finding a collision (probability ~2^-256)

### Hiding Property
The commit hash reveals no information about the score:
- Hash appears random
- No correlation between hash and score value
- Salt ensures uniqueness even for same scores

### Fairness
Neither player can gain advantage by:
- Waiting to see opponent's score (commits are binding)
- Manipulating game parameters (deterministic from blockchain seed)
- Delaying reveal (timeout protection)

## Example Timeline

**Match ID**: 42  
**Stake**: 0.01 CELO each  
**Player 1 Score**: 3,245ms  
**Player 2 Score**: 3,890ms

| Time | Event | Details |
|------|-------|---------|
| 0:00 | Match created | Seed: 0xabc...def |
| 0:20 | Both joined | Total pot: 0.02 CELO |
| 2:25 | P1 commits | Hash: 0x123...456 |
| 2:45 | P2 commits | Hash: 0x789...abc |
| 2:50 | P1 reveals | Score: 3245, Salt: 0xdef...123 |
| 3:07 | P2 reveals | Score: 3890, Salt: 0x456...789 |
| 3:09 | Winner determined | P1 wins (lower score) |
| 3:14 | Payout complete | P1: +0.0198 CELO, Fee: 0.0002 CELO |

**Winner**: Player 1  
**Reason**: 3,245ms < 3,890ms  
**Payout**: 0.0198 CELO (99% of pot)
