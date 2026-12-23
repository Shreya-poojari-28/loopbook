// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CardRowsSkeleton } from './Skeleton.jsx';
import { LoadError } from './LoadError.jsx';

describe('LoadError', () => {
  it('shows the API’s message and tries again', async () => {
    const retry = vi.fn();
    render(<LoadError error={{ message: 'Can’t reach the server.' }} onRetry={retry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Can’t reach the server.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('falls back to its own words', () => {
    render(<LoadError error={{}} fallback="Couldn’t load your designs." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load your designs.');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('CardRowsSkeleton', () => {
  it('is one loading status for screen readers', () => {
    render(<CardRowsSkeleton label="Loading your requests" rows={2} />);
    expect(screen.getByRole('status', { name: 'Loading your requests' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });
});
