import { useState, useCallback } from 'react';
import { ethers } from 'ethers';
import * as Crypto from 'expo-crypto';

export function useCommitReveal() {
    const [salt, setSalt] = useState<string>('');
    const [commitHash, setCommitHash] = useState<string>('');

    /**
     * Generate commit hash from score and random salt
     * @param score - Player's score
     * @returns Object with commitHash and salt
     */
    const generateCommit = useCallback(async (score: number): Promise<{ commitHash: string; salt: string }> => {
        try {
            // Generate random salt (32 bytes)
            const randomBytes = await Crypto.getRandomBytesAsync(32);
            const saltHex = '0x' + Array.from(randomBytes)
                .map(b => b.toString(16).padStart(2, '0'))
                .join('');

            // Create commit hash: keccak256(abi.encodePacked(score, salt))
            const abiCoder = ethers.AbiCoder.defaultAbiCoder();
            const encoded = abiCoder.encode(['uint256', 'bytes32'], [score, saltHex]);
            const hash = ethers.keccak256(encoded);

            setSalt(saltHex);
            setCommitHash(hash);

            return {
                commitHash: hash,
                salt: saltHex
            };
        } catch (error) {
            console.error('Generate commit error:', error);
            throw error;
        }
    }, []);

    /**
     * Verify that a commit hash matches score and salt
     * @param score - Score to verify
     * @param saltToVerify - Salt to verify
     * @param hashToVerify - Hash to verify against
     * @returns True if valid
     */
    const verifyCommit = useCallback((score: number, saltToVerify: string, hashToVerify: string): boolean => {
        try {
            const abiCoder = ethers.AbiCoder.defaultAbiCoder();
            const encoded = abiCoder.encode(['uint256', 'bytes32'], [score, saltToVerify]);
            const computedHash = ethers.keccak256(encoded);

            return computedHash.toLowerCase() === hashToVerify.toLowerCase();
        } catch (error) {
            console.error('Verify commit error:', error);
            return false;
        }
    }, []);

    /**
     * Clear stored commit data
     */
    const clearCommit = useCallback(() => {
        setSalt('');
        setCommitHash('');
    }, []);

    return {
        salt,
        commitHash,
        generateCommit,
        verifyCommit,
        clearCommit
    };
}
