import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const GENESIS_HASH = '0'.repeat(64);

/**
 * Compute deterministic SHA-256 hash for a ledger block.
 */
function computeBlockHash(payload) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex');
}

export const LedgerService = {
  /**
   * Append a new immutable block to the UC ledger inside an active Prisma transaction.
   */
  async recordEntry({ tx, userId, amount, balanceAfter, type, description }) {
    const lastEntry = await tx.ledgerEntry.findFirst({
      orderBy: { id: 'desc' },
      select: { hash: true },
    });

    const previousHash = lastEntry ? lastEntry.hash : GENESIS_HASH;
    const timestamp = new Date().toISOString();

    const hash = computeBlockHash({
      userId,
      amount,
      balanceAfter,
      type,
      description,
      previousHash,
      timestamp,
    });

    return tx.ledgerEntry.create({
      data: {
        userId,
        amount,
        balanceAfter,
        type,
        description,
        previousHash,
        hash,
      },
    });
  },

  /**
   * Get ledger entries for a specific user (newest first).
   */
  async getHistoryByUser(userId) {
    return prisma.ledgerEntry.findMany({
      where: { userId },
      orderBy: { id: 'desc' },
      take: 100,
    });
  },

  /**
   * Verify SHA-256 previousHash chain continuity across all ledger blocks.
   */
  async verifyChainIntegrity() {
    const entries = await prisma.ledgerEntry.findMany({
      orderBy: { id: 'asc' },
      select: { id: true, previousHash: true, hash: true },
    });

    let expectedPrev = GENESIS_HASH;
    for (const entry of entries) {
      if (entry.previousHash !== expectedPrev) {
        return { valid: false, brokenAtId: entry.id, totalBlocks: entries.length };
      }
      expectedPrev = entry.hash;
    }
    return { valid: true, brokenAtId: null, totalBlocks: entries.length };
  },
};
