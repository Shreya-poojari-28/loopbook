import { previewStarted, signedOut } from './authSlice.js';

/* Development-only fake sign-in for the "Preview as" switch (see DevPreviewSwitch). */
const PREVIEW_KEY = 'loopbook:preview-role';

const PREVIEW_USERS = {
  customer: { id: 'preview-customer', name: 'Asha (preview)', role: 'customer' },
  crocheter: { id: 'preview-crocheter', name: 'Meera (preview)', role: 'crocheter' },
  admin: { id: 'preview-admin', name: 'Admin (preview)', role: 'admin' },
};

/** Switch the preview role ('' ends it). Survives reloads in this tab only. */
export function setPreviewRole(dispatch, role) {
  if (!import.meta.env.DEV) return;
  try {
    if (role) sessionStorage.setItem(PREVIEW_KEY, role);
    else sessionStorage.removeItem(PREVIEW_KEY);
  } catch {
    // preview just won't survive a reload
  }
  dispatch(role in PREVIEW_USERS ? previewStarted(PREVIEW_USERS[role]) : signedOut());
}

/** On start-up: resume a preview in this tab. Returns true if one was resumed. */
export function resumePreview(dispatch) {
  if (!import.meta.env.DEV) return false;
  let role;
  try {
    role = sessionStorage.getItem(PREVIEW_KEY);
  } catch {
    return false;
  }
  if (!(role in PREVIEW_USERS)) return false;
  dispatch(previewStarted(PREVIEW_USERS[role]));
  return true;
}
