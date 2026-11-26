import { formatINR, memberName } from './format'
import { computeBalances, simplifyDebts, tripTotal } from './settle'
import type { PaymentMode, Trip } from './types'

export type Receipt = {
  id: string
  tripName: string
  createdAt: number
  members: string[]
  expenses: {
    title: string
    paidBy: string
    mode: PaymentMode
    amount: number
  }[]
  total: number
  perPerson: number
  transfers: { from: string; to: string; amount: number }[]
  settled: { from: string; to: string; amount: number }[]
}

export function buildReceipt(trip: Trip, id: string, now = Date.now()): Receipt {
  const total = tripTotal(trip)
  const count = trip.members.length

  return {
    id,
    tripName: trip.name.trim() || 'Untitled trip',
    createdAt: now,
    members: trip.members.map((m) => m.name),
    expenses: [...trip.expenses]
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((e) => ({
        title: e.title,
        paidBy: memberName(trip, e.paidBy),
        mode: e.mode,
        amount: e.amount,
      })),
    total,
    perPerson: count > 0 ? Math.round((total / count) * 100) / 100 : 0,
    transfers: simplifyDebts(computeBalances(trip)).map((t) => ({
      from: memberName(trip, t.from),
      to: memberName(trip, t.to),
      amount: t.amount,
    })),
    settled: trip.settlements.map((s) => ({
      from: memberName(trip, s.from),
      to: memberName(trip, s.to),
      amount: s.amount,
    })),
  }
}

export function formatReceiptDate(timestamp: number) {
  return new Date(timestamp).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function receiptToText(receipt: Receipt) {
  const rule = '-'.repeat(36)
  const lines: string[] = []

  lines.push('SETTLE UP - TRIP RECEIPT')
  lines.push(rule)
  lines.push(receipt.tripName)
  lines.push(`Generated: ${formatReceiptDate(receipt.createdAt)}`)
  lines.push(`Members: ${receipt.members.join(', ') || 'None'}`)
  lines.push(rule)
  lines.push('EXPENSES')
  if (receipt.expenses.length === 0) lines.push('No expenses')
  receipt.expenses.forEach((e, index) => {
    lines.push(`${index + 1}. ${e.title} - ${formatINR(e.amount)}`)
    lines.push(`   Paid by ${e.paidBy} via ${e.mode}`)
  })
  lines.push(rule)
  lines.push(`Total trip spend: ${formatINR(receipt.total)}`)
  lines.push(`Per-person average: ${formatINR(receipt.perPerson)}`)
  lines.push(rule)
  lines.push('WHO OWES WHOM')
  if (receipt.transfers.length === 0) {
    lines.push('All settled. Nobody owes anything.')
  }
  for (const t of receipt.transfers) {
    lines.push(`${t.from} pays ${t.to} ${formatINR(t.amount)}`)
  }
  if (receipt.settled.length > 0) {
    lines.push(rule)
    lines.push('ALREADY SETTLED')
    for (const s of receipt.settled) {
      lines.push(`${s.from} paid ${s.to} ${formatINR(s.amount)}`)
    }
  }
  return lines.join('\n')
}

export function receiptFileName(receipt: Receipt) {
  const slug = receipt.tripName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const date = new Date(receipt.createdAt).toISOString().slice(0, 10)
  return `${slug || 'trip'}-receipt-${date}.txt`
}
