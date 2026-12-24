/** Scrolls to a section and moves the focus to its heading (which needs `tabIndex={-1}`). */
export function goToSection(id) {
  const section = document.getElementById(id);
  section?.querySelector('h2')?.focus({ preventScroll: true });
  section?.scrollIntoView({ block: 'start' });
}
