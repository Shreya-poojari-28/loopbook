const HOOK = /\b(hooks?|needles?)\b/i;
const BUTTON =
  /\b(buttons?|eyes?|beads?|rings?|keyrings?|clasps?|zips?|zippers?|snaps?|magnets?|markers?)\b/i;

/** The drawing beside a material: a hook, a button for small parts, or yarn. */
export function materialKind(item) {
  if (HOOK.test(item)) return 'hook';
  return BUTTON.test(item) ? 'button' : 'yarn';
}
