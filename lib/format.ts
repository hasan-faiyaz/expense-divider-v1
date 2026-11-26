import { computeBalances, simplifyDebts, tripTotal } from './settle'
import type { Trip } from './types'

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export const formatINR = (amount: number) => `₹${inr.format(amount)}`

export const memberName = (trip: Trip, id: string) =>
  trip.members.find((m) => m.id === id)?.name ?? 'Someone'

export function formatDay(timestamp: number) {
  const date = new Date(timestamp)
  const today = new Date()
  const startOf = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diffDays = Math.round((startOf(today) - startOf(date)) / 86_400_000)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function formatTime(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function reminderMessage(
  trip: Trip,
  fromId: string,
  toId: string,
  amount: number,
) {
  return `Hey ${memberName(trip, fromId)}, quick trip settle-up: you owe ${memberName(trip, toId)} ${formatINR(amount)} for ${trip.name}. Thanks!`
}

export function buildSummary(trip: Trip) {
  const total = tripTotal(trip)
  const count = trip.members.length
  const transfers = simplifyDebts(computeBalances(trip))
  const lines: string[] = []

  lines.push(`*${trip.name}*`)
  lines.push(
    `Total ${formatINR(total)} | ${count} ${count === 1 ? 'person' : 'people'}${count > 0 ? ` | ${formatINR(Math.round((total / count) * 100) / 100)} each` : ''}`,
  )
  lines.push('')
  lines.push('*Expenses*')
  if (trip.expenses.length === 0) lines.push('No expenses yet')
  for (const e of [...trip.expenses].sort((a, b) => a.createdAt - b.createdAt)) {
    lines.push(
      `- ${e.title}: ${formatINR(e.amount)} (${memberName(trip, e.paidBy)}, ${e.mode})`,
    )
  }
  lines.push('')
  lines.push('*Settle up*')
  if (transfers.length === 0) {
    lines.push('All settled. Nobody owes anything.')
  } else {
    for (const t of transfers) {
      lines.push(
        `- ${memberName(trip, t.from)} pays ${memberName(trip, t.to)} ${formatINR(t.amount)}`,
      )
    }
  }
  if (trip.settlements.length > 0) {
    lines.push('')
    lines.push('*Already settled*')
    for (const s of trip.settlements) {
      lines.push(
        `- ${memberName(trip, s.from)} paid ${memberName(trip, s.to)} ${formatINR(s.amount)}`,
      )
    }
  }
  return lines.join('\n')
}
