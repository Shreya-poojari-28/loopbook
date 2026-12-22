import { useState } from 'react';
import { Alert, Button, Chip, Modal, Spinner } from '@/components/ui/index.js';
import { useListDesignsQuery } from '@/features/designs/designsApi.js';
import { imageUrl } from '@/utils/cloudinary.js';

/** Picks library designs to add to the shop. `added` is the set of design ids already listed. */
export function DesignPicker({ added, onAdd, onClose }) {
  const [draft, setDraft] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, isFetching, isError, refetch } = useListDesignsQuery({ q, page, limit: 12 });
  const items = Array.isArray(data?.items) ? data.items : [];
  const pages = data?.page?.pages ?? 1;

  return (
    <Modal
      open
      onClose={onClose}
      title="Add designs to your shop"
      description="Pick the designs you make. You’ll set the price and delivery days next."
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="grid gap-3">
        <form
          role="search"
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setQ(draft.trim());
            setPage(1);
          }}
        >
          <input
            type="search"
            aria-label="Search designs"
            placeholder="Search bears, bags, coasters…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full min-w-0 rounded-md border border-field-line bg-bg px-[11px] py-[9px] text-[15px]"
          />
          <Button type="submit">Search</Button>
        </form>

        {isError ? (
          <Alert>
            <span className="flex flex-wrap items-center justify-between gap-3">
              Couldn’t load designs.
              <Button size="sm" onClick={refetch}>
                Try again
              </Button>
            </span>
          </Alert>
        ) : isFetching && items.length === 0 ? (
          <div className="grid min-h-40 place-items-center text-muted">
            <Spinner className="size-5" label="Loading designs" />
          </div>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-muted">
            {q ? `No designs match “${q}”.` : 'No designs in the library yet.'}
          </p>
        ) : (
          <ul aria-label="Designs" aria-busy={isFetching} className="grid gap-2">
            {items.map((d) => {
              const isAdded = added.has(d.id);
              return (
                <li
                  key={d.id}
                  className="flex items-center gap-3 rounded-card border border-line p-2"
                >
                  <div className="size-12 shrink-0 overflow-hidden rounded-md bg-sunk">
                    {d.cover && (
                      <img
                        src={imageUrl(d.cover.url, { width: 96, height: 96 })}
                        alt=""
                        width="48"
                        height="48"
                        className="size-full object-cover"
                      />
                    )}
                  </div>
                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <span className="truncate font-medium">{d.title}</span>
                    <span className="flex flex-wrap gap-1.5 text-[12.5px] text-muted">
                      {d.category?.name}
                      {d.original && <Chip tone="info">Original by {d.original.name}</Chip>}
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant={isAdded ? 'ghost' : 'secondary'}
                    disabled={isAdded}
                    aria-label={isAdded ? `${d.title} added` : `Add ${d.title}`}
                    onClick={() => onAdd(d)}
                  >
                    {isAdded ? 'Added' : 'Add'}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}

        {pages > 1 && (
          <div className="flex items-center justify-between gap-2 text-[13.5px] text-muted">
            <Button size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              ← Previous
            </Button>
            Page {page} of {pages}
            <Button size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
              Next →
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
