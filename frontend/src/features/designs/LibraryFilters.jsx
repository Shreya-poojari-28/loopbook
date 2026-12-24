import { useId } from 'react';
import { categoryKind } from '@/components/art/categoryKinds.js';
import { CategoryIcon, CrochetHook } from '@/components/art/index.js';
import { yarn } from '@/components/art/yarnColors.js';
import { Button } from '@/components/ui/index.js';
import { controlClass } from '@/components/ui/fieldStyles.js';
import { cn } from '@/utils/cn.js';
import { Difficulty } from './Difficulty.jsx';
import { DIFFICULTIES, SORTS } from './libraryFilters.js';

const pill = (on) =>
  cn(
    'rounded-full border px-2.5 py-1.5 sm:px-3 text-[13px] font-medium whitespace-nowrap',
    on ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-muted hover:text-ink',
  );

/** A filter in its own yarn colour: pale until it's chosen, then the full colour and a dark edge. */
function CategoryChip({ category, on, onClick }) {
  const { kind, color } = categoryKind(category.slug);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      style={{ '--yarn': yarn(color) }}
      className={cn(
        'inline-flex items-center gap-2 rounded-full border-2 py-1 pr-3.5 pl-2 text-[14px] font-medium whitespace-nowrap',
        on
          ? 'border-ink bg-(--yarn) text-yarn-ink'
          : 'border-transparent bg-[color-mix(in_srgb,var(--yarn)_32%,var(--surface))] text-ink hover:border-(--yarn)',
      )}
    >
      <CategoryIcon kind={kind} color={on ? 'cream' : color} className="size-7" />
      {category.name}
    </button>
  );
}

/** Search box. Keyed by the URL's search so back/forward refills it. */
export function SearchBox({
  value,
  onSearch,
  label = 'Search designs',
  placeholder = 'Search bears, bags, granny squares…',
}) {
  return (
    <form
      role="search"
      className="flex max-w-[520px] gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(new FormData(e.currentTarget).get('q').toString().trim());
      }}
    >
      <div className="relative flex-1">
        <CrochetHook className="pointer-events-none absolute top-1/2 left-4 h-7 -translate-y-1/2 rotate-45" />
        <input
          key={value}
          name="q"
          type="search"
          defaultValue={value}
          maxLength={100}
          placeholder={placeholder}
          aria-label={label}
          enterKeyHint="search"
          className={cn(controlClass, 'pl-11')}
        />
      </div>
      <Button type="submit" variant="primary">
        Search
      </Button>
    </form>
  );
}

/** Category and difficulty toggles plus the sort order. */
export function FilterBar({ filters, categories, onChange }) {
  const sortId = useId();
  const toggleDifficulty = (d) =>
    onChange((current) => ({
      difficulty: current.difficulty.includes(d)
        ? current.difficulty.filter((x) => x !== d)
        : DIFFICULTIES.filter((x) => x === d || current.difficulty.includes(x)),
    }));

  return (
    <div className="grid gap-3">
      <div
        role="group"
        aria-label="Category"
        className="-mx-4 flex [scrollbar-width:thin] items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        <button
          type="button"
          aria-pressed={!filters.category}
          onClick={() => onChange({ category: '' })}
          className={pill(!filters.category)}
        >
          All
        </button>
        {categories.map((c) => (
          <CategoryChip
            key={c.slug}
            category={c}
            on={filters.category === c.slug}
            onClick={() =>
              onChange((current) => ({ category: current.category === c.slug ? '' : c.slug }))
            }
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Difficulty" className="flex flex-wrap gap-1.5">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={filters.difficulty.includes(d)}
              onClick={() => toggleDifficulty(d)}
              className={pill(filters.difficulty.includes(d))}
            >
              <Difficulty level={d} />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-[13.5px]">
          <label htmlFor={sortId} className="whitespace-nowrap text-muted">
            Sort by
          </label>
          <select
            id={sortId}
            value={filters.sort}
            onChange={(e) => onChange({ sort: e.target.value })}
            className={cn(controlClass, 'w-auto py-1.5 text-[14px]')}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
