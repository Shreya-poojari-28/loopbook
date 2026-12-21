import { lazy, Suspense } from 'react';
import { Spinner } from '@/components/ui/index.js';

function Loading() {
  return (
    <div className="grid min-h-[30vh] place-items-center text-muted">
      <Spinner className="size-6" label="Loading" />
    </div>
  );
}

/** A page in its own chunk: `const Page = lazyPage(() => import('...'))`, then `<Page />`. */
export function lazyPage(load) {
  const Component = lazy(load);
  return function LazyPage(props) {
    return (
      <Suspense fallback={<Loading />}>
        <Component {...props} />
      </Suspense>
    );
  };
}
