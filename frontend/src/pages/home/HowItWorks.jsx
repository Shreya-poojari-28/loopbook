import { Letter, Mascot, Parcel, YarnSteps } from '@/components/art/index.js';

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

export function HowItWorks() {
  return (
    <section aria-labelledby="how" className="grid gap-6">
      <h2 id="how" className="sm:text-center">
        How it works
      </h2>
      <YarnSteps steps={STEPS} />
    </section>
  );
}
