// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title MatchManager
 * @dev Manages Survey Clash matches with cUSD staking and resolution
 */
contract MatchManager is Ownable, ReentrancyGuard {
    IERC20 public cUSD;
    address public oracle; // Backend server address

    uint256 public matchCounter;
    uint256 public platformFeePercent = 5; // 5% platform fee

    enum MatchStatus {
        Open,
        InProgress,
        Resolved,
        Cancelled
    }
    enum GameMode {
        ReactionFlick,
        MemoryFlash,
        PrecisionStopper,
        SurveyClash
    }

    struct Match {
        uint256 matchId;
        address player1;
        address player2;
        uint256 stakeAmount;
        GameMode gameMode;
        MatchStatus status;
        bytes32 questionHash; // Hash of question data for verification
        uint256 seed; // Deterministic seed for question selection
        address winner;
        uint256 player1Score;
        uint256 player2Score;
        uint256 createdAt;
        uint256 resolvedAt;
    }

    mapping(uint256 => Match) public matches;
    mapping(address => uint256) public playerRatings; // Simple ELO rating
    mapping(address => uint256) public playerWins;
    mapping(address => uint256) public playerLosses;

    event MatchCreated(
        uint256 indexed matchId,
        address indexed player1,
        uint256 stakeAmount,
        GameMode gameMode,
        uint256 seed
    );
    event MatchJoined(uint256 indexed matchId, address indexed player2);
    event MatchResolved(
        uint256 indexed matchId,
        address indexed winner,
        uint256 player1Score,
        uint256 player2Score
    );
    event MatchCancelled(uint256 indexed matchId);
    event WinningsClaimed(
        uint256 indexed matchId,
        address indexed winner,
        uint256 amount
    );
    event OracleUpdated(address indexed newOracle);

    modifier onlyOracle() {
        require(msg.sender == oracle, "Only oracle can call");
        _;
    }

    constructor(address _cUSD, address _oracle) Ownable(msg.sender) {
        cUSD = IERC20(_cUSD);
        oracle = _oracle;
    }

    /**
     * @dev Create a new match with cUSD stake
     */
    function createMatch(
        uint256 _stakeAmount,
        GameMode _gameMode
    ) external nonReentrant returns (uint256) {
        require(_stakeAmount > 0, "Stake must be positive");
        require(
            cUSD.transferFrom(msg.sender, address(this), _stakeAmount),
            "Transfer failed"
        );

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
            gameMode: _gameMode,
            status: MatchStatus.Open,
            questionHash: bytes32(0),
            seed: seed,
            winner: address(0),
            player1Score: 0,
            player2Score: 0,
            createdAt: block.timestamp,
            resolvedAt: 0
        });

        // Initialize rating if first match
        if (playerRatings[msg.sender] == 0) {
            playerRatings[msg.sender] = 1000;
        }

        emit MatchCreated(
            matchCounter,
            msg.sender,
            _stakeAmount,
            _gameMode,
            seed
        );
        return matchCounter;
    }

    /**
     * @dev Join an existing open match
     */
    function joinMatch(uint256 _matchId) external nonReentrant {
        Match storage matchData = matches[_matchId];
        require(matchData.status == MatchStatus.Open, "Match not open");
        require(matchData.player1 != msg.sender, "Cannot join own match");
        require(
            cUSD.transferFrom(msg.sender, address(this), matchData.stakeAmount),
            "Transfer failed"
        );

        matchData.player2 = msg.sender;
        matchData.status = MatchStatus.InProgress;

        // Initialize rating if first match
        if (playerRatings[msg.sender] == 0) {
            playerRatings[msg.sender] = 1000;
        }

        emit MatchJoined(_matchId, msg.sender);
    }

    /**
     * @dev Oracle resolves match with scores and question hash
     */
    function resolveMatch(
        uint256 _matchId,
        uint256 _player1Score,
        uint256 _player2Score,
        bytes32 _questionHash
    ) external onlyOracle nonReentrant {
        Match storage matchData = matches[_matchId];
        require(
            matchData.status == MatchStatus.InProgress,
            "Match not in progress"
        );
        require(matchData.player2 != address(0), "Match not joined");

        matchData.player1Score = _player1Score;
        matchData.player2Score = _player2Score;
        matchData.questionHash = _questionHash;
        matchData.status = MatchStatus.Resolved;
        matchData.resolvedAt = block.timestamp;

        // Determine winner
        if (_player1Score > _player2Score) {
            matchData.winner = matchData.player1;
            playerWins[matchData.player1]++;
            playerLosses[matchData.player2]++;
        } else if (_player2Score > _player1Score) {
            matchData.winner = matchData.player2;
            playerWins[matchData.player2]++;
            playerLosses[matchData.player1]++;
        } else {
            // Tie - split pot
            matchData.winner = address(0);
        }

        // Update ELO ratings
        _updateRatings(matchData.player1, matchData.player2, matchData.winner);

        // Auto-payout
        _payout(_matchId);

        emit MatchResolved(
            _matchId,
            matchData.winner,
            _player1Score,
            _player2Score
        );
    }

    /**
     * @dev Internal payout function
     */
    function _payout(uint256 _matchId) internal {
        Match storage matchData = matches[_matchId];
        require(matchData.status == MatchStatus.Resolved, "Match not resolved");

        uint256 totalPot = matchData.stakeAmount * 2;
        uint256 platformFee = (totalPot * platformFeePercent) / 100;
        uint256 winnerAmount = totalPot - platformFee;

        if (matchData.winner != address(0)) {
            // Winner takes pot minus fee
            require(
                cUSD.transfer(matchData.winner, winnerAmount),
                "Winner transfer failed"
            );
            require(cUSD.transfer(owner(), platformFee), "Fee transfer failed");
            emit WinningsClaimed(_matchId, matchData.winner, winnerAmount);
        } else {
            // Tie - refund both players minus small fee
            uint256 refundAmount = matchData.stakeAmount - (platformFee / 2);
            require(
                cUSD.transfer(matchData.player1, refundAmount),
                "P1 refund failed"
            );
            require(
                cUSD.transfer(matchData.player2, refundAmount),
                "P2 refund failed"
            );
            require(cUSD.transfer(owner(), platformFee), "Fee transfer failed");
        }
    }

    /**
     * @dev Cancel match if not joined within timeout
     */
    function cancelMatch(uint256 _matchId) external nonReentrant {
        Match storage matchData = matches[_matchId];
        require(matchData.player1 == msg.sender, "Not match creator");
        require(matchData.status == MatchStatus.Open, "Match not open");
        require(
            block.timestamp > matchData.createdAt + 5 minutes,
            "Too early to cancel"
        );

        matchData.status = MatchStatus.Cancelled;
        require(
            cUSD.transfer(matchData.player1, matchData.stakeAmount),
            "Refund failed"
        );

        emit MatchCancelled(_matchId);
    }

    /**
     * @dev Update ELO ratings based on match result
     */
    function _updateRatings(
        address _player1,
        address _player2,
        address _winner
    ) internal {
        uint256 rating1 = playerRatings[_player1];
        uint256 rating2 = playerRatings[_player2];

        uint256 k = 32; // K-factor

        // Expected scores (simplified ELO calculation)
        uint256 expected1 = rating1 > rating2
            ? 600
            : (rating1 == rating2 ? 500 : 400);
        uint256 expected2 = 1000 - expected1;

        // Actual scores
        uint256 actual1 = _winner == _player1
            ? 1000
            : (_winner == address(0) ? 500 : 0);
        uint256 actual2 = _winner == _player2
            ? 1000
            : (_winner == address(0) ? 500 : 0);

        // Update ratings
        int256 change1 = (int256(k) * (int256(actual1) - int256(expected1))) /
            1000;
        int256 change2 = (int256(k) * (int256(actual2) - int256(expected2))) /
            1000;

        playerRatings[_player1] = uint256(int256(rating1) + change1);
        playerRatings[_player2] = uint256(int256(rating2) + change2);
    }

    /**
     * @dev Get match details
     */
    function getMatch(uint256 _matchId) external view returns (Match memory) {
        return matches[_matchId];
    }

    /**
     * @dev Get player stats
     */
    function getPlayerStats(
        address _player
    ) external view returns (uint256 rating, uint256 wins, uint256 losses) {
        return (
            playerRatings[_player],
            playerWins[_player],
            playerLosses[_player]
        );
    }

    /**
     * @dev Update oracle address
     */
    function updateOracle(address _newOracle) external onlyOwner {
        oracle = _newOracle;
        emit OracleUpdated(_newOracle);
    }

    /**
     * @dev Update platform fee
     */
    function updatePlatformFee(uint256 _newFeePercent) external onlyOwner {
        require(_newFeePercent <= 10, "Fee too high");
        platformFeePercent = _newFeePercent;
    }
}
