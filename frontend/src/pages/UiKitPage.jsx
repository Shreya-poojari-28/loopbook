import { useState } from 'react';
import {
  ChainDivider,
  Awning,
  BlankLabel,
  ChatBubbles,
  CategoryIcon,
  CrochetHeart,
  CrochetHook,
  EmptyBasket,
  FactIcon,
  GrannySquare,
  Letter,
  Mascot,
  Parcel,
  PartIcon,
  Phone,
  ShopSign,
  CoinPurse,
  CozyScene,
  ApprovedBadge,
  PatternPage,
  Sketchbook,
  SleepingCat,
  WishBasket,
  Padlock,
  PomPoms,
  SnippedStrand,
  DroppedStitch,
  LostInYarn,
  SleepyBall,
  Unplugged,
  WindingBall,
  ProjectBag,
  ThumbsUp,
  YarnAndHook,
  SafetyEyes,
  ScallopEdge,
  SewingButton,
  StitchMarker,
  TangledYarn,
  YARN_COLORS,
  YarnAvatar,
  YarnBall,
  YarnBasket,
  YarnLevel,
  YarnShelf,
  YarnLabel,
} from '@/components/art/index.js';
import {
  Button,
  Card,
  Chip,
  Input,
  Modal,
  Select,
  StatusChip,
  Textarea,
  ThemeToggle,
  useToast,
} from '@/components/ui/index.js';
import { DIFFICULTY, REQUEST_STATUS } from '@/components/ui/chipLabels.js';

const SWATCHES = [
  'bg',
  'surface',
  'sunk',
  'line',
  'field-line',
  'ink',
  'muted',
  'accent',
  'accent-soft',
  'warn',
  'warn-soft',
  'info',
  'info-soft',
  'bad',
  'bad-soft',
  'wa',
  'blush',
  'butter',
  'peach',
  'sky',
  'stitch',
  'art-line',
  ...YARN_COLORS.map((c) => `yarn-${c}`),
];

const DRAWINGS = [
  ['Mascot', <Mascot className="h-32" />],
  ['YarnBasket', <YarnBasket className="h-32" />],
  ['EmptyBasket', <EmptyBasket className="h-16" />],
  ['YarnShelf', <YarnShelf className="h-32" />],
  ['TangledYarn', <TangledYarn className="h-20" />],
  ['CrochetHeart', <CrochetHeart filled className="h-10" />],
  ['YarnLevel', <YarnLevel level={3} className="h-5" />],
  ...['keychain', 'toy', 'bag', 'top', 'blanket', 'hat', 'home'].map((kind) => [
    `CategoryIcon ${kind}`,
    <CategoryIcon kind={kind} className="h-10" />,
  ]),
  ...['yarn', 'hook', 'button', 'time', 'size', 'terms'].map((kind) => [
    `FactIcon ${kind}`,
    <FactIcon kind={kind} className="h-10" />,
  ]),
  ...['photos', 'basics', 'materials', 'video', 'pattern', 'price'].map((part) => [
    `PartIcon ${part}`,
    <PartIcon part={part} className="h-10" />,
  ]),
  ['ShopSign', <ShopSign className="h-20" />],
  ['Phone', <Phone className="h-20" />],
  ['PatternPage', <PatternPage className="h-24" />],
  ['Sketchbook', <Sketchbook className="h-24" />],
  ['ApprovedBadge', <ApprovedBadge className="h-20" />],
  ['SleepingCat', <SleepingCat className="h-24" />],
  ['WishBasket', <WishBasket className="h-24" />],
  ['CozyScene', <CozyScene className="h-40" />],
  ['Padlock', <Padlock className="h-16" />],
  ['LostInYarn', <LostInYarn className="h-32" />],
  ['DroppedStitch', <DroppedStitch className="h-24" />],
  ['WindingBall', <WindingBall className="h-14" />],
  ['SleepyBall', <SleepyBall className="h-14" />],
  ['Unplugged', <Unplugged className="h-10" />],
  ['SnippedStrand', <SnippedStrand className="h-16" />],
  ['ThumbsUp', <ThumbsUp className="h-16" />],
  ['CoinPurse', <CoinPurse className="h-16" />],
  ['YarnAndHook', <YarnAndHook className="h-16" />],
  ['PomPoms', <PomPoms className="h-16" />],
  ['ProjectBag', <ProjectBag className="h-24" />],
  ['Awning', <Awning className="h-9 w-56" />],
  ['GrannySquare', <GrannySquare className="h-20" />],
  ['Letter', <Letter className="h-16" />],
  ['ChatBubbles', <ChatBubbles className="h-16" />],
  ['BlankLabel', <BlankLabel className="h-20" />],
  ['Parcel', <Parcel className="h-20" />],
  ['YarnAvatar', <YarnAvatar name="Meera" className="size-14 text-xl" />],
  ['CrochetHook', <CrochetHook className="h-28" />],
  ['StitchMarker', <StitchMarker className="h-14" />],
  ['SewingButton', <SewingButton className="h-14" />],
  ['SafetyEyes', <SafetyEyes className="h-10" />],
];

function Section({ title, children }) {
  return (
    <section className="grid gap-3">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** Dev-only preview of the design tokens and base components (open /ui while `npm run dev`). */
export default function UiKitPage() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('all');

  const fakeSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setOpen(false);
      toast('Request sent', { tone: 'success' });
    }, 1200);
  };

  return (
    <main className="mx-auto grid max-w-page gap-10 px-4 pt-7 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">Dev only</p>
          <h1>Loopbook UI kit</h1>
        </div>
        <ThemeToggle />
      </header>

      <Section title="Colours">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-3">
          {SWATCHES.map((name) => (
            <div key={name} className="grid gap-1.5 text-[13px]">
              <div
                className="h-14 rounded-md border border-line"
                style={{ background: `var(--${name.startsWith('yarn-') ? 'color-' : ''}${name})` }}
              />
              <code className="font-mono text-muted">{name}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Drawings">
        <Card className="flex-row flex-wrap items-end gap-x-9 gap-y-6">
          {DRAWINGS.map(([name, art]) => (
            <figure key={name} className="grid justify-items-center gap-2">
              {art}
              <figcaption className="font-mono text-[12px] text-muted">{name}</figcaption>
            </figure>
          ))}
        </Card>
        <Card className="flex-row flex-wrap items-end gap-6">
          {YARN_COLORS.map((color) => (
            <figure key={color} className="grid justify-items-center gap-2">
              <YarnBall color={color} className="h-14" />
              <figcaption className="font-mono text-[12px] text-muted">{color}</figcaption>
            </figure>
          ))}
          <YarnBall className="h-6" />
          <CrochetHook className="h-8" />
          <SewingButton color="orange" className="h-6" />
          <StitchMarker className="h-6" />
        </Card>
      </Section>

      <Section title="Stitched parts">
        <ChainDivider />
        <div>
          <div className="rounded-t-card bg-blush bg-stitches px-5 pt-4 pb-3">
            Panel with knit stitches and a scalloped edge
          </div>
          <ScallopEdge className="text-blush" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <YarnLabel className="text-xl">₹899</YarnLabel>
          <YarnLabel tone="blush">from ₹450</YarnLabel>
          <YarnLabel tone="mint">12 designs</YarnLabel>
          <YarnLabel tone="sky">5 days</YarnLabel>
        </div>
        <Card stitched className="max-w-md gap-1.5">
          <h3>Stitched card</h3>
          <p className="text-muted">Sewn on with a dashed thread, for the one card that matters.</p>
        </Card>
      </Section>

      <Section title="Type">
        <Card className="gap-2">
          <h1>Display heading</h1>
          <h2>Section heading</h2>
          <h3>Card title</h3>
          <p>
            Body text in Inter. A crocheter opens the request and gets the video, the written
            pattern and a row tracker.
          </p>
          <p className="text-muted">Muted text for hints and meta.</p>
          <p className="font-mono text-[13px]">RQ-1001 · Rnd 4: (sc, inc) × 6 — 18 sts</p>
          <p className="font-display text-xl font-semibold tabular-nums">₹899</p>
        </Card>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap gap-2">
          <Button variant="primary">Send request</Button>
          <Button>Secondary</Button>
          <Button variant="whatsapp">Continue on WhatsApp</Button>
          <Button variant="danger">Decline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="primary" loading>
            Saving
          </Button>
          <Button disabled>Disabled</Button>
          <Button as="a" href="#buttons">
            Link styled as button
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary">
            Accept
          </Button>
          <Button size="sm">Small</Button>
          <Button size="sm" variant="whatsapp">
            Chat
          </Button>
        </div>
      </Section>

      <Section title="Chips">
        <div className="flex flex-wrap gap-2">
          {Object.keys(REQUEST_STATUS).map((s) => (
            <StatusChip key={s} kind="request" value={s} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.keys(DIFFICULTY).map((d) => (
            <StatusChip key={d} kind="difficulty" value={d} />
          ))}
          <StatusChip kind="design" value="draft" />
          <StatusChip kind="design" value="published" />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {['all', 'Amigurumi', 'Wearables', 'Home'].map((f) => (
            <Chip
              key={f}
              as="button"
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className="border border-line bg-surface px-3 py-1.5 text-[13px] font-medium aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg"
            >
              {f === 'all' ? 'All' : f}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Form fields">
        <Card className="grid max-w-md gap-3.5">
          <Input label="Your name" required autoComplete="name" />
          <Input
            label="WhatsApp number"
            hint="With country code, e.g. +91 98765 43210"
            type="tel"
            autoComplete="tel"
          />
          <Input label="Email" type="email" error="Enter a valid email address" />
          <Select
            label="Size"
            placeholder="Choose a size"
            options={[
              { value: 's', label: 'Small (10 cm)' },
              { value: 'm', label: 'Medium (15 cm)' },
            ]}
          />
          <Textarea label="Notes" optional placeholder="Colours, gift message…" />
        </Card>
      </Section>

      <Section title="Cards">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px]">
          {[
            ['Mango bunny', 'bg-yarn-orange', 'beginner'],
            ['Lotus keychain', 'bg-yarn-pink', 'easy'],
            ['Cloud cushion', 'bg-yarn-blue', 'intermediate'],
          ].map(([title, art, level]) => (
            <Card key={title} as="a" href="#cards" interactive padded={false}>
              <div className={`aspect-[4/3] ${art}`} />
              <div className="grid gap-1.5 px-3.5 pt-3 pb-3.5">
                <h3>{title}</h3>
                <div className="flex items-center gap-1.5 text-[12.5px] text-muted">
                  <StatusChip kind="difficulty" value={level} /> · 4 h
                </div>
              </div>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Modal and toasts">
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => setOpen(true)}>
            Open modal
          </Button>
          <Button onClick={() => toast('Tracking link copied')}>Neutral toast</Button>
          <Button onClick={() => toast('Saved', { tone: 'success' })}>Success toast</Button>
          <Button onClick={() => toast('Couldn’t reach the server', { tone: 'error' })}>
            Error toast
          </Button>
        </div>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          dismissible={!saving}
          title="Request this design"
          description="No account needed. The crocheter replies on WhatsApp."
          footer={
            <>
              <Button onClick={() => setOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button variant="primary" loading={saving} onClick={fakeSave}>
                Send request
              </Button>
            </>
          }
        >
          <Input label="Your name" required autoComplete="name" />
          <Input label="WhatsApp number" type="tel" autoComplete="tel" />
        </Modal>
      </Section>
    </main>
  );
}
