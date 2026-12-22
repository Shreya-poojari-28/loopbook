import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Button, Input, Modal, Spinner, useToast } from '@/components/ui/index.js';
import { useListCategoriesQuery } from '@/features/designs/designsApi.js';
import {
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useUpdateCategoryMutation,
} from './categoriesApi.js';
import {
  categorySchema,
  emptyCategory,
  toCategoryValues,
  toCreateBody,
  toUpdateBody,
} from './categoryForm.js';

/** Name, slug and order inputs plus server errors mapped onto them. */
function useCategoryForm(defaultValues) {
  const form = useForm({ resolver: zodResolver(categorySchema), defaultValues });
  const [formError, setFormError] = useState('');
  const showError = (error) => {
    const fields = Object.entries(error?.fields ?? {}).filter(([k]) => k in emptyCategory);
    for (const [key, message] of fields) {
      form.setError(key, { type: 'server', message: message[0].toUpperCase() + message.slice(1) });
    }
    setFormError(fields.length ? '' : (error?.message ?? 'Couldn’t save. Try again.'));
  };
  return { form, formError, setFormError, showError };
}

function CategoryFields({ form, slugHint }) {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <>
      <Input
        label="Name"
        required
        maxLength={50}
        error={errors.name?.message}
        {...register('name')}
      />
      <Input
        label="Slug"
        optional
        maxLength={60}
        hint={slugHint}
        error={errors.slug?.message}
        {...register('slug')}
      />
      <Input
        label="Order"
        optional
        inputMode="numeric"
        hint="Lower numbers show first."
        error={errors.order?.message}
        {...register('order')}
      />
    </>
  );
}

function AddCategory() {
  const toast = useToast();
  const [create, { isLoading }] = useCreateCategoryMutation();
  const { form, formError, setFormError, showError } = useCategoryForm(emptyCategory);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError('');
    try {
      const created = await create(toCreateBody(values)).unwrap();
      toast(`Added “${created.name}”`);
      form.reset(emptyCategory);
    } catch (error) {
      showError(error);
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-labelledby="add-category"
      className="grid gap-3 rounded-card border border-line bg-surface p-4"
    >
      <h2 id="add-category" className="text-[1.1rem]">
        Add a category
      </h2>
      {formError && <Alert>{formError}</Alert>}
      <div className="grid items-start gap-3 sm:grid-cols-[2fr_2fr_1fr]">
        <CategoryFields form={form} slugHint="Made from the name if left empty." />
      </div>
      <Button type="submit" variant="primary" loading={isLoading} className="w-fit">
        Add category
      </Button>
    </form>
  );
}

function EditDialog({ category, onClose }) {
  const toast = useToast();
  const [update, { isLoading }] = useUpdateCategoryMutation();
  const { form, formError, setFormError, showError } = useCategoryForm(toCategoryValues(category));

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError('');
    const body = toUpdateBody(values, category);
    if (!body) return onClose();
    try {
      await update({ id: category.id, body }).unwrap();
      toast('Category saved');
      onClose();
    } catch (error) {
      showError(error);
    }
  });

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isLoading}
      title={`Edit “${category.name}”`}
      footer={
        <>
          <Button onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="edit-category" variant="primary" loading={isLoading}>
            Save
          </Button>
        </>
      }
    >
      <form id="edit-category" noValidate onSubmit={onSubmit} className="grid gap-3">
        {formError && <Alert>{formError}</Alert>}
        <CategoryFields
          form={form}
          slugHint="Used in library links. Changing it breaks links people saved."
        />
      </form>
    </Modal>
  );
}

function DeleteDialog({ category, onClose }) {
  const toast = useToast();
  const [remove, { isLoading, error }] = useDeleteCategoryMutation();
  const inUse = error?.code === 'CATEGORY_IN_USE';

  const confirm = async () => {
    try {
      await remove({ id: category.id }).unwrap();
      toast(`Deleted “${category.name}”`);
      onClose();
    } catch {
      // Shown below.
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isLoading}
      title={`Delete “${category.name}”?`}
      description="Only categories no design uses can be deleted."
      footer={
        <>
          <Button onClick={onClose} disabled={isLoading}>
            {inUse ? 'OK' : 'Cancel'}
          </Button>
          {!inUse && (
            <Button variant="danger" loading={isLoading} onClick={confirm}>
              Delete
            </Button>
          )}
        </>
      }
    >
      {error && <Alert>{error.message}</Alert>}
    </Modal>
  );
}

/** /admin/categories: add, rename, reorder and delete library categories. */
export default function AdminCategoriesPage() {
  const { data, isLoading, isError, error, refetch } = useListCategoriesQuery();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const categories = data ?? [];

  return (
    <section className="grid gap-5">
      <title>Categories · Admin · Loopbook</title>
      <h1 className="text-[1.6rem]">Categories</h1>
      <AddCategory />

      {isError ? (
        <Alert>
          <span className="flex flex-wrap items-center justify-between gap-3">
            {error?.message ?? 'Couldn’t load the categories.'}
            <Button size="sm" onClick={refetch}>
              Try again
            </Button>
          </span>
        </Alert>
      ) : isLoading ? (
        <div className="grid min-h-[20vh] place-items-center text-muted">
          <Spinner className="size-6" label="Loading categories" />
        </div>
      ) : categories.length === 0 ? (
        <p className="rounded-card border border-dashed border-line px-4 py-10 text-center text-muted">
          No categories yet. Add the first one above.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface px-4">
          <table className="w-full min-w-[480px] text-left text-[14px]">
            <caption className="sr-only">Categories in display order</caption>
            <thead className="text-[12.5px] text-muted">
              <tr>
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  Name
                </th>
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  Slug
                </th>
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  Order
                </th>
                <th scope="col" className="py-2.5 font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id} className="border-t border-line">
                  <td className="py-3 pr-3 font-semibold">{c.name}</td>
                  <td className="py-3 pr-3 text-muted">{c.slug}</td>
                  <td className="py-3 pr-3">{c.order ?? 0}</td>
                  <td className="py-3">
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleting(c)}
                        aria-label={`Delete ${c.name}`}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <EditDialog category={editing} onClose={() => setEditing(null)} />}
      {deleting && <DeleteDialog category={deleting} onClose={() => setDeleting(null)} />}
    </section>
  );
}
