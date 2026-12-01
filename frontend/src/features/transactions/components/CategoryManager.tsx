import { useState, type FormEvent } from 'react'
import type { Category, CategoryType, Tag } from '../types/transactions.types'

export function CategoryManager({ categories, tags, busy, onCreateCategory, onUpdateCategory, onDeactivateCategory, onCreateTag }: {
  categories: Category[]; tags: Tag[]; busy: boolean
  onCreateCategory: (input: { name: string; type: CategoryType; color?: string }) => void
  onUpdateCategory: (id: string, input: { name: string; type: CategoryType; color?: string }) => void
  onDeactivateCategory: (id: string) => void; onCreateTag: (name: string) => void
}) {
  const [categoryId, setCategoryId] = useState('')
  const [name, setName] = useState('')
  const [type, setType] = useState<CategoryType>('EXPENSE')
  const [color, setColor] = useState('#bc6c25')
  const [tagName, setTagName] = useState('')
  const selected = categories.find((category) => category.id === categoryId)
  function submitCategory(event: FormEvent) { event.preventDefault(); const input = { name: name.trim(), type, color }; if (!input.name) return; if (selected) onUpdateCategory(selected.id, input); else onCreateCategory(input); setName(''); setCategoryId('') }
  function edit(category: Category) { setCategoryId(category.id); setName(category.name); setType(category.type); setColor(category.color ?? '#637381') }
  function submitTag(event: FormEvent) { event.preventDefault(); if (tagName.trim()) { onCreateTag(tagName.trim()); setTagName('') } }
  return <div className="transaction-management-grid">
    <section><div className="transaction-section-title"><div><h3>Categories</h3><p>Income and expense categories for this organization.</p></div></div>
      <form className="transaction-inline-form" onSubmit={submitCategory}><label className="org-field">Name<input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Category name" /></label><label className="org-field">Type<select value={type} onChange={(event) => setType(event.target.value as CategoryType)}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></label><label className="org-field">Color<input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label><button className="secondary-button" disabled={busy}>{selected ? 'Save category' : 'Add category'}</button>{selected && <button type="button" className="text-button" onClick={() => { setCategoryId(''); setName('') }}>Cancel edit</button>}</form>
      <ul className="transaction-manage-list">{categories.map((category) => <li key={category.id}><span><i className="category-color" style={{ backgroundColor: category.color ?? '#8b98a5' }} />{category.name}<small>{category.type.toLowerCase()} {category.is_default ? '· default' : ''} {category.is_active ? '' : '· inactive'}</small></span><span className="transaction-manage-actions">{category.is_active && <button type="button" className="text-button" onClick={() => edit(category)}>Edit</button>}{category.is_active && <button type="button" className="text-button" onClick={() => onDeactivateCategory(category.id)}>Deactivate</button>}</span></li>)}</ul>
    </section>
    <section><div className="transaction-section-title"><div><h3>Tags</h3><p>Reusable labels shared across organization transactions.</p></div></div>
      <form className="transaction-inline-form transaction-tag-form" onSubmit={submitTag}><label className="org-field">New tag<input required maxLength={50} value={tagName} onChange={(event) => setTagName(event.target.value)} placeholder="e.g. Reimbursable" /></label><button className="secondary-button" disabled={busy}>Add tag</button></form>
      <ul className="transaction-manage-list">{tags.map((tag) => <li key={tag.id}><span>{tag.name}</span></li>)}</ul>
    </section>
  </div>
}
