import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useCeloContract } from '../hooks/useCeloContract';

export default function HomeScreen({ navigation }: any) {
    const {
        address,
        balance,
        loading,
        connectWallet,
        getPlayerStats,
        refreshBalance
    } = useCeloContract();

    const [privateKey, setPrivateKey] = useState('');
    const [stakeAmount, setStakeAmount] = useState('0.01');
    const [stats, setStats] = useState({ wins: '0', losses: '0' });

    useEffect(() => {
        if (address) {
            loadStats();
            refreshBalance();
        }
    }, [address]);

    const loadStats = async () => {
        try {
            const playerStats = await getPlayerStats(address);
            setStats(playerStats);
        } catch (error) {
            console.error('Load stats error:', error);
        }
    };

    const handleConnect = async () => {
        if (!privateKey) {
            Alert.alert('Error', 'Please enter your private key');
            return;
        }

        try {
            await connectWallet(privateKey);
            Alert.alert('Success', 'Wallet connected!');
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to connect wallet');
        }
    };

    const handleStartMatch = () => {
        if (!address) {
            Alert.alert('Error', 'Please connect wallet first');
            return;
        }

        const stake = parseFloat(stakeAmount);
        if (isNaN(stake) || stake <= 0) {
            Alert.alert('Error', 'Please enter a valid stake amount');
            return;
        }

        navigation.navigate('Lobby', { stakeAmount });
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>⚔️ Micro-Arena</Text>
            <Text style={styles.subtitle}>1v1 Skill Duels on Celo</Text>

            {!address ? (
                <View style={styles.connectSection}>
                    <Text style={styles.label}>Private Key (Alfajores Testnet)</Text>
                    <TextInput
                        style={styles.input}
                        value={privateKey}
                        onChangeText={setPrivateKey}
                        placeholder="0x..."
                        placeholderTextColor="#666"
                        secureTextEntry
                        autoCapitalize="none"
                    />
                    <TouchableOpacity
                        style={styles.button}
                        onPress={handleConnect}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#000" />
                        ) : (
                            <Text style={styles.buttonText}>Connect Wallet</Text>
                        )}
                    </TouchableOpacity>
                    <Text style={styles.hint}>
                        Get testnet CELO from: https://faucet.celo.org
                    </Text>
                </View>
            ) : (
                <View style={styles.walletSection}>
                    <View style={styles.infoCard}>
                        <Text style={styles.infoLabel}>Address</Text>
                        <Text style={styles.infoValue}>{address.slice(0, 6)}...{address.slice(-4)}</Text>
                    </View>

                    <View style={styles.infoCard}>
                        <Text style={styles.infoLabel}>Balance</Text>
                        <Text style={styles.infoValue}>{parseFloat(balance).toFixed(4)} CELO</Text>
                    </View>

                    <View style={styles.statsCard}>
                        <Text style={styles.statsTitle}>Your Stats</Text>
                        <View style={styles.statsRow}>
                            <View style={styles.statItem}>
                                <Text style={styles.statValue}>{stats.wins}</Text>
                                <Text style={styles.statLabel}>Wins</Text>
                            </View>
                            <View style={styles.statItem}>
                                <Text style={styles.statValue}>{stats.losses}</Text>
                                <Text style={styles.statLabel}>Losses</Text>
                            </View>
                            <View style={styles.statItem}>
                                <Text style={styles.statValue}>
                                    {parseInt(stats.wins) + parseInt(stats.losses) > 0
                                        ? ((parseInt(stats.wins) / (parseInt(stats.wins) + parseInt(stats.losses))) * 100).toFixed(0)
                                        : '0'}%
                                </Text>
                                <Text style={styles.statLabel}>Win Rate</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.matchSection}>
                        <Text style={styles.label}>Stake Amount (CELO)</Text>
                        <TextInput
                            style={styles.input}
                            value={stakeAmount}
                            onChangeText={setStakeAmount}
                            placeholder="0.01"
                            placeholderTextColor="#666"
                            keyboardType="decimal-pad"
                        />

                        <TouchableOpacity
                            style={styles.primaryButton}
                            onPress={handleStartMatch}
                        >
                            <Text style={styles.primaryButtonText}>🎮 Find Match</Text>
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.rulesText}>
                        • Lower score wins{'\n'}
                        • 1% platform fee{'\n'}
                        • 3 minigames: Reaction, Pattern, Stroop
                    </Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        padding: 20,
    },
    title: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#FFD700',
        textAlign: 'center',
        marginTop: 40,
    },
    subtitle: {
        fontSize: 16,
        color: '#888',
        textAlign: 'center',
        marginBottom: 40,
    },
    connectSection: {
        marginTop: 20,
    },
    walletSection: {
        marginTop: 20,
    },
    label: {
        fontSize: 14,
        color: '#AAA',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#111',
        borderWidth: 1,
        borderColor: '#333',
        borderRadius: 8,
        padding: 12,
        color: '#FFF',
        fontSize: 16,
        marginBottom: 16,
    },
    button: {
        backgroundColor: '#FFD700',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
    },
    buttonText: {
        color: '#000',
        fontSize: 18,
        fontWeight: 'bold',
    },
    hint: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
        marginTop: 12,
    },
    infoCard: {
        backgroundColor: '#111',
        padding: 16,
        borderRadius: 8,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#333',
    },
    infoLabel: {
        fontSize: 12,
        color: '#888',
        marginBottom: 4,
    },
    infoValue: {
        fontSize: 18,
        color: '#FFF',
        fontWeight: '600',
    },
    statsCard: {
        backgroundColor: '#111',
        padding: 20,
        borderRadius: 8,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: '#333',
    },
    statsTitle: {
        fontSize: 16,
        color: '#FFD700',
        fontWeight: 'bold',
        marginBottom: 16,
        textAlign: 'center',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    statItem: {
        alignItems: 'center',
    },
    statValue: {
        fontSize: 24,
        color: '#FFF',
        fontWeight: 'bold',
    },
    statLabel: {
        fontSize: 12,
        color: '#888',
        marginTop: 4,
    },
    matchSection: {
        marginTop: 20,
    },
    primaryButton: {
        backgroundColor: '#00D4AA',
        padding: 20,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 8,
    },
    primaryButtonText: {
        color: '#000',
        fontSize: 20,
        fontWeight: 'bold',
    },
    rulesText: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
        marginTop: 24,
        lineHeight: 20,
    },
});
