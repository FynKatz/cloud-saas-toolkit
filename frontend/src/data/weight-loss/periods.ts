import type { WeightLossPeriod } from './types'
import { period202612 } from './2026-12'

export const weightLossPeriods: WeightLossPeriod[] = [period202612]

export function resolveWeightLossPeriod(id: unknown): WeightLossPeriod {
  if (typeof id === 'string') {
    const match = weightLossPeriods.find((period) => period.id === id)
    if (match) return match
  }

  return weightLossPeriods[0]
}
