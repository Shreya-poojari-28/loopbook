import { useState } from 'react';
import { Link } from 'react-router';
import { Alert, Button, Chip, Select, Spinner, StatusChip } from '@/components/ui/index.js';
import { SearchBox } from '@/features/designs/LibraryFilters.jsx';
import { Pagination } from '@/features/designs/Pagination.jsx';
import { cn } from '@/utils/cn.js';
import { useListAdminDesignsQuery } from '../adminDesignsApi.js';
import {
  adminFiltersToSearch,
  SOURCES,
  STATUSES,
  toAdminApiParams,
  useAdminDesignFilters,
} from './adminDesignFilters.js';
import { DeleteDialog, HideDialog } from './DesignDialogs.jsx';

const pill = (on) =>
  cn(
    'rounded-full border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap',
    on ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-muted hover:text-ink',
  );

function StatusCell({ design: d }) {
  return (
    <div className="grid justify-items-start gap-1">
      <div className="flex flex-wrap gap-1">
        <StatusChip kind="design" value={d.status} />
        {d.review === 'pending' && <Chip tone="warn">In review</Chip>}
        {d.owner && d.visibility === 'shop' && <Chip>Shop only</Chip>}
      </div>
      {d.status === 'hidden' && d.hiddenReason && (
        <p className="max-w-[24ch] text-[12.5px] text-muted">{d.hiddenReason}</p>
      )}
    </div>
  );
}

function Row({ design: d, onHide, onDelete }) {
  return (
    <tr className="border-t border-line align-top">
      <td className="py-3 pr-3">
        <div className="flex items-center gap-3">
          {d.cover ? (
            <img
              src={d.cover.url}
              alt=""
              width="44"
              height="44"
              loading="lazy"
              className="size-11 shrink-0 rounded-md bg-sunk object-cover"
            />
          ) : (
            <div aria-hidden="true" className="size-11 shrink-0 rounded-md bg-sunk" />
          )}
          <div className="grid min-w-0">
            <span className="font-semibold">{d.title}</span>
            <span className="truncate text-[12.5px] text-muted">{d.slug}</span>
          </div>
        </div>
      </td>
      <td className="py-3 pr-3">{d.owner ? `${d.owner.name} (original)` : 'Library'}</td>
      <td className="py-3 pr-3">{d.category?.name ?? '—'}</td>
      <td className="py-3 pr-3">{d.hasVideo ? 'Yes' : <span className="text-muted">No</span>}</td>
      <td className="py-3 pr-3">
        <StatusCell design={d} />
      </td>
      <td className="py-3">
        <div className="flex flex-wrap justify-end gap-1.5">
          {d.owner ? (
            d.review === 'pending' && (
              <Button as={Link} to="/admin/reviews" size="sm">
                Review
              </Button>
            )
          ) : (
            <Button
              as={Link}
              to={`/admin/designs/${d.id}/edit`}
              size="sm"
              aria-label={`Edit ${d.title}`}
            >
              Edit
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => onHide(d)}
            aria-label={`${d.status === 'hidden' ? 'Unhide' : 'Hide'} ${d.title}`}
          >
            {d.status === 'hidden' ? 'Unhide' : 'Hide'}
          </Button>
          {!d.owner && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onDelete(d)}
              aria-label={`Delete ${d.title}`}
            >
              Delete
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}

/** /admin/designs: every design (drafts, hidden, originals) with search, status chips and pages. */
export default function AdminDesignsPage() {
  const { filters, update } = useAdminDesignFilters();
  const { data, isLoading, isFetching, isError, error, refetch } = useListAdminDesignsQuery(
    toAdminApiParams(filters),
  );
  const [hiding, setHiding] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const items = data?.items ?? [];
  const total = data?.page?.total ?? 0;
  const filtered = Boolean(filters.q || filters.status || filters.source);

  return (
    <section className="grid gap-5">
      <title>Designs · Admin · Loopbook</title>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[1.6rem]">Designs</h1>
        <Button as={Link} to="/admin/designs/new" variant="primary">
          + New design
        </Button>
      </div>

      <div className="grid gap-3">
        <SearchBox
          value={filters.q}
          onSearch={(q) => update({ q })}
          label="Search designs by title or slug"
          placeholder="Title or slug"
        />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div role="group" aria-label="Status" className="flex flex-wrap gap-1.5">
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                aria-pressed={filters.status === s.value}
                onClick={() => update({ status: s.value })}
                className={pill(filters.status === s.value)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <Select
            label="Made by"
            className="w-56"
            value={filters.source}
            onChange={(e) => update({ source: e.target.value })}
            options={SOURCES}
          />
        </div>
      </div>

      <p role="status" className="min-h-5 text-[13.5px] text-muted">
        {!isLoading && !isError && `${total} ${total === 1 ? 'design' : 'designs'}`}
      </p>

      {isError ? (
        <Alert>
          <span className="flex flex-wrap items-center justify-between gap-3">
            {error?.message ?? 'Couldn’t load the designs.'}
            <Button size="sm" onClick={refetch}>
              Try again
            </Button>
          </span>
        </Alert>
      ) : isLoading ? (
        <div className="grid min-h-[20vh] place-items-center text-muted">
          <Spinner className="size-6" label="Loading designs" />
        </div>
      ) : items.length === 0 ? (
        <div className="grid justify-items-center gap-3 rounded-card border border-dashed border-line px-4 py-12 text-center">
          <p className="font-medium">
            {filtered ? 'No designs match these filters.' : 'No designs yet.'}
          </p>
          {filtered ? (
            <Button onClick={() => update({ q: '', status: '', source: '' })}>Clear filters</Button>
          ) : (
            <Button as={Link} to="/admin/designs/new" variant="primary">
              Add the first design
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface px-4">
          <table
            aria-busy={isFetching}
            className={cn(
              'w-full min-w-[760px] text-left text-[14px] transition-opacity',
              isFetching && 'opacity-60',
            )}
          >
            <thead className="text-[12.5px] text-muted">
              <tr>
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  Design
                </th>
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  Made by
                </th>
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  Category
                </th>
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  Video
                </th>
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="py-2.5 font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <Row key={d.id} design={d} onHide={setHiding} onDelete={setDeleting} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!isError && (
        <Pagination
          filters={filters}
          pages={data?.page?.pages ?? 0}
          toSearch={adminFiltersToSearch}
        />
      )}

      {hiding && <HideDialog design={hiding} onClose={() => setHiding(null)} />}
      {deleting && <DeleteDialog design={deleting} onClose={() => setDeleting(null)} />}
    </section>
  );
}
