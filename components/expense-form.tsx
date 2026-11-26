'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatINR } from '@/lib/format'
import { exactSharesTotal, shareInPaise, toPaise } from '@/lib/settle'
import type { Expense, PaymentMode, Trip } from '@/lib/types'

const MODES: PaymentMode[] = ['UPI', 'Cash', 'Card']

type ExpenseFormProps = {
  trip: Trip
  expense: Expense | null
  defaultPayer: string | undefined
  onSave: (expense: Omit<Expense, 'id' | 'createdAt'>, existing: Expense | null) => void
}

export function ExpenseForm({
  trip,
  expense,
  defaultPayer,
  onSave,
}: ExpenseFormProps) {
  const allIds = trip.members.map((m) => m.id)
  const [title, setTitle] = useState(expense?.title ?? '')
  const [amountText, setAmountText] = useState(
    expense ? String(expense.amount) : '',
  )
  const [paidBy, setPaidBy] = useState(
    expense?.paidBy ?? defaultPayer ?? allIds[0] ?? '',
  )
  const [mode, setMode] = useState<PaymentMode>(expense?.mode ?? 'UPI')
  const [splitType, setSplitType] = useState<'equal' | 'exact'>(
    expense?.split.type ?? 'equal',
  )
  const [included, setIncluded] = useState<string[]>(
    expense?.split.type === 'equal' ? expense.split.participants : allIds,
  )
  const [exactText, setExactText] = useState<Record<string, string>>(() => {
    if (expense?.split.type !== 'exact') return {}
    return Object.fromEntries(
      Object.entries(expense.split.shares).map(([id, v]) => [id, String(v)]),
    )
  })

  const amount = Math.round((parseFloat(amountText) || 0) * 100) / 100
  const exactShares = Object.fromEntries(
    allIds.map((id) => [id, parseFloat(exactText[id] ?? '') || 0]),
  )
  const assigned = exactSharesTotal(exactShares)
  const remaining = Math.round((amount - assigned) * 100) / 100

  const equalPreview =
    splitType === 'equal' && amount > 0 && included.length > 0
      ? shareInPaise(amount, { type: 'equal', participants: included })
      : {}

  const valid =
    amount > 0 &&
    paidBy !== '' &&
    (splitType === 'equal'
      ? included.length > 0
      : toPaise(assigned) === toPaise(amount))

  function toggle(id: string) {
    setIncluded((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    )
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!valid) return
    onSave(
      {
        title: title.trim() || 'Expense',
        amount,
        paidBy,
        mode,
        split:
          splitType === 'equal'
            ? {
                type: 'equal',
                participants: allIds.filter((id) => included.includes(id)),
              }
            : {
                type: 'exact',
                shares: Object.fromEntries(
                  Object.entries(exactShares).filter(([, v]) => v > 0),
                ),
              },
      },
      expense,
    )
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-5 overflow-y-auto px-5 py-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_9rem]">
          <Field label="What was it for?" htmlFor="exp-title">
            <input
              id="exp-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Dinner at cafe, cab to station"
              autoComplete="off"
              maxLength={60}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none transition-colors focus:border-ring focus:ring-3 focus:ring-ring/20"
            />
          </Field>
          <Field label="Amount" htmlFor="exp-amount">
            <div className="relative">
              <span className="tabular pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
                ₹
              </span>
              <input
                id="exp-amount"
                value={amountText}
                onChange={(event) =>
                  setAmountText(event.target.value.replace(/[^0-9.]/g, ''))
                }
                inputMode="decimal"
                placeholder="0"
                autoComplete="off"
                className="tabular h-11 w-full rounded-lg border border-input bg-background pr-3 pl-7 text-base outline-none transition-colors focus:border-ring focus:ring-3 focus:ring-ring/20"
              />
            </div>
          </Field>
        </div>

        <Field label="Paid by">
          <div role="radiogroup" aria-label="Paid by" className="flex flex-wrap gap-2">
            {trip.members.map((member) => (
              <Pill
                key={member.id}
                selected={paidBy === member.id}
                onClick={() => setPaidBy(member.id)}
                role="radio"
              >
                {member.name}
              </Pill>
            ))}
          </div>
        </Field>

        <Field label="Payment mode">
          <div role="radiogroup" aria-label="Payment mode" className="flex gap-2">
            {MODES.map((m) => (
              <Pill
                key={m}
                selected={mode === m}
                onClick={() => setMode(m)}
                role="radio"
              >
                {m}
              </Pill>
            ))}
          </div>
        </Field>

        <Field label="Split">
          <div className="mb-3 grid grid-cols-2 rounded-lg bg-muted p-1" role="radiogroup" aria-label="Split type">
            {(['equal', 'exact'] as const).map((type) => (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={splitType === type}
                onClick={() => setSplitType(type)}
                className={`h-9 rounded-md text-sm font-medium transition-colors ${
                  splitType === type
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {type === 'equal' ? 'Equal split' : 'Exact amounts'}
              </button>
            ))}
          </div>

          {splitType === 'equal' ? (
            <div className="flex flex-col gap-2">
              <ul className="flex flex-col gap-1.5">
                {trip.members.map((member) => {
                  const on = included.includes(member.id)
                  return (
                    <li key={member.id}>
                      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border bg-background px-3 transition-colors has-[:checked]:border-primary/40 has-[:checked]:bg-accent">
                        <span className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => toggle(member.id)}
                            className="size-4 accent-primary"
                          />
                          <span className="text-sm font-medium">
                            {member.name}
                          </span>
                        </span>
                        <span className="tabular text-sm text-muted-foreground">
                          {on && equalPreview[member.id] !== undefined
                            ? formatINR(equalPreview[member.id] / 100)
                            : 'Not included'}
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
              <button
                type="button"
                onClick={() =>
                  setIncluded(included.length === allIds.length ? [] : allIds)
                }
                className="self-start text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                {included.length === allIds.length ? 'Clear all' : 'Select everyone'}
              </button>
              {included.length === 0 && (
                <p className="text-xs text-owe">Pick at least one person.</p>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <ul className="flex flex-col gap-1.5">
                {trip.members.map((member) => (
                  <li
                    key={member.id}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-lg border bg-background px-3"
                  >
                    <label
                      htmlFor={`exact-${member.id}`}
                      className="text-sm font-medium"
                    >
                      {member.name}
                    </label>
                    <div className="relative w-28">
                      <span className="tabular pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
                        ₹
                      </span>
                      <input
                        id={`exact-${member.id}`}
                        value={exactText[member.id] ?? ''}
                        onChange={(event) =>
                          setExactText((current) => ({
                            ...current,
                            [member.id]: event.target.value.replace(/[^0-9.]/g, ''),
                          }))
                        }
                        inputMode="decimal"
                        placeholder="0"
                        autoComplete="off"
                        className="tabular h-9 w-full rounded-md border border-input bg-card pr-2 pl-6 text-right text-sm outline-none transition-colors focus:border-ring focus:ring-3 focus:ring-ring/20"
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <p
                className={`tabular text-sm ${
                  amount > 0 && remaining === 0 ? 'text-positive' : 'text-muted-foreground'
                }`}
                aria-live="polite"
              >
                {amount <= 0
                  ? 'Enter the total amount first.'
                  : remaining === 0
                    ? 'Fully assigned'
                    : remaining > 0
                      ? `${formatINR(remaining)} left to assign`
                      : `${formatINR(Math.abs(remaining))} over the total`}
              </p>
            </div>
          )}
        </Field>
      </div>

      <div className="border-t bg-card px-5 py-4">
        <Button type="submit" className="h-11 w-full text-base" disabled={!valid}>
          {expense ? 'Save changes' : 'Add expense'}
          {amount > 0 && ` · ${formatINR(amount)}`}
        </Button>
      </div>
    </form>
  )
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </label>
      ) : (
        <span className="text-sm font-medium">{label}</span>
      )}
      {children}
    </div>
  )
}

function Pill({
  selected,
  onClick,
  role,
  children,
}: {
  selected: boolean
  onClick: () => void
  role: 'radio'
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onClick}
      className={`h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
        selected
          ? 'border-primary bg-primary text-primary-foreground'
          : 'bg-background hover:bg-muted'
      }`}
    >
      {children}
    </button>
  )
}
