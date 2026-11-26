'use client'

import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDay, formatINR, memberName } from '@/lib/format'
import type { Expense, Trip } from '@/lib/types'

type ExpenseFeedProps = {
  trip: Trip
  onAdd: () => void
  onEdit: (expense: Expense) => void
  onDelete: (expense: Expense) => void
}

function splitLabel(trip: Trip, expense: Expense) {
  if (expense.split.type === 'exact') return 'Exact amounts'
  const { participants } = expense.split
  if (participants.length === trip.members.length) return 'Split equally among everyone'
  if (participants.length === 1) {
    return `Only ${memberName(trip, participants[0])}`
  }
  return `Split among ${participants.map((id) => memberName(trip, id)).join(', ')}`
}

export function ExpenseFeed({
  trip,
  onAdd,
  onEdit,
  onDelete,
}: ExpenseFeedProps) {
  const expenses = [...trip.expenses].sort((a, b) => b.createdAt - a.createdAt)

  return (
    <section aria-labelledby="feed-heading" className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2
            id="feed-heading"
            className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            Expenses
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {expenses.length === 0
              ? 'Nothing logged yet.'
              : `${expenses.length} ${expenses.length === 1 ? 'expense' : 'expenses'}, newest first.`}
          </p>
        </div>
        <Button
          className="hidden h-10 px-4 sm:inline-flex"
          onClick={onAdd}
          disabled={trip.members.length === 0}
        >
          <Plus /> Add expense
        </Button>
      </div>

      {expenses.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card/60 px-5 py-10 text-center text-sm text-muted-foreground">
          {trip.members.length === 0
            ? 'Add your friends above, then log your first expense.'
            : 'Tap "Add expense" to log the first one. It takes about ten seconds.'}
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {expenses.map((expense) => (
            <li
              key={expense.id}
              className="flex items-start gap-3 px-4 py-4 sm:px-5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-pretty">{expense.title}</p>
                  <p className="tabular shrink-0 font-medium">
                    {formatINR(expense.amount)}
                  </p>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  <span>Paid by {memberName(trip, expense.paidBy)}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${
                      expense.mode === 'UPI'
                        ? 'bg-accent text-accent-foreground'
                        : 'bg-muted text-foreground'
                    }`}
                  >
                    {expense.mode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDay(expense.createdAt)}</span>
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {splitLabel(trip, expense)}
                </p>
              </div>
              <div className="flex shrink-0 gap-0.5">
                <button
                  type="button"
                  onClick={() => onEdit(expense)}
                  aria-label={`Edit ${expense.title}`}
                  className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(expense)}
                  aria-label={`Delete ${expense.title}`}
                  className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-owe"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
