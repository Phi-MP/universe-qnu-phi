import { PrismaClient } from '@prisma/client';
import { LedgerService } from './ledgerService.js';

const prisma = new PrismaClient();

const USER_PUBLIC_SELECT = {
  id: true,
  username: true,
  email: true,
  fullName: true,
  major: true,
  role: true,
  ucBalance: true,
  createdAt: true,
};

function assertPositiveInt(amount, message) {
  if (!Number.isInteger(amount) || amount <= 0) {
    const err = new Error(message);
    err.statusCode = 400;
    throw err;
  }
}

export const coinService = {
  /**
   * Credit UC to a user's balance and record the corresponding ledger block inside tx.
   */
  async credit({ tx, userId, amount, type, description }) {
    assertPositiveInt(amount, 'Số xu UC cộng thêm phải là số nguyên dương.');

    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        ucBalance: { increment: amount },
      },
      select: USER_PUBLIC_SELECT,
    });

    const ledgerEntry = await LedgerService.recordEntry({
      tx,
      userId,
      amount,
      balanceAfter: updatedUser.ucBalance,
      type,
      description,
    });

    return { user: updatedUser, ledgerEntry };
  },

  /**
   * Debit UC from a user's balance inside tx, ensuring balance never goes negative.
   */
  async debit({ tx, userId, amount, type, description }) {
    assertPositiveInt(amount, 'Số xu UC trừ đi phải là số nguyên dương.');

    const currentUser = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, ucBalance: true },
    });

    if (!currentUser) {
      const err = new Error('Không tìm thấy tài khoản người dùng.');
      err.statusCode = 404;
      throw err;
    }

    if (currentUser.ucBalance < amount) {
      const err = new Error(
        `Số dư xu UC không đủ (hiện có ${currentUser.ucBalance} UC, cần ${amount} UC).`
      );
      err.statusCode = 400;
      throw err;
    }

    const updatedUser = await tx.user.update({
      where: { id: userId },
      data: {
        ucBalance: { decrement: amount },
      },
      select: USER_PUBLIC_SELECT,
    });

    const ledgerEntry = await LedgerService.recordEntry({
      tx,
      userId,
      amount: -amount,
      balanceAfter: updatedUser.ucBalance,
      type,
      description,
    });

    return { user: updatedUser, ledgerEntry };
  },

  async getBalance(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: USER_PUBLIC_SELECT,
    });
    if (!user) {
      const err = new Error('Không tìm thấy tài khoản người dùng.');
      err.statusCode = 404;
      throw err;
    }
    return user;
  },

  async topUp(userId, amount, description) {
    assertPositiveInt(amount, 'Số xu UC nạp phải là số nguyên dương.');
    return prisma.$transaction((tx) =>
      this.credit({
        tx,
        userId,
        amount,
        type: 'TOPUP',
        description: description?.trim() || `Nạp giả lập +${amount} UC vào ví`,
      })
    );
  },

  async withdraw(userId, amount, description) {
    assertPositiveInt(amount, 'Số xu UC rút phải là số nguyên dương.');
    return prisma.$transaction((tx) =>
      this.debit({
        tx,
        userId,
        amount,
        type: 'WITHDRAW',
        description: description?.trim() || `Rút giả lập -${amount} UC khỏi ví`,
      })
    );
  },

  async transfer({ fromUserId, toUsername, amount, description }) {
    assertPositiveInt(amount, 'Số xu UC chuyển phải là số nguyên dương.');
    const cleanTarget = toUsername.trim();

    return prisma.$transaction(async (tx) => {
      const recipient = await tx.user.findUnique({
        where: { username: cleanTarget },
        select: { id: true, username: true, fullName: true },
      });

      if (!recipient) {
        const err = new Error(`Không tìm thấy người nhận "${cleanTarget}".`);
        err.statusCode = 404;
        throw err;
      }

      if (recipient.id === fromUserId) {
        const err = new Error('Không thể chuyển xu UC cho chính mình.');
        err.statusCode = 400;
        throw err;
      }

      const note = description?.trim();
      const outResult = await this.debit({
        tx,
        userId: fromUserId,
        amount,
        type: 'TRANSFER_OUT',
        description: note
          ? `Chuyển tới ${recipient.username}: ${note}`
          : `Chuyển ${amount} UC tới ${recipient.username}`,
      });

      const inResult = await this.credit({
        tx,
        userId: recipient.id,
        amount,
        type: 'TRANSFER_IN',
        description: note
          ? `Nhận từ ${outResult.user.username}: ${note}`
          : `Nhận ${amount} UC từ ${outResult.user.username}`,
      });

      return {
        user: outResult.user,
        senderEntry: outResult.ledgerEntry,
        recipientEntry: inResult.ledgerEntry,
      };
    });
  },
};
