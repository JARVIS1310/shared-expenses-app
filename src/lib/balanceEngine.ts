import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function calculateBalances(groupId: string) {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: { include: { user: true } },
      expenses: {
        include: { splits: true, payer: true }
      }
    }
  });

  if (!group) throw new Error('Group not found');

  // Map to hold balances: user ID -> balance (Positive = owes money, Negative = gets money back)
  // Aisha wants "one number per person"
  const balances: Record<string, { user: any, balance: number, details: any[] }> = {};

  group.members.forEach(member => {
    balances[member.userId] = { user: member.user, balance: 0, details: [] };
  });

  for (const expense of group.expenses) {
    // Determine active members for the expense date (Anomaly 5 & 10)
    const activeMembers = group.members.filter(member => {
      const isAfterJoin = expense.date >= member.joinedAt;
      const isBeforeLeave = !member.leftAt || expense.date <= member.leftAt;
      return isAfterJoin && isBeforeLeave;
    });

    const activeMemberIds = activeMembers.map(m => m.userId);

    // If EQUAL, we divide the amount only among active members
    if (expense.type === 'EXPENSE') {
      const payerId = expense.payerId;
      const amountINR = expense.totalAmount * expense.exchangeRateToBase;

      // Credit the payer
      if (balances[payerId]) {
        balances[payerId].balance -= amountINR; 
        balances[payerId].details.push({ 
            desc: expense.description, 
            type: 'PAID', 
            amount: amountINR 
        });
      }

      // Handle Splits
      if (expense.splits.length === 0) {
          // Default to EQUAL among active members
          const splitAmount = amountINR / activeMembers.length;
          for (const memberId of activeMemberIds) {
             balances[memberId].balance += splitAmount;
             balances[memberId].details.push({
                 desc: expense.description,
                 type: 'OWE',
                 amount: splitAmount
             });
          }
      } else {
          for (const split of expense.splits) {
             balances[split.userId].balance += split.amountOwed;
             balances[split.userId].details.push({
                 desc: expense.description,
                 type: 'OWE',
                 amount: split.amountOwed
             });
          }
      }
    } else if (expense.type === 'SETTLEMENT') {
        // Handle settlements
        const payerId = expense.payerId;
        const amountINR = expense.totalAmount * expense.exchangeRateToBase;
        
        // Payer's balance goes down
        if (balances[payerId]) {
            balances[payerId].balance -= amountINR;
            balances[payerId].details.push({
                 desc: expense.description,
                 type: 'SETTLEMENT_PAID',
                 amount: amountINR
             });
        }
        
        // The receiver's balance goes up
        const receiverSplit = expense.splits[0];
        if (receiverSplit && balances[receiverSplit.userId]) {
            balances[receiverSplit.userId].balance += amountINR;
            balances[receiverSplit.userId].details.push({
                 desc: expense.description,
                 type: 'SETTLEMENT_RECEIVED',
                 amount: amountINR
             });
        }
    }
  }

  // Round balances to 2 decimals
  for (const userId in balances) {
      balances[userId].balance = Math.round(balances[userId].balance * 100) / 100;
  }

  return balances;
}
