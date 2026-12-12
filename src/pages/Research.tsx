import { Code2, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { repository } from '../config'
import { DataStatus, Heading, Panel, Table } from '../components/ui'
import { clusterName, number, percent, useData } from '../services/data'

const researchers = ['Jermin Odcheo', 'Helaena Mhaecaika Tadina', 'Greg Anthony Bangyay',
  'Jan Michael Tugade', 'Jan Michael Villanueva', 'Joefrey Toriano']
const paperUrl = import.meta.env.BASE_URL + 'research/team-yor-ontrack-paper.pdf'
// Paper section 3.2.1, in cluster-label order.
const paperRuleCounts = [375, 279, 449, 553]

export default function Research() {
  const result = useData('metadata', 'overview', 'model-evaluation', 'clusters')
  const data = result.data
  const evaluation = data?.['model-evaluation']
  return <>
    <Heading title="Research & About" description="Clustering and Predictive Sequencing: Uncovering Criminal Profiles and Crime Type Connectivity"
      action={<a className="button" href={repository}><Code2 size={17} /> GitHub repository</a>} />
    <div className="chart-grid">
      <Panel title="Background and objectives">
        <p>The original academic project examined historical arrest records in Colorado Springs. It explored how records group by encoded demographic features and which offence descriptions frequently appear together within a case.</p>
        <p>CrimeLens presents the original analysis as an interactive research dashboard for exploring aggregate historical findings.</p>
      </Panel>
      <Panel title="Dataset and findings">
        {!data ? <DataStatus {...result} /> : <>
          <p>The archived research cohort contains {number(data.overview.records)} arrest records from {data.metadata.start} through {data.metadata.end}, with {number(data.overview.categories)} distinct offence descriptions and {number(data.overview.cases)} case groups.</p>
          <p>The verified notebook fit produced {data.overview.clusters} clusters. The separate dataset-wide analysis found {number(data.overview.itemsets)} frequent itemsets and {number(data.overview.rules)} rules at {percent(data.metadata.supportFloor)} minimum support and {percent(data.metadata.confidenceFloor, 0)} minimum confidence.</p>
          {data.overview.highlights[0] && <p>Among rules with lift above 1, a highest-support rule links {data.overview.highlights[0].antecedent.join(' + ')} with {data.overview.highlights[0].consequent.join(' + ')} ({percent(data.overview.highlights[0].support, 2)} support).</p>}
        </>}
      </Panel>
    </div>
    <Panel title="Research paper" detail="Team Yor OnTrack · Saint Louis University">
      <a className="button" href={paperUrl} target="_blank" rel="noopener noreferrer">
        <FileText size={17} aria-hidden="true" /> Read the research paper (PDF)
      </a>
      <iframe
        className="research-paper-viewer"
        src={paperUrl}
        title="Research paper PDF"
        loading="lazy"
      >
        <p>Your browser can’t display this PDF inline. <a href={paperUrl} target="_blank" rel="noopener noreferrer">Open the research paper in a new tab.</a></p>
      </iframe>
      <h3>Clustering results</h3>
      <p>CrimeLens reproduces the four-cluster fit in the supplied research notebook using the full archived cohort. The regenerated evaluation scores match the values reported in Section 3.1.1 to the paper’s displayed precision.</p>
      {data && evaluation && <div className="mt-3"><Table caption="Clustering results in the paper and website" rows={[
        { metric: 'K-means clusters', paper: '4', website: String(data.overview.clusters) },
        { metric: 'Silhouette score', paper: '0.1228', website: evaluation.silhouette.toFixed(4) },
        { metric: 'Davies–Bouldin index', paper: '2.5424', website: evaluation.daviesBouldin.toFixed(4) },
      ]} columns={[
        { label: 'Metric', sort: row => row.metric },
        { label: 'Paper', sort: row => row.paper },
        { label: 'Verified notebook rerun', sort: row => row.website },
      ]} /></div>}
      <h3>Association rule counts</h3>
      <p>The regenerated rules match the notebook’s saved tables. The totals in the paper’s Section 3.2.1 differ from the notebook totals for all four clusters.</p>
      {data && <div className="mt-3"><Table caption="Per-cluster rule counts in the paper and notebook" rows={data.clusters} columns={[
        { label: 'Cluster', sort: row => row.cluster, render: row => clusterName(row.cluster) },
        { label: 'Paper', sort: row => paperRuleCounts[row.cluster] },
        { label: 'Verified notebook rerun', sort: row => row.rules },
      ]} /></div>}
      <div className="flex flex-wrap gap-x-4">
        <Link className="text-link" to="/evaluation">View model evaluation</Link>
        <Link className="text-link" to="/rules">Explore notebook rules</Link>
      </div>
      <p>Section 2.3.2 describes converting each case into a presence-or-absence matrix for Apriori. This measures which offences were recorded together in a case. The matrix contains no information about event order.</p>
    </Panel>
    <Panel title="Methodology">
      <p>The pipeline uses the archived processed CSV as the analysis cohort and matches it back to the raw source to recover dates for yearly totals. The research notebooks preserve the original cleaning steps.</p>
      <p>K-means groups all archived records using one-hot encoded offence descriptions and demographic features. Principal component analysis (PCA) provides a two-dimensional view of the fit. Apriori mines unordered sets of offences grouped by case number across the full cohort and separately within each cluster’s assigned rows.</p>
    </Panel>
    <Panel title="Research limitations">
      <ul className="bullets">
        <li>Arrest data reflects documented enforcement activity and is an incomplete measure of crime incidence.</li>
        <li>The cohort covers one city and a limited period. Its first and last calendar years are partial.</li>
        <li>Offences may share a case, and clusters depend on feature encoding and model settings.</li>
        <li>Co-occurrence can reflect case recording practices or shared circumstances. The rules establish neither chronology nor causation.</li>
        <li>The application publishes aggregate research results and supports no individual risk assessment.</li>
      </ul>
    </Panel>
    <Panel title="Research team">
      <ul className="credit-list">{researchers.map(name => <li key={name}>{name}</li>)}</ul>
    </Panel>
  </>
}
