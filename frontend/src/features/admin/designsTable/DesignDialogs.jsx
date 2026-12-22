import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Button, Modal, Textarea, useToast } from '@/components/ui/index.js';
import { useDeleteDesignMutation, useHideDesignMutation } from '../adminDesignsApi.js';

const hideSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'Say why in at least 10 characters. The owner will see it.')
    .max(500, 'Keep it under 500 characters'),
});

/** Hide (with a reason) or unhide one design. Works for library designs and originals. */
export function HideDialog({ design, onClose }) {
  const toast = useToast();
  const [hideDesign, { isLoading }] = useHideDesignMutation();
  const [formError, setFormError] = useState('');
  const unhide = design.status === 'hidden';
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    // Unhiding needs no reason.
    resolver: unhide ? undefined : zodResolver(hideSchema),
    defaultValues: { reason: '' },
  });

  const send = async (reason) => {
    setFormError('');
    try {
      await hideDesign({ id: design.id, hidden: !unhide, reason }).unwrap();
      toast(unhide ? `“${design.title}” is back` : `“${design.title}” is hidden`);
      onClose();
    } catch (error) {
      if (error?.fields?.reason)
        setError('reason', { type: 'server', message: error.fields.reason });
      else setFormError(error?.message ?? 'Couldn’t save. Try again.');
    }
  };

  const footer = (
    <>
      <Button onClick={onClose} disabled={isLoading}>
        Cancel
      </Button>
      <Button
        type="submit"
        form="hide-design"
        variant={unhide ? 'primary' : 'danger'}
        loading={isLoading}
      >
        {unhide ? 'Unhide' : 'Hide design'}
      </Button>
    </>
  );

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isLoading}
      title={unhide ? `Unhide “${design.title}”?` : `Hide “${design.title}”?`}
      description={
        unhide
          ? 'It goes back to how it was before it was hidden (published or draft).'
          : 'It disappears from the library and shops. Existing orders keep working.'
      }
      footer={footer}
    >
      <form
        id="hide-design"
        noValidate
        className="grid gap-3"
        onSubmit={handleSubmit((v) => send(unhide ? undefined : v.reason))}
      >
        {formError && <Alert>{formError}</Alert>}
        {unhide ? (
          design.hiddenReason && (
            <p className="text-[14px] text-muted">Hidden because: {design.hiddenReason}</p>
          )
        ) : (
          <Textarea
            label="Reason"
            required
            rows={3}
            maxLength={500}
            hint={design.owner ? `${design.owner.name} will see this.` : 'Kept in the admin log.'}
            placeholder="e.g. The photos are copied from another site"
            error={errors.reason?.message}
            {...register('reason')}
          />
        )}
      </form>
    </Modal>
  );
}

/** Delete a library design for good. The API refuses while orders or shops use it. */
export function DeleteDialog({ design, onClose }) {
  const toast = useToast();
  const [deleteDesign, { isLoading, error }] = useDeleteDesignMutation();
  const inUse = error?.code === 'DESIGN_IN_USE';

  const remove = async () => {
    try {
      await deleteDesign({ id: design.id }).unwrap();
      toast(`“${design.title}” deleted`);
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
      title={`Delete “${design.title}”?`}
      description="The design, its pattern and its photos are removed. This can’t be undone."
      footer={
        <>
          <Button onClick={onClose} disabled={isLoading}>
            {inUse ? 'OK' : 'Cancel'}
          </Button>
          {!inUse && (
            <Button variant="danger" loading={isLoading} onClick={remove}>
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
