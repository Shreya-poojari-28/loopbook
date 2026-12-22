// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { TERMS_KEY } from './terms.js';

const KIT = {
  id: 'd1',
  title: 'Little Bee',
  slug: 'little-bee',
  difficulty: 'easy',
  terminology: 'US',
  materials: [],
  video: null,
  pattern: {
    abbreviations: [{ code: 'MR', meaning: 'magic ring' }],
    sections: [
      {
        title: 'Body',
        rows: [
          { label: 'R1', text: '6 sc in MR', stitchCount: 6 },
          { label: 'R2', text: 'dc in each st', stitchCount: 6 },
        ],
      },
    ],
    notes: 'Use sc for the seam.',
  },
};

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => jsonResponse(200, { success: true, data: KIT })),
  );
});

const crocheter = {
  auth: {
    status: 'signedIn',
    user: { id: 'u1', name: 'Meera', role: 'crocheter' },
    accessToken: 't',
  },
};
const openKit = async () => {
  const utils = renderApp('/designs/little-bee/kit', crocheter);
  await screen.findByRole('heading', { level: 1, name: 'Little Bee' });
  return utils;
};
const termsButton = (t) =>
  within(screen.getByRole('group', { name: 'Crochet terms' })).getByRole('button', {
    name: `${t} terms`,
  });

describe('stitch terms', () => {
  it('converts the pattern to UK terms and back, and remembers the choice', async () => {
    const user = userEvent.setup();
    const { unmount } = await openKit();
    expect(termsButton('US')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /R1 6 sc in MR/ })).toBeInTheDocument();

    await user.click(termsButton('UK'));
    expect(screen.getByText('Converted from US terms')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /R1 6 dc in MR/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /R2 tr in each st/ })).toBeInTheDocument();
    expect(screen.getByText(/for the seam/).textContent).toBe('Use dc for the seam.');

    const glossary = within(screen.getByRole('region', { name: /Abbreviations/ }));
    expect(glossary.getByText('(UK terms)')).toBeInTheDocument();
    expect(glossary.getByText('double crochet (US: sc)')).toBeInTheDocument();
    expect(glossary.getByText('treble crochet (US: dc)')).toBeInTheDocument();
    expect(glossary.getByText('magic ring')).toBeInTheDocument();
    expect(localStorage.getItem(TERMS_KEY)).toBe('UK');

    // Another visit starts in UK terms.
    unmount();
    await openKit();
    expect(termsButton('UK')).toHaveAttribute('aria-pressed', 'true');
    await user.click(termsButton('US'));
    expect(screen.getByRole('button', { name: /R1 6 sc in MR/ })).toBeInTheDocument();
  });

  it('explains a stitch on tap without ticking the row', async () => {
    const user = userEvent.setup();
    await openKit();
    const r1 = screen.getByRole('button', { name: /R1 6 sc in MR/ });
    await user.pointer({ keys: '[TouchA]', target: within(r1).getByText('sc') });
    expect(within(r1).getByRole('tooltip')).toHaveTextContent('single crochet');
    expect(r1).toHaveAttribute('aria-pressed', 'false');

    // Tapping it again closes it; tapping the rest of the row still ticks it.
    await user.pointer({ keys: '[TouchA]', target: within(r1).getByText('sc') });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    await user.click(r1);
    expect(r1).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows the meaning on hover and hides it on leave or Escape', async () => {
    const user = userEvent.setup();
    await openKit();
    await user.click(termsButton('UK'));
    const mr = within(screen.getByRole('button', { name: /R1/ })).getByText('MR');
    await user.hover(within(screen.getByRole('button', { name: /R2/ })).getByText('tr'));
    expect(screen.getByRole('tooltip')).toHaveTextContent('treble crochet (US: dc)');
    await user.unhover(within(screen.getByRole('button', { name: /R2/ })).getByText('tr'));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await user.pointer({ keys: '[TouchA]', target: mr });
    expect(screen.getByRole('tooltip')).toHaveTextContent('magic ring');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
