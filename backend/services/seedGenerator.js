const crypto = require('crypto');

/**
 * Generate deterministic seeds for minigames based on match seed
 * @param {string} matchSeed - The match seed from smart contract
 * @returns {object} Seeds for each minigame
 */
function generateGameSeeds(matchSeed) {
    // Use HMAC with match seed to generate deterministic game seeds
    const reactionFlashSeed = crypto
        .createHmac('sha256', 'reaction-flash')
        .update(matchSeed)
        .digest('hex');

    const patternRushSeed = crypto
        .createHmac('sha256', 'pattern-rush')
        .update(matchSeed)
        .digest('hex');

    const stroopSwipeSeed = crypto
        .createHmac('sha256', 'stroop-swipe')
        .update(matchSeed)
        .digest('hex');

    return {
        reactionFlash: reactionFlashSeed,
        patternRush: patternRushSeed,
        stroopSwipe: stroopSwipeSeed
    };
}

/**
 * Generate deterministic game parameters from seed
 * @param {string} seed - Game-specific seed
 * @param {string} gameType - Type of game (reactionFlash, patternRush, stroopSwipe)
 * @returns {object} Game parameters
 */
function generateGameParameters(seed, gameType) {
    // Create a seeded random number generator
    const seededRandom = (index) => {
        const hash = crypto
            .createHash('sha256')
            .update(seed + index.toString())
            .digest();
        return parseInt(hash.toString('hex').substring(0, 8), 16) / 0xffffffff;
    };

    switch (gameType) {
        case 'reactionFlash':
            return generateReactionFlashParams(seededRandom);
        case 'patternRush':
            return generatePatternRushParams(seededRandom);
        case 'stroopSwipe':
            return generateStroopSwipeParams(seededRandom);
        default:
            throw new Error('Invalid game type');
    }
}

/**
 * Generate Reaction Flash game parameters
 * 10 circles appear at random positions and times
 */
function generateReactionFlashParams(random) {
    const circles = [];
    const numCircles = 10;

    for (let i = 0; i < numCircles; i++) {
        circles.push({
            id: i,
            x: random(i * 3) * 0.8 + 0.1, // 10-90% of screen width
            y: random(i * 3 + 1) * 0.7 + 0.15, // 15-85% of screen height
            delay: random(i * 3 + 2) * 2000 + 500, // 500-2500ms delay
            radius: 40 + random(i * 3 + 3) * 20 // 40-60px radius
        });
    }

    return { circles };
}

/**
 * Generate Pattern Rush game parameters
 * Sequence of 8 colored tiles to memorize
 */
function generatePatternRushParams(random) {
    const colors = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
    const sequence = [];
    const sequenceLength = 8;

    for (let i = 0; i < sequenceLength; i++) {
        const colorIndex = Math.floor(random(i) * colors.length);
        sequence.push(colors[colorIndex]);
    }

    return { sequence };
}

/**
 * Generate Stroop Swipe game parameters
 * 15 color words with matching or mismatched colors
 */
function generateStroopSwipeParams(random) {
    const colors = ['red', 'blue', 'green', 'yellow'];
    const directions = ['left', 'right', 'up', 'down'];
    const items = [];
    const numItems = 15;

    for (let i = 0; i < numItems; i++) {
        const wordIndex = Math.floor(random(i * 2) * colors.length);
        const colorIndex = Math.floor(random(i * 2 + 1) * colors.length);
        const directionIndex = Math.floor(random(i * 2 + 2) * directions.length);

        items.push({
            id: i,
            word: colors[wordIndex],
            color: colors[colorIndex],
            correctDirection: directions[directionIndex],
            isCongruent: wordIndex === colorIndex
        });
    }

    return { items };
}

/**
 * Verify that game parameters match the seed
 * @param {string} seed - Game seed
 * @param {string} gameType - Type of game
 * @param {object} params - Parameters to verify
 * @returns {boolean} True if parameters match seed
 */
function verifyGameParameters(seed, gameType, params) {
    const expectedParams = generateGameParameters(seed, gameType);
    return JSON.stringify(expectedParams) === JSON.stringify(params);
}

module.exports = {
    generateGameSeeds,
    generateGameParameters,
    verifyGameParameters
};
