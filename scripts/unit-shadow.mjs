/**
 * Verify `mountToolShadow` registers the English tool descriptions on this preset.
 *
 * No session and no model: a fake `shadowCtx` records what gets registered, so the checks
 * are about behaviour rather than about the engine's internals.
 * @module dsh-qiushi-claude-en/scripts/unit-shadow
 */

import { mountToolShadow } from 'dsh-claude-preset/shadow'
import { SHADOWED_PROMPT_SECTIONS, TOOL_DESCRIPTION_BUILDERS } from 'dsh-claude-preset/tool-descriptions'

const PRESET_ID = 'qiushi-claude-en'

/**
 * The preset the fake agent claims to be bound to.
 *
 * Kept separate from `PRESET_ID` on purpose: if both were the same constant, mistyping the
 * `presetId` passed to the engine would also change what `composedPreset()` returns, and
 * the check would pass regardless.
 */
const AGENT_PRESET_ID = 'qiushi-claude-en'

/** A base definition carrying English placeholder text, so a swap is visible. */
function baseTool(toolName) {
  return { name: toolName, description: `PLACEHOLDER ${toolName}`, inputSchema: { type: 'object' } }
}

function buildHarness() {
  const baseTools = new Map()
  for (const toolName of Object.keys(TOOL_DESCRIPTION_BUILDERS)) baseTools.set(toolName, baseTool(toolName))

  const registered = []
  const sections = []

  const agent = {
    ctx: {
      tools: {
        register(def) {
          registered.push({ name: def.name, description: def.description })
          return () => {}
        },
      },
      systemPrompt: {
        section(spec) {
          sections.push(spec)
          return () => {}
        },
      },
      effect(fn) {
        const dispose = fn()
        return () => { if (typeof dispose === 'function') dispose() }
      },
    },
  }

  const shadowCtx = {
    logger: { warn: (message) => console.log('WARN', message) },
    get: () => undefined,
    tools: { get: (toolName) => baseTools.get(toolName) },
    systemPrompt: { getSectionOrder: () => 100 },
    agents: { list: () => [agent], get: () => agent },
    agentPresets: {
      composedPreset: () => AGENT_PRESET_ID,
      acquireScope: async () => ({ key: 'test-scope', [Symbol.asyncDispose]: async () => {} }),
    },
    on: () => () => {},
    effect(fn) {
      const dispose = fn()
      return () => { if (typeof dispose === 'function') dispose() }
    },
  }

  return { shadowCtx, registered, sections }
}

const { shadowCtx, registered, sections } = buildHarness()

mountToolShadow(shadowCtx, {
  presetId: PRESET_ID,
  builders: TOOL_DESCRIPTION_BUILDERS,
  sections: SHADOWED_PROMPT_SECTIONS,
  yieldedTools: { write: TOOL_DESCRIPTION_BUILDERS.write },
  loggerPrefix: 'qiushi-claude-en-prompt',
})

// The engine attaches to already-live agents in a microtask.
await new Promise((done) => setTimeout(done, 50))

const failures = []
const check = (ok, message) => { if (!ok) failures.push(message) }

const names = registered.map((record) => record.name).sort()
const expected = Object.keys(TOOL_DESCRIPTION_BUILDERS).filter((toolName) => toolName !== 'write').sort()
check(
  JSON.stringify(names) === JSON.stringify(expected),
  `registered tool set differs\n  expected: ${expected.join(',')}\n  actual:   ${names.join(',')}`,
)
check(
  registered.length === expected.length,
  `should register ${expected.length} tools (write yielded out of ${Object.keys(TOOL_DESCRIPTION_BUILDERS).length}), got ${registered.length}`,
)

/**
 * The one place a description must keep Chinese: the `code_search` tool emits this literal
 * marker when it truncates a block, so the English description has to quote it verbatim or
 * the model will not recognize what it sees in the output.
 */
const QUOTED_OUTPUT_MARKER = '省略第 a-b 行'

for (const record of registered) {
  check(
    record.description !== `PLACEHOLDER ${record.name}`,
    `${record.name} still carries the placeholder description`,
  )
  const withoutQuoted = record.description.split(QUOTED_OUTPUT_MARKER).join('')
  const cjk = (withoutQuoted.match(/[\u4e00-\u9fff]/g) ?? []).length
  check(
    cjk === 0,
    `${record.name} description carries ${cjk} CJK characters beyond the quoted output marker; this preset is English-only`,
  )
  check(record.description.length > 0, `${record.name} description is empty`)
}

const sectionNames = sections.map((section) => section.name).sort()
const expectedSections = SHADOWED_PROMPT_SECTIONS.map((section) => section.name).sort()
check(
  JSON.stringify(sectionNames) === JSON.stringify(expectedSections),
  `section set differs\n  expected: ${expectedSections.join(',')}\n  actual:   ${sectionNames.join(',')}`,
)
check(sections.length === expectedSections.length, `should handle ${expectedSections.length} sections, got ${sections.length}`)

for (const section of sections) {
  if (section.name === 'tool:write') {
    check(section.text.length > 0, 'tool:write should carry the English guidance, not be blank')
  } else {
    check(section.text === '', `${section.name} should be blanked, got ${section.text.length} chars`)
  }
}

if (failures.length > 0) {
  console.error('FAIL')
  for (const failure of failures) console.error(' -', failure)
  process.exit(1)
}

console.log('PASS')
console.log(`  tools: ${registered.length} (write yielded to dsh-write-eol), 0 CJK in any description`)
console.log(`  sections: ${sections.length} (${sections.filter((section) => section.text === '').length} blanked + tool:write keeps its English guidance)`)
console.log(`  sample bash: ${registered.find((record) => record.name === 'bash').description.slice(0, 60)}...`)
