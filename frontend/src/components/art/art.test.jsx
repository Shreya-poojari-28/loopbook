// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as art from './index.js';

const { PriceTag, YARN_COLORS, YarnBall, YarnLabel, YarnSteps, ...parts } = art;

describe('yarn drawings', () => {
  it.each(Object.entries({ YarnBall, ...parts }))('hides %s from screen readers', (_, Part) => {
    const { container } = render(<Part />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('names a drawing that carries meaning', () => {
    render(<YarnBall label="Beginner" />);
    expect(screen.getByRole('img', { name: 'Beginner' })).toBeInTheDocument();
  });

  it('draws the yarn in the colour asked for', () => {
    for (const color of YARN_COLORS) {
      const { container, unmount } = render(<YarnBall color={color} />);
      expect(container.innerHTML).toContain(`var(--color-yarn-${color})`);
      unmount();
    }
  });

  it('keeps the text of a label readable by screen readers', () => {
    render(
      <>
        <YarnLabel>₹899</YarnLabel>
        <PriceTag>₹450</PriceTag>
      </>,
    );
    expect(screen.getByText('₹899')).toBeVisible();
    expect(screen.getByText('₹450')).toBeVisible();
  });

  it('lists steps in order, with only the drawings hidden', () => {
    const steps = ['Pick', 'Send', 'Pay'].map((title) => ({
      title,
      text: `${title} text`,
      drawing: <YarnBall />,
      tint: 'bg-sky',
    }));
    render(<YarnSteps steps={steps} />);
    const items = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(items).toEqual(['1. PickPick text', '2. SendSend text', '3. PayPay text']);
    expect(screen.queryByRole('img')).toBeNull();
  });
});
