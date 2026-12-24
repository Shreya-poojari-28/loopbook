import { useState, useSyncExternalStore } from 'react';
import { useSelector, useStore } from 'react-redux';
import { reconnect } from '@/app/offline.js';
import { Unplugged } from '@/components/art/index.js';
import { Button } from '@/components/ui/index.js';
import { selectIsOffline } from '@/features/auth/authSlice.js';

const subscribe = (onChange) => {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
};
const isOnline = () => navigator.onLine;

/**
 * A strip under the app bar while there's no connection, or while the app runs on the
 * session saved on this device (started offline). Saved make kits still open.
 */
export function OfflineNotice() {
  const online = useSyncExternalStore(subscribe, isOnline, () => true);
  const offlineSession = useSelector(selectIsOffline);
  const store = useStore();
  const [trying, setTrying] = useState(false);

  if (online && !offlineSession) return null;
  return (
    <div role="status" className="border-b border-line bg-sunk">
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-4 pb-2 text-[13.5px]">
        <span className="flex items-center gap-3">
          <Unplugged className="h-8" />
          <span>
            <b className="text-ink">{online ? 'Can’t reach the server.' : 'You’re offline.'}</b>{' '}
            <span className="text-muted">Make kits you’ve opened on this device still work.</span>
          </span>
        </span>
        {offlineSession && online && (
          <Button
            size="sm"
            loading={trying}
            onClick={async () => {
              setTrying(true);
              await reconnect(store);
              setTrying(false);
            }}
          >
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}
