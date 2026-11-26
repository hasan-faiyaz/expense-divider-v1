'use client'

import { History, Plus, Receipt, Share2, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/toast'
import { copyText } from '@/lib/clipboard'
import { buildSummary, formatINR } from '@/lib/format'
import { computeBalances, isInvolved, tripTotal } from '@/lib/settle'
import type { Trip } from '@/lib/types'

const actionButton =
  'h-10 w-full justify-center gap-1 px-2 text-xs sm:gap-1.5 sm:px-3 sm:text-sm'

type TripHeaderProps = {
  trip: Trip
  leftToSettle: number
  savedCount: number
  onSaveReceipt: () => void
  onOpenSaved: () => void
  onRename: (name: string) => void
  onAddMember: (name: string) => boolean
  onRemoveMember: (id: string) => void
  onNewTrip: () => void
  onLoadSample: () => void
}

export function TripHeader({
  trip,
  leftToSettle,
  savedCount,
  onSaveReceipt,
  onOpenSaved,
  onRename,
  onAddMember,
  onRemoveMember,
  onNewTrip,
  onLoadSample,
}: TripHeaderProps) {
  const notify = useToast()
  const [draft, setDraft] = useState('')
  const total = tripTotal(trip)
  const perPerson = trip.members.length > 0 ? total / trip.members.length : 0
  const balances = computeBalances(trip)

  async function share() {
    const ok = await copyText(buildSummary(trip))
    notify(ok ? 'Summary copied. Paste it in WhatsApp.' : 'Could not copy')
  }

  function submitMember(event: React.FormEvent) {
    event.preventDefault()
    const name = draft.trim()
    if (!name) return
    if (onAddMember(name)) setDraft('')
    else notify(`${name} is already on this trip`)
  }

  return (
    <header className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-xs font-medium tracking-widest text-muted-foreground uppercase">
            Settle Up
          </p>
          <label htmlFor="trip-name" className="sr-only">
            Trip name
          </label>
          <textarea
            id="trip-name"
            rows={1}
            value={trip.name}
            onChange={(event) => onRename(event.target.value.replace(/\n/g, ' '))}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur()
            }}
            placeholder="Name your trip"
            className="field-sizing-content block w-full resize-none rounded-md border border-transparent bg-transparent px-0 font-heading text-3xl leading-tight font-semibold tracking-tight text-balance outline-none transition-colors hover:border-border focus:border-ring focus:bg-card sm:px-2 sm:-mx-2 sm:text-4xl"
          />
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 sm:w-[21rem]">
          <Button
            variant="outline"
            className={actionButton}
            onClick={share}
            disabled={trip.expenses.length === 0}
          >
            <Share2 className="size-3.5 sm:size-4" /> Share summary
          </Button>
          <Button
            className={actionButton}
            onClick={onNewTrip}
          >
            <Plus className="size-3.5 sm:size-4" /> Start new trip
          </Button>
          <Button
            variant="outline"
            className={actionButton}
            onClick={onSaveReceipt}
            disabled={trip.expenses.length === 0}
          >
            <Receipt className="size-3.5 sm:size-4" /> Save receipt
          </Button>
          <Button
            variant="outline"
            className={actionButton}
            onClick={onOpenSaved}
            aria-label={`Saved receipts, ${savedCount}`}
          >
            <History className="size-3.5 sm:size-4" /> Saved ({savedCount})
          </Button>
        </div>
      </div>

      <dl className="grid grid-cols-3 divide-x rounded-xl border bg-card">
        <Stat label="Total spend" value={formatINR(total)} />
        <Stat label="Per person" value={formatINR(Math.round(perPerson))} />
        <Stat
          label="Left to settle"
          value={formatINR(leftToSettle)}
          accent={leftToSettle === 0 && trip.expenses.length > 0}
        />
      </dl>

      <section aria-label="Members" className="flex flex-col gap-3">
        <ul className="flex flex-wrap gap-2">
          {trip.members.map((member) => {
            const balance = balances[member.id] ?? 0
            const removable = !isInvolved(trip, member.id)
            return (
              <li
                key={member.id}
                className="flex items-center gap-2 rounded-full border bg-card py-1.5 pr-2 pl-3.5 text-sm"
              >
                <span className="font-medium">{member.name}</span>
                {balance !== 0 && (
                  <span
                    className={`tabular text-xs ${balance > 0 ? 'text-positive' : 'text-owe'}`}
                    title={balance > 0 ? 'Gets back' : 'Owes'}
                  >
                    {balance > 0 ? '+' : '-'}
                    {formatINR(Math.abs(balance) / 100)}
                  </span>
                )}
                {removable ? (
                  <button
                    type="button"
                    onClick={() => onRemoveMember(member.id)}
                    aria-label={`Remove ${member.name}`}
                    className="flex size-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : (
                  <span className="w-1" aria-hidden="true" />
                )}
              </li>
            )
          })}
          <li>
            <form onSubmit={submitMember} className="flex items-center gap-1">
              <label htmlFor="add-member" className="sr-only">
                Add a friend
              </label>
              <input
                id="add-member"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={
                  trip.members.length === 0 ? 'Add a friend' : 'Add friend'
                }
                maxLength={24}
                autoComplete="off"
                className="h-[34px] w-32 rounded-full border border-dashed border-input bg-transparent px-3.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:bg-card"
              />
              <button
                type="submit"
                aria-label="Add member"
                disabled={!draft.trim()}
                className="flex size-[34px] items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-30"
              >
                <Plus className="size-4" />
              </button>
            </form>
          </li>
        </ul>
        <p className="text-xs text-muted-foreground">
          {trip.members.length === 0
            ? 'Add the people on this trip to start logging expenses.'
            : 'Teal means gets back, rust means owes. Members with expenses stay on the trip.'}
          {!trip.isSample && (
            <>
              {' '}
              <button
                type="button"
                onClick={onLoadSample}
                className="underline underline-offset-2 hover:text-foreground"
              >
                See the sample trip
              </button>
            </>
          )}
        </p>
      </section>
    </header>
  )
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string
  value: string
  accent?: boolean
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-2.5 py-3 sm:px-5 sm:py-3.5">
      <dt className="text-[0.65rem] leading-tight text-muted-foreground sm:text-xs">{label}</dt>
      <dd
        className={`tabular font-heading text-[0.95rem] font-semibold sm:text-2xl ${accent ? 'text-positive' : ''}`}
      >
        {value}
      </dd>
    </div>
  )
}
