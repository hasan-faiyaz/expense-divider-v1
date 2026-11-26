'use client'

import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ExpenseFeed } from '@/components/expense-feed'
import { ExpenseForm } from '@/components/expense-form'
import { ReceiptSheet, SavedReceiptsSheet } from '@/components/receipt-sheet'
import { Settlements } from '@/components/settlements'
import { Sheet } from '@/components/sheet'
import { useToast } from '@/components/toast'
import { TripHeader } from '@/components/trip-header'
import { Button } from '@/components/ui/button'
import { formatINR } from '@/lib/format'
import { buildReceipt, type Receipt } from '@/lib/receipt'
import { useReceipts } from '@/lib/receipts-store'
import { createEmptyTrip, createSampleTrip } from '@/lib/sample'
import { computeBalances, simplifyDebts } from '@/lib/settle'
import { useTrip } from '@/lib/store'
import type { Expense, Transfer } from '@/lib/types'

const newId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

export function TripWorkspace() {
  const { trip, update, replace } = useTrip()
  const notify = useToast()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [confirmNew, setConfirmNew] = useState(false)
  const {
    receipts,
    add: addReceipt,
    remove: removeReceipt,
  } = useReceipts()
  const [viewing, setViewing] = useState<Receipt | null>(null)
  const [savedOpen, setSavedOpen] = useState(false)

  const transfers = useMemo(
    () => (trip ? simplifyDebts(computeBalances(trip)) : []),
    [trip],
  )

  if (!trip) return <WorkspaceSkeleton />

  const leftToSettle = transfers.reduce((sum, t) => sum + t.amount, 0)
  const lastPayer = [...trip.expenses].sort(
    (a, b) => b.createdAt - a.createdAt,
  )[0]?.paidBy

  function openForm(expense: Expense | null) {
    setEditing(expense)
    setFormOpen(true)
  }

  function saveExpense(
    data: Omit<Expense, 'id' | 'createdAt'>,
    existing: Expense | null,
  ) {
    update((t) => ({
      ...t,
      expenses: existing
        ? t.expenses.map((e) => (e.id === existing.id ? { ...e, ...data } : e))
        : [...t.expenses, { ...data, id: newId(), createdAt: Date.now() }],
    }))
    setFormOpen(false)
    notify(existing ? 'Expense updated' : `Added ${formatINR(data.amount)}`)
  }

  function deleteExpense(expense: Expense) {
    update((t) => ({
      ...t,
      expenses: t.expenses.filter((e) => e.id !== expense.id),
    }))
    notify('Expense deleted', {
      label: 'Undo',
      onClick: () =>
        update((t) => ({ ...t, expenses: [...t.expenses, expense] })),
    })
  }

  function settle(transfer: Transfer) {
    update((t) => ({
      ...t,
      settlements: [
        ...t.settlements,
        {
          id: newId(),
          ...transfer,
          note: 'Marked settled',
          createdAt: Date.now(),
        },
      ],
    }))
    notify('Marked as settled')
  }

  function undoSettlement(id: string) {
    update((t) => ({
      ...t,
      settlements: t.settlements.filter((s) => s.id !== id),
    }))
    notify('Settlement undone')
  }

  function saveReceipt() {
    const receipt = buildReceipt(trip!, newId())
    addReceipt(receipt)
    setViewing(receipt)
    notify('Receipt saved')
  }

  function openSavedReceipt(receipt: Receipt) {
    setSavedOpen(false)
    setViewing(receipt)
  }

  function deleteReceipt(receipt: Receipt) {
    removeReceipt(receipt.id)
    notify('Receipt deleted', {
      label: 'Undo',
      onClick: () => addReceipt(receipt),
    })
  }

  function addMember(name: string) {
    if (trip!.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
      return false
    }
    update((t) => ({
      ...t,
      members: [...t.members, { id: newId(), name }],
    }))
    return true
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 pt-8 pb-32 sm:px-6 sm:pt-12 sm:pb-20">
      <TripHeader
        trip={trip}
        leftToSettle={leftToSettle}
        savedCount={receipts.length}
        onSaveReceipt={saveReceipt}
        onOpenSaved={() => setSavedOpen(true)}
        onRename={(name) => update((t) => ({ ...t, name }))}
        onAddMember={addMember}
        onRemoveMember={(id) =>
          update((t) => ({
            ...t,
            members: t.members.filter((m) => m.id !== id),
          }))
        }
        onNewTrip={() => setConfirmNew(true)}
        onLoadSample={() => replace(createSampleTrip())}
      />

      <Settlements
        trip={trip}
        transfers={transfers}
        onSettle={settle}
        onUndo={undoSettlement}
      />

      <ExpenseFeed
        trip={trip}
        onAdd={() => openForm(null)}
        onEdit={openForm}
        onDelete={deleteExpense}
      />

      <p className="text-center text-xs text-muted-foreground">
        Saved on this device only. No account, no server.
      </p>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 px-4 py-3 backdrop-blur sm:hidden">
        <Button
          className="h-12 w-full text-base"
          onClick={() => openForm(null)}
          disabled={trip.members.length === 0}
        >
          <Plus /> Add expense
        </Button>
      </div>

      <Sheet
        open={formOpen}
        title={editing ? 'Edit expense' : 'Add expense'}
        onClose={() => setFormOpen(false)}
      >
        <ExpenseForm
          trip={trip}
          expense={editing}
          defaultPayer={lastPayer}
          onSave={saveExpense}
        />
      </Sheet>

      <ReceiptSheet receipt={viewing} onClose={() => setViewing(null)} />

      <SavedReceiptsSheet
        open={savedOpen}
        receipts={receipts}
        onClose={() => setSavedOpen(false)}
        onOpen={openSavedReceipt}
        onDelete={deleteReceipt}
      />

      <Sheet
        open={confirmNew}
        title="Start a new trip?"
        onClose={() => setConfirmNew(false)}
      >
        <div className="flex flex-col gap-5 px-5 py-5">
          <p className="text-sm text-muted-foreground">
            This clears &quot;{trip.name || 'this trip'}&quot; from this device,
            including its expenses and settlements. Copy the summary first if
            you want to keep a record.
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="h-11 flex-1"
              onClick={() => setConfirmNew(false)}
            >
              Keep this trip
            </Button>
            <Button
              className="h-11 flex-1"
              onClick={() => {
                replace(createEmptyTrip())
                setConfirmNew(false)
                notify('Fresh trip ready. Add your friends.')
              }}
            >
              Start new trip
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  )
}

function WorkspaceSkeleton() {
  return (
    <div
      className="mx-auto flex w-full max-w-3xl animate-pulse flex-col gap-8 px-4 pt-12 sm:px-6"
      aria-busy="true"
      aria-label="Loading trip"
    >
      <div className="h-10 w-2/3 rounded-lg bg-muted" />
      <div className="h-20 rounded-xl bg-muted" />
      <div className="h-40 rounded-xl bg-muted" />
    </div>
  )
}
