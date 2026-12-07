/**
 * Verify the generated `cordis.patch.yml` meets this package's contract.
 *
 * The generator's fold-back checks prove each edit landed only where intended; they do not
 * prove the product is right. This script adds the product-side criteria.
 * @module dsh-qiushi-claude-en/scripts/check-patch
 */

import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const PATCH = join(ROOT, 'cordis.patch.yml')
const QIUSHI_PATCH = join(ROOT, '..', 'dsh-qiushi', 'cordis.patch.yml')

const text = readFileSync(PATCH, 'utf8')
const failures = []
const check = (ok, message) => { if (!ok) failures.push(message) }

/** The whole block under one `- id: X` row, up to the next sibling row. */
function rowBlock(source, id) {
  const at = source.indexOf('          - id: ' + id + '\n')
  if (at === -1) return undefined
  const next = source.indexOf('\n          - id: ', at + 1)
  return source.slice(at, next === -1 ? source.length : next + 1)
}

// 1. Preset identity
check(/^    - id: preset-qiushi-claude-en$/m.test(text), 'preset row id should be preset-qiushi-claude-en')
check(/^        id: qiushi-claude-en$/m.test(text), 'preset config.id should be qiushi-claude-en')
check(!/^        id: qiushi$/m.test(text), 'upstream id: qiushi must not survive — two presets cannot share an id')
check(/^        order: 9$/m.test(text), 'order should be 9, after both Chinese presets')

// 2. Persona row points at this package, and the inline Chinese block is gone
const persona = rowBlock(text, 'persona')
check(persona !== undefined, 'persona row should exist')
check(persona !== undefined && persona.includes("'dsh-qiushi-claude-en/persona'"), 'persona row should mount this package')
check(persona !== undefined && !persona.includes('prefix: |-'), 'the inline persona block should be gone')
check(!text.includes('你是在本 harness 中处理软件工程任务的编码代理'), 'no Chinese persona prose should remain in the patch')

// 3. Prose modules retargeted
check(text.includes("'dsh-qiushi-claude-en/methodology'"), 'methodology row should point at this package')
check(text.includes("'dsh-qiushi-claude-en/crew'"), 'crew row should point at this package')
check(!text.includes("'dsh-qiushi/methodology'"), 'upstream methodology module must not survive')
check(!text.includes("'dsh-qiushi/crew'"), 'upstream crew module must not survive')

// 4. plan-mode carries English prose
const planMode = rowBlock(text, 'plan-mode')
check(planMode !== undefined, 'plan-mode row should exist')
check(planMode !== undefined && planMode.includes('You are in plan mode.'), 'plan-mode body should be the English text')
check(planMode !== undefined && !/[\u4e00-\u9fff]/.test(planMode), 'plan-mode body should carry no CJK')

// 5. shell-hint dropped (check the row, not the header comment that explains why)
check(rowBlock(text, 'zcode-shell-hint') === undefined, 'zcode-shell-hint row should be dropped')
check(!text.includes("name: 'dsh-zcode-mode/shell-hint'"), 'shell-hint module row should be dropped')

// 6. tool-fs-search stays gated: glob / grep are not part of this tool face
const fsSearch = rowBlock(text, 'tool-fs-search')
check(fsSearch !== undefined, 'tool-fs-search row should exist')
check(fsSearch !== undefined && fsSearch.includes('disabled: true'), 'tool-fs-search should stay gated')

// 7. Every upstream row survives except the one intentional drop, and only one row is added
const qiushi = readFileSync(QIUSHI_PATCH, 'utf8')
const idsOf = (source) => [...source.matchAll(/^          - id: (\S+)$/gm)].map((m) => m[1])
const upstream = idsOf(qiushi)
const mine = new Set(idsOf(text))
for (const id of upstream) {
  if (id === 'zcode-shell-hint') continue
  check(mine.has(id), `upstream row ${id} is missing`)
}
for (const id of mine) {
  check(upstream.includes(id), `unexpected row ${id}`)
}

// 8. Compaction stays on Qiushi's engine
check(text.includes('compaction-accumulative'), 'compaction should stay on the accumulative engine')
check(!text.includes('dsh-claude-preset/compaction'), 'Claude\'s nine-section engine should not be mounted')

// 9. The python tool row stays, gated; its guard row is gone
check(text.includes("name: 'dsh-tool-python'"), 'tool-python row should stay, in its disabled form, so one value restores it')
check(/name: 'dsh-tool-python'\n\s+disabled: true/.test(text), 'tool-python row should carry disabled: true')
check(!text.includes("name: 'dsh-qiushi/python-guard'"), 'python-guard row should be absent: its denial message names the now-disabled python_run')

if (failures.length > 0) {
  console.error('FAIL — cordis.patch.yml does not meet the contract:')
  for (const message of failures) console.error(' -', message)
  process.exit(1)
}

console.log('PASS — cordis.patch.yml meets every criterion')
console.log(`  upstream rows ${upstream.length}, dropped 1 (shell-hint), ${mine.size} total`)
