import { useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { number } from '../services/data'

export function Heading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>
}

export function Panel({ title, detail, children }: { title: string; detail?: string; children: ReactNode }) {
  return <section className="panel"><h2>{title}</h2>{detail && <p className="panel-detail">{detail}</p>}{children}</section>
}

export function Stat({ label, value, detail, icon: Icon }: { label: string; value: ReactNode; detail: string; icon: LucideIcon }) {
  return <section className="stat panel"><div className="stat-label">{label}<span><Icon size={17} aria-hidden="true" /></span></div>
    <strong>{value}</strong><p>{detail}</p></section>
}

export function DataStatus({ error, retry }: { error?: boolean; retry: () => void }) {
  return error ? <div className="panel" role="alert">Research data could not be loaded. <button onClick={retry}>Retry</button></div>
    : <p role="status" className="panel">Loading research data…</p>
}

export function Select({ label, value, options, onChange }: {
  label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void
}) {
  return <label className="field">{label}<select value={value} onChange={e => onChange(e.target.value)}>
    {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
  </select></label>
}

type Column<T> = { label: string; sort: (row: T) => string | number; render?: (row: T) => ReactNode }

export function Table<T>({ rows, columns, pageSize = 12, initialSort = 0, descending = false, caption }: {
  rows: T[]; columns: Column<T>[]; pageSize?: number; initialSort?: number; descending?: boolean; caption: string
}) {
  const [sort, setSort] = useState({ index: initialSort, desc: descending })
  const [page, setPage] = useState(0)
  const pages = Math.ceil(rows.length / pageSize)
  const current = Math.min(page, Math.max(0, pages - 1))
  const extractor = columns[sort.index].sort
  const ordered = rows.slice().sort((left, right) => {
    const a = extractor(left), b = extractor(right)
    return (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))) * (sort.desc ? -1 : 1)
  })
  return rows.length === 0 ? <p className="empty" role="status">No results match these filters.</p> : <>
    <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}><table>
      <caption className="sr-only">{caption}</caption>
      <thead><tr>{columns.map((column, index) => <th scope="col" key={column.label}
        aria-sort={sort.index === index ? (sort.desc ? 'descending' : 'ascending') : undefined}>
        <button className="sort" onClick={() => {
          setSort({ index, desc: sort.index === index && !sort.desc }); setPage(0)
        }}>{column.label}{sort.index !== index ? <ArrowUpDown size={13} /> : sort.desc ? <ArrowDown size={13} /> : <ArrowUp size={13} />}</button>
      </th>)}</tr></thead>
      <tbody>{ordered.slice(current * pageSize, (current + 1) * pageSize).map((row, index) =>
        <tr key={index}>{columns.map(column => <td key={column.label}>{column.render ? column.render(row) : column.sort(row)}</td>)}</tr>)}</tbody>
    </table></div>
    {pages > 1 && <div className="pagination">
      <span>{number(current * pageSize + 1)}–{number(Math.min((current + 1) * pageSize, rows.length))} of {number(rows.length)}</span>
      <div className="flex items-center gap-2">
        <button className="icon-button" aria-label="Previous page" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft size={17} /></button>
        <span>Page {current + 1} of {pages}</span>
        <button className="icon-button" aria-label="Next page" disabled={current + 1 === pages} onClick={() => setPage(current + 1)}><ChevronRight size={17} /></button>
      </div>
    </div>}
  </>
}
