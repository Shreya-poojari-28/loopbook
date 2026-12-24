import { Letter, Mascot, Parcel } from '@/components/art/index.js';

const STEPS = [
  {
    title: 'Choose a crocheter',
    text: 'Look around their shop and pick a design you love, or describe your own idea.',
    drawing: <Mascot className="h-20" />,
    tint: 'bg-blush',
  },
  {
    title: 'Send a request',
    text: 'Tell them the size and colours. You don’t need an account, and you don’t pay here.',
    drawing: <Letter className="h-14" />,
    tint: 'bg-butter',
  },
  {
    title: 'Follow it until it’s finished',
    text: 'Your tracking page shows each step, from the first stitch to the finished piece.',
    drawing: <Parcel className="h-[72px]" />,
    tint: 'bg-sky',
  },
];

/** The yarn from one step to the next: down the side on phones, across on wider screens. */
function Strand() {
  const yarn = { fill: 'none', stroke: 'var(--color-yarn-pink)', strokeWidth: 4 };
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 100"
        preserveAspectRatio="none"
        className="absolute top-12 left-9 h-full w-6 sm:hidden"
      >
        <path d="M12 0C-8 30 32 70 12 100" vectorEffect="non-scaling-stroke" {...yarn} />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
        className="absolute top-13 left-1/2 hidden h-6 w-full sm:block"
      >
        <path d="M0 12C30-10 70 34 100 12" vectorEffect="non-scaling-stroke" {...yarn} />
      </svg>
    </>
  );
}

export function HowItWorks() {
  return (
    <section aria-labelledby="how" className="grid gap-6">
      <h2 id="how" className="sm:text-center">
        How it works
      </h2>
      <ol className="grid gap-7 sm:grid-cols-3 sm:gap-0">
        {STEPS.map((step, i) => (
          <li
            key={step.title}
            className="relative grid grid-cols-[96px_1fr] items-center gap-4 sm:grid-cols-1 sm:content-start sm:justify-items-center sm:text-center"
          >
            {i < STEPS.length - 1 && <Strand />}
            <div
              className={`relative grid size-24 place-items-center rounded-full border-2 border-dashed border-stitch sm:size-32 ${step.tint}`}
            >
              {step.drawing}
            </div>
            <div className="relative grid gap-1 sm:px-5">
              <h3 className="text-[1.1rem] font-semibold">
                <span className="text-accent">{i + 1}.</span> {step.title}
              </h3>
              <p className="text-[14px] text-muted">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
