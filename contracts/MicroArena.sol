// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title MicroArena
 * @dev 1v1 skill duel contract with commit-reveal scoring and CELO micro-stakes
 * @notice Lower score wins. 1% platform fee on winnings.
 */
contract MicroArena is Ownable, ReentrancyGuard {
    // Constants
    uint256 public constant PLATFORM_FEE_PERCENT = 1; // 1% platform fee
    uint256 public constant JOIN_TIMEOUT = 5 minutes; // Timeout for opponent to join
    uint256 public constant REVEAL_TIMEOUT = 10 minutes; // Timeout for score reveal

    // State variables
    uint256 public matchCounter;

    // Enums
    enum MatchStatus {
        Open, // Waiting for player 2
        InProgress, // Both players joined, playing games
        Committed, // Both players committed scores
        Revealed, // At least one player revealed
        Resolved, // Match resolved, winner paid
        Refunded // Match refunded due to timeout
    }

    // Structs
    struct Match {
        uint256 matchId;
        address player1;
        address player2;
        uint256 stakeAmount;
        MatchStatus status;
        uint256 seed; // Deterministic seed for gameplay
        bytes32 player1CommitHash; // keccak256(score, salt)
        bytes32 player2CommitHash;
        uint256 player1Score; // Revealed score
        uint256 player2Score;
        bool player1Revealed;
        bool player2Revealed;
        address winner; // Winner address (lower score wins)
        uint256 createdAt;
        uint256 joinedAt;
        uint256 commitDeadline;
        uint256 revealDeadline;
    }

    // Storage
    mapping(uint256 => Match) public matches;
    mapping(address => uint256) public playerWins;
    mapping(address => uint256) public playerLosses;

    // Events
    event MatchCreated(
        uint256 indexed matchId,
        address indexed player1,
        uint256 stakeAmount,
        uint256 seed
    );

    event MatchJoined(
        uint256 indexed matchId,
        address indexed player2,
        uint256 commitDeadline
    );

    event ScoreCommitted(
        uint256 indexed matchId,
        address indexed player,
        bytes32 commitHash
    );

    event ScoreRevealed(
        uint256 indexed matchId,
        address indexed player,
        uint256 score
    );

    event MatchResolved(
        uint256 indexed matchId,
        address indexed winner,
        uint256 player1Score,
        uint256 player2Score,
        uint256 winnerPayout
    );

    event MatchRefunded(
        uint256 indexed matchId,
        address indexed refundedPlayer,
        uint256 amount,
        string reason
    );

    constructor() Ownable(msg.sender) {}

    /**
     * @dev Create a new match with CELO stake
     * @param _stakeAmount Amount of CELO to stake (in wei)
     */
    function createMatch(
        uint256 _stakeAmount
    ) external payable nonReentrant returns (uint256) {
        require(_stakeAmount > 0, "Stake must be positive");
        require(msg.value == _stakeAmount, "Incorrect CELO amount");

        matchCounter++;
        uint256 seed = uint256(
            keccak256(
                abi.encodePacked(
                    block.timestamp,
                    block.prevrandao,
                    matchCounter,
                    msg.sender
                )
            )
        );

        matches[matchCounter] = Match({
            matchId: matchCounter,
            player1: msg.sender,
            player2: address(0),
            stakeAmount: _stakeAmount,
            status: MatchStatus.Open,
            seed: seed,
            player1CommitHash: bytes32(0),
            player2CommitHash: bytes32(0),
            player1Score: 0,
            player2Score: 0,
            player1Revealed: false,
            player2Revealed: false,
            winner: address(0),
            createdAt: block.timestamp,
            joinedAt: 0,
            commitDeadline: 0,
            revealDeadline: 0
        });

        emit MatchCreated(matchCounter, msg.sender, _stakeAmount, seed);
        return matchCounter;
    }

    /**
     * @dev Join an existing open match
     * @param _matchId ID of the match to join
     */
    function joinMatch(uint256 _matchId) external payable nonReentrant {
        Match storage matchData = matches[_matchId];

        require(matchData.status == MatchStatus.Open, "Match not open");
        require(matchData.player1 != msg.sender, "Cannot join own match");
        require(msg.value == matchData.stakeAmount, "Incorrect stake amount");

        matchData.player2 = msg.sender;
        matchData.status = MatchStatus.InProgress;
        matchData.joinedAt = block.timestamp;
        matchData.commitDeadline = block.timestamp + REVEAL_TIMEOUT;

        emit MatchJoined(_matchId, msg.sender, matchData.commitDeadline);
    }

    /**
     * @dev Commit score hash (keccak256(score, salt))
     * @param _matchId ID of the match
     * @param _commitHash Hash of score and salt
     */
    function commitScore(
        uint256 _matchId,
        bytes32 _commitHash
    ) external nonReentrant {
        Match storage matchData = matches[_matchId];

        require(
            matchData.status == MatchStatus.InProgress ||
                matchData.status == MatchStatus.Committed,
            "Invalid match status"
        );
        require(
            msg.sender == matchData.player1 || msg.sender == matchData.player2,
            "Not a player in this match"
        );
        require(
            block.timestamp <= matchData.commitDeadline,
            "Commit deadline passed"
        );
        require(_commitHash != bytes32(0), "Invalid commit hash");

        if (msg.sender == matchData.player1) {
            require(
                matchData.player1CommitHash == bytes32(0),
                "Already committed"
            );
            matchData.player1CommitHash = _commitHash;
        } else {
            require(
                matchData.player2CommitHash == bytes32(0),
                "Already committed"
            );
            matchData.player2CommitHash = _commitHash;
        }

        emit ScoreCommitted(_matchId, msg.sender, _commitHash);

        // If both committed, update status and set reveal deadline
        if (
            matchData.player1CommitHash != bytes32(0) &&
            matchData.player2CommitHash != bytes32(0)
        ) {
            matchData.status = MatchStatus.Committed;
            matchData.revealDeadline = block.timestamp + REVEAL_TIMEOUT;
        }
    }

    /**
     * @dev Reveal score with salt
     * @param _matchId ID of the match
     * @param _score Player's score
     * @param _salt Random salt used in commit
     */
    function revealScore(
        uint256 _matchId,
        uint256 _score,
        bytes32 _salt
    ) external nonReentrant {
        Match storage matchData = matches[_matchId];

        require(
            matchData.status == MatchStatus.Committed ||
                matchData.status == MatchStatus.Revealed,
            "Not in reveal phase"
        );
        require(
            msg.sender == matchData.player1 || msg.sender == matchData.player2,
            "Not a player in this match"
        );
        require(
            block.timestamp <= matchData.revealDeadline,
            "Reveal deadline passed"
        );

        bytes32 computedHash = keccak256(abi.encodePacked(_score, _salt));

        if (msg.sender == matchData.player1) {
            require(!matchData.player1Revealed, "Already revealed");
            require(
                computedHash == matchData.player1CommitHash,
                "Invalid reveal"
            );
            matchData.player1Score = _score;
            matchData.player1Revealed = true;
        } else {
            require(!matchData.player2Revealed, "Already revealed");
            require(
                computedHash == matchData.player2CommitHash,
                "Invalid reveal"
            );
            matchData.player2Score = _score;
            matchData.player2Revealed = true;
        }

        emit ScoreRevealed(_matchId, msg.sender, _score);

        // If both revealed, resolve match
        if (matchData.player1Revealed && matchData.player2Revealed) {
            matchData.status = MatchStatus.Revealed;
            _resolveMatch(_matchId);
        } else {
            matchData.status = MatchStatus.Revealed;
        }
    }

    /**
     * @dev Internal function to resolve match and payout winner
     * @param _matchId ID of the match
     */
    function _resolveMatch(uint256 _matchId) internal {
        Match storage matchData = matches[_matchId];

        require(
            matchData.player1Revealed && matchData.player2Revealed,
            "Both must reveal"
        );

        uint256 totalPot = matchData.stakeAmount * 2;
        uint256 platformFee = (totalPot * PLATFORM_FEE_PERCENT) / 100;
        uint256 winnerPayout = totalPot - platformFee;

        // Lower score wins
        if (matchData.player1Score < matchData.player2Score) {
            matchData.winner = matchData.player1;
            playerWins[matchData.player1]++;
            playerLosses[matchData.player2]++;
        } else if (matchData.player2Score < matchData.player1Score) {
            matchData.winner = matchData.player2;
            playerWins[matchData.player2]++;
            playerLosses[matchData.player1]++;
        } else {
            // Tie - refund both players minus half fee each
            matchData.status = MatchStatus.Resolved;
            uint256 refundAmount = matchData.stakeAmount - (platformFee / 2);

            (bool success1, ) = matchData.player1.call{value: refundAmount}("");
            require(success1, "P1 refund failed");

            (bool success2, ) = matchData.player2.call{value: refundAmount}("");
            require(success2, "P2 refund failed");

            (bool feeSuccess, ) = owner().call{value: platformFee}("");
            require(feeSuccess, "Fee transfer failed");

            emit MatchResolved(
                _matchId,
                address(0),
                matchData.player1Score,
                matchData.player2Score,
                0
            );
            return;
        }

        matchData.status = MatchStatus.Resolved;

        // Pay winner
        (bool winnerSuccess, ) = matchData.winner.call{value: winnerPayout}("");
        require(winnerSuccess, "Winner payout failed");

        // Pay platform fee
        (bool feeSuccess, ) = owner().call{value: platformFee}("");
        require(feeSuccess, "Fee transfer failed");

        emit MatchResolved(
            _matchId,
            matchData.winner,
            matchData.player1Score,
            matchData.player2Score,
            winnerPayout
        );
    }

    /**
     * @dev Cancel match if opponent doesn't join within timeout
     * @param _matchId ID of the match
     */
    function cancelMatchNoJoin(uint256 _matchId) external nonReentrant {
        Match storage matchData = matches[_matchId];

        require(matchData.player1 == msg.sender, "Not match creator");
        require(matchData.status == MatchStatus.Open, "Match not open");
        require(
            block.timestamp > matchData.createdAt + JOIN_TIMEOUT,
            "Too early to cancel"
        );

        matchData.status = MatchStatus.Refunded;

        (bool success, ) = matchData.player1.call{value: matchData.stakeAmount}(
            ""
        );
        require(success, "Refund failed");

        emit MatchRefunded(
            _matchId,
            matchData.player1,
            matchData.stakeAmount,
            "No opponent joined"
        );
    }

    /**
     * @dev Claim refund if opponent doesn't commit within deadline
     * @param _matchId ID of the match
     */
    function claimRefundNoCommit(uint256 _matchId) external nonReentrant {
        Match storage matchData = matches[_matchId];

        require(matchData.status == MatchStatus.InProgress, "Invalid status");
        require(
            block.timestamp > matchData.commitDeadline,
            "Commit deadline not passed"
        );
        require(
            msg.sender == matchData.player1 || msg.sender == matchData.player2,
            "Not a player"
        );

        // Determine who committed
        bool player1Committed = matchData.player1CommitHash != bytes32(0);
        bool player2Committed = matchData.player2CommitHash != bytes32(0);

        matchData.status = MatchStatus.Refunded;

        if (player1Committed && !player2Committed) {
            // Player 1 committed, player 2 didn't - refund player 1 full pot
            (bool success, ) = matchData.player1.call{
                value: matchData.stakeAmount * 2
            }("");
            require(success, "Refund failed");
            emit MatchRefunded(
                _matchId,
                matchData.player1,
                matchData.stakeAmount * 2,
                "Opponent failed to commit"
            );
        } else if (player2Committed && !player1Committed) {
            // Player 2 committed, player 1 didn't - refund player 2 full pot
            (bool success, ) = matchData.player2.call{
                value: matchData.stakeAmount * 2
            }("");
            require(success, "Refund failed");
            emit MatchRefunded(
                _matchId,
                matchData.player2,
                matchData.stakeAmount * 2,
                "Opponent failed to commit"
            );
        } else {
            // Neither committed - refund both
            (bool success1, ) = matchData.player1.call{
                value: matchData.stakeAmount
            }("");
            require(success1, "P1 refund failed");
            (bool success2, ) = matchData.player2.call{
                value: matchData.stakeAmount
            }("");
            require(success2, "P2 refund failed");
            emit MatchRefunded(
                _matchId,
                msg.sender,
                matchData.stakeAmount,
                "Both failed to commit"
            );
        }
    }

    /**
     * @dev Claim win if opponent doesn't reveal within deadline
     * @param _matchId ID of the match
     */
    function claimWinNoReveal(uint256 _matchId) external nonReentrant {
        Match storage matchData = matches[_matchId];

        require(
            matchData.status == MatchStatus.Committed ||
                matchData.status == MatchStatus.Revealed,
            "Invalid status"
        );
        require(
            block.timestamp > matchData.revealDeadline,
            "Reveal deadline not passed"
        );
        require(
            msg.sender == matchData.player1 || msg.sender == matchData.player2,
            "Not a player"
        );

        matchData.status = MatchStatus.Resolved;

        uint256 totalPot = matchData.stakeAmount * 2;
        uint256 platformFee = (totalPot * PLATFORM_FEE_PERCENT) / 100;
        uint256 winnerPayout = totalPot - platformFee;

        if (matchData.player1Revealed && !matchData.player2Revealed) {
            // Player 1 revealed, player 2 didn't - player 1 wins
            matchData.winner = matchData.player1;
            playerWins[matchData.player1]++;
            playerLosses[matchData.player2]++;

            (bool success, ) = matchData.player1.call{value: winnerPayout}("");
            require(success, "Payout failed");

            (bool feeSuccess, ) = owner().call{value: platformFee}("");
            require(feeSuccess, "Fee transfer failed");

            emit MatchResolved(
                _matchId,
                matchData.player1,
                matchData.player1Score,
                0,
                winnerPayout
            );
        } else if (matchData.player2Revealed && !matchData.player1Revealed) {
            // Player 2 revealed, player 1 didn't - player 2 wins
            matchData.winner = matchData.player2;
            playerWins[matchData.player2]++;
            playerLosses[matchData.player1]++;

            (bool success, ) = matchData.player2.call{value: winnerPayout}("");
            require(success, "Payout failed");

            (bool feeSuccess, ) = owner().call{value: platformFee}("");
            require(feeSuccess, "Fee transfer failed");

            emit MatchResolved(
                _matchId,
                matchData.player2,
                0,
                matchData.player2Score,
                winnerPayout
            );
        } else {
            revert("Invalid reveal state");
        }
    }

    /**
     * @dev Get match details
     * @param _matchId ID of the match
     */
    function getMatch(uint256 _matchId) external view returns (Match memory) {
        return matches[_matchId];
    }

    /**
     * @dev Get player stats
     * @param _player Player address
     */
    function getPlayerStats(
        address _player
    ) external view returns (uint256 wins, uint256 losses) {
        return (playerWins[_player], playerLosses[_player]);
    }

    /**
     * @dev Emergency withdraw (owner only, for stuck funds)
     */
    function emergencyWithdraw() external onlyOwner {
        (bool success, ) = owner().call{value: address(this).balance}("");
        require(success, "Withdrawal failed");
    }
}
