import { useState } from 'react'
import { Select } from './ui'
import { number, type Frequency, type Trend } from '../services/data'

export function useRecordFilters(categories: Frequency[], trends: Trend[], distribution: (Frequency & Trend)[]) {
  const [year, setYear] = useState('')
  const [offence, setOffence] = useState('')
  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()
  const matches = distribution.filter(row => (!year || String(row.year) === year)
    && (!offence || row.name === offence) && (!search || row.name.toLowerCase().includes(search)))
  const byYear = new Map<number, number>()
  const byOffence = new Map<string, number>()
  for (const row of matches) {
    byYear.set(row.year, (byYear.get(row.year) ?? 0) + row.count)
    if (row.name) byOffence.set(row.name, (byOffence.get(row.name) ?? 0) + row.count)
  }
  return {
    query, setQuery, year, setYear, offence, setOffence, categories, trends,
    total: matches.reduce((sum, row) => sum + row.count, 0),
    frequencies: [...byOffence].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    trend: trends.filter(row => !year || String(row.year) === year)
      .map(row => ({ year: row.year, count: byYear.get(row.year) ?? 0 })),
    clear: () => { setQuery(''); setOffence(''); setYear('') },
  }
}

export function RecordFilters({ filters, searchable = false }: {
  filters: ReturnType<typeof useRecordFilters>; searchable?: boolean
}) {
  return <div className="filters panel">
    {searchable && <label className="field grow">Search offences<input type="search" placeholder="Search by offence name" value={filters.query}
      onChange={event => filters.setQuery(event.target.value)} /></label>}
    <Select label="Year" value={filters.year} onChange={filters.setYear} options={[
      { value: '', label: 'All years' }, ...filters.trends.map(({ year }) => ({ value: String(year), label: String(year) })),
    ]} />
    <Select label="Offence category" value={filters.offence} onChange={filters.setOffence} options={[
      { value: '', label: 'All categories' }, ...filters.categories.slice().sort((a, b) => a.name.localeCompare(b.name))
        .map(({ name }) => ({ value: name, label: name })),
    ]} />
    {(filters.year || filters.offence || filters.query) && <button onClick={filters.clear}>Reset filters</button>}
  </div>
}

export function RankedBars({ rows, limit = 6, format = number }: {
  rows: Frequency[]; limit?: number; format?: (value: number) => string
}) {
  if (!rows.length) return <p className="empty">No matching offences.</p>
  const top = rows.slice(0, limit)
  const max = Math.max(...top.map(row => row.count), 1)
  return <ul className="ranked">{top.map(row => <li key={row.name}>
    <div><span>{row.name}</span><strong>{format(row.count)}</strong></div>
    <span className="track"><span style={{ width: (100 * row.count / max) + '%' }} /></span>
  </li>)}</ul>
}
