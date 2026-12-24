import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { EmptyBasket } from '@/components/art/index.js';
import { Alert, Button, Checkbox, Chip, Input, useToast } from '@/components/ui/index.js';
import { useSetMyOfferingsMutation } from '@/features/shops/shopsApi.js';
import { cn } from '@/utils/cn.js';
import { imageUrl } from '@/utils/cloudinary.js';
import { DesignPicker } from './DesignPicker.jsx';
import {
  newOfferingRow,
  offeringNote,
  offeringsSchema,
  toOfferingRows,
  toOfferingsBody,
} from './shopForm.js';

/** The designs this crocheter makes: price, delivery days, shown or hidden, and order. */
export function OfferingsEditor({ offerings }) {
  const toast = useToast();
  const [saveOfferings, { isLoading }] = useSetMyOfferingsMutation();
  const [picking, setPicking] = useState(false);
  const [formError, setFormError] = useState(null);
  const firstAdded = useRef(null);
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(offeringsSchema),
    defaultValues: { offerings: toOfferingRows(offerings) },
  });
  const { fields, append, remove, move } = useFieldArray({ control, name: 'offerings' });
  const rows = useWatch({ control, name: 'offerings' }) ?? [];
  const addedIds = new Set(fields.map((f) => f.design.id));

  // After the picker closes, go to the price of the first design added.
  useEffect(() => {
    if (picking || firstAdded.current == null) return;
    setFocus(`offerings.${firstAdded.current}.price`);
    firstAdded.current = null;
  }, [picking, setFocus]);

  const add = (design) => {
    firstAdded.current ??= fields.length;
    append(newOfferingRow(design), { shouldFocus: false });
  };

  const submit = handleSubmit(async ({ offerings: list }) => {
    setFormError(null);
    try {
      const saved = await saveOfferings(toOfferingsBody(list)).unwrap();
      reset({ offerings: toOfferingRows(saved) });
      toast('Designs saved. Your shop shows them now.');
    } catch (error) {
      let onField = false;
      for (const [key, message] of Object.entries(error?.fields ?? {})) {
        const m = key.match(/^offerings\.(\d+)\.(design|price|deliveryDays)$/);
        if (!m) continue;
        setError(`offerings.${m[1]}.${m[2]}`, { type: 'server', message });
        onField = true;
      }
      setFormError(
        onField
          ? 'Couldn’t save. Check the designs marked in red.'
          : (error?.message ?? 'Couldn’t save your designs. Try again.'),
      );
    }
  });

  return (
    <section
      id="shop-designs"
      aria-labelledby="offerings-title"
      className="grid scroll-mt-28 grid-cols-1 gap-3"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-0.5">
          <h2 id="offerings-title" tabIndex={-1} className="text-[1.25rem] outline-none">
            Designs you make
          </h2>
          <p className="text-[13.5px] text-muted">
            Your price and how many days you need. They show in your shop in this order.
          </p>
        </div>
        <Button onClick={() => setPicking(true)}>+ Add designs</Button>
      </div>

      <form noValidate onSubmit={submit} className="grid gap-3" aria-label="Designs you make">
        {formError && <Alert>{formError}</Alert>}
        {errors.offerings?.message && <Alert>{errors.offerings.message}</Alert>}

        {fields.length === 0 ? (
          <div className="grid justify-items-center gap-3 rounded-panel border-2 border-dashed border-stitch px-4 py-8 text-center text-muted">
            <EmptyBasket className="h-16" />
            <p>
              No designs yet. Add the ones you make from the{' '}
              <button
                type="button"
                className="text-accent underline"
                onClick={() => setPicking(true)}
              >
                design library
              </button>
              .
            </p>
          </div>
        ) : (
          <ul className="grid gap-2">
            {fields.map((field, i) => {
              const row = rows[i] ?? field;
              const design = field.design;
              const title = design.title ?? 'Removed design';
              const note = offeringNote(row);
              const err = errors.offerings?.[i] ?? {};
              return (
                <li key={field.id}>
                  <fieldset
                    className={cn(
                      'relative grid grid-cols-1 gap-3 rounded-l-[2.2rem] rounded-r-lg border border-stitch p-3 pl-10 sm:grid-cols-[minmax(0,1fr)_8rem_7rem_auto] sm:items-start sm:pl-11',
                      note ? 'border-dashed bg-surface' : 'bg-butter',
                    )}
                  >
                    {/* the hole in the label */}
                    <span
                      aria-hidden="true"
                      className="absolute top-8 left-3.5 size-3.5 rounded-full border-[1.5px] border-stitch bg-bg"
                    />
                    <legend className="sr-only">{title}</legend>
                    <div className="flex min-w-0 gap-3">
                      <div className="size-14 shrink-0 overflow-hidden rounded-md bg-sunk">
                        {design.cover && (
                          <img
                            src={imageUrl(design.cover.url, { width: 112, height: 112 })}
                            alt=""
                            width="56"
                            height="56"
                            className="size-full object-cover"
                          />
                        )}
                      </div>
                      <div className="grid min-w-0 content-start gap-1">
                        <span className="flex flex-wrap items-center gap-1.5 font-display text-[1.05rem] font-semibold">
                          {design.slug ? (
                            <Link to={`/designs/${design.slug}`} className="text-ink">
                              {title}
                            </Link>
                          ) : (
                            title
                          )}
                          {design.original && (
                            <Chip tone="info">Original by {design.original.name}</Chip>
                          )}
                        </span>
                        {err.design?.message ? (
                          <span className="text-[12.5px] font-medium text-bad">
                            {err.design.message}
                          </span>
                        ) : (
                          note && <span className="text-[12.5px] text-muted">{note}</span>
                        )}
                        <Checkbox
                          label="Show in my shop"
                          className="text-[13px]"
                          {...register(`offerings.${i}.active`)}
                        />
                      </div>
                    </div>
                    <Input
                      label="Price (₹)"
                      inputMode="numeric"
                      placeholder="e.g. 450"
                      error={err.price?.message}
                      {...register(`offerings.${i}.price`)}
                    />
                    <Input
                      label="Days to make"
                      inputMode="numeric"
                      placeholder="e.g. 7"
                      error={err.deliveryDays?.message}
                      {...register(`offerings.${i}.deliveryDays`)}
                    />
                    <div className="flex gap-1 sm:pt-6">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={i === 0}
                        aria-label={`Move ${title} up`}
                        onClick={() => move(i, i - 1)}
                      >
                        ↑
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={i === fields.length - 1}
                        aria-label={`Move ${title} down`}
                        onClick={() => move(i, i + 1)}
                      >
                        ↓
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove ${title}`}
                        onClick={() => remove(i)}
                      >
                        ✕
                      </Button>
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ul>
        )}

        {(fields.length > 0 || isDirty) && (
          <div className="flex flex-wrap items-center justify-end gap-3">
            {isDirty && <span className="text-[13.5px] text-muted">Unsaved changes</span>}
            <Button type="submit" variant="primary" loading={isLoading} disabled={!isDirty}>
              Save designs
            </Button>
          </div>
        )}
      </form>

      {picking && <DesignPicker added={addedIds} onAdd={add} onClose={() => setPicking(false)} />}
    </section>
  );
}
