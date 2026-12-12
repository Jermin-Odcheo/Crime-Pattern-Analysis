import { Activity, ChartNoAxesCombined, Target } from 'lucide-react'
import { ChartBoundary, ElbowChart } from '../components/lazyCharts'
import { RankedBars } from '../components/records'
import { DataStatus, Heading, Panel, Stat, Table } from '../components/ui'
import { clusterName, number, percent, useData } from '../services/data'

export default function ModelEvaluation() {
  const result = useData('model-evaluation', 'metadata')
  const metrics = result.data?.['model-evaluation']
  return <>
    <Heading title="Model Evaluation" description="Review clustering quality for the verified notebook’s four-cluster fit." />
    {!metrics ? <DataStatus {...result} /> : <>
      <div className="stats-grid three">
        <Stat label="Silhouette score" value={metrics.silhouette.toFixed(4)} icon={Activity} detail="Higher values indicate better separation" />
        <Stat label="Davies–Bouldin index" value={metrics.daviesBouldin.toFixed(4)} icon={Target} detail="Lower values indicate more distinct clusters" />
        <Stat label="Inertia" value={number(Math.round(metrics.inertia))} icon={ChartNoAxesCombined} detail="Within-cluster sum of squared distances" />
      </div>
      <div className="chart-grid">
        <Panel title="Elbow method" detail={number(metrics.elbowSample) + ' records · full archived cohort'}>
          <ChartBoundary><ElbowChart data={metrics.elbow} /></ChartBoundary>
        </Panel>
        <Panel title="PCA explained variance" detail="Share of encoded feature variance captured by each component">
          <RankedBars rows={metrics.variance.map((value, index) => ({ name: 'PC' + (index + 1) + ' · ' + percent(value), count: Math.round(value * 1000) / 10 }))}
            format={value => value.toFixed(1) + '%'} />
          <p className="note">PC1 and PC2 capture {percent(metrics.variance[0] + metrics.variance[1])} together.</p>
        </Panel>
      </div>
      <Panel title="Silhouette by cluster" detail="Mean silhouette across all records assigned to each cluster">
        <Table rows={metrics.clusterSilhouettes} caption="Cluster silhouette scores" columns={[
          { label: 'Cluster', sort: row => row.cluster, render: row => clusterName(row.cluster) },
          { label: 'Mean silhouette', sort: row => row.score, render: row => row.score.toFixed(4) },
        ]} />
      </Panel>
      <div className="chart-grid">
        <Panel title="Final model parameters">
          <dl className="facts">{Object.entries(metrics.parameters).map(([key, value]) => <div key={key}><dt>{key}</dt>
            <dd>{typeof value === 'number' ? number(value) : value}</dd></div>)}</dl>
        </Panel>
        <Panel title="Preprocessing and limitations">
          <p>The research keeps a five-year date window, removes placeholder cases and rows missing required features, and simplifies offence descriptions. The notebook one-hot encodes offence description and five demographic features before fitting all archived records.</p>
          <p>Silhouette, Davies–Bouldin and inertia measure structure in the fitted features. Results depend on feature coding and model settings, and PCA preserves only part of the feature variance.</p>
        </Panel>
      </div>
    </>}
  </>
}
