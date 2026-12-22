import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { FormProvider, get, useForm } from 'react-hook-form';
import { useBlocker, useNavigate } from 'react-router';
import { useAppDispatch } from '@/app/hooks.js';
import { Alert, Button, Input, Modal, Select, Textarea, useToast } from '@/components/ui/index.js';
import { useListCategoriesQuery } from '@/features/designs/designsApi.js';
import {
  adminDesignsApi,
  useCreateDesignMutation,
  useUpdateDesignMutation,
} from '../adminDesignsApi.js';
import {
  designFormSchema,
  DIFFICULTY_OPTIONS,
  formPathFor,
  LIMITS,
  TERMINOLOGY_OPTIONS,
  toFormValues,
} from './designForm.js';
import { Panel } from './EditorParts.jsx';
import { ListEditor } from './ListEditor.jsx';
import { PatternEditor } from './PatternEditor.jsx';
import { PhotoList } from './PhotoList.jsx';

const upperFirst = (s) => {
  const t = String(s ?? '').trim();
  return t ? t[0].toUpperCase() + t.slice(1) : 'Check this field';
};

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

/**
 * The library design form. `design` is the saved design (stored shape) or null for a new one.
 * Draft / publish is chosen by the button; hidden designs keep their status.
 */
export function DesignForm({ design, defaultValues }) {
  const isNew = !design;
  const hidden = design?.status === 'hidden';
  const published = design?.status === 'published';
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const categories = useListCategoriesQuery();
  const [createDesign, createState] = useCreateDesignMutation();
  const [updateDesign, updateState] = useUpdateDesignMutation();
  const saving = createState.isLoading || updateState.isLoading;
  const [formError, setFormError] = useState(null);
  const [savingAs, setSavingAs] = useState(null);
  // Saving while a photo is still uploading would leave it out.
  const [uploading, setUploading] = useState(false);
  const blocked = saving || uploading;
  const allowLeave = useRef(false);

  const form = useForm({
    resolver: zodResolver(designFormSchema),
    defaultValues,
    mode: 'onTouched',
  });
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isDirty },
  } = form;
  const errorOf = (name) => get(errors, name)?.message;
  const blocker = useLeaveGuard(isDirty && !saving, allowLeave);

  const save = async (body, status) => {
    setFormError(null);
    if (hidden) delete body.status; // only Unhide changes a hidden design's status
    try {
      if (isNew) {
        const saved = await createDesign(body).unwrap();
        dispatch(adminDesignsApi.util.upsertQueryData('getAdminDesign', saved.id, saved));
        toast(status === 'published' ? 'Design published' : 'Draft saved');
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
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (blocked) return;
          submitAs(hidden || !published ? 'draft' : 'published');
        }}
        className="grid gap-5"
      >
        {formError && <Alert>{formError}</Alert>}

        <Panel title="Basics">
          <Input
            label="Title"
            required
            error={errorOf('title')}
            maxLength={100}
            {...register('title')}
          />
          <div className="grid gap-4 sm:grid-cols-2">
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
            <Select
              label="Difficulty"
              required
              placeholder="Choose a difficulty"
              options={DIFFICULTY_OPTIONS}
              error={errorOf('difficulty')}
              {...register('difficulty')}
            />
          </div>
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
          </div>
        </Panel>

        <Panel
          title="Photos"
          description={`Up to ${LIMITS.images}. The first one is the cover. Publishing needs at least one.`}
        >
          <PhotoList onUploadingChange={setUploading} />
        </Panel>

        <Panel title="Materials" description="What a crocheter needs besides the hook.">
          <ListEditor
            name="materials"
            noun="material"
            addLabel="Material"
            max={LIMITS.materials}
            grid="grid-cols-[minmax(0,1fr)_7rem_34px] sm:grid-cols-[minmax(0,1fr)_10rem_34px]"
            blank={() => ({ item: '', quantity: '' })}
            columns={[
              { key: 'item', label: 'Material', placeholder: 'DK cotton, mustard' },
              { key: 'quantity', label: 'Amount', placeholder: '60 g' },
            ]}
            emptyText="No materials listed."
          />
        </Panel>

        <Panel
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
        </Panel>

        <Panel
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

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-card sm:border">
          <p className="mr-auto text-[13px] text-muted" aria-live="polite">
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
      </form>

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
