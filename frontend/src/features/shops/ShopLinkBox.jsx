import { Button, useToast } from '@/components/ui/index.js';

/** The shop's public address on a paper tag, to copy or (where the device can) share. */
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
  const share = async () => {
    try {
      await navigator.share({ title: 'My crochet shop on Loopbook', url });
    } catch (error) {
      // Closing the share sheet is not a problem to report.
      if (error?.name !== 'AbortError') copy();
    }
  };
  return (
    <div className="flex max-w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-l-3xl rounded-r-md border border-stitch bg-butter py-2 pr-2 pl-3.5">
      <span className="flex min-w-0 items-center gap-2.5">
        {/* the hole in the tag */}
        <span
          aria-hidden="true"
          className="size-3 shrink-0 rounded-full border-[1.5px] border-stitch bg-bg"
        />
        <code className="min-w-0 truncate text-[13px]">{url.replace(/^https?:\/\//, '')}</code>
      </span>
      <span className="flex gap-1.5">
        <Button size="sm" onClick={copy}>
          Copy shop link
        </Button>
        {typeof navigator.share === 'function' && (
          <Button size="sm" onClick={share} aria-label="Share shop link">
            Share
          </Button>
        )}
      </span>
    </div>
  );
}
