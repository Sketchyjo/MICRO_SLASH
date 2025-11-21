const Match = require('../models/Match');
const { generateGameSeeds } = require('../services/seedGenerator');

/**
 * Create a new match
 */
exports.createMatch = async (req, res) => {
  try {
    const { matchId, player1Address, stakeAmount, seed, txHash } = req.body;

    // Validate required fields
    if (!matchId || !player1Address || !stakeAmount || !seed) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['matchId', 'player1Address', 'stakeAmount', 'seed']
      });
    }

    // Generate deterministic game seeds
    const gameSeeds = generateGameSeeds(seed);

    // Create match in database
    const match = new Match({
      matchId,
      player1Address: player1Address.toLowerCase(),
      stakeAmount,
      seed,
      gameSeeds,
      status: 'Open',
      createTxHash: txHash
    });

    await match.save();

    res.status(201).json({
      success: true,
      match: {
        matchId: match.matchId,
        player1Address: match.player1Address,
        stakeAmount: match.stakeAmount,
        seed: match.seed,
        gameSeeds: match.gameSeeds,
        status: match.status
      }
    });
  } catch (error) {
    console.error('Create match error:', error);
    res.status(500).json({
      error: 'Failed to create match',
      message: error.message
    });
  }
};

/**
 * Join an existing match
 */
exports.joinMatch = async (req, res) => {
  try {
    const { matchId, player2Address, txHash } = req.body;

    if (!matchId || !player2Address) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['matchId', 'player2Address']
      });
    }

    // Find and update match
    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    if (match.status !== 'Open') {
      return res.status(400).json({ error: 'Match not open for joining' });
    }

    match.player2Address = player2Address.toLowerCase();
    match.status = 'InProgress';
    match.joinedAt = new Date();
    match.joinTxHash = txHash;

    // Set deadlines (these should match contract deadlines)
    match.commitDeadline = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await match.save();

    res.json({
      success: true,
      match: {
        matchId: match.matchId,
        player1Address: match.player1Address,
        player2Address: match.player2Address,
        stakeAmount: match.stakeAmount,
        gameSeeds: match.gameSeeds,
        status: match.status,
        commitDeadline: match.commitDeadline
      }
    });
  } catch (error) {
    console.error('Join match error:', error);
    res.status(500).json({
      error: 'Failed to join match',
      message: error.message
    });
  }
};

/**
 * Submit commit hash
 */
exports.submitCommit = async (req, res) => {
  try {
    const { matchId, playerAddress, commitHash, txHash } = req.body;

    if (!matchId || !playerAddress || !commitHash) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['matchId', 'playerAddress', 'commitHash']
      });
    }

    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    if (match.status !== 'InProgress' && match.status !== 'Committed') {
      return res.status(400).json({ error: 'Invalid match status for commit' });
    }

    const lowerAddress = playerAddress.toLowerCase();

    // Update appropriate player's commit hash
    if (lowerAddress === match.player1Address) {
      if (match.player1CommitHash) {
        return res.status(400).json({ error: 'Player 1 already committed' });
      }
      match.player1CommitHash = commitHash;
    } else if (lowerAddress === match.player2Address) {
      if (match.player2CommitHash) {
        return res.status(400).json({ error: 'Player 2 already committed' });
      }
      match.player2CommitHash = commitHash;
    } else {
      return res.status(403).json({ error: 'Not a player in this match' });
    }

    // Check if both committed
    if (match.player1CommitHash && match.player2CommitHash) {
      match.status = 'Committed';
      match.revealDeadline = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    }

    await match.save();

    res.json({
      success: true,
      match: {
        matchId: match.matchId,
        status: match.status,
        bothCommitted: !!(match.player1CommitHash && match.player2CommitHash),
        revealDeadline: match.revealDeadline
      }
    });
  } catch (error) {
    console.error('Submit commit error:', error);
    res.status(500).json({
      error: 'Failed to submit commit',
      message: error.message
    });
  }
};

/**
 * Submit reveal (score + salt)
 */
exports.submitReveal = async (req, res) => {
  try {
    const { matchId, playerAddress, score, salt, txHash } = req.body;

    if (!matchId || !playerAddress || score === undefined || !salt) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['matchId', 'playerAddress', 'score', 'salt']
      });
    }

    const match = await Match.findOne({ matchId });

    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    if (match.status !== 'Committed' && match.status !== 'Revealed') {
      return res.status(400).json({ error: 'Invalid match status for reveal' });
    }

    const lowerAddress = playerAddress.toLowerCase();

    // Store score and salt
    if (lowerAddress === match.player1Address) {
      match.player1Score = score;
      match.player1Salt = salt;
    } else if (lowerAddress === match.player2Address) {
      match.player2Score = score;
      match.player2Salt = salt;
    } else {
      return res.status(403).json({ error: 'Not a player in this match' });
    }

    // Check if both revealed
    if (match.player1Score !== null && match.player2Score !== null) {
      match.status = 'Revealed';

      // Determine winner (lower score wins)
      if (match.player1Score < match.player2Score) {
        match.winner = match.player1Address;
      } else if (match.player2Score < match.player1Score) {
        match.winner = match.player2Address;
      }
      // If equal, winner remains null (tie)
    } else {
      match.status = 'Revealed';
    }

    await match.save();

    res.json({
      success: true,
      match: {
        matchId: match.matchId,
        status: match.status,
        bothRevealed: match.player1Score !== null && match.player2Score !== null,
        winner: match.winner
      }
    });
  } catch (error) {
    console.error('Submit reveal error:', error);
    res.status(500).json({
      error: 'Failed to submit reveal',
      message: error.message
    });
  }
};

/**
 * Get match status
 */
exports.getMatchStatus = async (req, res) => {
  try {
    const { matchId } = req.params;

    const match = await Match.findOne({ matchId: parseInt(matchId) });

    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    res.json({
      success: true,
      match: {
        matchId: match.matchId,
        player1Address: match.player1Address,
        player2Address: match.player2Address,
        stakeAmount: match.stakeAmount,
        status: match.status,
        seed: match.seed,
        gameSeeds: match.gameSeeds,
        player1CommitHash: match.player1CommitHash,
        player2CommitHash: match.player2CommitHash,
        player1Score: match.player1Score,
        player2Score: match.player2Score,
        winner: match.winner,
        createdAt: match.createdAt,
        joinedAt: match.joinedAt,
        commitDeadline: match.commitDeadline,
        revealDeadline: match.revealDeadline,
        resolvedAt: match.resolvedAt
      }
    });
  } catch (error) {
    console.error('Get match status error:', error);
    res.status(500).json({
      error: 'Failed to get match status',
      message: error.message
    });
  }
};

/**
 * Get open matches
 */
exports.getOpenMatches = async (req, res) => {
  try {
    const { stakeAmount } = req.query;

    const query = { status: 'Open' };
    if (stakeAmount) {
      query.stakeAmount = stakeAmount;
    }

    const matches = await Match.find(query)
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      matches: matches.map(m => ({
        matchId: m.matchId,
        player1Address: m.player1Address,
        stakeAmount: m.stakeAmount,
        createdAt: m.createdAt
      }))
    });
  } catch (error) {
    console.error('Get open matches error:', error);
    res.status(500).json({
      error: 'Failed to get open matches',
      message: error.message
    });
  }
};
