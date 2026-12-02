/**
 * Generate `cordis.patch.yml` — 求是's tool face with English prose.
 *
 * The source is the generated `dsh-qiushi/cordis.patch.yml`. That file is itself a
 * generator output and must not be hand-edited, so this generator treats it as fixed
 * upstream text and applies a small set of increments, each with a fold-back check.
 *
 * ## Why the prose rows are replaced rather than re-stamped
 *
 * `dsh-qiushi` ships its prose INSIDE the preset: the persona is an inline YAML block,
 * and the methodology / crew rows read Chinese `.md` files at module load. Pointing the
 * preset at this package's own modules is the only way to change the language without
 * touching the upstream package.
 *
 * The increments:
 *
 * 1. Preset identity: `preset-qiushi` → `preset-qiushi-claude-en`, `id: qiushi` →
 *    `id: qiushi-claude-en`. Two presets sharing one id would make one of them
 *    unselectable.
 *
 * 2. The inline persona block → a row mounting `dsh-qiushi-claude-en` (this package),
 *    which registers the English persona over the same slot and mounts the tool shadow.
 *
 * 3. `dsh-qiushi/methodology` → `dsh-qiushi-claude-en/methodology`.
 *    `dsh-qiushi/crew` → `dsh-qiushi-claude-en/crew`.
 *
 * 4. The plan-mode section → the English text. Upstream ships Chinese here.
 *
 * 5. Drop `zcode-shell-hint`: it rewrites the `tool:bash` section to a fixed English
 *    constant at assemble time, which would override the shadow's blanked section. The
 *    sentence it corrects is folded into the `bash` tool description instead.
 *
 * 6. Enable `tool-fs-search` (`glob` / `grep`): Qiushi disables it, but the Claude tool
 *    face includes both and this package ships English descriptions for them.
 *
 * Compression stays on Qiushi's accumulative engine.
 * @module dsh-qiushi-claude-en/scripts/make-preset
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const PRESET_PATH = join(ROOT, 'cordis.patch.yml')

/** The preset identity this package contributes. */
export const PRESET = {
  rowId: 'preset-qiushi-claude-en',
  id: 'qiushi-claude-en',
  // Qiushi is 7, the Chinese Claude variant is 8; the English one sorts after both.
  order: 9,
  name: 'Qiushi · Claude (EN)',
  description: '求是 mode with English prose throughout: the Qiushi persona, methodology, crew dispatcher and native tool face are unchanged in behaviour, while the persona, methodology, crew flow, plan-mode section and 13 core tool descriptions are English. Context compaction stays on the Qiushi accumulative engine, which keeps multiple checkpoints; its summary prompt is the nine-section Claude Code one.',
}

/**
 * Escape a value for a YAML single-quoted scalar.
 *
 * The generated patch writes `description: '<text>'`, and inside a single-quoted YAML
 * scalar an apostrophe must be doubled. Writing `Qiushi's` verbatim ends the scalar early
 * and the loader rejects the whole overlay with "bad indentation of a mapping entry".
 * @param value - the raw text.
 * @returns the text with every `'` doubled.
 */
export function yamlSingleQuote(value) {
  return value.split("'").join("''")
}

/** Upstream identity, matched verbatim. */
const UPSTREAM = {
  rowId: 'preset-qiushi',
  id: 'qiushi',
  order: 7,
}

/** Locate the upstream patch. Sibling layout is the existing convention. */
export function qiushiPatchPath() {
  const file = join(ROOT, '..', 'dsh-qiushi', 'cordis.patch.yml')
  try {
    readFileSync(file)
  } catch {
    throw new Error('upstream patch not found: ' + file)
  }
  return file
}

/** Re-stamp the preset identity. Each line must match verbatim. */
export function renamePreset(text) {
  const substitutions = [
    ['    - id: ' + UPSTREAM.rowId + '\n', '    - id: ' + PRESET.rowId + '\n'],
    ['        id: ' + UPSTREAM.id + '\n', '        id: ' + PRESET.id + '\n'],
    ['        order: ' + UPSTREAM.order + '\n', '        order: ' + PRESET.order + '\n'],
  ]
  let out = text
  for (const [from, to] of substitutions) {
    if (!out.includes(from)) {
      throw new Error('preset identity line not found upstream: ' + JSON.stringify(from))
    }
    out = out.replace(from, to)
  }
  return out
}

/** Replace upstream's name / description lines. */
export function renamePresetLabels(text) {
  const nameLine = "        name: '求是模式'\n"
  const nameAt = text.indexOf(nameLine)
  if (nameAt === -1) throw new Error('upstream preset name line not found')
  if (text.indexOf(nameLine, nameAt + 1) !== -1) throw new Error('upstream preset name line appears more than once')
  let out = text.slice(0, nameAt) + "        name: '" + PRESET.name + "'\n" + text.slice(nameAt + nameLine.length)

  const descStart = out.indexOf("        description: 'ZCode 模式 + 求是方法论")
  if (descStart === -1) throw new Error('upstream preset description line not found')
  const descEnd = out.indexOf('\n', descStart)
  out = out.slice(0, descStart) + "        description: '" + yamlSingleQuote(PRESET.description) + "'" + out.slice(descEnd)
  return out
}

/** The inline persona row that upstream ships as a YAML block scalar. */
const PERSONA_ROW_START = '          - id: persona\n'
const PERSONA_ROW_END = '          - id: agent-instructions\n'

/** The row that replaces it: this package's own module, which registers the English persona. */
const PERSONA_ROW_REPLACEMENT = [
  '          - id: persona',
  "            name: 'dsh-qiushi-claude-en/persona'",
].join('\n')

/**
 * Replace upstream's inline Chinese persona block with a row mounting this package.
 *
 * Upstream embeds ~9 KB of Chinese prose directly in the patch. This package cannot reuse
 * that row, and it cannot edit upstream, so the row is swapped for one that resolves to
 * `index.js` — which registers the English persona over the same slot and mounts the
 * tool shadow.
 * @param text - the patch text.
 * @returns the patch with the persona row replaced.
 * @throws when the block is missing or appears twice.
 */
export function replacePersonaRow(text) {
  const start = text.indexOf(PERSONA_ROW_START)
  if (start === -1) throw new Error('persona row not found upstream')
  if (text.indexOf(PERSONA_ROW_START, start + 1) !== -1) throw new Error('persona row appears more than once')
  const end = text.indexOf(PERSONA_ROW_END, start)
  if (end === -1) throw new Error('agent-instructions row not found after the persona row')
  const original = text.slice(start, end)
  const patched = text.slice(0, start) + PERSONA_ROW_REPLACEMENT + '\n' + text.slice(end)
  // Fold back: restoring the block must recover the input exactly.
  if (patched.slice(0, start) + original + patched.slice(start + PERSONA_ROW_REPLACEMENT.length + 1) !== text) {
    throw new Error('persona row replacement touched bytes outside the row')
  }
  return patched
}

/**
 * Point the methodology and crew rows at this package.
 *
 * Both upstream modules read Chinese `.md` files at module load, so a re-stamp is not
 * enough — the row must resolve to a module that reads this package's files.
 * @param text - the patch text.
 * @returns the patch with both module paths swapped.
 * @throws when either line is missing or ambiguous.
 */
export function retargetProseRows(text) {
  const swaps = [
    ["            name: 'dsh-qiushi/methodology'", "            name: 'dsh-qiushi-claude-en/methodology'"],
    ["            name: 'dsh-qiushi/crew'", "            name: 'dsh-qiushi-claude-en/crew'"],
  ]
  let out = text
  for (const [from, to] of swaps) {
    const at = out.indexOf(from)
    if (at === -1) throw new Error('prose row not found upstream: ' + from.trim())
    if (out.indexOf(from, at + 1) !== -1) throw new Error('prose row appears more than once: ' + from.trim())
    out = out.slice(0, at) + to + out.slice(at + from.length)
  }
  return out
}

/**
 * Replace the plan-mode section body with the English text.
 *
 * The body is located by the `section: |` block under the `plan-mode` row and spans to the
 * first line with less indentation. Fold-back must recover the input.
 * @param text - the patch text.
 * @param englishBody - the English plan-mode prose, unindented.
 * @returns the patch with the English plan-mode section.
 * @throws when the row or block is missing, or the fold-back differs.
 */
export function swapPlanModeSection(text, englishBody) {
  const rowAt = text.indexOf('              - id: plan-mode\n')
  if (rowAt === -1) throw new Error('plan-mode row not found at indent 14')
  if (text.indexOf('              - id: plan-mode\n', rowAt + 1) !== -1) {
    throw new Error('plan-mode row appears more than once')
  }
  const sectionAt = text.indexOf('                  section: |\n', rowAt)
  if (sectionAt === -1) throw new Error('plan-mode section block not found under its row')
  const bodyStart = sectionAt + '                  section: |\n'.length
  const firstLineEnd = text.indexOf('\n', bodyStart)
  const firstLine = text.slice(bodyStart, firstLineEnd === -1 ? text.length : firstLineEnd)
  if (firstLine.trim() === '') throw new Error('plan-mode section body is empty')
  const bodyIndent = ' '.repeat(firstLine.length - firstLine.trimStart().length)
  // End of the block scalar: the first non-blank line indented less than the body.
  let cursor = bodyStart
  while (cursor < text.length) {
    const lineEnd = text.indexOf('\n', cursor)
    const line = text.slice(cursor, lineEnd === -1 ? text.length : lineEnd)
    if (line.trim() !== '' && !line.startsWith(bodyIndent)) break
    if (lineEnd === -1) { cursor = text.length; break }
    cursor = lineEnd + 1
  }
  const original = text.slice(bodyStart, cursor)
  const replacement = englishBody
    .split('\n')
    .map((line) => (line.trim() === '' ? '' : bodyIndent + line))
    .join('\n') + '\n'
  const patched = text.slice(0, bodyStart) + replacement + text.slice(cursor)
  // Fold back: removing exactly the insertion must recover the input.
  if (patched.slice(0, bodyStart) + original + patched.slice(bodyStart + replacement.length) !== text) {
    throw new Error('plan-mode swap touched bytes outside the block')
  }
  return patched
}

/** Upstream gates `tool-fs-search`; the Claude tool face needs `glob` / `grep`. */
const FS_SEARCH_GATED = [
  '          - id: tool-fs-search',
  "            name: '@deepseek-ai/dsh-tool-fs-search'",
  '            disabled: true',
  '            config:',
].join('\n')

const FS_SEARCH_ENABLED = [
  '          - id: tool-fs-search',
  "            name: '@deepseek-ai/dsh-tool-fs-search'",
  '            config:',
].join('\n')

/** Enable `tool-fs-search` (`glob` / `grep`). */
export function enableFsSearchRow(text) {
  const at = text.indexOf(FS_SEARCH_GATED)
  if (at === -1) throw new Error('tool-fs-search disabled row not found; upstream layout changed')
  if (text.indexOf(FS_SEARCH_GATED, at + 1) !== -1) throw new Error('tool-fs-search row appears more than once')
  const patched = text.slice(0, at) + FS_SEARCH_ENABLED + text.slice(at + FS_SEARCH_GATED.length)
  if (patched.slice(0, at) + FS_SEARCH_GATED + patched.slice(at + FS_SEARCH_ENABLED.length) !== text) {
    throw new Error('enabling tool-fs-search touched bytes outside the row')
  }
  return patched
}

/** The `zcode-shell-hint` row, dropped because it rewrites `tool:bash` at assemble time. */
const SHELL_HINT_ROW = [
  '          - id: zcode-shell-hint',
  "            name: 'dsh-zcode-mode/shell-hint'",
].join('\n')

/** Drop the `zcode-shell-hint` row. */
export function dropShellHintRow(text) {
  const at = text.indexOf(SHELL_HINT_ROW)
  if (at === -1) throw new Error('zcode-shell-hint row not found')
  if (text.indexOf(SHELL_HINT_ROW, at + 1) !== -1) throw new Error('zcode-shell-hint row appears more than once')
  const patched = text.slice(0, at) + text.slice(at + SHELL_HINT_ROW.length + 1)
  if (patched.slice(0, at) + SHELL_HINT_ROW + '\n' + patched.slice(at) !== text) {
    throw new Error('dropping shell-hint touched bytes outside the row')
  }
  return patched
}

/** Replace upstream's generated-file header with this package's. */
export function replaceHeader(text) {
  const anchor = '- insert:\n'
  const at = text.indexOf(anchor)
  if (at === -1) throw new Error('`- insert:` anchor not found')
  const header = [
    '# Qiushi · Claude (EN) — the Qiushi tool face with English prose throughout.',
    '#',
    '# Generated by `npm run preset`; the only writer is scripts/make-preset.mjs.',
    '#   persona / methodology / crew / tool rows : dsh-qiushi/cordis.patch.yml (upstream, unchanged)',
    '#   13 tool descriptions + shadow engine     : dsh-claude-preset (referenced, not copied)',
    '#   English prose                            : text/*.md and crew.js in this package',
    '#',
    '# Increments over the Qiushi preset:',
    '#',
    '# 1. Preset identity is qiushi-claude-en, sorted after both Chinese presets.',
    '#',
    '# 2. The inline Chinese persona block is replaced by a row mounting this package,',
    '#    which registers text/persona.md over the same slot. Its `write` guidance stays in',
    '#    the tool:write section because dsh-write-eol owns that registration.',
    '#',
    '# 3. The methodology and crew rows point at this package: both upstream modules read',
    '#    Chinese .md files at module load, so re-stamping the name is not enough.',
    '#',
    '# 4. The plan-mode section carries the English text. Upstream ships Chinese here.',
    '#',
    '# 5. `zcode-shell-hint` is dropped: it rewrites the tool:bash section to a fixed',
    '#    English constant at assemble time, which would override the shadowed-empty',
    '#    section. The sentence it corrects is folded into the bash tool description.',
    '#',
    '# 6. `tool-fs-search` (glob / grep) is enabled: the Claude tool face includes both,',
    '#    and this package ships English descriptions for them.',
    '#',
    '# Compression stays on Qiushi\'s accumulative engine, not Claude\'s nine-section one.',
    '',
  ].join('\n')
  return header + text.slice(at)
}

/** The English plan-mode prose this package ships, unindented. */
export const PLAN_MODE_FILE = join(ROOT, 'text', 'plan-mode.md')

/** The upstream compaction row this preset anchors on, when it carries no summary row. */
const MAX_CHECKPOINTS_ROW = '                  maxCheckpoints: 4\n'

/** The summary prompt variant this preset selects. */
const SUMMARY_DETAIL_ROW = '                  summaryDetail: claude-en-chain\n'

/** Any upstream `summaryDetail` row, whatever value it names. */
const SUMMARY_DETAIL_ANY = /^ {18}summaryDetail: [^\n]*\n/gm

/**
 * Select the English chain summary prompt for this preset.
 *
 * Upstream now ships `summaryDetail: claude-zh-chain` (see `dsh-zcode`'s
 * `COMPACTION_ENGINE_ROW`), so this must *replace* that row rather than add a second
 * one: duplicate YAML keys resolve by implementation, and the worst case is an
 * all-English preset summarizing in Chinese. The insert path stays for older upstreams
 * that carry no summary row at all.
 * @param text - patch text.
 * @returns the patch with this preset's summary variant selected.
 * @throws when the row is duplicated, or the insert anchor is absent or ambiguous.
 */
export function selectSummaryLanguage(text) {
  const found = [...text.matchAll(SUMMARY_DETAIL_ANY)]
  if (found.length > 1) throw new Error('summaryDetail row appears more than once; upstream layout changed')
  if (found.length === 1) {
    const existing = found[0][0]
    if (existing === SUMMARY_DETAIL_ROW) return text
    // Replacing the whole matched line cannot touch neighbouring bytes.
    return text.replace(existing, SUMMARY_DETAIL_ROW)
  }
  const at = text.indexOf(MAX_CHECKPOINTS_ROW)
  if (at === -1) throw new Error('compaction row anchor not found; upstream layout changed')
  if (text.indexOf(MAX_CHECKPOINTS_ROW, at + 1) !== -1) throw new Error('maxCheckpoints row appears more than once')
  const patched = text.slice(0, at) + SUMMARY_DETAIL_ROW + text.slice(at)
  // Fold back: removing the new row must reproduce the input byte for byte.
  if (patched.slice(0, at) + patched.slice(at + SUMMARY_DETAIL_ROW.length) !== text) {
    throw new Error('selecting the summary language touched bytes outside the anchor')
  }
  return patched
}

/**
 * Render the complete patch.
 * @param source - upstream patch text.
 * @param planModeEnglish - English plan-mode prose, unindented.
 * @returns this package's patch text.
 */
export function render(source, planModeEnglish) {
  return replaceHeader(
    dropShellHintRow(
      enableFsSearchRow(
        swapPlanModeSection(
          retargetProseRows(
            replacePersonaRow(
              selectSummaryLanguage(
                renamePresetLabels(
                  renamePreset(source),
                ),
              ),
            ),
          ),
          planModeEnglish,
        ),
      ),
    ),
  )
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename)
if (isMain) {
  const file = qiushiPatchPath()
  const source = readFileSync(file, 'utf8')
  const planModeEnglish = readFileSync(PLAN_MODE_FILE, 'utf8').trim()
  const out = render(source, planModeEnglish)
  writeFileSync(PRESET_PATH, out)
  if (render(source, planModeEnglish) !== out) process.stdout.write('WARNING: generator is not byte-idempotent\n')
  process.stdout.write('wrote cordis.patch.yml (' + out.length + ' chars) from ' + file + '\n')
}
