/**
 * `dsh-qiushi-claude-en/methodology` — the 求是 methodology as one prompt section.
 *
 * Same behaviour as `dsh-qiushi/methodology`: one frame section above the persona. The
 * difference is only the prose — this package ships the English text, while
 * `dsh-qiushi` ships the Chinese one. It reads its own `text/methodology.md`, so the two
 * presets cannot silently swap text.
 *
 * ## Why a section at order -400 instead of appending to the persona
 *
 * The methodology is a FRAME: it says how to decide what to do. The persona that follows
 * says how to do it. A frame read after the rules it frames arrives as a correction, so
 * this section sits before the persona (`DEPLOYMENT_PERSONA_PREFIX`, 0) while
 * `HARNESS_IDENTITY` (-1000) keeps the very first word.
 *
 * ## Why a plain section and not the assembly waterfall
 *
 * This row only ADDS text; it does not rewrite what another row contributed.
 * `section()` is scope-aware on its own, so the `system-prompt/assemble` waterfall that
 * `zcode-shell-hint` needs (a same-layer re-registration throws) would cost a full
 * assembly copy for no benefit.
 *
 * @module dsh-qiushi-claude-en/methodology
 */

import { readFileSync } from 'node:fs'

export const name = 'qiushi-claude-en-methodology'

/** The one registry this row reads. */
export const inject = ['systemPrompt']

/** Section name; unique within the preset's layer, so no sibling can collide with it. */
export const SECTION_NAME = 'qiushi:methodology'

/**
 * Placement: before the persona at 0.
 *
 * Written as a number rather than derived from a named slot because the harness has no
 * slot between `HARNESS_IDENTITY` and `DEPLOYMENT_PERSONA_PREFIX`.
 */
export const SECTION_ORDER = -400

/** The methodology prose, read once at module load. */
export const SECTION_TEXT = readFileSync(new URL('./text/methodology.md', import.meta.url), 'utf8').trim()

/**
 * Register the frame for the mounting scope.
 * @param ctx - the plugin context; its scope decides which preset is affected
 */
export function apply(ctx) {
  ctx.systemPrompt.section({
    name: SECTION_NAME,
    order: SECTION_ORDER,
    interpolate: false,
    text: SECTION_TEXT,
  })
}
