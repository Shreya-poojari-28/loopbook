import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { BlankLabel, CoinPurse, Phone, ShopSign } from '@/components/art/index.js';
import { Alert, Button, Checkbox, Input, Textarea, useToast } from '@/components/ui/index.js';
import { useUpdateMyShopMutation } from '@/features/shops/shopsApi.js';
import { applyApiError } from '@/utils/formErrors.js';
import { formatRupees } from '@/utils/money.js';
import { ListedTag } from './ListedTag.jsx';
import { ShopPreview } from './ShopPreview.jsx';
import { SHOP_FIELDS, shopSchema, toShopBody, toShopForm } from './shopForm.js';

const get = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);

function Section({ target, icon, title, description, children }) {
  const id = useId();
  return (
    <section
      id={target}
      aria-labelledby={id}
      className="grid scroll-mt-28 grid-cols-1 gap-3 rounded-panel border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center">{icon}</span>
        <div className="grid min-w-0 gap-0.5 self-center">
          <h2 id={id} tabIndex={-1} className="text-[1.15rem] outline-none">
            {title}
          </h2>
          {description && <p className="text-[13.5px] text-muted">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

/**
 * Shop profile, contact, payment note and custom-order settings. With no shop yet the
 * first save creates it (the handle is then required).
 */
export function ProfileForm({ shop, accountName }) {
  const toast = useToast();
  const [save, { isLoading }] = useUpdateMyShopMutation();
  const [formError, setFormError] = useState(null);
  const isNew = !shop;
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(shopSchema),
    defaultValues: toShopForm(shop, accountName),
    mode: 'onTouched',
  });
  const errorOf = (name) => get(errors, name)?.message;
  const handle = useWatch({ control, name: 'handle' });
  const accepting = useWatch({ control, name: 'custom.accepting' });
  const startingPrice = useWatch({ control, name: 'custom.startingPrice' })?.trim();
  const shownDesigns = shop?.offerings?.filter((o) => o.active && o.available).length ?? 0;
  const linkPreview = `${window.location.host}/c/${handle?.trim().toLowerCase() || 'your-handle'}`;

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const saved = await save(toShopBody(values)).unwrap();
      reset(toShopForm(saved));
      toast(isNew ? 'Your shop is ready. Now add the designs you make.' : 'Shop saved');
    } catch (error) {
      setFormError(
        applyApiError(error, setError, SHOP_FIELDS, {
          CONFLICT: (err, set) => {
            if (!err.fields?.handle) return err.message;
            set('handle', { type: 'server', message: 'That handle is taken. Try another one.' });
            return null;
          },
        }) ?? (Object.keys(error?.fields ?? {}).length ? 'Check the fields marked in red.' : null),
      );
    }
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      {/* Beside the form on wide screens, above it on phones. */}
      <aside
        aria-label="Your shop at a glance"
        className="grid content-start gap-5 lg:sticky lg:top-28 lg:order-last lg:self-start"
      >
        <ShopPreview control={control} designs={shownDesigns} />
        {shop && <ListedTag shop={shop} />}
      </aside>
      <form
        noValidate
        onSubmit={submit}
        className="grid min-w-0 grid-cols-1 gap-4"
        aria-label="Shop details"
      >
        {formError && <Alert>{formError}</Alert>}

        <Section
          target="shop-sign"
          icon={<ShopSign className="h-10" />}
          title="Shop sign"
          description="Customers see this at the top of your shop."
        >
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <Input
              label="Shop name"
              required
              autoComplete="organization"
              error={errorOf('displayName')}
              {...register('displayName')}
            />
            <Input
              label="City"
              optional
              placeholder="e.g. Pune"
              autoComplete="address-level2"
              error={errorOf('city')}
              {...register('city')}
            />
          </div>
          <Input
            label="Shop link"
            required
            autoCapitalize="none"
            spellCheck={false}
            placeholder="e.g. priya-crochets"
            hint={
              isNew
                ? `Your link: ${linkPreview}`
                : `Your link: ${linkPreview}. Changing it breaks links you’ve already shared.`
            }
            error={errorOf('handle')}
            {...register('handle')}
          />
          <Textarea
            label="About"
            optional
            rows={3}
            placeholder="What you make, how long you’ve been crocheting…"
            error={errorOf('bio')}
            {...register('bio')}
          />
          <Checkbox
            label="Show my shop in the list of crocheters"
            hint="New customers can find you there and on the designs you offer, once you’ve added a way to contact you. Your shop link works either way."
            {...register('listed')}
          />
        </Section>

        <Section
          target="shop-contact"
          icon={<Phone className="h-10" />}
          title="Contact"
          description="Customers chat with you here after sending a request. Add at least one."
        >
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <Input
              label="WhatsApp number"
              optional
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              hint="With the country code"
              error={errorOf('whatsapp')}
              {...register('whatsapp')}
            />
            <Input
              label="Instagram"
              optional
              autoCapitalize="none"
              spellCheck={false}
              placeholder="@priya.crochets"
              error={errorOf('instagram')}
              {...register('instagram')}
            />
          </div>
        </Section>

        <Section
          icon={<CoinPurse className="h-10" />}
          title="Payment"
          description="Customers see this on their tracking page once you accept their request."
        >
          <Textarea
            label="Payment note"
            optional
            rows={2}
            placeholder="e.g. UPI: priya@okbank. Half up front, the rest before shipping."
            error={errorOf('paymentNote')}
            {...register('paymentNote')}
          />
        </Section>

        <Section
          icon={<BlankLabel className="h-8" />}
          title="Custom orders"
          description="Let customers describe something that isn’t one of your designs."
        >
          <Checkbox
            label="Accepting custom orders"
            hint="Shows a “Request something custom” card in your shop."
            {...register('custom.accepting')}
          />
          {accepting && (
            <div className="grid items-start gap-3 sm:grid-cols-[minmax(0,14rem)_1fr]">
              <Input
                label="Starting price (₹)"
                optional
                inputMode="numeric"
                placeholder="e.g. 600"
                hint={
                  /^\d+$/.test(startingPrice ?? '')
                    ? `Shown as “from ${formatRupees(Number(startingPrice))}”`
                    : 'Leave it empty to show no price'
                }
                error={errorOf('custom.startingPrice')}
                {...register('custom.startingPrice')}
              />
              <Textarea
                label="Note for customers"
                optional
                rows={2}
                placeholder="e.g. Amigurumi and bags only, 2–3 weeks"
                error={errorOf('custom.note')}
                {...register('custom.note')}
              />
            </div>
          )}
        </Section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {isDirty && !isNew && <span className="text-[13.5px] text-muted">Unsaved changes</span>}
          <Button type="submit" variant="primary" loading={isLoading}>
            {isNew ? 'Create my shop' : 'Save shop details'}
          </Button>
        </div>
      </form>
    </div>
  );
}
