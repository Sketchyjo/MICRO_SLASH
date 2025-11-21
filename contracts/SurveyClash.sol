// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract SurveyClash is Ownable {
    IERC20 public cUSD; // stablecoin used for staking
    address public resolver; // backend/oracle address authorized to resolve matches
    uint256 public matchCounter;

    struct Match {
        address playerA;
        address playerB;
        uint256 stake; // in cUSD smallest unit (assume 18 decimals)
        bytes32 questionHash;
        bool joined;
        bool resolved;
        address winner;
        uint256 scoreA;
        uint256 scoreB;
        uint256 createdAt;
        uint256 resolvedAt;
    }

    mapping(uint256 => Match) public matches;
    mapping(uint256 => bool) public winningsClaimed;
    mapping(address => uint256[]) public playerMatches; // history

    event SurveyMatchCreated(uint256 indexed matchID, address indexed playerA, uint256 stake, bytes32 questionHash);
    event SurveyMatchJoined(uint256 indexed matchID, address indexed playerB);
    event SurveyMatchResolved(uint256 indexed matchID, address indexed winner, uint256 scoreA, uint256 scoreB);
    event ResolverUpdated(address indexed oldResolver, address indexed newResolver);
    event WinningsClaimed(uint256 indexed matchID, address indexed claimer, uint256 amount);

    modifier onlyResolver() {
        require(msg.sender == resolver, "Not authorized resolver");
        _;
    }

    constructor(address _cUSD, address _resolver) {
        require(_cUSD != address(0), "Invalid cUSD address");
        cUSD = IERC20(_cUSD);
        resolver = _resolver;
        matchCounter = 1;
    }

    // admin: update authorized resolver (your backend key address)
    function setResolver(address _resolver) external onlyOwner {
        emit ResolverUpdated(resolver, _resolver);
        resolver = _resolver;
    }

    // Player A creates a match by approving cUSD then calling createSurveyMatch
    // note: stake must be approved by player prior to calling
    function createSurveyMatch(uint256 stakeAmount, bytes32 questionHash) external returns (uint256) {
        require(stakeAmount > 0, "Stake > 0 required");
        require(questionHash != bytes32(0), "Invalid question hash");

        // transfer cUSD from playerA to contract
        require(cUSD.transferFrom(msg.sender, address(this), stakeAmount), "cUSD transfer failed");

        uint256 id = matchCounter++;
        Match storage m = matches[id];
        m.playerA = msg.sender;
        m.stake = stakeAmount;
        m.questionHash = questionHash;
        m.joined = false;
        m.resolved = false;
        m.createdAt = block.timestamp;

        playerMatches[msg.sender].push(id);

        emit SurveyMatchCreated(id, msg.sender, stakeAmount, questionHash);
        return id;
    }

    // Player B joins: must approve cUSD and call joinSurveyMatch
    function joinSurveyMatch(uint256 matchID) external {
        Match storage m = matches[matchID];
        require(m.playerA != address(0), "Match not exists");
        require(!m.joined, "Already joined");
        require(!m.resolved, "Already resolved");
        require(msg.sender != m.playerA, "PlayerA cannot join own match");

        // transfer stake from playerB
        require(cUSD.transferFrom(msg.sender, address(this), m.stake), "cUSD transfer failed");

        m.playerB = msg.sender;
        m.joined = true;

        playerMatches[msg.sender].push(matchID);

        emit SurveyMatchJoined(matchID, msg.sender);
    }

    // Only resolver (backend) can call resolve; it passes scores and winner address
    // Backend must validate question hash off-chain and only call with verified data
    function resolveSurveyClash(
        uint256 matchID,
        address playerA,
        uint256 scoreA,
        address playerB,
        uint256 scoreB,
        address winner
    ) external onlyResolver {
        Match storage m = matches[matchID];
        require(m.playerA == playerA && m.playerB == playerB, "Player mismatch");
        require(m.joined, "Match not joined");
        require(!m.resolved, "Already resolved");

        m.scoreA = scoreA;
        m.scoreB = scoreB;
        m.resolved = true;
        m.winner = winner;
        m.resolvedAt = block.timestamp;

        emit SurveyMatchResolved(matchID, winner, scoreA, scoreB);
    }

    // Claim winnings (pull pattern). Winner can claim total pot = stake*2
    function claimWinnings(uint256 matchID) external {
        Match storage m = matches[matchID];
        require(m.resolved, "Not resolved yet");
        require(!winningsClaimed[matchID], "Already claimed");
        require(msg.sender == m.winner, "Only winner can claim");

        uint256 amount = m.stake * 2;
        winningsClaimed[matchID] = true;
        require(cUSD.transfer(msg.sender, amount), "cUSD transfer failed");

        emit WinningsClaimed(matchID, msg.sender, amount);
    }

    // Admin emergency: refund both players if match stuck (owner can call)
    function adminRefund(uint256 matchID) external onlyOwner {
        Match storage m = matches[matchID];
        require(!m.resolved, "Already resolved");
        // refund playerA
        if (m.playerA != address(0) && m.stake > 0) {
            require(cUSD.transfer(m.playerA, m.stake), "refund A failed");
        }
        // refund playerB if joined
        if (m.joined && m.playerB != address(0)) {
            require(cUSD.transfer(m.playerB, m.stake), "refund B failed");
        }
        m.resolved = true;
        m.winner = address(0);
    }

    // view helper
    function getPlayerMatches(address player) external view returns (uint256[] memory) {
        return playerMatches[player];
    }

    // get match summary
    function getSurveyMatch(uint256 matchID) external view returns (
        address playerA,
        address playerB,
        uint256 stakeAmount,
        bytes32 questionHash,
        bool joined,
        bool resolved,
        address winner,
        uint256 scoreA,
        uint256 scoreB
    ) {
        Match storage m = matches[matchID];
        return (m.playerA, m.playerB, m.stake, m.questionHash, m.joined, m.resolved, m.winner, m.scoreA, m.scoreB);
    }
}
