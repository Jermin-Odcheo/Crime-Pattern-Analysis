import { useEffect, useState } from 'react'

export type Frequency = { name: string; count: number }
export type Trend = { year: number; count: number }
export type Rule = {
  antecedent: string[]; consequent: string[]
  support: number; confidence: number; lift: number; cluster: number | null
}
export type Cluster = {
  cluster: number; count: number; cases: number; itemsets: number; rules: number; offences: Frequency[]
  characteristics: (Frequency & { feature: string })[]
}
export type Point = { x: number; y: number; cluster: number; count: number }
type Files = {
  overview: { records: number; categories: number; clusters: number; rules: number; cases: number; itemsets: number; highlights: Rule[] }
  metadata: { place: string; start: string; end: string; missingOffences: number; supportFloor: number; confidenceFloor: number }
  'crime-categories': Frequency[]
  'crime-trends': Trend[]
  'crime-distribution': (Frequency & Trend)[]
  clusters: Cluster[]
  'pca-points': Point[]
  'association-rules': Rule[]
  'model-evaluation': { silhouette: number; clusterSilhouettes: { cluster: number; score: number }[]; daviesBouldin: number; inertia: number; elbowSample: number; elbow: { k: number; inertia: number }[]; variance: number[]; parameters: Record<string, string | number> }
}

const cache = new Map<keyof Files, Promise<unknown>>()
function fetchFile<K extends keyof Files>(key: K): Promise<Files[K]> {
  const cached = cache.get(key)
  if (cached) return cached as Promise<Files[K]>
  const base = import.meta.env.VITE_DATA_BASE_URL || import.meta.env.BASE_URL + 'data'
  const request = fetch(base.replace(/\/$/, '') + '/' + key + '.json')
    .then(response => {
      if (!response.ok) throw new Error('Unable to load research data.')
      return response.json() as Promise<Files[K]>
    })
    .catch((error: unknown) => {
      cache.delete(key)
      throw error
    })
  cache.set(key, request)
  return request
}

export function useData<K extends keyof Files>(...keys: K[]) {
  type Result = { [P in K]: Files[P] }
  const [state, setState] = useState<{ data?: Result; error?: boolean }>({})
  const [attempt, setAttempt] = useState(0)
  const signature = keys.join(',')
  useEffect(() => {
    let active = true
    const files = signature.split(',') as K[]
    Promise.all(files.map(async key => [key, await fetchFile(key)] as const))
      .then(entries => {
        if (active) setState({ data: Object.fromEntries(entries) as Result })
      }, () => {
        if (active) setState({ error: true })
      })
    return () => { active = false }
  }, [signature, attempt])
  return { ...state, retry: () => { setState({}); setAttempt(value => value + 1) } }
}

export const number = (value: number) => value.toLocaleString('en-US')
export const percent = (value: number, digits = 1) => (100 * value).toFixed(digits) + '%'
export const clusterName = (cluster: number | null) => cluster === null ? 'Entire dataset' : 'Cluster ' + cluster
