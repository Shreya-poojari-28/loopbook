import { Alert } from './Alert.jsx';
import { Button } from './Button.jsx';

/**
 * "Couldn't load" box with a Try again button, for a page or list whose data failed to
 * load. Shows the API's message (friendly by design) or `fallback`.
 */
export function LoadError({ error, onRetry, fallback = 'Couldn’t load this. Try again.' }) {
  return (
    <Alert>
      <span className="flex flex-wrap items-center justify-between gap-3">
        {error?.message ?? fallback}
        {onRetry && (
          <Button size="sm" onClick={() => onRetry()}>
            Try again
          </Button>
        )}
      </span>
    </Alert>
  );
}
