export interface DailySupplyItem {
  label: string
  value: string
  unit: string
}

export interface HospitalMealRow {
  meal: string
  staple: string | null
  protein: string | null
  vegetable: string | null
  fruit: string | null
  other: string | null
}

export interface MassListItem {
  name: string
  mass: number
}

export interface ExchangeCell {
  text?: string
  mass?: number
  listLabel?: string
  list?: MassListItem[]
}

export interface ExchangeRow {
  cells: [ExchangeCell, ExchangeCell, ExchangeCell]
}

export interface ExchangeColumn {
  heading: string
  note: string
}

export interface FruitRow {
  name: string
  mass: number
}

export interface WeightLossPeriod {
  id: string
  label: string
  title: string
  subtitle: string
  planNote: string
  goals: Array<{ label: string; value: string }>
  dailySupply: DailySupplyItem[]
  hospitalColumns: string[]
  hospitalRows: HospitalMealRow[]
  exchangeColumns: ExchangeColumn[]
  exchangeRows: ExchangeRow[]
  fruitNote: string
  fruitRows: FruitRow[]
  notes: string[]
  massNote: string
}
