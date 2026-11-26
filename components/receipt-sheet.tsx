'use client'

import { ChevronRight, Copy, Download, Trash2 } from 'lucide-react'
import { Sheet } from '@/components/sheet'
import { useToast } from '@/components/toast'
import { Button } from '@/components/ui/button'
import { copyText } from '@/lib/clipboard'
import { formatINR } from '@/lib/format'
import {
  formatReceiptDate,
  receiptFileName,
  receiptToText,
  type Receipt,
} from '@/lib/receipt'

type ReceiptSheetProps = {
  receipt: Receipt | null
  onClose: () => void
}

export function ReceiptSheet({ receipt, onClose }: ReceiptSheetProps) {
  const notify = useToast()

  async function copy() {
    if (!receipt) return
    const ok = await copyText(receiptToText(receipt))
    notify(ok ? 'Receipt copied' : 'Could not copy')
  }

  function download() {
    if (!receipt) return
    const blob = new Blob([receiptToText(receipt)], {
      type: 'text/plain;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = receiptFileName(receipt)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <Sheet open={receipt !== null} title="Trip receipt" onClose={onClose}>
      {receipt && (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <ReceiptBody receipt={receipt} />
          </div>
          <div className="grid grid-cols-2 gap-2 border-t p-4">
            <Button variant="outline" className="h-11" onClick={copy}>
              <Copy /> Copy
            </Button>
            <Button className="h-11" onClick={download}>
              <Download /> Download
            </Button>
          </div>
        </>
      )}
    </Sheet>
  )
}

function ReceiptBody({ receipt }: { receipt: Receipt }) {
  return (
    <article
      aria-label={`Receipt for ${receipt.tripName}`}
      className="rounded-xl border bg-card p-5 text-sm"
    >
      <header className="flex flex-col gap-1">
        <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
          Settle Up receipt
        </p>
        <h3 className="font-heading text-xl leading-tight font-semibold text-balance">
          {receipt.tripName}
        </h3>
        <p className="text-xs text-muted-foreground">
          {formatReceiptDate(receipt.createdAt)}
        </p>
        <p className="mt-1 text-muted-foreground">
          {receipt.members.join(', ') || 'No members'}
        </p>
      </header>

      <Divider />

      <section aria-label="Expenses" className="flex flex-col gap-3">
        <h4 className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
          Expenses
        </h4>
        {receipt.expenses.length === 0 && (
          <p className="text-muted-foreground">No expenses yet.</p>
        )}
        <ul className="flex flex-col gap-3">
          {receipt.expenses.map((expense, index) => (
            <li key={index} className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="font-medium text-pretty">{expense.title}</p>
                <p className="text-xs text-muted-foreground">
                  Paid by {expense.paidBy} via {expense.mode}
                </p>
              </div>
              <span className="tabular shrink-0 font-medium">
                {formatINR(expense.amount)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <Divider />

      <dl className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted-foreground">Total trip spend</dt>
          <dd className="tabular font-heading text-lg font-semibold">
            {formatINR(receipt.total)}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted-foreground">Per-person average</dt>
          <dd className="tabular font-medium">
            {formatINR(receipt.perPerson)}
          </dd>
        </div>
      </dl>

      <Divider />

      <section aria-label="Who owes whom" className="flex flex-col gap-3">
        <h4 className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
          Who owes whom
        </h4>
        {receipt.transfers.length === 0 ? (
          <p className="text-positive">All settled. Nobody owes anything.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {receipt.transfers.map((t, index) => (
              <li
                key={index}
                className="flex items-center justify-between gap-4"
              >
                <span>
                  <span className="font-medium">{t.from}</span>{' '}
                  <span className="text-muted-foreground">pays</span>{' '}
                  <span className="font-medium">{t.to}</span>
                </span>
                <span className="tabular shrink-0 font-semibold text-owe">
                  {formatINR(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {receipt.settled.length > 0 && (
          <div className="mt-1 flex flex-col gap-1 text-xs text-muted-foreground">
            <p className="font-medium">Already settled</p>
            {receipt.settled.map((s, index) => (
              <p key={index}>
                {s.from} paid {s.to} {formatINR(s.amount)}
              </p>
            ))}
          </div>
        )}
      </section>
    </article>
  )
}

function Divider() {
  return <hr className="my-4 border-t border-dashed border-input" />
}

type SavedReceiptsSheetProps = {
  open: boolean
  receipts: Receipt[]
  onClose: () => void
  onOpen: (receipt: Receipt) => void
  onDelete: (receipt: Receipt) => void
}

export function SavedReceiptsSheet({
  open,
  receipts,
  onClose,
  onOpen,
  onDelete,
}: SavedReceiptsSheetProps) {
  return (
    <Sheet open={open} title="Saved receipts" onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {receipts.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No saved receipts yet. Tap Save receipt to keep a snapshot of the
            trip.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {receipts.map((receipt) => (
              <li
                key={receipt.id}
                className="flex items-center gap-1 rounded-xl border bg-card pr-2"
              >
                <button
                  type="button"
                  onClick={() => onOpen(receipt)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl py-3 pl-4 text-left transition-colors hover:bg-muted/50"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {receipt.tripName}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {formatReceiptDate(receipt.createdAt)} ·{' '}
                      {receipt.expenses.length}{' '}
                      {receipt.expenses.length === 1 ? 'expense' : 'expenses'}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <span className="tabular font-medium">
                      {formatINR(receipt.total)}
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(receipt)}
                  aria-label={`Delete receipt for ${receipt.tripName}`}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  )
}
