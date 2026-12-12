import { Table } from './ui'
import { clusterName, percent, type Rule } from '../services/data'

export function RuleTable({ rows, caption, compact = false }: { rows: Rule[]; caption: string; compact?: boolean }) {
  return <Table rows={rows} caption={caption} initialSort={compact ? 2 : 3} descending pageSize={compact ? 5 : 12} columns={[
    { label: 'Antecedent', sort: row => row.antecedent.join(' + ') },
    { label: 'Consequent', sort: row => row.consequent.join(' + ') },
    { label: 'Support', sort: row => row.support, render: row => percent(row.support, 2) },
    { label: 'Confidence', sort: row => row.confidence, render: row => percent(row.confidence) },
    { label: 'Lift', sort: row => row.lift, render: row => row.lift.toFixed(2) + '×' },
    ...(!compact ? [{ label: 'Cluster', sort: (row: Rule) => row.cluster ?? -1, render: (row: Rule) => clusterName(row.cluster) }] : []),
  ]} />
}
