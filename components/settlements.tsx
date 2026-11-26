'use client'

import { Check, ChevronDown, Copy, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/toast'
import { copyText } from '@/lib/clipboard'
import {
  formatDay,
  formatINR,
  formatTime,
  memberName,
  reminderMessage,
} from '@/lib/format'
import type { Transfer, Trip } from '@/lib/types'

type SettlementsProps = {
  trip: Trip
  transfers: Transfer[]
  onSettle: (transfer: Transfer) => void
  onUndo: (settlementId: string) => void
}

export function Settlements({
  trip,
  transfers,
  onSettle,
  onUndo,
}: SettlementsProps) {
  const notify = useToast()
  const hasExpenses = trip.expenses.length > 0
  const allSettled = hasExpenses && transfers.length === 0
  const history = [...trip.settlements].sort((a, b) => b.createdAt - a.createdAt)

  async function copyReminder(transfer: Transfer) {
    const ok = await copyText(
      reminderMessage(trip, transfer.from, transfer.to, transfer.amount),
    )
    notify(
      ok
        ? `Reminder for ${memberName(trip, transfer.from)} copied`
        : 'Could not copy',
    )
  }

  return (
    <section aria-labelledby="owe-heading" className="flex flex-col gap-4">
      <div>
        <h2
          id="owe-heading"
          className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          Who owes whom right now
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {transfers.length > 0
            ? `The fewest payments to square everyone up: ${transfers.length}.`
            : 'Payments will appear here as soon as expenses are logged.'}
        </p>
      </div>

      {!hasExpenses && (
        <div className="rounded-xl border border-dashed bg-card/60 px-5 py-8 text-center text-sm text-muted-foreground">
          Nothing to settle yet. Add the first expense below.
        </div>
      )}

      {allSettled && (
        <div className="flex items-center gap-3 rounded-xl border border-accent-border bg-accent px-5 py-5 text-accent-foreground">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-5" />
          </span>
          <div>
            <p className="font-medium">All settled up</p>
            <p className="text-sm opacity-80">
              Nobody owes anyone anything. Great trip.
            </p>
          </div>
        </div>
      )}

      {transfers.length > 0 && (
        <ul className="flex flex-col gap-3">
          {transfers.map((transfer) => (
            <li
              key={`${transfer.from}-${transfer.to}`}
              className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <div className="flex min-w-0 items-baseline justify-between gap-3 sm:flex-col sm:items-start sm:gap-1">
                <p className="text-base leading-snug sm:text-lg">
                  <strong className="font-semibold">
                    {memberName(trip, transfer.from)}
                  </strong>{' '}
                  <span className="text-muted-foreground">pays</span>{' '}
                  <strong className="font-semibold">
                    {memberName(trip, transfer.to)}
                  </strong>
                </p>
                <p className="tabular font-heading text-2xl font-semibold text-owe sm:text-3xl">
                  {formatINR(transfer.amount)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  className="h-11 flex-1 px-5 text-sm sm:h-10 sm:flex-none"
                  onClick={() => onSettle(transfer)}
                >
                  <Check /> Mark settled
                </Button>
                <Button
                  variant="outline"
                  className="size-11 sm:size-10"
                  onClick={() => copyReminder(transfer)}
                  aria-label={`Copy reminder message for ${memberName(trip, transfer.from)}`}
                  title="Copy WhatsApp reminder"
                >
                  <Copy />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {history.length > 0 && (
        <details className="group rounded-xl border bg-card">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium select-none [&::-webkit-details-marker]:hidden">
            <span>
              Settlement history{' '}
              <span className="font-normal text-muted-foreground">
                ({history.length})
              </span>
            </span>
            <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <ul className="divide-y border-t">
            {history.map((settlement) => (
              <li
                key={settlement.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p>
                    <span className="font-medium">
                      {memberName(trip, settlement.from)}
                    </span>{' '}
                    paid{' '}
                    <span className="font-medium">
                      {memberName(trip, settlement.to)}
                    </span>{' '}
                    <span className="tabular text-positive">
                      {formatINR(settlement.amount)}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {settlement.note} · {formatDay(settlement.createdAt)},{' '}
                    {formatTime(settlement.createdAt)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 shrink-0 text-muted-foreground"
                  onClick={() => onUndo(settlement.id)}
                >
                  <Undo2 /> Undo
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
