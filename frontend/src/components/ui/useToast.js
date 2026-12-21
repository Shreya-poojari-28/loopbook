import { use } from 'react';
import { ToastContext } from './ToastContext.js';

/**
 * const toast = useToast();
 * toast('Link copied');                       // neutral, 2.4 s
 * toast('Couldn’t save', { tone: 'error' });  // announced right away, stays 5 s
 */
export function useToast() {
  const show = use(ToastContext);
  if (!show) throw new Error('useToast must be used inside <ToastProvider>');
  return show;
}
