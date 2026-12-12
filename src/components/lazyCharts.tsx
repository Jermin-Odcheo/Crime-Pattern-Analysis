import { lazy, Suspense, type ReactNode } from 'react'

export const TrendChart = lazy(() => import('./charts').then(module => ({ default: module.TrendChart })))
export const ClusterBars = lazy(() => import('./charts').then(module => ({ default: module.ClusterBars })))
export const PCAChart = lazy(() => import('./charts').then(module => ({ default: module.PCAChart })))
export const ElbowChart = lazy(() => import('./charts').then(module => ({ default: module.ElbowChart })))

export function ChartBoundary({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p className="chart note" role="status">Loading chart…</p>}>{children}</Suspense>
}
