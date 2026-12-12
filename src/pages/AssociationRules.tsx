import { useState } from 'react'
import { RuleTable } from '../components/rules'
import { DataStatus, Heading, Panel, Select } from '../components/ui'
import { clusterName, number, percent, useData } from '../services/data'

function Threshold({ label, value, onChange, max, step }: {
  label: string; value: string; onChange: (value: string) => void; max?: number; step: number
}) {
  return <label className="field">{label}<input type="number" inputMode="decimal" min={0} max={max} step={step}
    value={value} placeholder="0" onChange={event => onChange(event.target.value)} /></label>
}

export default function AssociationRules() {
  const result = useData('association-rules', 'clusters', 'overview', 'metadata', 'crime-categories')
  const [scope, setScope] = useState('')
  const [offence, setOffence] = useState('')
  const [query, setQuery] = useState('')
  const [support, setSupport] = useState('')
  const [confidence, setConfidence] = useState('')
  const [lift, setLift] = useState('')
  const data = result.data
  const search = query.trim().toLowerCase()
  const matches = data?.['association-rules'].filter(rule => (scope ? rule.cluster === Number(scope) : rule.cluster === null)
    && (!offence || rule.antecedent.includes(offence) || rule.consequent.includes(offence))
    && (!search || [...rule.antecedent, ...rule.consequent].some(item => item.toLowerCase().includes(search)))
    && rule.support >= Number(support) / 100 && rule.confidence >= Number(confidence) / 100 && rule.lift >= Number(lift)) ?? []
  const selectedCluster = data?.clusters.find(row => String(row.cluster) === scope)
  const totals = selectedCluster ?? data?.overview
  return <>
    <Heading title="Association Rules" description="Explore offences that were recorded together under the same case number." />
    {!data ? <DataStatus {...result} /> : <>
      <div className="filters panel rule-filters">
        <Select label="Cluster" value={scope} onChange={setScope} options={[
          { value: '', label: 'Entire dataset' }, ...data.clusters.map(row => ({ value: String(row.cluster), label: clusterName(row.cluster) })),
        ]} />
        <Select label="Offence category" value={offence} onChange={setOffence} options={[
          { value: '', label: 'All categories' }, ...data['crime-categories'].slice().sort((a, b) => a.name.localeCompare(b.name))
            .map(row => ({ value: row.name, label: row.name })),
        ]} />
        <label className="field grow">Search rules<input type="search" value={query} placeholder="Search either side of a rule"
          onChange={event => setQuery(event.target.value)} /></label>
        <Threshold label="Minimum support (%)" value={support} onChange={setSupport} max={100} step={0.01} />
        <Threshold label="Minimum confidence (%)" value={confidence} onChange={setConfidence} max={100} step={1} />
        <Threshold label="Minimum lift" value={lift} onChange={setLift} step={0.1} />
        {(scope || offence || query || support || confidence || lift) && <button onClick={() => {
          setScope(''); setOffence(''); setQuery(''); setSupport(''); setConfidence(''); setLift('')
        }}>Reset filters</button>}
      </div>
      <Panel title="Matching rules" detail={number(matches.length) + ' of ' + number(totals?.rules ?? 0) + ' rules · '
        + number(totals?.itemsets ?? 0) + ' frequent itemsets · ' + number(totals?.cases ?? 0) + ' cases in the selected scope'}>
        <RuleTable key={JSON.stringify([scope, offence, query, support, confidence, lift])} rows={matches} caption="Historical offence association rules" />
        <p className="note">Rules are mined offline at {percent(data.metadata.supportFloor, 1)} minimum support and {percent(data.metadata.confidenceFloor, 0)} minimum confidence. Each cluster uses all archived rows assigned to it. A case can contribute rows to several clusters, and cluster rules are published for combinations observed in at least five cases.</p>
      </Panel>
      <Panel title="How to read a rule">
        <dl className="definitions">
          <div><dt>Antecedent and consequent</dt><dd>The offence sets on the two sides of the rule. Either side can contain several offences recorded together.</dd></div>
          <div><dt>Support</dt><dd>The percentage of cases in the selected scope that contain both sets.</dd></div>
          <div><dt>Confidence</dt><dd>Among cases with the antecedent, the percentage that also contain the consequent.</dd></div>
          <div><dt>Lift</dt><dd>Confidence divided by the consequent’s overall support in the selected scope. Lift above 1 indicates more co-occurrence than expected under independence.</dd></div>
        </dl>
        <p>Apriori uses unordered case groups. These rules describe historical co-occurrence and establish neither event order nor causation.</p>
      </Panel>
    </>}
  </>
}
