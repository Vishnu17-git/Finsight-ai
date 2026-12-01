import { useState, type FormEvent } from 'react'
import type { AccountOption, TransferInput } from '../types/transactions.types'

export function TransferForm({ accounts, busy, onSubmit, onCancel }: { accounts: AccountOption[]; busy: boolean; onSubmit: (input: TransferInput) => void; onCancel: () => void }) {
  const [sourceAccountId, setSource] = useState(accounts[0]?.id ?? '')
  const [destinationAccountId, setDestination] = useState(accounts.find((account) => account.id !== sourceAccountId)?.id ?? '')
  const [amount, setAmount] = useState('')
  const [transactionDate, setDate] = useState('')
  const [description, setDescription] = useState('')
  const source = accounts.find((account) => account.id === sourceAccountId)
  const destination = accounts.find((account) => account.id === destinationAccountId)
  const validAmount = /^(?=.{1,21}$)\d{1,16}(\.\d{1,4})?$/.test(amount) && /[1-9]/.test(amount)
  const invalidTransfer = sourceAccountId === destinationAccountId || !source || !destination || source.currency.trim() !== destination.currency.trim()
  function submit(event: FormEvent) { event.preventDefault(); if (!invalidTransfer && validAmount) onSubmit({ sourceAccountId, destinationAccountId, amount, transactionDate: `${transactionDate}T12:00:00.000Z`, description: description.trim() || null }) }
  return <form className="transaction-form" onSubmit={submit}><div className="transaction-form-grid">
    <label className="org-field">From account<select value={sourceAccountId} onChange={(event) => setSource(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}</select></label>
    <label className="org-field">To account<select value={destinationAccountId} onChange={(event) => setDestination(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}</select></label>
    <label className="org-field">Amount ({source?.currency ?? 'currency'})<input required inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,4})?" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
    <label className="org-field">Date<input type="date" required value={transactionDate} onChange={(event) => setDate(event.target.value)} /></label>
    <label className="org-field transaction-field-wide">Description<input maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
  </div>{invalidTransfer && <p className="transaction-form-error" role="alert">Choose two different active accounts using the same currency.</p>}{amount && !validAmount && <p className="transaction-form-error" role="alert">Enter a positive amount with up to four decimal places.</p>}
  <div className="account-form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button className="primary-button" disabled={busy || accounts.length < 2 || invalidTransfer || !validAmount}>{busy ? 'Saving…' : 'Create transfer'}</button></div></form>
}
