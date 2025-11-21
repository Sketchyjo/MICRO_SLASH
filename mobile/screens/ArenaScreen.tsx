import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useCeloContract } from '../hooks/useCeloContract';
import { useCommitReveal } from '../hooks/useCommitReveal';

// Import minigames
import ReactionFlash from '../games/ReactionFlash';
import PatternRush from '../games/PatternRush';
import StroopSwipe from '../games/StroopSwipe';

export default function ArenaScreen({ route, navigation }: any) {
    const { matchId, seed, stakeAmount, opponent, role } = route.params;
    const { commitScore, revealScore } = useCeloContract();
    const { generateCommit, salt } = useCommitReveal();

    const [currentGame, setCurrentGame] = useState(0);
    const [scores, setScores] = useState<number[]>([]);
    const [gameSeeds, setGameSeeds] = useState<string[]>([]);
    const [totalScore, setTotalScore] = useState(0);
    const [gameStarted, setGameStarted] = useState(false);

    const games = [
        { name: 'Reaction Flash', component: ReactionFlash },
        { name: 'Pattern Rush', component: PatternRush },
        { name: 'Stroop Swipe', component: StroopSwipe },
    ];

    useEffect(() => {
        // Generate deterministic game seeds from match seed
        const seeds = generateGameSeedsFromMatch(seed);
        setGameSeeds(seeds);
    }, [seed]);

    const generateGameSeedsFromMatch = (matchSeed: string): string[] => {
        // Simple deterministic seed generation (matches backend logic)
        const crypto = require('crypto');

        const reactionSeed = crypto.createHmac('sha256', 'reaction-flash').update(matchSeed).digest('hex');
        const patternSeed = crypto.createHmac('sha256', 'pattern-rush').update(matchSeed).digest('hex');
        const stroopSeed = crypto.createHmac('sha256', 'stroop-swipe').update(matchSeed).digest('hex');

        return [reactionSeed, patternSeed, stroopSeed];
    };

    const handleGameComplete = (score: number) => {
        const newScores = [...scores, score];
        setScores(newScores);

        if (currentGame < games.length - 1) {
            // Move to next game
            setCurrentGame(currentGame + 1);
            setGameStarted(false);
        } else {
            // All games complete, calculate total and commit
            const total = newScores.reduce((sum, s) => sum + s, 0);
            setTotalScore(total);
            handleCommitScore(total);
        }
    };

    const handleCommitScore = async (finalScore: number) => {
        try {
            // Generate commit hash
            const { commitHash, salt: generatedSalt } = await generateCommit(finalScore);

            // Submit commit to blockchain
            await commitScore(matchId, commitHash);

            Alert.alert(
                'Score Committed',
                `Your score: ${finalScore}\nWaiting for opponent to commit...`,
                [
                    {
                        text: 'Reveal Score',
                        onPress: () => handleRevealScore(finalScore, generatedSalt)
                    }
                ]
            );
        } catch (error: any) {
            console.error('Commit score error:', error);
            Alert.alert('Error', error.message || 'Failed to commit score');
        }
    };

    const handleRevealScore = async (finalScore: number, saltValue: string) => {
        try {
            // Reveal score on blockchain
            await revealScore(matchId, finalScore, saltValue);

            // Navigate to results
            navigation.replace('Results', {
                matchId,
                myScore: finalScore,
                stakeAmount
            });
        } catch (error: any) {
            console.error('Reveal score error:', error);
            Alert.alert('Error', error.message || 'Failed to reveal score');
        }
    };

    const CurrentGameComponent = games[currentGame].component;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.gameTitle}>{games[currentGame].name}</Text>
                <Text style={styles.progress}>Game {currentGame + 1} of {games.length}</Text>
            </View>

            {!gameStarted ? (
                <View style={styles.instructionsContainer}>
                    <Text style={styles.instructions}>
                        {currentGame === 0 && 'Tap the circles as fast as you can!'}
                        {currentGame === 1 && 'Memorize the pattern and repeat it!'}
                        {currentGame === 2 && 'Swipe the direction of the COLOR, not the word!'}
                    </Text>
                    <TouchableOpacity
                        style={styles.startButton}
                        onPress={() => setGameStarted(true)}
                    >
                        <Text style={styles.startButtonText}>Start Game</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <CurrentGameComponent
                    seed={gameSeeds[currentGame]}
                    onComplete={handleGameComplete}
                />
            )}

            {scores.length > 0 && (
                <View style={styles.scoresContainer}>
                    <Text style={styles.scoresTitle}>Previous Scores:</Text>
                    {scores.map((score, index) => (
                        <Text key={index} style={styles.scoreText}>
                            {games[index].name}: {score}ms
                        </Text>
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    header: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#333',
    },
    gameTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#FFD700',
        textAlign: 'center',
    },
    progress: {
        fontSize: 14,
        color: '#888',
        textAlign: 'center',
        marginTop: 8,
    },
    instructionsContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    instructions: {
        fontSize: 18,
        color: '#FFF',
        textAlign: 'center',
        marginBottom: 40,
        lineHeight: 28,
    },
    startButton: {
        backgroundColor: '#00D4AA',
        paddingHorizontal: 40,
        paddingVertical: 16,
        borderRadius: 12,
    },
    startButtonText: {
        color: '#000',
        fontSize: 20,
        fontWeight: 'bold',
    },
    scoresContainer: {
        padding: 20,
        backgroundColor: '#111',
        borderTopWidth: 1,
        borderTopColor: '#333',
    },
    scoresTitle: {
        fontSize: 14,
        color: '#888',
        marginBottom: 8,
    },
    scoreText: {
        fontSize: 12,
        color: '#FFF',
        marginTop: 4,
    },
});
