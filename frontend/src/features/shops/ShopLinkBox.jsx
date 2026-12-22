import { Button, useToast } from '@/components/ui/index.js';

/** The shop's public address with a copy button. */
export function ShopLinkBox({ shopPath }) {
  const toast = useToast();
  const url = `${window.location.origin}${shopPath}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Shop link copied');
    } catch {
      toast('Couldn’t copy the link. Select it and copy it instead.', { tone: 'error' });
    }
  };
  return (
    <div className="flex max-w-full items-center gap-2 rounded-card border border-line bg-surface py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 truncate text-[13px]">{url.replace(/^https?:\/\//, '')}</code>
      <Button size="sm" onClick={copy}>
        Copy shop link
      </Button>
    </div>
  );
}
