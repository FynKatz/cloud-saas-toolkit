<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Pencil, Plus, Save, Trash2, X } from 'lucide-vue-next'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/auth'
import { useToolsStore } from '../stores/tools'

interface WeightRecord {
  id: string
  user_id: string
  weight_kg: number
  recorded_on: string
  note: string | null
  created_at: string
  updated_at: string
}

interface SeriesPoint {
  label: string
  value: number
  date: string
}

interface ChartPoint {
  x: number
  y: number
  value: number
}

interface ChartGeom {
  points: ChartPoint[]
  area: string
  line: string
  maxLabel: string
  minLabel: string
  firstLabel: string
  lastLabel: string
}

const auth = useAuthStore()
const toolsStore = useToolsStore()

const records = ref<WeightRecord[]>([])
const loading = ref(false)
const saving = ref(false)

const formWeight = ref('')
const formDate = ref(localDateString(new Date()))
const formNote = ref('')
const editingId = ref<string | null>(null)
const originalDate = ref<string | null>(null)

const canEdit = computed(() => toolsStore.canEdit('weight-log'))
const todayStr = localDateString(new Date())

const CHART_W = 320
const CHART_H = 150
const PAD_X = 10
const PAD_TOP = 14
const PAD_BOTTOM = 26

function localDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

async function loadRecords() {
  loading.value = true
  const { data, error } = await supabase
    .from('body_weight_records')
    .select('*')
    .order('recorded_on', { ascending: false })
  loading.value = false
  if (!error) records.value = (data as WeightRecord[]) ?? []
}

function resetForm() {
  editingId.value = null
  originalDate.value = null
  formWeight.value = ''
  formDate.value = localDateString(new Date())
  formNote.value = ''
}

async function saveRecord() {
  const weight = Number.parseFloat(formWeight.value)
  if (!Number.isFinite(weight) || weight <= 0 || !formDate.value) return

  const userId = auth.user?.id
  if (!userId) return

  const conflict = records.value.find(
    (record) => record.recorded_on === formDate.value && record.id !== editingId.value,
  )
  if (conflict && !confirm('该日期已有记录，保存将覆盖该日记录。继续？')) return

  saving.value = true
  const note = formNote.value.trim() || null

  // 编辑时若改到另一个日期，先删原行，再 upsert 新日期，避免留下孤儿行。
  if (editingId.value && originalDate.value && originalDate.value !== formDate.value) {
    await supabase.from('body_weight_records').delete().eq('id', editingId.value)
  }

  const { error } = await supabase
    .from('body_weight_records')
    .upsert(
      { user_id: userId, weight_kg: weight, recorded_on: formDate.value, note },
      { onConflict: 'user_id,recorded_on' },
    )
    .select()
    .single()

  saving.value = false
  if (!error) {
    resetForm()
    await loadRecords()
  }
}

function startEdit(record: WeightRecord) {
  editingId.value = record.id
  originalDate.value = record.recorded_on
  formWeight.value = String(record.weight_kg)
  formDate.value = record.recorded_on
  formNote.value = record.note ?? ''
}

async function deleteRecord(record: WeightRecord) {
  if (!confirm('确定删除该记录？')) return
  const { error } = await supabase.from('body_weight_records').delete().eq('id', record.id)
  if (!error) await loadRecords()
}

const sortedAsc = computed<WeightRecord[]>(() =>
  [...records.value].sort((a, b) => a.recorded_on.localeCompare(b.recorded_on)),
)

const stats = computed(() => {
  if (sortedAsc.value.length === 0) return null
  const weights = sortedAsc.value.map((record) => record.weight_kg)
  return {
    latest: sortedAsc.value[sortedAsc.value.length - 1].weight_kg,
    min: Math.min(...weights),
    max: Math.max(...weights),
    average: average(weights),
  }
})

const todayWeight = computed(() => {
  const record = records.value.find((item) => item.recorded_on === todayStr)
  return record ? record.weight_kg : null
})

const daySeries = computed<SeriesPoint[]>(() => {
  const start = new Date()
  start.setDate(start.getDate() - 29)
  const startStr = localDateString(start)
  return sortedAsc.value
    .filter((record) => record.recorded_on >= startStr)
    .map((record) => ({
      label: record.recorded_on.slice(5),
      value: record.weight_kg,
      date: record.recorded_on,
    }))
})

const monthSeries = computed<SeriesPoint[]>(() => {
  const groups = new Map<string, number[]>()
  for (const record of sortedAsc.value) {
    const key = record.recorded_on.slice(0, 7)
    const list = groups.get(key)
    if (list) list.push(record.weight_kg)
    else groups.set(key, [record.weight_kg])
  }
  return [...groups.keys()]
    .sort()
    .slice(-12)
    .map((key) => ({
      label: key,
      value: Number(average(groups.get(key) ?? []).toFixed(1)),
      date: key,
    }))
})

const yearSeries = computed<SeriesPoint[]>(() => {
  const groups = new Map<string, number[]>()
  for (const record of sortedAsc.value) {
    const key = record.recorded_on.slice(0, 4)
    const list = groups.get(key)
    if (list) list.push(record.weight_kg)
    else groups.set(key, [record.weight_kg])
  }
  return [...groups.keys()]
    .sort()
    .map((key) => ({
      label: key,
      value: Number(average(groups.get(key) ?? []).toFixed(1)),
      date: key,
    }))
})

function buildChart(series: SeriesPoint[]): ChartGeom {
  if (series.length === 0) {
    return { points: [], area: '', line: '', maxLabel: '', minLabel: '', firstLabel: '', lastLabel: '' }
  }

  let lo = Infinity
  let hi = -Infinity
  for (const point of series) {
    lo = Math.min(lo, point.value)
    hi = Math.max(hi, point.value)
  }
  if (lo === hi) {
    lo -= 1
    hi += 1
  }
  const span = hi - lo
  lo -= span * 0.18
  hi += span * 0.18

  const innerH = CHART_H - PAD_TOP - PAD_BOTTOM
  const usableW = CHART_W - PAD_X * 2
  const points: ChartPoint[] = series.map((point, index) => {
    const x = PAD_X + (series.length === 1 ? usableW / 2 : (usableW / (series.length - 1)) * index)
    const y = PAD_TOP + (1 - (point.value - lo) / (hi - lo)) * innerH
    return { x, y, value: point.value }
  })

  const line = points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ')
  const baseline = CHART_H - PAD_BOTTOM
  const first = points[0]
  const last = points[points.length - 1]
  let area = ''
  if (points.length > 1) {
    area = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`
    for (let i = 1; i < points.length; i += 1) {
      area += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`
    }
    area += ` L ${last.x.toFixed(1)} ${baseline} L ${first.x.toFixed(1)} ${baseline} Z`
  }

  return {
    points,
    area,
    line,
    maxLabel: hi.toFixed(1),
    minLabel: lo.toFixed(1),
    firstLabel: series[0].label,
    lastLabel: series[series.length - 1].label,
  }
}

const dayChart = computed(() => buildChart(daySeries.value))
const monthChart = computed(() => buildChart(monthSeries.value))
const yearChart = computed(() => buildChart(yearSeries.value))

const deltaMap = computed<Record<string, number | null>>(() => {
  const map: Record<string, number | null> = {}
  sortedAsc.value.forEach((record, index) => {
    if (index === 0) {
      map[record.id] = null
    } else {
      map[record.id] = Number((record.weight_kg - sortedAsc.value[index - 1].weight_kg).toFixed(1))
    }
  })
  return map
})

function deltaText(value: number | null): string {
  if (value === null) return '—'
  if (value > 0) return `+${value.toFixed(1)}`
  return value.toFixed(1)
}

function deltaClass(value: number | null): string {
  if (value === null || value === 0) return 'delta-flat'
  return value < 0 ? 'delta-down' : 'delta-up'
}

onMounted(loadRecords)
</script>

<template>
  <div class="weight-log">
    <header class="wl-header">
      <div>
        <p class="wl-subtitle">健康生活 · 每日记录</p>
        <h1>体重记录</h1>
      </div>
    </header>

    <section class="wl-stats" aria-label="体重概览">
      <article class="wl-stat">
        <span class="wl-stat-label">最新体重</span>
        <span class="wl-stat-value">{{ stats ? `${stats.latest.toFixed(1)}` : '—' }} <small>kg</small></span>
      </article>
      <article class="wl-stat">
        <span class="wl-stat-label">最低</span>
        <span class="wl-stat-value">{{ stats ? `${stats.min.toFixed(1)}` : '—' }} <small>kg</small></span>
      </article>
      <article class="wl-stat">
        <span class="wl-stat-label">最高</span>
        <span class="wl-stat-value">{{ stats ? `${stats.max.toFixed(1)}` : '—' }} <small>kg</small></span>
      </article>
      <article class="wl-stat">
        <span class="wl-stat-label">平均</span>
        <span class="wl-stat-value">{{ stats ? `${stats.average.toFixed(1)}` : '—' }} <small>kg</small></span>
      </article>
    </section>

    <section v-if="canEdit" class="wl-form-card">
      <div class="wl-form-grid">
        <label class="wl-field">
          <span>体重（kg）</span>
          <input v-model="formWeight" type="number" min="0.1" step="0.1" inputmode="decimal" placeholder="如 72.5" @keyup.enter="saveRecord" />
        </label>
        <label class="wl-field">
          <span>日期</span>
          <input v-model="formDate" type="date" />
        </label>
        <label class="wl-field wl-field-note">
          <span>备注</span>
          <input v-model="formNote" type="text" placeholder="可选" @keyup.enter="saveRecord" />
        </label>
      </div>
      <div class="wl-form-actions">
        <button v-if="editingId" class="wl-btn wl-btn-ghost" type="button" @click="resetForm">
          <X class="h-4 w-4" />
          取消
        </button>
        <button class="wl-btn wl-btn-primary" type="button" :disabled="saving" @click="saveRecord">
          <Save v-if="editingId" class="h-4 w-4" />
          <Plus v-else class="h-4 w-4" />
          {{ saving ? '保存中…' : editingId ? '保存修改' : '记录' }}
        </button>
      </div>
    </section>

    <p class="wl-today">
      今日体重：
      <strong>{{ todayWeight !== null ? `${todayWeight.toFixed(1)} kg` : 'xxx' }}</strong>
    </p>

    <section class="wl-charts" aria-label="体重趋势">
      <article class="wl-chart-card">
        <div class="wl-chart-head">
          <h2>日</h2>
          <p>近 30 天</p>
        </div>
        <svg v-if="dayChart.points.length" class="wl-chart" viewBox="0 0 320 150" role="img" aria-label="日视图">
          <defs>
            <linearGradient id="wl-day" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.18" />
              <stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
            </linearGradient>
          </defs>
          <path v-if="dayChart.area" :d="dayChart.area" fill="url(#wl-day)" />
          <polyline :points="dayChart.line" class="wl-chart-line" />
          <circle v-for="(point, i) in dayChart.points" :key="i" :cx="point.x" :cy="point.y" r="2.4" class="wl-chart-dot">
            <title>{{ point.value.toFixed(1) }} kg</title>
          </circle>
          <text x="2" y="11" class="wl-axis">{{ dayChart.maxLabel }}</text>
          <text x="2" y="125" class="wl-axis">{{ dayChart.minLabel }}</text>
          <text x="10" y="146" class="wl-axis">{{ dayChart.firstLabel }}</text>
          <text x="310" y="146" class="wl-axis" text-anchor="end">{{ dayChart.lastLabel }}</text>
        </svg>
        <div v-else class="wl-chart-empty">暂无数据</div>
      </article>

      <article class="wl-chart-card">
        <div class="wl-chart-head">
          <h2>月</h2>
          <p>近 12 个月月均</p>
        </div>
        <svg v-if="monthChart.points.length" class="wl-chart" viewBox="0 0 320 150" role="img" aria-label="月视图">
          <defs>
            <linearGradient id="wl-month" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.18" />
              <stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
            </linearGradient>
          </defs>
          <path v-if="monthChart.area" :d="monthChart.area" fill="url(#wl-month)" />
          <polyline :points="monthChart.line" class="wl-chart-line" />
          <circle v-for="(point, i) in monthChart.points" :key="i" :cx="point.x" :cy="point.y" r="2.4" class="wl-chart-dot">
            <title>{{ point.value.toFixed(1) }} kg</title>
          </circle>
          <text x="2" y="11" class="wl-axis">{{ monthChart.maxLabel }}</text>
          <text x="2" y="125" class="wl-axis">{{ monthChart.minLabel }}</text>
          <text x="10" y="146" class="wl-axis">{{ monthChart.firstLabel }}</text>
          <text x="310" y="146" class="wl-axis" text-anchor="end">{{ monthChart.lastLabel }}</text>
        </svg>
        <div v-else class="wl-chart-empty">暂无数据</div>
      </article>

      <article class="wl-chart-card">
        <div class="wl-chart-head">
          <h2>年</h2>
          <p>历年平均</p>
        </div>
        <svg v-if="yearChart.points.length" class="wl-chart" viewBox="0 0 320 150" role="img" aria-label="年视图">
          <defs>
            <linearGradient id="wl-year" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.18" />
              <stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
            </linearGradient>
          </defs>
          <path v-if="yearChart.area" :d="yearChart.area" fill="url(#wl-year)" />
          <polyline :points="yearChart.line" class="wl-chart-line" />
          <circle v-for="(point, i) in yearChart.points" :key="i" :cx="point.x" :cy="point.y" r="2.4" class="wl-chart-dot">
            <title>{{ point.value.toFixed(1) }} kg</title>
          </circle>
          <text x="2" y="11" class="wl-axis">{{ yearChart.maxLabel }}</text>
          <text x="2" y="125" class="wl-axis">{{ yearChart.minLabel }}</text>
          <text x="10" y="146" class="wl-axis">{{ yearChart.firstLabel }}</text>
          <text x="310" y="146" class="wl-axis" text-anchor="end">{{ yearChart.lastLabel }}</text>
        </svg>
        <div v-else class="wl-chart-empty">暂无数据</div>
      </article>
    </section>

    <section class="wl-records">
      <div class="wl-records-head">
        <h2>最近记录</h2>
        <span>{{ records.length }} 条</span>
      </div>

      <div v-if="loading" class="wl-empty">加载中…</div>
      <div v-else-if="records.length === 0" class="wl-empty">暂无记录</div>
      <ul v-else class="wl-record-list">
        <li v-for="record in records" :key="record.id" class="wl-record">
          <div class="wl-record-main">
            <span class="wl-record-date">{{ record.recorded_on }}</span>
            <span class="wl-record-weight">{{ record.weight_kg.toFixed(1) }} kg</span>
            <span class="wl-record-delta" :class="deltaClass(deltaMap[record.id])">
              {{ deltaText(deltaMap[record.id]) }} kg
            </span>
          </div>
          <span v-if="record.note" class="wl-record-note">{{ record.note }}</span>
          <div v-if="canEdit" class="wl-record-actions">
            <button type="button" class="wl-icon-btn" title="编辑" @click="startEdit(record)">
              <Pencil class="h-4 w-4" />
            </button>
            <button type="button" class="wl-icon-btn wl-icon-danger" title="删除" @click="deleteRecord(record)">
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.weight-log {
  width: min(920px, 100%);
  margin: 0 auto;
  padding-bottom: 24px;
}

.wl-header {
  padding: 2px 0 20px;
  border-bottom: 1px solid var(--surface-border);
}

.wl-subtitle {
  margin: 0 0 6px;
  color: var(--text-secondary);
  font-size: 13px;
}

.wl-header h1 {
  margin: 0;
  color: var(--text);
  font-size: clamp(25px, 3vw, 32px);
  line-height: 1.15;
  font-weight: 680;
  letter-spacing: 0;
}

.wl-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1px;
  margin-top: 18px;
  overflow: hidden;
  border: 1px solid var(--surface-border);
  border-radius: var(--radius);
  background: var(--surface-border);
}

.wl-stat {
  min-width: 0;
  padding: 16px 18px;
  background: var(--surface);
}

.wl-stat-label {
  display: block;
  color: var(--text-secondary);
  font-size: 12px;
}

.wl-stat-value {
  display: block;
  margin-top: 4px;
  color: var(--text);
  font-size: 22px;
  line-height: 1.2;
  font-weight: 680;
  font-variant-numeric: tabular-nums;
}

.wl-stat-value small {
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
}

.wl-form-card {
  margin-top: 18px;
  padding: 16px;
  border: 1px solid var(--surface-border);
  border-radius: var(--radius);
  background: var(--surface);
}

.wl-form-grid {
  display: grid;
  grid-template-columns: 130px 150px 1fr;
  gap: 14px;
}

.wl-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--text-secondary);
  font-size: 12px;
}

.wl-field input {
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--surface-border);
  border-radius: var(--radius-sm);
  background: var(--bg);
  color: var(--text);
  font-size: 14px;
  outline: none;
  transition: border-color .14s;
}

.wl-field input:focus {
  border-color: var(--accent);
}

.wl-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
}

.wl-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 600;
  transition: opacity .14s;
}

.wl-btn-primary {
  background: var(--accent);
  color: #fff;
}

.wl-btn-primary:disabled {
  opacity: .6;
}

.wl-btn-ghost {
  background: transparent;
  border: 1px solid var(--surface-border);
  color: var(--text-secondary);
}

.wl-today {
  margin: 16px 0 0;
  color: var(--text-secondary);
  font-size: 14px;
}

.wl-today strong {
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

.wl-charts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-top: 18px;
}

.wl-chart-card {
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--surface-border);
  border-radius: var(--radius);
  background: var(--surface);
}

.wl-chart-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 6px;
}

.wl-chart-head h2 {
  margin: 0;
  color: var(--text);
  font-size: 16px;
  font-weight: 680;
}

.wl-chart-head p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 12px;
}

.wl-chart {
  display: block;
  width: 100%;
  height: auto;
}

.wl-chart-line {
  fill: none;
  stroke: var(--accent);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.wl-chart-dot {
  fill: var(--accent);
}

.wl-axis {
  fill: var(--text-secondary);
  font-size: 10px;
}

.wl-chart-empty {
  display: grid;
  height: 150px;
  place-items: center;
  color: var(--text-secondary);
  font-size: 13px;
}

.wl-records {
  margin-top: 22px;
}

.wl-records-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
}

.wl-records-head h2 {
  margin: 0;
  color: var(--text);
  font-size: 17px;
  font-weight: 680;
}

.wl-records-head span {
  color: var(--text-secondary);
  font-size: 12px;
}

.wl-empty {
  padding: 28px 0;
  color: var(--text-secondary);
  font-size: 13px;
  text-align: center;
}

.wl-record-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.wl-record {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border: 1px solid var(--surface-border);
  border-radius: var(--radius);
  background: var(--surface);
}

.wl-record-main {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}

.wl-record-date {
  color: var(--text-secondary);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.wl-record-weight {
  color: var(--text);
  font-size: 15px;
  font-weight: 680;
  font-variant-numeric: tabular-nums;
}

.wl-record-delta {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.delta-flat {
  color: var(--text-secondary);
}

.delta-down {
  color: var(--v2-success, #22a06b);
}

.delta-up {
  color: var(--v2-danger, #d64545);
}

.wl-record-note {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--text-secondary);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wl-record-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.wl-icon-btn {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-secondary);
  transition: background .14s, color .14s;
}

.wl-icon-btn:hover {
  background: var(--nav-hover);
  color: var(--text);
}

.wl-icon-danger:hover {
  color: var(--v2-danger, #d64545);
}

@media (max-width: 768px) {
  .wl-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .wl-form-grid {
    grid-template-columns: 1fr 1fr;
  }

  .wl-field-note {
    grid-column: 1 / -1;
  }

  .wl-charts {
    grid-template-columns: 1fr;
  }
}
</style>
