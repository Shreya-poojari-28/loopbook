// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { YarnBall } from '@/components/art/index.js';
import { Button } from './Button.jsx';
import { EmptyState } from './EmptyState.jsx';
import { Loading } from './Loading.jsx';

describe('EmptyState', () => {
  it('shows a title, what to do next and its button', () => {
    render(
      <EmptyState art={<YarnBall />} title="No designs yet." actions={<Button>Add one</Button>}>
        Start with a photo.
      </EmptyState>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'No designs yet.' })).toBeInTheDocument();
    expect(screen.getByText('Start with a photo.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add one' })).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('is the page’s main heading for a whole page', () => {
    render(<EmptyState as="h1" title="We couldn’t find that page" />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('We couldn’t find');
  });
});

describe('Loading', () => {
  it('says what is loading, on screen and to screen readers', () => {
    render(<Loading label="Loading the design" />);
    expect(screen.getByRole('status', { name: 'Loading the design' })).toHaveTextContent(
      'Loading the design…',
    );
  });
});
