import { palette } from '../components/chartTheme'
import { ChartBoundary, ClusterBars, PCAChart } from '../components/lazyCharts'
import { RankedBars } from '../components/records'
import { DataStatus, Heading, Panel, Select } from '../components/ui'
import { clusterName, number, percent, useData } from '../services/data'
import { useState } from 'react'

export default function ClusterAnalysis() {
  const result = useData('clusters', 'pca-points')
  const [selected, setSelected] = useState('')
  const data = result.data
  const visible = data?.clusters.filter(cluster => !selected || String(cluster.cluster) === selected) ?? []
  return <>
    <Heading title="Cluster Analysis" description="Explore the verified notebook’s four-cluster fit and the arrest records assigned to each group." />
    {!data ? <DataStatus {...result} /> : <>
      <div className="filters panel"><Select label="Cluster" value={selected} onChange={setSelected} options={[
        { value: '', label: 'All clusters' }, ...data.clusters.map(row => ({ value: String(row.cluster), label: clusterName(row.cluster) })),
      ]} /></div>
      <div className="chart-grid">
        <Panel title="PCA projection" detail="Each point represents a shared location in the projection. Larger points represent more records.">
          <ul className="legend">{visible.map(row => <li key={row.cluster}><span style={{ background: palette[row.cluster % palette.length] }} />{clusterName(row.cluster)}</li>)}</ul>
          <ChartBoundary><PCAChart data={data['pca-points']} clusters={visible.map(row => row.cluster)} /></ChartBoundary>
        </Panel>
        <Panel title="Cluster distribution" detail="Assignments across the archived research cohort">
          <ChartBoundary><ClusterBars data={visible.map(row => ({ name: clusterName(row.cluster), count: row.count }))} /></ChartBoundary>
          <dl className="facts">{visible.map(row => <div key={row.cluster}><dt>{clusterName(row.cluster)}</dt>
            <dd>{number(row.count)} · {percent(row.count / data.clusters.reduce((sum, item) => sum + item.count, 0))}</dd></div>)}</dl>
        </Panel>
      </div>
      <div className="cluster-grid">{visible.map(row => <Panel key={row.cluster} title={clusterName(row.cluster)}
        detail={number(row.count) + ' assigned records'}>
        <h3>Most common feature values</h3>
        <dl className="facts">{row.characteristics.map(feature => <div key={feature.feature}>
          <dt>{feature.feature}</dt><dd>{feature.name} · {percent(feature.count / row.count)}</dd>
        </div>)}</dl>
        <h3>Most frequent offences</h3><RankedBars rows={row.offences} />
      </Panel>)}</div>
      <Panel title="Clustering methodology">
        <p>K-means is fitted on all archived rows with four clusters and seed 42. The notebook one-hot encodes age category, age range, race, gender, ethnicity and offence description. The PCA chart combines shared locations and omits locations with fewer than five records.</p>
        <p>Cluster IDs are specific to this fit. Group characteristics describe the assigned records and should never be used to assess an individual’s risk.</p>
      </Panel>
    </>}
  </>
}
