import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from 'recharts'
import { clusterName, number, type Point, type Trend } from '../services/data'
import { palette } from './chartTheme'

const ink = 'var(--muted)'
const accent = 'var(--accent)'
const grid = 'var(--border)'
const tooltip = { background: 'var(--panel)', borderColor: grid, borderRadius: 8, color: 'var(--text)' }
const axis = { fill: ink, fontSize: 12 }
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export function TrendChart({ data }: { data: Trend[] }) {
  if (!data.some(row => row.count > 0)) return <p className="empty">No records match these filters.</p>
  return <div className="chart" aria-label="Annual arrest records">
    <ResponsiveContainer><AreaChart data={data} margin={{ left: -14, right: 15, top: 12, bottom: 2 }}>
      <CartesianGrid vertical={false} stroke={grid} strokeDasharray="4 4" />
      <XAxis dataKey="year" tick={axis} axisLine={false} tickLine={false} tickMargin={12} />
      <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={value => compact.format(value)} />
      <Tooltip contentStyle={tooltip} formatter={value => [number(Number(value)), 'Records']} />
      <Area dataKey="count" stroke={accent} fill={accent} fillOpacity={0.10} strokeWidth={2.5}
        dot={{ r: 3, fill: accent }} activeDot={{ r: 5 }} isAnimationActive={false} />
    </AreaChart></ResponsiveContainer>
  </div>
}

export function ClusterBars({ data }: { data: { name: string; count: number }[] }) {
  return <div className="chart short"><ResponsiveContainer><BarChart data={data} margin={{ left: -12, right: 12, top: 12 }}>
    <CartesianGrid vertical={false} stroke={grid} strokeDasharray="4 4" />
    <XAxis dataKey="name" tick={axis} axisLine={false} tickLine={false} />
    <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={value => compact.format(value)} />
    <Tooltip contentStyle={tooltip} formatter={value => [number(Number(value)), 'Records']} />
    <Bar dataKey="count" fill={accent} radius={[5, 5, 0, 0]} maxBarSize={52} isAnimationActive={false} />
  </BarChart></ResponsiveContainer></div>
}

export function ElbowChart({ data }: { data: { k: number; inertia: number }[] }) {
  return <div className="chart"><ResponsiveContainer><LineChart data={data} margin={{ left: -12, right: 20, top: 12 }}>
    <CartesianGrid vertical={false} stroke={grid} strokeDasharray="4 4" />
    <XAxis dataKey="k" tick={axis} axisLine={false} tickLine={false} label={{ value: 'Cluster count (k)', position: 'insideBottom', fill: ink }} height={44} />
    <YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={value => compact.format(value)} />
    <Tooltip contentStyle={tooltip} labelFormatter={value => 'k = ' + value} formatter={value => [number(Math.round(Number(value))), 'Inertia']} />
    <Line dataKey="inertia" stroke={accent} strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false} />
  </LineChart></ResponsiveContainer></div>
}

export function PCAChart({ data, clusters }: { data: Point[]; clusters: number[] }) {
  return <div className="chart scatter"><ResponsiveContainer><ScatterChart margin={{ top: 12, right: 20, bottom: 16, left: 0 }}>
    <CartesianGrid stroke={grid} strokeDasharray="4 4" />
    <XAxis type="number" name="PC1" dataKey="x" tick={axis} label={{ value: 'PC1', position: 'insideBottom', offset: -7, fill: ink }} />
    <YAxis type="number" name="PC2" dataKey="y" tick={axis} label={{ value: 'PC2', angle: -90, position: 'insideLeft', fill: ink }} />
    <ZAxis type="number" dataKey="count" name="Records at location" range={[20, 210]} />
    <Tooltip content={({ active, payload }) => {
      const point: Point | undefined = payload?.[0]?.payload
      return active && point ? <div className="point-tooltip"><strong>{clusterName(point.cluster)}</strong>
        <div>PC1 {point.x.toFixed(3)} · PC2 {point.y.toFixed(3)}</div><div>{number(point.count)} records at location</div>
      </div> : null
    }} />
    {clusters.map(cluster => <Scatter key={cluster} name={clusterName(cluster)} data={data.filter(point => point.cluster === cluster)}
      fill={palette[cluster % palette.length]} fillOpacity={0.74} isAnimationActive={false} />)}
  </ScatterChart></ResponsiveContainer></div>
}
