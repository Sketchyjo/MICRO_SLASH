# Match Flow Sequence Diagram

This diagram illustrates the complete flow of a Micro-Arena match from creation to resolution.

```mermaid
sequenceDiagram
    actor P1 as Player 1
    actor P2 as Player 2
    participant WS as WebSocket Server
    participant API as Backend API
    participant DB as MongoDB
    participant SC as MicroArena Contract
    participant Celo as Celo Blockchain

    Note over P1,Celo: Match Creation Phase
    
    P1->>SC: createMatch(0.01 CELO)
    activate SC
    SC->>SC: Generate seed from block data
    SC->>SC: Lock 0.01 CELO
    SC->>Celo: Emit MatchCreated event
    SC-->>P1: matchId: 1, seed: 0xabc...
    deactivate SC
    
    P1->>API: POST /api/matches/create
    activate API
    API->>DB: Save match metadata
    API-->>P1: Match created
    deactivate API
    
    P1->>WS: queue:join {address, stake}
    activate WS
    WS->>WS: Add to matchmaking queue
    WS-->>P1: queue:joined {position: 1}
    deactivate WS
    
    Note over P1,Celo: Matchmaking Phase
    
    P2->>WS: queue:join {address, stake}
    activate WS
    WS->>WS: Match players by stake
    WS-->>P1: match:found {opponent, role: player1}
    WS-->>P2: match:found {opponent, role: player2}
    deactivate WS
    
    Note over P1,Celo: Join Match Phase
    
    P2->>SC: joinMatch(matchId: 1, 0.01 CELO)
    activate SC
    SC->>SC: Validate stake amount
    SC->>SC: Lock 0.01 CELO
    SC->>SC: Set commit deadline (now + 10 min)
    SC->>Celo: Emit MatchJoined event
    SC-->>P2: Match joined
    deactivate SC
    
    P2->>API: POST /api/matches/join
    activate API
    API->>DB: Update match status: InProgress
    API-->>P2: Join confirmed
    deactivate API
    
    Note over P1,P2: Gameplay Phase (Parallel)
    
    par Player 1 plays games
        P1->>P1: Play Reaction Flash
        P1->>P1: Play Pattern Rush
        P1->>P1: Play Stroop Swipe
        P1->>P1: Calculate total: 3245ms
    and Player 2 plays games
        P2->>P2: Play Reaction Flash
        P2->>P2: Play Pattern Rush
        P2->>P2: Play Stroop Swipe
        P2->>P2: Calculate total: 3890ms
    end
    
    Note over P1,Celo: Commit Phase
    
    P1->>P1: Generate salt: 0x123...
    P1->>P1: Hash: keccak256(3245, 0x123...)
    P1->>SC: commitScore(matchId: 1, hash)
    activate SC
    SC->>SC: Store player1CommitHash
    SC->>Celo: Emit ScoreCommitted event
    SC-->>P1: Commit recorded
    deactivate SC
    
    P1->>API: POST /api/matches/commit
    activate API
    API->>DB: Store commit hash
    API-->>P1: Commit saved
    deactivate API
    
    P2->>P2: Generate salt: 0x456...
    P2->>P2: Hash: keccak256(3890, 0x456...)
    P2->>SC: commitScore(matchId: 1, hash)
    activate SC
    SC->>SC: Store player2CommitHash
    SC->>SC: Both committed, set reveal deadline
    SC->>Celo: Emit ScoreCommitted event
    SC-->>P2: Commit recorded
    deactivate SC
    
    P2->>API: POST /api/matches/commit
    activate API
    API->>DB: Update status: Committed
    API-->>P2: Both committed, reveal now
    deactivate API
    
    Note over P1,Celo: Reveal Phase
    
    P1->>SC: revealScore(matchId: 1, 3245, 0x123...)
    activate SC
    SC->>SC: Verify: keccak256(3245, 0x123...) == stored hash
    SC->>SC: Store player1Score: 3245
    SC->>Celo: Emit ScoreRevealed event
    SC-->>P1: Reveal accepted
    deactivate SC
    
    P1->>API: POST /api/matches/reveal
    activate API
    API->>DB: Store revealed score
    API-->>P1: Reveal saved
    deactivate API
    
    P2->>SC: revealScore(matchId: 1, 3890, 0x456...)
    activate SC
    SC->>SC: Verify: keccak256(3890, 0x456...) == stored hash
    SC->>SC: Store player2Score: 3890
    SC->>SC: Both revealed, determine winner
    deactivate SC
    
    Note over P1,Celo: Resolution Phase
    
    activate SC
    SC->>SC: Compare scores: 3245 < 3890
    SC->>SC: Winner: Player 1 (lower score)
    SC->>SC: Calculate payout: 0.02 * 0.99 = 0.0198 CELO
    SC->>SC: Calculate fee: 0.02 * 0.01 = 0.0002 CELO
    SC->>P1: Transfer 0.0198 CELO
    SC->>SC: Transfer 0.0002 CELO to owner
    SC->>Celo: Emit MatchResolved event
    SC-->>P2: Match resolved
    deactivate SC
    
    P2->>API: POST /api/matches/reveal
    activate API
    API->>DB: Update status: Resolved, winner: P1
    API-->>P2: Match complete
    deactivate API
    
    Note over P1,P2: Both players see results
    
    P1->>P1: Display: Victory! +0.0198 CELO
    P2->>P2: Display: Defeat. Better luck next time
```

## Key Points

### Anti-Cheat via Commit-Reveal
1. Players commit a hash of their score before seeing opponent's score
2. Hash is `keccak256(score, salt)` where salt is random 32 bytes
3. Players cannot change their score after committing
4. Invalid reveals (hash doesn't match) result in automatic loss

### Deterministic Gameplay
- Both players receive the same `seed` from the blockchain
- Game parameters (circle positions, pattern sequences, etc.) are derived from this seed
- Ensures fair competition with identical challenges

### Timeout Protection
- **Join timeout**: 5 minutes for opponent to join, then refund
- **Commit timeout**: 10 minutes to commit score, else opponent wins
- **Reveal timeout**: 10 minutes to reveal score, else opponent wins

### Lower Score Wins
- All games measure time in milliseconds
- Penalties added for mistakes (e.g., 500ms per wrong pattern)
- Total score = sum of all three game scores
- Winner = player with lower total score
