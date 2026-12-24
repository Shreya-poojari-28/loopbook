import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { FormProvider, get, useForm, useWatch } from 'react-hook-form';
import { useBlocker, useNavigate } from 'react-router';
import { useAppDispatch } from '@/app/hooks.js';
import { FactIcon } from '@/components/art/index.js';
import {
  Alert,
  Button,
  Checkbox,
  Input,
  Modal,
  Select,
  Textarea,
  useToast,
} from '@/components/ui/index.js';
import { useListCategoriesQuery } from '@/features/designs/designsApi.js';
import { materialKind } from '@/features/designs/materialKind.js';
import {
  isShared,
  originalFormSchema,
  toOriginalValues,
} from '@/features/originals/originalForm.js';
import {
  originalsApi,
  useCreateDesignFromRequestMutation,
  useCreateMyDesignMutation,
  useShareMyDesignMutation,
  useUpdateMyDesignMutation,
} from '@/features/originals/originalsApi.js';
import {
  adminDesignsApi,
  useCreateDesignMutation,
  useUpdateDesignMutation,
} from '../adminDesignsApi.js';
import {
  designFormSchema,
  formPathFor,
  LIMITS,
  TERMINOLOGY_OPTIONS,
  toFormValues,
} from './designForm.js';
import { ShareChoice } from '@/features/originals/ShareChoice.jsx';
import { DifficultyPicker } from './DifficultyPicker.jsx';
import { Panel } from './EditorParts.jsx';
import { FORM_PARTS } from './formParts.js';
import { ListEditor } from './ListEditor.jsx';
import { PartsStrand } from './PartsStrand.jsx';
import { PatternEditor } from './PatternEditor.jsx';
import { PhotoList } from './PhotoList.jsx';

const upperFirst = (s) => {
  const t = String(s ?? '').trim();
  return t ? t[0].toUpperCase() + t.slice(1) : 'Check this field';
};

/** Yarn, a hook or a button beside a material, from what's typed. */
function MaterialIcon({ name }) {
  const item = useWatch({ name: `${name}.item` });
  return <FactIcon kind={materialKind(item)} className="mt-1 size-7" />;
}

/** Warns before leaving the page (in the app or the browser) with unsaved changes. */
function useLeaveGuard(dirty, allowLeave) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !allowLeave.current && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  return blocker;
}

// API problems that aren't about one field of the form.
const NOT_FIELDS = ['shop', 'offerings', 'status'];

/**
 * The design form. `design` is the saved design (stored shape) or null for a new one.
 * Draft / publish is chosen by the button; hidden designs keep their status.
 * `variant="original"`: a crocheter's own design (price, days, library sharing, pattern
 * privacy; no link name or credit), saved through /designs/mine.
 */
/**
 * `fromRequest`: a finished custom order being turned into a new original. Saving then makes
 * the draft from the order (linking the two), then saves everything else onto it.
 */
export function DesignForm({ design, defaultValues, variant = 'library', fromRequest = null }) {
  const isOriginal = variant === 'original';
  const isNew = !design;
  const hidden = design?.status === 'hidden';
  const published = design?.status === 'published';
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const categories = useListCategoriesQuery();
  const [createDesign, createState] = useCreateDesignMutation();
  const [updateDesign, updateState] = useUpdateDesignMutation();
  const [createOriginal, createOriginalState] = useCreateMyDesignMutation();
  const [updateOriginal, updateOriginalState] = useUpdateMyDesignMutation();
  const [shareOriginal, shareState] = useShareMyDesignMutation();
  const [createFromRequest, createFromRequestState] = useCreateDesignFromRequestMutation();
  const saving =
    createState.isLoading ||
    updateState.isLoading ||
    createOriginalState.isLoading ||
    createFromRequestState.isLoading ||
    updateOriginalState.isLoading ||
    shareState.isLoading;
  const [formError, setFormError] = useState(null);
  const [savingAs, setSavingAs] = useState(null);
  // Saving while a photo is still uploading would leave it out.
  const [uploading, setUploading] = useState(false);
  const blocked = saving || uploading;
  const allowLeave = useRef(false);

  const form = useForm({
    resolver: zodResolver(isOriginal ? originalFormSchema : designFormSchema),
    defaultValues,
    mode: 'onTouched',
  });
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    control,
    formState: { errors, isDirty },
  } = form;
  const share = useWatch({ control, name: 'share' });
  const shared = isShared(design);
  const parts = FORM_PARTS.filter((p) => isOriginal || !p.originalOnly);
  const errorOf = (name) => get(errors, name)?.message;
  const blocker = useLeaveGuard(isDirty && !saving, allowLeave);

  /**
   * A new original from a custom order: the API makes the draft from the basics, then the
   * rest is saved onto it. Null if only the draft got saved (the editor for it opens).
   */
  const createFromOrder = async (body) => {
    const { title, category, difficulty, description, images, price, deliveryDays } = body;
    const draft = await createFromRequest({
      requestId: fromRequest.id,
      body: { title, category, difficulty, description, images, price, deliveryDays },
    }).unwrap();
    try {
      return await updateOriginal({ id: draft.id, body }).unwrap();
    } catch (err) {
      toast(
        `Saved as a draft, but the rest didn’t save${err?.message ? `: ${err.message}` : ''}. Check it and save again.`,
        { tone: 'error' },
      );
      allowLeave.current = true;
      navigate(`/shop/designs/${draft.id}/edit`, { replace: true });
      return null;
    }
  };

  /** Saves an original, then sends it for review when sharing was chosen. */
  const saveOriginal = async ({ share: choice, ...body }, status) => {
    let saved = !isNew
      ? await updateOriginal({ id: design.id, body }).unwrap()
      : fromRequest
        ? await createFromOrder(body)
        : await createOriginal(body).unwrap();
    if (!saved) return;
    let message = isNew
      ? status === 'published'
        ? 'Design published in your shop'
        : 'Draft saved'
      : status === 'published'
        ? published
          ? 'Changes saved'
          : 'Design published in your shop'
        : published
          ? 'Moved to drafts. It’s out of your shop for now.'
          : 'Draft saved';
    if (choice === 'library' && !isShared(saved)) {
      if (saved.status === 'published') {
        try {
          saved = await shareOriginal({ id: saved.id }).unwrap();
          message = `${message}. Sent to the admin for review.`;
        } catch (err) {
          toast(err?.message ?? 'Couldn’t send it for review. Try again.', { tone: 'error' });
        }
      } else {
        message = `${message}. It goes to the library review once you publish it.`;
      }
    }
    dispatch(originalsApi.util.upsertQueryData('getMyDesign', saved.id, saved));
    toast(message, { tone: status === 'published' && !published ? 'celebrate' : 'neutral' });
    if (isNew) {
      allowLeave.current = true;
      navigate(`/shop/designs/${saved.id}/edit`, { replace: true });
      return;
    }
    reset({ ...toOriginalValues(saved), share: isShared(saved) ? 'library' : choice });
  };

  const save = async (body, status) => {
    setFormError(null);
    if (isOriginal) {
      try {
        await saveOriginal(body, status);
      } catch (error) {
        const entries = Object.entries(error?.fields ?? {});
        const general = entries.filter(([key]) => NOT_FIELDS.includes(key));
        const onFields = entries.filter(([key]) => !NOT_FIELDS.includes(key));
        for (const [key, message] of onFields) {
          setError(formPathFor(key), { type: 'server', message: upperFirst(message) });
        }
        setFormError(
          general.length
            ? general.map(([, m]) => upperFirst(m)).join('. ')
            : onFields.length
              ? 'Couldn’t save. Check the fields marked in red.'
              : (error?.message ?? 'Couldn’t save the design. Try again.'),
        );
      } finally {
        setSavingAs(null);
      }
      return;
    }
    if (hidden) delete body.status; // only Unhide changes a hidden design's status
    try {
      if (isNew) {
        const saved = await createDesign(body).unwrap();
        dispatch(adminDesignsApi.util.upsertQueryData('getAdminDesign', saved.id, saved));
        toast(status === 'published' ? 'Design published' : 'Draft saved', {
          tone: status === 'published' ? 'celebrate' : 'neutral',
        });
        allowLeave.current = true;
        navigate(`/admin/designs/${saved.id}/edit`, { replace: true });
        return;
      }
      const saved = await updateDesign({ id: design.id, body }).unwrap();
      reset(toFormValues(saved));
      toast(
        hidden
          ? 'Changes saved'
          : status === 'published'
            ? published
              ? 'Changes saved'
              : 'Design published'
            : published
              ? 'Moved to drafts'
              : 'Draft saved',
        { tone: status === 'published' && !published && !hidden ? 'celebrate' : 'neutral' },
      );
    } catch (error) {
      const fields = Object.entries(error?.fields ?? {});
      for (const [key, message] of fields) {
        setError(formPathFor(key), { type: 'server', message: upperFirst(message) });
      }
      setFormError(
        fields.length
          ? 'Couldn’t save. Check the fields marked in red.'
          : (error?.message ?? 'Couldn’t save the design. Try again.'),
      );
    } finally {
      setSavingAs(null);
    }
  };

  const submitAs = (status) => {
    setSavingAs(status);
    setValue('status', status, { shouldDirty: false });
    handleSubmit(
      (body) => save(body, status),
      () => {
        setSavingAs(null);
        setFormError('Some fields need a look. They’re marked in red.');
      },
    )();
  };

  const categoryOptions = (categories.data ?? []).map((c) => ({ value: c.id, label: c.name }));

  return (
    <FormProvider {...form}>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[150px_minmax(0,1fr)] lg:gap-7">
        <PartsStrand parts={parts} />
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (blocked) return;
            submitAs(hidden || !published ? 'draft' : 'published');
          }}
          className="grid min-w-0 grid-cols-1 gap-5"
        >
          {formError && <Alert>{formError}</Alert>}

          <Panel
            part="photos"
            title="Photos"
            description={`Up to ${LIMITS.images}. The first one is the cover. Publishing needs at least one.`}
          >
            <PhotoList onUploadingChange={setUploading} />
          </Panel>

          <Panel part="basics" title="Basics">
            <Input
              label="Title"
              required
              error={errorOf('title')}
              maxLength={100}
              {...register('title')}
            />
            <div className="sm:max-w-sm">
              {/* Mounted with the options, so a saved category shows once they arrive. */}
              {categories.isSuccess ? (
                <Select
                  key="categories"
                  label="Category"
                  required
                  placeholder="Choose a category"
                  options={categoryOptions}
                  error={errorOf('category')}
                  hint={
                    categoryOptions.length
                      ? undefined
                      : 'No categories yet. Add one under Categories first.'
                  }
                  {...register('category')}
                />
              ) : (
                <Select
                  key="loading"
                  label="Category"
                  required
                  disabled
                  placeholder={categories.isError ? 'Couldn’t load' : 'Loading…'}
                  error={
                    categories.isError ? 'Couldn’t load categories. Reload the page.' : undefined
                  }
                />
              )}
            </div>
            <DifficultyPicker />
            <Textarea
              label="Description"
              optional
              rows={4}
              maxLength={5000}
              error={errorOf('description')}
              {...register('description')}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Yarn weight"
                optional
                placeholder="DK (3)"
                error={errorOf('yarnWeight')}
                {...register('yarnWeight')}
              />
              <Input
                label="Hook size"
                optional
                placeholder="4.0 mm (G-6)"
                error={errorOf('hookSize')}
                {...register('hookSize')}
              />
              <Input
                label="Finished size"
                optional
                placeholder="12 cm tall"
                error={errorOf('finishedSize')}
                {...register('finishedSize')}
              />
              <Input
                label="Time to make (hours)"
                optional
                inputMode="decimal"
                placeholder="6"
                error={errorOf('estimatedHours')}
                {...register('estimatedHours')}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Tags"
                optional
                hint={`Separate with commas, up to ${LIMITS.tags}.`}
                placeholder="gift, baby, summer"
                error={errorOf('tags')}
                {...register('tags')}
              />
              {!isOriginal && (
                <Input
                  label="Link name"
                  optional
                  hint={
                    isNew
                      ? 'Leave empty to make one from the title.'
                      : 'Changing it breaks links people already have.'
                  }
                  placeholder="honey-bear"
                  error={errorOf('slug')}
                  {...register('slug')}
                />
              )}
            </div>
          </Panel>

          <Panel
            part="materials"
            title="Materials"
            description="What a crocheter needs besides the hook."
          >
            <ListEditor
              name="materials"
              noun="material"
              addLabel="Material"
              max={LIMITS.materials}
              Icon={MaterialIcon}
              grid="grid-cols-[28px_minmax(0,1fr)_5.5rem_34px] sm:grid-cols-[28px_minmax(0,1fr)_10rem_34px]"
              blank={() => ({ item: '', quantity: '' })}
              columns={[
                { key: 'item', label: 'Material', placeholder: 'DK cotton, mustard' },
                { key: 'quantity', label: 'Amount', placeholder: '60 g' },
              ]}
              emptyText="No materials listed."
            />
          </Panel>

          <Panel
            part="video"
            title="Video tutorial"
            description="The YouTube video crocheters follow in the make kit."
          >
            <Input
              label="YouTube link"
              optional
              placeholder="https://youtu.be/…"
              inputMode="url"
              error={errorOf('video.youtube')}
              {...register('video.youtube')}
            />
            <div className="grid gap-2">
              <h3 className="text-[13.5px] font-medium">
                Chapters <span className="font-normal text-muted">(optional, in time order)</span>
              </h3>
              <ListEditor
                name="video.chapters"
                noun="chapter"
                addLabel="Chapter"
                max={LIMITS.chapters}
                grid="grid-cols-[5.5rem_minmax(0,1fr)_34px]"
                blank={() => ({ time: '', label: '' })}
                columns={[
                  { key: 'time', label: 'Time', placeholder: '2:14' },
                  { key: 'label', label: 'Chapter', placeholder: 'Head' },
                ]}
              />
            </div>
            {!isOriginal && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Credit"
                  optional
                  hint="Who made the video, if it isn’t yours."
                  placeholder="@LoopLane"
                  error={errorOf('credit.name')}
                  {...register('credit.name')}
                />
                <Input
                  label="Credit link"
                  optional
                  inputMode="url"
                  placeholder="https://youtube.com/@…"
                  error={errorOf('credit.url')}
                  {...register('credit.url')}
                />
              </div>
            )}
          </Panel>

          <Panel
            part="pattern"
            title="Written pattern"
            description="Split into parts (Head, Body…), each with numbered rows. Crocheters tick rows off in the make kit."
          >
            <Select
              label="Crochet terms"
              options={TERMINOLOGY_OPTIONS}
              className="sm:max-w-xs"
              {...register('terminology')}
            />
            <PatternEditor />
            <div className="grid gap-2">
              <h3 className="text-[13.5px] font-medium">
                Abbreviations <span className="font-normal text-muted">(optional)</span>
              </h3>
              <ListEditor
                name="pattern.abbreviations"
                noun="abbreviation"
                addLabel="Abbreviation"
                max={LIMITS.abbreviations}
                grid="grid-cols-[6rem_minmax(0,1fr)_34px]"
                blank={() => ({ code: '', meaning: '' })}
                columns={[
                  { key: 'code', label: 'Short form', placeholder: 'sc' },
                  { key: 'meaning', label: 'Meaning', placeholder: 'single crochet' },
                ]}
              />
            </div>
            <Textarea
              label="Pattern notes"
              optional
              rows={3}
              maxLength={3000}
              placeholder="Work in continuous rounds; use a stitch marker."
              error={errorOf('pattern.notes')}
              {...register('pattern.notes')}
            />
          </Panel>

          {isOriginal && (
            <Panel
              part="price"
              title="Price and your shop"
              description="Your price and who can see the design. It shows with an “Original by you” badge."
            >
              <div className="grid items-start gap-4 sm:grid-cols-2">
                <Input
                  label="Your price (₹)"
                  required
                  inputMode="numeric"
                  placeholder="e.g. 699"
                  error={errorOf('price')}
                  {...register('price')}
                />
                <Input
                  label="Days to make"
                  required
                  inputMode="numeric"
                  placeholder="e.g. 5"
                  error={errorOf('deliveryDays')}
                  {...register('deliveryDays')}
                />
              </div>
              <ShareChoice design={design} register={register} />
              {share === 'library' || shared ? (
                <Checkbox
                  label="Keep my video and pattern private"
                  hint="Designs in the library show their video and pattern to the crocheters who make them."
                  disabled
                  checked={false}
                  readOnly
                />
              ) : (
                <Checkbox
                  label="Keep my video and pattern private"
                  hint="Only you see them in the make kit. Customers see the photos and details either way."
                  {...register('patternPrivate')}
                />
              )}
            </Panel>
          )}

          {/*
          Netlify pins a badge (196 × 63 px) to the bottom right of the screen, above everything.
          Keep the buttons clear of it: on the left, or on phones above it, with the status line below.
        */}
          <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-2 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-card sm:border md:flex-row md:items-center md:gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {hidden ? (
                <Button type="submit" variant="primary" loading={saving} disabled={uploading}>
                  Save changes
                </Button>
              ) : published ? (
                <>
                  <Button
                    loading={savingAs === 'draft'}
                    disabled={blocked}
                    onClick={() => submitAs('draft')}
                  >
                    Move to drafts
                  </Button>
                  <Button
                    variant="primary"
                    loading={savingAs === 'published'}
                    disabled={blocked}
                    onClick={() => submitAs('published')}
                  >
                    Save changes
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    loading={savingAs === 'draft'}
                    disabled={blocked}
                    onClick={() => submitAs('draft')}
                  >
                    Save draft
                  </Button>
                  <Button
                    variant="primary"
                    loading={savingAs === 'published'}
                    disabled={blocked}
                    onClick={() => submitAs('published')}
                  >
                    Publish
                  </Button>
                </>
              )}
            </div>
            <p
              className="flex min-h-12 max-w-[45%] items-center text-[13px] text-muted md:min-h-0 md:max-w-none"
              aria-live="polite"
            >
              {saving
                ? 'Saving…'
                : uploading
                  ? 'Waiting for photos to upload…'
                  : isDirty
                    ? 'Unsaved changes'
                    : isNew
                      ? ''
                      : 'All changes saved'}
            </p>
          </div>
        </form>
      </div>

      <Modal
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title="Leave without saving?"
        description="Your changes to this design will be lost."
        footer={
          <>
            <Button onClick={() => blocker.reset?.()}>Stay</Button>
            <Button variant="danger" onClick={() => blocker.proceed?.()}>
              Leave
            </Button>
          </>
        }
      />
    </FormProvider>
  );
}
