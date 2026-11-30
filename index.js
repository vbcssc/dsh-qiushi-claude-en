/**
 * Qiushi · Claude (EN) — 求是's tool face with English prose throughout.
 *
 * This package exists so the prompt-language comparison has an English side that also
 * uses the Qiushi tools. It does three things that `dsh-qiushi` cannot do for it:
 *
 * 1. Replaces the persona text. `dsh-qiushi` ships a Chinese `text/persona.md` inside its
 *    generated patch; the preset row here is re-stamped by `scripts/make-preset.mjs` to
 *    point at this package instead, and this module registers the English prose over the
 *    deployment persona slot.
 *
 * 2. Replaces the methodology row, for the same reason — `dsh-qiushi/methodology` reads
 *    the Chinese `text/methodology.md` at module load, so the preset points at
 *    `dsh-qiushi-claude-en/methodology` instead.
 *
 * 3. Replaces the `dispatch_crew` row: `dsh-qiushi/crew` reads the Chinese
 *    `text/crew-flow.md` and emits Chinese tool descriptions and refusal messages, so the
 *    preset points at `dsh-qiushi-claude-en/crew`.
 *
 * On top of that it mounts the same tool-description shadow as the Claude presets, with
 * this preset's id, using the English descriptions.
 *
 * ## Page 1 / page 2 split
 *
 * The persona section and the tool-description shadow are both mounted here rather than in
 * two rows, because both are "the prompt is English" and splitting them would let one
 * point at a different preset id than the other.
 *
 * ## Why no `zcode-shell-hint`
 *
 * The generated patch drops that row: it rewrites the `tool:bash` section to a fixed
 * English constant at assemble time, which would override the shadow's blanked section.
 * The sentence it corrects ("only a non-zero exit produces `[exit code: N]`") is folded
 * into the `bash` tool description instead.
 * @module dsh-qiushi-claude-en
 */

import { readFileSync } from 'node:fs';

import { mountToolShadow } from 'dsh-claude-preset/shadow';
import { SHADOWED_PROMPT_SECTIONS, TOOL_DESCRIPTION_BUILDERS } from 'dsh-claude-preset/tool-descriptions';

/** Cordis plugin name. */
export const name = 'qiushi-claude-en-prompt';

/** The prompt registry this row contributes to. */
export const inject = ['systemPrompt'];

/** This preset's id, matching `config.id` in `cordis.patch.yml`. */
const PRESET_ID = 'qiushi-claude-en';

/** The English persona, read once at module load. */
const PERSONA_TEXT = readFileSync(new URL('./text/persona.md', import.meta.url), 'utf8').trim();

/**
 * Tools whose agent-scope registration belongs to another plugin, mapped to the English
 * guidance that moves into their (non-blanked) prompt section.
 *
 * `dsh-write-eol` is a profile-wide bundle that already registers `write` in every agent
 * scope to restore the target file's line endings. Two plugins cannot hold one name in one
 * layer, so this preset leaves `write` to it and carries the guidance in `tool:write`.
 */
const YIELDED_TOOLS = Object.freeze({ write: TOOL_DESCRIPTION_BUILDERS.write });

/**
 * Register the English persona and the scoped tool-description shadows.
 * @param ctx - an agent-scope context owned by the selected preset revision.
 */
export function apply(ctx) {
  // Empty text is dropped at render, so this only removes the harness identity line.
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'harness:identity',
    order: ctx.systemPrompt.getSectionOrder('HARNESS_IDENTITY'),
    text: '',
  }), 'qiushi-claude-en-prompt.identity()');

  ctx.effect(() => ctx.systemPrompt.section({
    name: 'deployment:persona-prefix',
    order: ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX'),
    // Literal prose: the text is shipped verbatim, so no {{variable}} scanning.
    text: PERSONA_TEXT,
    interpolate: false,
  }), 'qiushi-claude-en-prompt.persona()');

  ctx.inject(['tools', 'agents', 'agentPresets'], (shadowCtx) => {
    mountToolShadow(shadowCtx, {
      presetId: PRESET_ID,
      builders: TOOL_DESCRIPTION_BUILDERS,
      sections: SHADOWED_PROMPT_SECTIONS,
      yieldedTools: YIELDED_TOOLS,
      loggerPrefix: 'qiushi-claude-en-prompt',
    });
  });
}
