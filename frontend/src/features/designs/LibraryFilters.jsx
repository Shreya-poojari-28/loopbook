import { useId } from 'react';
import { Button } from '@/components/ui/index.js';
import { DIFFICULTY } from '@/components/ui/chipLabels.js';
import { controlClass } from '@/components/ui/fieldStyles.js';
import { cn } from '@/utils/cn.js';
import { DIFFICULTIES, SORTS } from './libraryFilters.js';

const pill = (on) =>
  cn(
    'rounded-full border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap',
    on ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-muted hover:text-ink',
  );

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
      <input
        key={value}
        name="q"
        type="search"
        defaultValue={value}
        maxLength={100}
        placeholder={placeholder}
        aria-label={label}
        enterKeyHint="search"
        className={cn(controlClass, 'flex-1')}
      />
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
        className="-mx-4 flex [scrollbar-width:thin] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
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
          <button
            key={c.slug}
            type="button"
            aria-pressed={filters.category === c.slug}
            onClick={() =>
              onChange((current) => ({ category: current.category === c.slug ? '' : c.slug }))
            }
            className={pill(filters.category === c.slug)}
          >
            {c.name}
          </button>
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
              {DIFFICULTY[d].label}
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
