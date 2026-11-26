export type PaymentMode = 'UPI' | 'Cash' | 'Card'

export type Member = { id: string; name: string }

export type Split =
  | { type: 'equal'; participants: string[] }
  | { type: 'exact'; shares: Record<string, number> }

export type Expense = {
  id: string
  title: string
  amount: number
  paidBy: string
  mode: PaymentMode
  split: Split
  createdAt: number
}

export type Settlement = {
  id: string
  from: string
  to: string
  amount: number
  note: string
  createdAt: number
}

export type Trip = {
  id: string
  name: string
  members: Member[]
  expenses: Expense[]
  settlements: Settlement[]
  isSample?: boolean
}

export type Transfer = { from: string; to: string; amount: number }
