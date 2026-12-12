import { Download } from 'lucide-react'
import { ChartBoundary, TrendChart } from '../components/lazyCharts'
import { RankedBars, RecordFilters, useRecordFilters } from '../components/records'
import { DataStatus, Heading, Panel, Table } from '../components/ui'
import { number, useData, type Frequency } from '../services/data'

function download(rows: Frequency[], year: string) {
  const escape = (value: string) => '"' + (/^[=+\-@\t\r\n]/.test(value.trimStart()) ? "'" : '') + value.replaceAll('"', '""') + '"'
  const csv = ['Offence category,Year,Arrest records', ...rows.map(row => [escape(row.name), year || 'All years', row.count].join(','))].join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'crimelens-offence-totals.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function CrimeExplorer() {
  const result = useData('crime-categories', 'crime-trends', 'crime-distribution')
  const filters = useRecordFilters(result.data?.['crime-categories'] ?? [], result.data?.['crime-trends'] ?? [],
    result.data?.['crime-distribution'] ?? [])
  return <>
    <Heading title="Crime Explorer" description="Find recorded offences and compare their frequency across years."
      action={result.data && <button className="primary" disabled={!filters.frequencies.length}
        onClick={() => download(filters.frequencies, filters.year)}><Download size={16} /> Export CSV</button>} />
    {!result.data ? <DataStatus {...result} /> : <>
      <RecordFilters filters={filters} searchable />
      <div className="chart-grid">
        <Panel title="Arrest trends" detail="Calendar years at the dataset boundaries are partial."><ChartBoundary><TrendChart data={filters.trend} /></ChartBoundary></Panel>
        <Panel title="Offence frequency" detail="Leading categories in the current selection"><RankedBars rows={filters.frequencies} /></Panel>
      </div>
      <Panel title="Offence totals" detail={number(filters.total) + ' matching arrest records'}>
        <Table key={[filters.year, filters.offence, filters.query].join('|')} caption="Aggregate offence totals"
          rows={filters.frequencies} initialSort={1} descending columns={[
            { label: 'Offence category', sort: row => row.name },
            { label: 'Arrest records', sort: row => row.count, render: row => number(row.count) },
          ]} />
      </Panel>
    </>}
  </>
}
