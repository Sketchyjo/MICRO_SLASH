import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useCeloContract } from '../hooks/useCeloContract';
import { useWebSocket } from '../hooks/useWebSocket';

export default function LobbyScreen({ route, navigation }: any) {
    const { stakeAmount } = route.params;
    const { address, createMatch, joinMatch } = useCeloContract();
    const { connected, inQueue, queuePosition, matchFound, joinQueue, clearMatchFound } = useWebSocket();

    const [status, setStatus] = useState('Creating match...');
    const [matchId, setMatchId] = useState<string | null>(null);
    const [seed, setSeed] = useState<string | null>(null);

    useEffect(() => {
        initializeMatch();
    }, []);

    useEffect(() => {
        if (matchFound) {
            handleMatchFound();
        }
    }, [matchFound]);

    const initializeMatch = async () => {
        try {
            // Create match on blockchain
            setStatus('Creating match on blockchain...');
            const result = await createMatch(stakeAmount);

            setMatchId(result.matchId);
            setSeed(result.seed);

            // Join matchmaking queue
            setStatus('Joining matchmaking queue...');
            if (connected) {
                joinQueue(address, stakeAmount);
                setStatus('Waiting for opponent...');
            } else {
                setStatus('Connecting to matchmaking server...');
                setTimeout(() => {
                    if (connected) {
                        joinQueue(address, stakeAmount);
                        setStatus('Waiting for opponent...');
                    }
                }, 2000);
            }
        } catch (error: any) {
            console.error('Initialize match error:', error);
            Alert.alert('Error', error.message || 'Failed to create match', [
                { text: 'Go Back', onPress: () => navigation.goBack() }
            ]);
        }
    };

    const handleMatchFound = async () => {
        if (!matchFound) return;

        try {
            setStatus('Match found! Joining...');

            // If we're player2, join the match on blockchain
            if (matchFound.role === 'player2' && matchId) {
                await joinMatch(matchId, stakeAmount);
            }

            clearMatchFound();

            // Navigate to arena
            setTimeout(() => {
                navigation.replace('Arena', {
                    matchId: matchId,
                    seed: seed,
                    stakeAmount: stakeAmount,
                    opponent: matchFound.opponent,
                    role: matchFound.role
                });
            }, 1000);
        } catch (error: any) {
            console.error('Handle match found error:', error);
            Alert.alert('Error', error.message || 'Failed to join match');
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.content}>
                <ActivityIndicator size="large" color="#FFD700" />

                <Text style={styles.status}>{status}</Text>

                {inQueue && (
                    <View style={styles.queueInfo}>
                        <Text style={styles.queueText}>Position in queue: {queuePosition}</Text>
                        <Text style={styles.stakeText}>Stake: {stakeAmount} CELO</Text>
                    </View>
                )}

                {matchId && (
                    <Text style={styles.matchIdText}>Match ID: {matchId}</Text>
                )}

                <View style={styles.dotsContainer}>
                    <Text style={styles.dots}>⚔️ 🎮 ⚡</Text>
                </View>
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
    content: {
        alignItems: 'center',
    },
    status: {
        fontSize: 18,
        color: '#FFF',
        marginTop: 24,
        textAlign: 'center',
    },
    queueInfo: {
        marginTop: 32,
        alignItems: 'center',
        backgroundColor: '#111',
        padding: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#333',
    },
    queueText: {
        fontSize: 16,
        color: '#FFD700',
        fontWeight: 'bold',
    },
    stakeText: {
        fontSize: 14,
        color: '#888',
        marginTop: 8,
    },
    matchIdText: {
        fontSize: 12,
        color: '#666',
        marginTop: 16,
    },
    dotsContainer: {
        marginTop: 40,
    },
    dots: {
        fontSize: 32,
    },
});
