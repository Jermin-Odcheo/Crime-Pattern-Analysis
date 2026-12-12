import { ChartScatter, Database, GitFork, Layers3, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ChartBoundary, ClusterBars, TrendChart } from '../components/lazyCharts'
import { RankedBars, RecordFilters, useRecordFilters } from '../components/records'
import { RuleTable } from '../components/rules'
import { DataStatus, Heading, Panel, Stat } from '../components/ui'
import { clusterName, number, useData } from '../services/data'

export default function Dashboard() {
  const result = useData('overview', 'metadata', 'crime-categories', 'crime-trends', 'crime-distribution', 'clusters')
  const filters = useRecordFilters(result.data?.['crime-categories'] ?? [], result.data?.['crime-trends'] ?? [],
    result.data?.['crime-distribution'] ?? [])
  const data = result.data
  return <>
    <Heading title="Overview" description="Explore historical arrest patterns and findings from the Colorado Springs research dataset."
      action={data && <span className="location"><MapPin size={16} /> {data.metadata.place} · {data.metadata.start.slice(0, 4)}–{data.metadata.end.slice(0, 4)}</span>} />
    {!data ? <DataStatus {...result} /> : <>
      <RecordFilters filters={filters} />
      <div className="stats-grid">
        <Stat icon={Database} label="Arrest records" value={number(filters.total)} detail="Rows in the selected period and category" />
        <Stat icon={Layers3} label="Offence categories" value={number(filters.frequencies.length)} detail="Distinct recorded offence descriptions" />
        <Stat icon={ChartScatter} label="K-means clusters" value={number(data.overview.clusters)} detail={number(data.overview.records) + ' records in the model fit'} />
        <Stat icon={GitFork} label="Association rules" value={number(data.overview.rules)} detail="Case-level rules across the dataset" />
      </div>
      <div className="chart-grid">
        <Panel title="Historical arrest trends" detail="Arrest records by calendar year"><ChartBoundary><TrendChart data={filters.trend} /></ChartBoundary></Panel>
        <Panel title="Most frequent offences" detail="Ranked by arrest records"><RankedBars rows={filters.frequencies} /></Panel>
      </div>
      <div className="chart-grid lower-grid">
        <Panel title="Cluster distribution" detail="Archived records assigned to each of the four clusters">
          <ChartBoundary><ClusterBars data={data.clusters.map(row => ({ name: clusterName(row.cluster), count: row.count }))} /></ChartBoundary>
          <Link className="text-link" to="/clusters">Explore clusters</Link>
        </Panel>
        <Panel title="Notable association rules" detail="Dataset-wide rules with lift above 1, ranked by support">
          <RuleTable rows={data.overview.highlights} caption="Notable association rules" compact />
          <Link className="text-link" to="/rules">Explore association rules</Link>
        </Panel>
      </div>
      <p className="note">The first and last calendar years are partial. Arrest rows can share a case number and reflect recorded enforcement activity. The year and offence filters apply to the record totals and offence charts.</p>
    </>}
  </>
}
