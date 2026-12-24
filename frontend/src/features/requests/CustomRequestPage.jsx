import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import { BlankLabel, CrochetHook, YarnAvatar } from '@/components/art/index.js';
import { YARN_TINTS, yarnFor } from '@/components/art/yarnColors.js';
import {
  Alert,
  Button,
  Input,
  LoadError,
  Select,
  Spinner,
  Textarea,
} from '@/components/ui/index.js';
import { useGetShopQuery } from '@/features/shops/shopsApi.js';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { formatRupees } from '@/utils/money.js';
import { ColourField } from './ColourField.jsx';
import {
  BUDGETS,
  customField,
  customSchema,
  emptyCustom,
  todayIso,
  toCustomFormData,
} from './customForm.js';
import { RefPhotoPicker } from './RefPhotoPicker.jsx';
import { useSendCustomRequestMutation } from './requestsApi.js';
import { SendingYarn } from './SendingYarn.jsx';
import { firstName } from './trackingText.js';

function BackToShop({ shop }) {
  return (
    <Button as={Link} to={`/c/${encodeURIComponent(shop.handle)}`} size="sm" className="mb-5">
      ← {shop.displayName}
    </Button>
  );
}

function HowItWorks({ shop, maker }) {
  return (
    <aside
      aria-labelledby="how-custom"
      className={`grid gap-3 rounded-panel p-5 ${YARN_TINTS[yarnFor(shop.handle)].bg}`}
    >
      <h2 id="how-custom" className="text-[1.05rem]">
        How custom orders work
      </h2>
      <ol className="grid list-decimal gap-1.5 pl-5 text-[14px]">
        <li>{maker} gets your description and photos.</li>
        <li>You chat on WhatsApp or Instagram to agree the price and date.</li>
        <li>{maker} records the agreed price, and you pay them directly.</li>
        <li>Follow every step on your tracking page.</li>
      </ol>
      {shop.custom.note && (
        <figure className="grid gap-1 rounded-l-2xl rounded-r-md border border-stitch bg-surface px-3.5 py-3 text-[14px]">
          <blockquote>“{shop.custom.note}”</blockquote>
          <figcaption className="text-[13px] text-muted">{maker}</figcaption>
        </figure>
      )}
      <p className="text-[13px] text-muted">
        {shop.custom.startingPrice != null &&
          `Custom pieces start from ${formatRupees(shop.custom.startingPrice)}. `}
        You won’t pay anything on this site.
      </p>
    </aside>
  );
}

/** One of the three short parts of the form, numbered with a ball of yarn. */
function Part({ number, title, children }) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="grid gap-4 border-t-[1.5px] border-dashed border-stitch pt-5"
    >
      <h2 id={id} className="flex items-center gap-2.5 text-[1.15rem]">
        <YarnAvatar name={String(number)} seed={`part-${number}`} className="size-9" />
        {title}
      </h2>
      {children}
    </div>
  );
}

function CustomForm({ shop, maker }) {
  const navigate = useNavigate();
  const [send, { isLoading }] = useSendCustomRequestMutation();
  const [photos, setPhotos] = useState([]);
  const [photoError, setPhotoError] = useState(null);
  const [formError, setFormError] = useState('');
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(customSchema), defaultValues: emptyCustom });

  const onSubmit = handleSubmit(async (values) => {
    setFormError('');
    try {
      const confirmation = await send({
        handle: shop.handle,
        formData: toCustomFormData(
          values,
          photos.map((p) => p.file),
        ),
      }).unwrap();
      navigate(confirmation.trackingPath, { state: { sent: confirmation } });
    } catch (error) {
      if (error?.code === 'CUSTOM_CLOSED') {
        setFormError(`${maker} isn’t taking custom orders right now.`);
        return;
      }
      let onField = false;
      for (const [path, message] of Object.entries(error?.fields ?? {})) {
        const field = customField(path);
        if (field === 'photos') setPhotoError(message);
        else if (field) setError(field, { type: 'server', message });
        if (field) onField = true;
      }
      if (!onField) setFormError(error?.message ?? 'Couldn’t send your request. Try again.');
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-labelledby="custom-title"
      className="stitched grid gap-5 rounded-panel border border-line bg-surface p-5 sm:p-7"
    >
      <CrochetHook color="pink" className="absolute top-5 right-6 h-20 rotate-[24deg]" />
      <div className="grid gap-1 pr-14">
        <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">
          Custom request to {shop.displayName}
        </p>
        <h1 id="custom-title" className="text-[clamp(1.6rem,3.5vw,2.2rem)]">
          Describe what you’d like made
        </h1>
      </div>
      {formError && <Alert>{formError}</Alert>}
      <Part number={1} title="Your idea">
        <Textarea
          label="What would you like?"
          hint="Shape, size, colours, details. The more the better."
          required
          rows={4}
          error={errors.description?.message}
          {...register('description')}
        />
        <RefPhotoPicker
          photos={photos}
          onChange={setPhotos}
          error={photoError}
          onProblem={setPhotoError}
        />
        <Input
          label="Link to an example"
          hint="Pinterest, an Instagram post…"
          optional
          type="url"
          inputMode="url"
          placeholder="https://"
          error={errors.link?.message}
          {...register('link')}
        />
      </Part>
      <Part number={2} title="The details">
        <ColourField
          control={control}
          name="colours"
          label="Colours"
          placeholder="e.g. tan, brown and white"
          error={errors.colours?.message}
        />
        <div className="grid items-start gap-3 sm:grid-cols-3">
          <Input
            label="Size"
            optional
            placeholder="e.g. about 15 cm tall"
            error={errors.size?.message}
            {...register('size')}
          />
          <Select
            label="Budget"
            optional
            placeholder="Not sure yet"
            options={BUDGETS}
            error={errors.budget?.message}
            {...register('budget')}
          />
          <Input
            label="Needed by"
            optional
            type="date"
            min={todayIso()}
            error={errors.neededBy?.message}
            {...register('neededBy')}
          />
        </div>
      </Part>
      <Part number={3} title="How to reach you">
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <Input
            label="Your name"
            required
            autoComplete="name"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="WhatsApp or Instagram"
            hint={`So ${maker} can reach you`}
            required
            placeholder="+91 98765 43210 or @you"
            autoComplete="tel"
            error={errors.contact?.message}
            {...register('contact')}
          />
        </div>
      </Part>
      <div className="grid gap-2">
        <SendingYarn sending={isLoading} />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary" loading={isLoading}>
            Send custom request
          </Button>
          <span className="text-[13px] text-muted">No account or payment needed.</span>
        </div>
      </div>
    </form>
  );
}

/** /c/:handle/custom: ask a crocheter for something not in their shop. Public, no login. */
export default function CustomRequestPage() {
  const { handle } = useParams();
  const { data: shop, isLoading, isError, error, refetch } = useGetShopQuery(handle);

  if (isLoading) {
    return (
      <div className="grid min-h-[40vh] place-items-center text-muted">
        <Spinner className="size-6" label="Loading the shop" />
      </div>
    );
  }
  if (isError && error?.status === 404) return <NotFoundPage />;
  if (isError) {
    return <LoadError error={error} onRetry={refetch} fallback={'Couldn’t load this shop.'} />;
  }

  const maker = firstName(shop.displayName);
  return (
    <>
      <title>{`Custom request · ${shop.displayName} · Loopbook`}</title>
      <meta name="robots" content="noindex" />
      <BackToShop shop={shop} />
      {shop.custom.accepting ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <CustomForm shop={shop} maker={maker} />
          <HowItWorks shop={shop} maker={maker} />
        </div>
      ) : (
        <section className="stitched grid max-w-[60ch] gap-3 rounded-panel border border-line bg-surface p-6">
          <BlankLabel color={yarnFor(shop.handle)} className="h-20 justify-self-start" />
          <h1 className="text-[1.6rem]">{maker} isn’t taking custom orders right now</h1>
          <p className="text-muted">You can still request one of the designs in their shop.</p>
          <div>
            <Button as={Link} to={`/c/${encodeURIComponent(shop.handle)}`} variant="primary">
              See the designs
            </Button>
          </div>
        </section>
      )}
    </>
  );
}
