import { useState, type FormEvent } from 'react'
import type { Account, AccountInput, AccountType } from '../types/accounts.types'

const types: Array<[AccountType, string]> = [['CHECKING', 'Checking'], ['SAVINGS', 'Savings'], ['CASH', 'Cash'], ['CREDIT_CARD', 'Credit card'], ['INVESTMENT', 'Investment'], ['LOAN', 'Loan'], ['OTHER', 'Other']]

export function AccountForm({ initial, busy, onSubmit, onCancel }: { initial?: Account; busy: boolean; onSubmit: (input: AccountInput) => void; onCancel: () => void }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [accountType, setAccountType] = useState<AccountType>(initial?.account_type ?? 'CHECKING')
  const [institutionName, setInstitutionName] = useState(initial?.institution_name ?? '')
  const [accountNumberMasked, setAccountNumberMasked] = useState(initial?.account_number_masked ?? '')
  const [currency, setCurrency] = useState(initial?.currency ?? 'INR')
  function submit(event: FormEvent) {
    event.preventDefault()
    onSubmit({ name: name.trim(), accountType, institutionName: institutionName.trim() || null, accountNumberMasked: accountNumberMasked.trim() || null, currency: currency.toUpperCase() })
  }
  return <form className="account-form" onSubmit={submit}>
    <label className="org-field">Account name<input autoFocus required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label>
    <label className="org-field">Account type<select value={accountType} onChange={(event) => setAccountType(event.target.value as AccountType)}>{types.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    <label className="org-field">Financial institution<input maxLength={120} value={institutionName} onChange={(event) => setInstitutionName(event.target.value)} placeholder="Optional" /></label>
    <label className="org-field">Account number<input maxLength={32} value={accountNumberMasked} onChange={(event) => setAccountNumberMasked(event.target.value)} placeholder="Optional (e.g. 1234 5678 9012)" aria-describedby="account-number-hint" /><small id="account-number-hint">Stored securely; only the last 4 digits are shown in the interface.</small></label>
    <label className="org-field">Currency<input required minLength={3} maxLength={3} pattern="[A-Za-z]{3}" value={currency} onChange={(event) => setCurrency(event.target.value)} aria-describedby="currency-hint" /><small id="currency-hint">Three-letter ISO code, for example INR or USD.</small></label>
    <div className="account-form-actions"><button className="secondary-button" type="button" onClick={onCancel}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Create account'}</button></div>
  </form>
}
