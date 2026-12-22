/**
 * Clicks a field and pastes `text` into it. Typing key by key re-renders the form for every
 * character, which adds up to seconds when every test file runs at once. Use user.type where
 * the keys themselves are what's being tested.
 */
export async function fill(user, field, text) {
  await user.click(field);
  await user.paste(text);
}
