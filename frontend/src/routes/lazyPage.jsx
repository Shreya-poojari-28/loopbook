import { lazy, Suspense } from 'react';
import { Loading } from '@/components/ui/index.js';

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
