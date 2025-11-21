import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import Constants from 'expo-constants';

// Import ABI (you'll need to copy this from contracts/abis/MicroArena.json after deployment)
const MICRO_ARENA_ABI = [
    "function createMatch(uint256 _stakeAmount) external payable returns (uint256)",
    "function joinMatch(uint256 _matchId) external payable",
    "function commitScore(uint256 _matchId, bytes32 _commitHash) external",
    "function revealScore(uint256 _matchId, uint256 _score, bytes32 _salt) external",
    "function getMatch(uint256 _matchId) external view returns (tuple(uint256 matchId, address player1, address player2, uint256 stakeAmount, uint8 status, uint256 seed, bytes32 player1CommitHash, bytes32 player2CommitHash, uint256 player1Score, uint256 player2Score, bool player1Revealed, bool player2Revealed, address winner, uint256 createdAt, uint256 joinedAt, uint256 commitDeadline, uint256 revealDeadline))",
    "function getPlayerStats(address _player) external view returns (uint256 wins, uint256 losses)",
    "function cancelMatchNoJoin(uint256 _matchId) external",
    "function claimRefundNoCommit(uint256 _matchId) external",
    "function claimWinNoReveal(uint256 _matchId) external",
    "event MatchCreated(uint256 indexed matchId, address indexed player1, uint256 stakeAmount, uint256 seed)",
    "event MatchJoined(uint256 indexed matchId, address indexed player2, uint256 commitDeadline)",
    "event ScoreCommitted(uint256 indexed matchId, address indexed player, bytes32 commitHash)",
    "event ScoreRevealed(uint256 indexed matchId, address indexed player, uint256 score)",
    "event MatchResolved(uint256 indexed matchId, address indexed winner, uint256 player1Score, uint256 player2Score, uint256 winnerPayout)"
];

const CONTRACT_ADDRESS = Constants.expoConfig?.extra?.contractAddress || '';
const RPC_URL = Constants.expoConfig?.extra?.alfajoresRpcUrl || 'https://alfajores-forno.celo-testnet.org';

export function useCeloContract() {
    const [provider, setProvider] = useState<ethers.JsonRpcProvider | null>(null);
    const [signer, setSigner] = useState<ethers.Wallet | null>(null);
    const [contract, setContract] = useState<ethers.Contract | null>(null);
    const [address, setAddress] = useState<string>('');
    const [balance, setBalance] = useState<string>('0');
    const [loading, setLoading] = useState(false);

    // Initialize provider
    useEffect(() => {
        const initProvider = async () => {
            const jsonRpcProvider = new ethers.JsonRpcProvider(RPC_URL);
            setProvider(jsonRpcProvider);
        };
        initProvider();
    }, []);

    // Connect wallet (in production, use WalletConnect or similar)
    const connectWallet = useCallback(async (privateKey: string) => {
        if (!provider) return;

        try {
            setLoading(true);
            const walletSigner = new ethers.Wallet(privateKey, provider);
            const walletAddress = await walletSigner.getAddress();
            const walletBalance = await provider.getBalance(walletAddress);

            setSigner(walletSigner);
            setAddress(walletAddress);
            setBalance(ethers.formatEther(walletBalance));

            // Initialize contract
            const microArenaContract = new ethers.Contract(
                CONTRACT_ADDRESS,
                MICRO_ARENA_ABI,
                walletSigner
            );
            setContract(microArenaContract);

            setLoading(false);
            return walletAddress;
        } catch (error) {
            console.error('Connect wallet error:', error);
            setLoading(false);
            throw error;
        }
    }, [provider]);

    // Create match
    const createMatch = useCallback(async (stakeAmount: string) => {
        if (!contract || !signer) throw new Error('Contract not initialized');

        try {
            setLoading(true);
            const stakeWei = ethers.parseEther(stakeAmount);

            const tx = await contract.createMatch(stakeWei, { value: stakeWei });
            const receipt = await tx.wait();

            // Parse MatchCreated event
            const event = receipt.logs.find((log: any) => {
                try {
                    const parsed = contract.interface.parseLog(log);
                    return parsed?.name === 'MatchCreated';
                } catch {
                    return false;
                }
            });

            if (event) {
                const parsed = contract.interface.parseLog(event);
                setLoading(false);
                return {
                    matchId: parsed?.args.matchId.toString(),
                    seed: parsed?.args.seed.toString(),
                    txHash: receipt.hash
                };
            }

            setLoading(false);
            throw new Error('MatchCreated event not found');
        } catch (error) {
            console.error('Create match error:', error);
            setLoading(false);
            throw error;
        }
    }, [contract, signer]);

    // Join match
    const joinMatch = useCallback(async (matchId: string, stakeAmount: string) => {
        if (!contract || !signer) throw new Error('Contract not initialized');

        try {
            setLoading(true);
            const stakeWei = ethers.parseEther(stakeAmount);

            const tx = await contract.joinMatch(matchId, { value: stakeWei });
            const receipt = await tx.wait();

            setLoading(false);
            return { txHash: receipt.hash };
        } catch (error) {
            console.error('Join match error:', error);
            setLoading(false);
            throw error;
        }
    }, [contract, signer]);

    // Commit score
    const commitScore = useCallback(async (matchId: string, commitHash: string) => {
        if (!contract || !signer) throw new Error('Contract not initialized');

        try {
            setLoading(true);
            const tx = await contract.commitScore(matchId, commitHash);
            const receipt = await tx.wait();

            setLoading(false);
            return { txHash: receipt.hash };
        } catch (error) {
            console.error('Commit score error:', error);
            setLoading(false);
            throw error;
        }
    }, [contract, signer]);

    // Reveal score
    const revealScore = useCallback(async (matchId: string, score: number, salt: string) => {
        if (!contract || !signer) throw new Error('Contract not initialized');

        try {
            setLoading(true);
            const tx = await contract.revealScore(matchId, score, salt);
            const receipt = await tx.wait();

            setLoading(false);
            return { txHash: receipt.hash };
        } catch (error) {
            console.error('Reveal score error:', error);
            setLoading(false);
            throw error;
        }
    }, [contract, signer]);

    // Get match details
    const getMatch = useCallback(async (matchId: string) => {
        if (!contract) throw new Error('Contract not initialized');

        try {
            const matchData = await contract.getMatch(matchId);
            return {
                matchId: matchData.matchId.toString(),
                player1: matchData.player1,
                player2: matchData.player2,
                stakeAmount: ethers.formatEther(matchData.stakeAmount),
                status: matchData.status,
                seed: matchData.seed.toString(),
                player1Score: matchData.player1Score.toString(),
                player2Score: matchData.player2Score.toString(),
                winner: matchData.winner
            };
        } catch (error) {
            console.error('Get match error:', error);
            throw error;
        }
    }, [contract]);

    // Get player stats
    const getPlayerStats = useCallback(async (playerAddress: string) => {
        if (!contract) throw new Error('Contract not initialized');

        try {
            const stats = await contract.getPlayerStats(playerAddress);
            return {
                wins: stats.wins.toString(),
                losses: stats.losses.toString()
            };
        } catch (error) {
            console.error('Get player stats error:', error);
            throw error;
        }
    }, [contract]);

    // Refresh balance
    const refreshBalance = useCallback(async () => {
        if (!provider || !address) return;

        try {
            const newBalance = await provider.getBalance(address);
            setBalance(ethers.formatEther(newBalance));
        } catch (error) {
            console.error('Refresh balance error:', error);
        }
    }, [provider, address]);

    return {
        provider,
        signer,
        contract,
        address,
        balance,
        loading,
        connectWallet,
        createMatch,
        joinMatch,
        commitScore,
        revealScore,
        getMatch,
        getPlayerStats,
        refreshBalance
    };
}
