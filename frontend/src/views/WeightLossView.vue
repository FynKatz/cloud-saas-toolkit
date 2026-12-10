<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { resolveWeightLossPeriod, weightLossPeriods } from '../data/weight-loss/periods'

const route = useRoute()
const router = useRouter()

const period = computed(() => resolveWeightLossPeriod(route.query.period))

function selectPeriod(id: string) {
  if (id === period.value.id) return
  router.push({ query: { period: id } })
}

function splitTopLevel(text: string): string[] {
  const items: string[] = []
  let depth = 0
  let start = 0

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (char === '（' || char === '(') {
      depth += 1
    } else if (char === '）' || char === ')') {
      depth = Math.max(0, depth - 1)
    } else if (char === '、' && depth === 0) {
      items.push(text.slice(start, i).trim())
      start = i + 1
    }
  }

  items.push(text.slice(start).trim())
  return items.filter(Boolean)
}

function massParts(mass: number) {
  const total = mass / 50
  const full = Math.floor(total)
  const partial = total - full
  const partialWidth = partial > 0 ? Math.max(3, Math.round(11 * partial)) : 0
  return { full, partialWidth }
}

function massBlockStyle(mass: number, index: number) {
  const { full } = massParts(mass)

  if (full > 1) {
    const t = full > 1 ? Math.min(index / (full - 1), 1) : 0
    const lightness = 44 + t * 38
    return {
      backgroundColor: `hsl(158 52% ${lightness}%)`,
    }
  }

  if (mass >= 150) {
    return { backgroundColor: 'var(--mass-mid)' }
  }

  return { backgroundColor: 'var(--mass-low)' }
}

function massPartialStyle(mass: number) {
  const { full, partialWidth } = massParts(mass)
  const fill =
    full > 1
      ? massBlockStyle(mass, Math.max(0, full - 1))
      : { backgroundColor: mass >= 150 ? 'var(--mass-mid-soft)' : 'var(--mass-low-soft)' }

  return {
    width: `${partialWidth}px`,
    opacity: full > 1 ? 0.48 : undefined,
    ...fill,
  }
}
</script>

<template>
  <div class="weight-page">
    <header class="weight-header">
      <div class="weight-heading">
        <p class="weight-subtitle">{{ period.subtitle }}</p>
        <h1>{{ period.title }}</h1>
      </div>

      <nav
        v-if="weightLossPeriods.length > 1"
        class="period-tabs"
        aria-label="方案阶段"
      >
        <button
          v-for="item in weightLossPeriods"
          :key="item.id"
          class="period-tab"
          :class="{ active: item.id === period.id }"
          :aria-pressed="item.id === period.id"
          @click="selectPeriod(item.id)"
        >
          {{ item.label }}
        </button>
      </nav>
      <span v-else class="period-chip">{{ period.label }}</span>
    </header>

    <section class="summary-grid" aria-label="每日供给">
      <article v-for="item in period.dailySupply" :key="item.label" class="summary-cell">
        <span class="summary-label">{{ item.label }}</span>
        <span class="summary-value">{{ item.value }} <small>{{ item.unit }}</small></span>
      </article>
    </section>

    <div class="plan-note">{{ period.planNote }}</div>

    <div class="goal-line">
      <span v-for="goal in period.goals" :key="goal.label">
        <strong>{{ goal.label }}</strong>：{{ goal.value }}
      </span>
    </div>

    <section class="content-section">
      <div class="section-heading">
        <h2>医院方案汇总</h2>
        <p>主食、蛋白质、蔬菜均按生重计算</p>
      </div>
      <div class="table-card">
        <div class="table-scroll">
          <table class="meal-table">
            <thead>
              <tr>
                <th v-for="column in period.hospitalColumns" :key="column">{{ column }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in period.hospitalRows" :key="row.meal">
                <th scope="row" class="meal-name">{{ row.meal }}</th>
                <td>{{ row.staple ?? '—' }}</td>
                <td>{{ row.protein ?? '—' }}</td>
                <td>{{ row.vegetable ?? '—' }}</td>
                <td>{{ row.fruit ?? '—' }}</td>
                <td>{{ row.other ?? '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="content-section">
      <div class="section-heading">
        <h2>食物交换份速查</h2>
        <p>1份90kcal</p>
      </div>
      <div class="table-card">
        <div class="table-scroll">
          <table class="exchange-table">
            <thead>
              <tr>
                <th v-for="column in period.exchangeColumns" :key="column.heading">
                  {{ column.heading }}
                  <span>{{ column.note }}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, rowIndex) in period.exchangeRows" :key="`exchange-${rowIndex}`">
                <td
                  v-for="(cell, cellIndex) in row.cells"
                  :key="`exchange-${rowIndex}-${cellIndex}`"
                  class="exchange-cell"
                >
                  <template v-if="cell.list">
                    <span class="list-label">{{ cell.listLabel }}</span>
                    <div class="mass-list">
                      <div v-for="item in cell.list" :key="item.name" class="mass-list-row">
                        <span>{{ item.name }}</span>
                        <span class="mass-line">
                          <strong>{{ item.mass }}g</strong>
                          <span class="mass-blocks" aria-hidden="true">
                            <span
                              v-for="n in massParts(item.mass).full"
                              :key="n"
                              class="mass-block"
                              :style="massBlockStyle(item.mass, n - 1)"
                            />
                            <span
                              v-if="massParts(item.mass).partialWidth"
                              class="mass-block is-partial"
                              :style="massPartialStyle(item.mass)"
                            />
                          </span>
                        </span>
                      </div>
                    </div>
                  </template>
                  <template v-else-if="cell.mass !== undefined">
                    <span class="mass-line">
                      <strong>{{ cell.mass }}g</strong>
                      <span class="mass-blocks" aria-hidden="true">
                        <span
                          v-for="n in massParts(cell.mass).full"
                          :key="n"
                          class="mass-block"
                          :style="massBlockStyle(cell.mass, n - 1)"
                        />
                        <span
                          v-if="massParts(cell.mass).partialWidth"
                          class="mass-block is-partial"
                          :style="massPartialStyle(cell.mass)"
                        />
                      </span>
                    </span>
                    <div v-if="cell.text" class="food-tags">
                      <span v-for="tag in splitTopLevel(cell.text)" :key="tag" class="food-tag">
                        {{ tag }}
                      </span>
                    </div>
                  </template>
                  <span v-else class="empty-cell">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="fruit-heading">
        <h3>水果</h3>
        <p>{{ period.fruitNote }}</p>
      </div>
      <div class="table-card">
        <div class="table-scroll">
          <table class="fruit-table">
            <thead>
              <tr>
                <th>食物</th>
                <th>1 份重量</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in period.fruitRows" :key="row.name">
                <td>
                  <div class="food-tags">
                    <span v-for="tag in splitTopLevel(row.name)" :key="tag" class="food-tag">
                      {{ tag }}
                    </span>
                  </div>
                </td>
                <td>
                  <span class="mass-line">
                    <strong>{{ row.mass }}g</strong>
                    <span class="mass-blocks" aria-hidden="true">
                      <span
                        v-for="n in massParts(row.mass).full"
                        :key="n"
                        class="mass-block"
                        :style="massBlockStyle(row.mass, n - 1)"
                      />
                      <span
                        v-if="massParts(row.mass).partialWidth"
                        class="mass-block is-partial"
                        :style="massPartialStyle(row.mass)"
                      />
                    </span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="content-section">
      <div class="section-heading">
        <h2>注意事项</h2>
      </div>
      <ul class="note-list">
        <li v-for="note in period.notes" :key="note">{{ note }}</li>
      </ul>
    </section>

    <div class="mass-note">{{ period.massNote }}</div>
  </div>
</template>

<style scoped>
.weight-page {
  width: min(920px, 100%);
  margin: 0 auto;
  padding-bottom: 24px;
  --mass-low: #71c9a7;
  --mass-mid: #2f9e83;
  --mass-low-soft: #b9e6d8;
  --mass-mid-soft: #75cdb5;
}

.weight-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  padding: 2px 0 20px;
  border-bottom: 1px solid var(--surface-border);
}

.weight-heading {
  min-width: 0;
}

.weight-subtitle {
  margin: 0 0 6px;
  color: var(--text-secondary);
  font-size: 13px;
}

.weight-heading h1 {
  margin: 0;
  color: var(--text);
  font-size: clamp(25px, 3vw, 32px);
  line-height: 1.15;
  font-weight: 680;
  letter-spacing: 0;
}

.period-tabs {
  display: inline-flex;
  flex-shrink: 0;
  gap: 3px;
  padding: 3px;
  border: 1px solid var(--surface-border);
  border-radius: 99px;
  background: var(--surface);
}

.period-tab {
  border: 0;
  border-radius: 99px;
  padding: 7px 13px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 550;
  transition: background .14s, color .14s;
}

.period-tab:hover {
  color: var(--text);
}

.period-tab.active {
  background: var(--accent);
  color: #fff;
}

.period-chip {
  flex-shrink: 0;
  padding: 7px 13px;
  border: 1px solid var(--violet-line);
  border-radius: 99px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 13px;
  font-weight: 600;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1px;
  margin-top: 18px;
  overflow: hidden;
  border: 1px solid var(--surface-border);
  border-radius: var(--radius);
  background: var(--surface-border);
}

.summary-cell {
  min-width: 0;
  padding: 16px 18px;
  background: var(--surface);
}

.summary-label {
  display: block;
  color: var(--text-secondary);
  font-size: 12px;
}

.summary-value {
  display: block;
  margin-top: 4px;
  color: var(--text);
  font-size: 22px;
  line-height: 1.2;
  font-weight: 680;
  font-variant-numeric: tabular-nums;
}

.summary-value small {
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 500;
}

.plan-note {
  margin-top: 14px;
  padding: 11px 13px;
  border-left: 3px solid var(--accent);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  background: var(--accent-soft);
  color: var(--text);
  font-size: 13px;
  line-height: 1.65;
}

.goal-line {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin: 14px 0 0;
  color: var(--text-secondary);
  font-size: 13px;
}

.goal-line strong {
  color: var(--text);
  font-weight: 620;
}

.content-section {
  margin-top: 26px;
}

.section-heading,
.fruit-heading {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 10px;
}

.section-heading h2,
.fruit-heading h3 {
  margin: 0;
  color: var(--text);
  font-size: 20px;
  line-height: 1.25;
  font-weight: 680;
  letter-spacing: 0;
}

.section-heading p,
.fruit-heading p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 12px;
}

.fruit-heading {
  margin-top: 22px;
}

.fruit-heading h3 {
  font-size: 17px;
}

.fruit-heading p {
  line-height: 1.55;
}

.table-card {
  overflow: hidden;
  border: 1px solid var(--surface-border);
  border-radius: var(--radius);
  background: var(--surface);
}

.table-scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

th,
td {
  padding: 10px 11px;
  border-bottom: 1px solid var(--surface-border);
  text-align: left;
  vertical-align: top;
}

thead th {
  background: var(--accent-soft);
  color: var(--text);
  font-size: 12px;
  font-weight: 650;
  white-space: nowrap;
}

thead th span {
  display: block;
  margin-top: 4px;
  color: var(--text-secondary);
  font-size: 11px;
  font-weight: 500;
  white-space: normal;
}

tbody tr:last-child th,
tbody tr:last-child td {
  border-bottom: 0;
}

.meal-table th.meal-name {
  min-width: 72px;
  color: var(--text);
  background: transparent;
  font-weight: 650;
  white-space: nowrap;
}

.exchange-table td {
  width: 33.333%;
  min-width: 220px;
}

.fruit-table td:first-child {
  width: 70%;
}

.fruit-table td:last-child {
  width: 30%;
}

.mass-line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 18px;
}

.mass-line strong {
  flex: 0 0 auto;
  min-width: 43px;
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.mass-blocks {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
}

.mass-block {
  width: 11px;
  height: 11px;
  border-radius: 2px;
  background: var(--violet-solid);
}

.mass-block.is-partial {
  background: var(--violet-line);
}

:global(html.dark) .weight-page {
  --mass-low: #63b99a;
  --mass-mid: #40c2a5;
  --mass-low-soft: #72bca8;
  --mass-mid-soft: #58bcae;
}

.food-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 8px;
}

.food-tag {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 1px 7px;
  border: 1px solid var(--violet-line);
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  color: var(--text);
  font-size: 12px;
  line-height: 1.45;
}

.list-label {
  display: inline-block;
  margin-bottom: 8px;
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
}

.mass-list {
  display: grid;
  gap: 8px;
}

.mass-list-row {
  display: grid;
  grid-template-columns: 82px 1fr;
  gap: 8px;
  align-items: center;
}

.mass-list-row > span:first-child {
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.35;
}

.empty-cell {
  color: var(--text-secondary);
}

.note-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.note-list li {
  position: relative;
  padding: 11px 13px 11px 30px;
  border: 1px solid var(--surface-border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  line-height: 1.6;
}

.note-list li::before {
  content: '';
  position: absolute;
  left: 13px;
  top: 17px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}

.mass-note {
  margin-top: 18px;
  padding: 13px 15px;
  border-left: 3px solid var(--accent);
  background: var(--accent-soft);
  color: var(--text);
  font-size: 13px;
  line-height: 1.6;
}

@media (max-width: 700px) {
  .weight-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 14px;
  }

  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .summary-cell {
    padding: 14px;
  }

  .exchange-table td {
    min-width: 190px;
  }

  .mass-list-row {
    grid-template-columns: 76px 1fr;
  }
}

@media (max-width: 480px) {
  .section-heading,
  .fruit-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 5px;
  }

  .fruit-table td:first-child {
    width: 62%;
  }

  .fruit-table td:last-child {
    width: 38%;
  }
}
</style>
