const { ethers } = require('ethers');
const MatchManagerABI = require('../abis/MatchManager.json');

// Initialize provider and wallet
const provider = new ethers.JsonRpcProvider(process.env.CELO_RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

// Initialize contract
const matchManager = new ethers.Contract(
  process.env.MATCH_MANAGER_ADDRESS,
  MatchManagerABI,
  wallet
);

/**
 * Resolve match on-chain
 */
async function resolveMatchOnChain(matchId, p1Score, p2Score, questionHash) {
  try {
    console.log(`Resolving match ${matchId} on-chain...`);
    const tx = await matchManager.resolveMatch(
      matchId,
      p1Score,
      p2Score,
      questionHash
    );
    
    console.log(`Transaction sent: ${tx.hash}`);
    const receipt = await tx.wait();
    console.log(`Match ${matchId} resolved in block ${receipt.blockNumber}`);
    
    return receipt.hash;
  } catch (error) {
    console.error('Error resolving match on-chain:', error);
    throw error;
  }
}

module.exports = {
  matchManager,
  resolveMatchOnChain,
  provider
};
