import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useCeloContract } from '../hooks/useCeloContract';

export default function ResultsScreen({ route, navigation }: any) {
    const { matchId, myScore, stakeAmount } = route.params;
    const { getMatch, refreshBalance } = useCeloContract();

    const [loading, setLoading] = useState(true);
    const [matchData, setMatchData] = useState<any>(null);
    const [opponentScore, setOpponentScore] = useState<number | null>(null);
    const [winner, setWinner] = useState<string | null>(null);
    const [isWinner, setIsWinner] = useState(false);
    const [isTie, setIsTie] = useState(false);

    useEffect(() => {
        loadMatchResults();
    }, []);

    const loadMatchResults = async () => {
        try {
            setLoading(true);

            // Poll for match resolution
            let attempts = 0;
            const maxAttempts = 30; // 30 seconds

            while (attempts < maxAttempts) {
                const match = await getMatch(matchId);

                if (match.status >= 4) { // Resolved or Refunded
                    setMatchData(match);
                    setOpponentScore(
                        match.player1Score === myScore.toString()
                            ? parseInt(match.player2Score)
                            : parseInt(match.player1Score)
                    );

                    if (match.winner === '0x0000000000000000000000000000000000000000') {
                        setIsTie(true);
                    } else {
                        setWinner(match.winner);
                        // Check if we won (lower score wins)
                        setIsWinner(parseInt(match.player1Score) < parseInt(match.player2Score)
                            ? match.player1Score === myScore.toString()
                            : match.player2Score === myScore.toString()
                        );
                    }

                    setLoading(false);
                    refreshBalance();
                    return;
                }

                await new Promise(resolve => setTimeout(resolve, 1000));
                attempts++;
            }

            setLoading(false);
        } catch (error) {
            console.error('Load match results error:', error);
            setLoading(false);
        }
    };

    const handlePlayAgain = () => {
        navigation.navigate('Home');
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#FFD700" />
                <Text style={styles.loadingText}>Waiting for opponent to reveal...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.resultCard}>
                {isTie ? (
                    <>
                        <Text style={styles.resultTitle}>🤝 It's a Tie!</Text>
                        <Text style={styles.resultSubtitle}>Stakes refunded</Text>
                    </>
                ) : isWinner ? (
                    <>
                        <Text style={styles.winTitle}>🏆 Victory!</Text>
                        <Text style={styles.winSubtitle}>You won {(parseFloat(stakeAmount) * 2 * 0.99).toFixed(4)} CELO</Text>
                    </>
                ) : (
                    <>
                        <Text style={styles.loseTitle}>💔 Defeat</Text>
                        <Text style={styles.loseSubtitle}>Better luck next time</Text>
                    </>
                )}

                <View style={styles.scoresContainer}>
                    <View style={styles.scoreCard}>
                        <Text style={styles.scoreLabel}>Your Score</Text>
                        <Text style={[styles.scoreValue, isWinner && styles.winningScore]}>
                            {myScore}ms
                        </Text>
                    </View>

                    <Text style={styles.vs}>VS</Text>

                    <View style={styles.scoreCard}>
                        <Text style={styles.scoreLabel}>Opponent</Text>
                        <Text style={[styles.scoreValue, !isWinner && !isTie && styles.winningScore]}>
                            {opponentScore !== null ? `${opponentScore}ms` : '---'}
                        </Text>
                    </View>
                </View>

                <View style={styles.infoContainer}>
                    <Text style={styles.infoText}>Match ID: {matchId}</Text>
                    <Text style={styles.infoText}>Stake: {stakeAmount} CELO</Text>
                    <Text style={styles.ruleText}>⭐ Lower score wins</Text>
                </View>

                <TouchableOpacity
                    style={styles.playAgainButton}
                    onPress={handlePlayAgain}
                >
                    <Text style={styles.playAgainText}>Play Again</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    loadingText: {
        color: '#FFF',
        fontSize: 16,
        marginTop: 20,
    },
    resultCard: {
        width: '100%',
        backgroundColor: '#111',
        borderRadius: 16,
        padding: 24,
        borderWidth: 2,
        borderColor: '#333',
    },
    resultTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#FFD700',
        textAlign: 'center',
        marginBottom: 8,
    },
    resultSubtitle: {
        fontSize: 16,
        color: '#888',
        textAlign: 'center',
        marginBottom: 32,
    },
    winTitle: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#00D4AA',
        textAlign: 'center',
        marginBottom: 8,
    },
    winSubtitle: {
        fontSize: 18,
        color: '#00D4AA',
        textAlign: 'center',
        marginBottom: 32,
    },
    loseTitle: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#FF4444',
        textAlign: 'center',
        marginBottom: 8,
    },
    loseSubtitle: {
        fontSize: 16,
        color: '#888',
        textAlign: 'center',
        marginBottom: 32,
    },
    scoresContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        marginBottom: 32,
    },
    scoreCard: {
        alignItems: 'center',
    },
    scoreLabel: {
        fontSize: 14,
        color: '#888',
        marginBottom: 8,
    },
    scoreValue: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#FFF',
    },
    winningScore: {
        color: '#00D4AA',
    },
    vs: {
        fontSize: 20,
        color: '#666',
        fontWeight: 'bold',
    },
    infoContainer: {
        backgroundColor: '#0A0A0A',
        padding: 16,
        borderRadius: 8,
        marginBottom: 24,
    },
    infoText: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
        marginBottom: 4,
    },
    ruleText: {
        fontSize: 12,
        color: '#FFD700',
        textAlign: 'center',
        marginTop: 8,
    },
    playAgainButton: {
        backgroundColor: '#FFD700',
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    playAgainText: {
        color: '#000',
        fontSize: 18,
        fontWeight: 'bold',
    },
});
