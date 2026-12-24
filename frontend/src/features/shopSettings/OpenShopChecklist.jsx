import { goToSection } from '@/utils/goToSection.js';
import { shopReady } from './shopReady.js';

function Step({ done, title, text, target }) {
  return (
    <li className="flex items-start gap-3">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 size-6 shrink-0">
        <circle
          cx="12"
          cy="12"
          r="10.5"
          strokeWidth="2"
          strokeDasharray={done ? undefined : '4 3'}
          className={done ? 'fill-accent stroke-accent' : 'fill-surface stroke-stitch'}
        />
        {done && (
          <path
            d="M7 12.5l3.5 3.5 6.5-7.5"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-accent-ink"
          />
        )}
      </svg>
      <span className="grid gap-0.5">
        <span className="font-semibold">
          {target && !done ? (
            <button
              type="button"
              onClick={() => goToSection(target)}
              className="text-left text-accent underline"
            >
              {title}
            </button>
          ) : (
            title
          )}
          {done && <span className="sr-only"> (done)</span>}
        </span>
        <span className="text-[13.5px] text-muted">{text}</span>
      </span>
    </li>
  );
}

/** The three things a new shop needs, ticked off from what's saved. */
export function OpenShopChecklist({ shop }) {
  const ready = shopReady(shop);
  return (
    <ol aria-label="Opening your shop" className="grid gap-3">
      <Step
        done={ready.created}
        title="Name your shop"
        text="And pick the link you’ll share."
        target="shop-sign"
      />
      <Step
        done={ready.contact}
        title="Add a way to reach you"
        text="WhatsApp or Instagram, so customers can chat with you."
        target="shop-contact"
      />
      <Step
        done={ready.offer}
        title="Add your first design"
        text={
          ready.created
            ? 'With your price and days. Or take custom orders.'
            : 'You can do this once your shop is created.'
        }
        target={ready.created ? 'shop-designs' : undefined}
      />
    </ol>
  );
}
