import type { Expense, Split, Transfer, Trip } from './types'

// All math runs in integer paise so splits never drift by fractions of a rupee.
export const toPaise = (rupees: number) => Math.round(rupees * 100)
export const toRupees = (paise: number) => paise / 100

export function shareInPaise(
  amount: number,
  split: Split,
): Record<string, number> {
  const total = toPaise(amount)
  const result: Record<string, number> = {}

  if (split.type === 'exact') {
    for (const [id, value] of Object.entries(split.shares)) {
      if (value > 0) result[id] = toPaise(value)
    }
    return result
  }

  const count = split.participants.length
  if (count === 0) return result
  const base = Math.floor(total / count)
  const remainder = total - base * count
  split.participants.forEach((id, index) => {
    result[id] = base + (index < remainder ? 1 : 0)
  })
  return result
}

export function computeBalances(trip: Trip): Record<string, number> {
  const balances: Record<string, number> = {}
  for (const member of trip.members) balances[member.id] = 0

  for (const expense of trip.expenses) {
    balances[expense.paidBy] =
      (balances[expense.paidBy] ?? 0) + toPaise(expense.amount)
    const shares = shareInPaise(expense.amount, expense.split)
    for (const [id, paise] of Object.entries(shares)) {
      balances[id] = (balances[id] ?? 0) - paise
    }
  }

  for (const settlement of trip.settlements) {
    const paise = toPaise(settlement.amount)
    balances[settlement.from] = (balances[settlement.from] ?? 0) + paise
    balances[settlement.to] = (balances[settlement.to] ?? 0) - paise
  }

  return balances
}

// Greedy debt simplification: repeatedly match the biggest debtor with the
// biggest creditor. Produces at most (people - 1) payments.
export function simplifyDebts(balances: Record<string, number>): Transfer[] {
  const creditors = Object.entries(balances)
    .filter(([, value]) => value > 0)
    .map(([id, value]) => ({ id, value }))
    .sort((a, b) => b.value - a.value)
  const debtors = Object.entries(balances)
    .filter(([, value]) => value < 0)
    .map(([id, value]) => ({ id, value: -value }))
    .sort((a, b) => b.value - a.value)

  const transfers: Transfer[] = []
  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort((a, b) => b.value - a.value)
    debtors.sort((a, b) => b.value - a.value)
    const creditor = creditors[0]
    const debtor = debtors[0]
    const amount = Math.min(creditor.value, debtor.value)
    transfers.push({
      from: debtor.id,
      to: creditor.id,
      amount: toRupees(amount),
    })
    creditor.value -= amount
    debtor.value -= amount
    if (creditor.value === 0) creditors.shift()
    if (debtor.value === 0) debtors.shift()
  }
  return transfers
}

export function tripTotal(trip: Trip) {
  return trip.expenses.reduce((sum, e) => sum + toPaise(e.amount), 0) / 100
}

export function exactSharesTotal(shares: Record<string, number>) {
  return (
    Object.values(shares).reduce((sum, v) => sum + toPaise(v || 0), 0) / 100
  )
}

export function isInvolved(trip: Trip, memberId: string) {
  return (
    trip.expenses.some(
      (e: Expense) =>
        e.paidBy === memberId ||
        (e.split.type === 'equal'
          ? e.split.participants.includes(memberId)
          : (e.split.shares[memberId] ?? 0) > 0),
    ) || trip.settlements.some((s) => s.from === memberId || s.to === memberId)
  )
}
