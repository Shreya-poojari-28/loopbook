import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Button, Modal, Textarea } from '@/components/ui/index.js';

/** Approving: the design joins the library and its pattern becomes visible to crocheters. */
export function ApproveDialog({ design, onSubmit, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const confirm = async () => {
    setBusy(true);
    setError(await onSubmit({ decision: 'approve' }));
    setBusy(false);
  };
  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!busy}
      title={`Add “${design.title}” to the library?`}
      description={`It shows in the design library, credited to ${design.owner?.name ?? 'its maker'}. Other crocheters can offer it and see its video and pattern.`}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="primary" loading={busy} onClick={confirm}>
            Approve
          </Button>
        </>
      }
    >
      {error && <Alert>{error}</Alert>}
    </Modal>
  );
}

const rejectSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'Tell the maker why, in at least 10 characters')
    .max(500, 'At most 500 characters'),
});

/** Rejecting needs a reason: the maker sees it in My designs. */
export function RejectDialog({ design, onSubmit, onClose }) {
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm({ resolver: zodResolver(rejectSchema), defaultValues: { reason: '' } });
  useEffect(() => setFocus('reason'), [setFocus]);

  const submit = handleSubmit(async ({ reason }) => {
    setFormError(null);
    setBusy(true);
    const message = await onSubmit({ decision: 'reject', reason }, (fields) => {
      if (fields?.reason) setError('reason', { type: 'server', message: fields.reason });
      return Boolean(fields?.reason);
    });
    setBusy(false);
    if (message) setFormError(message);
  });

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!busy}
      title={`Don’t add “${design.title}” to the library`}
      description={`It stays in ${design.owner?.name ?? 'the maker'}’s shop. They see your reason and can change the design and share it again.`}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="reject-review" variant="danger" loading={busy}>
            Reject
          </Button>
        </>
      }
    >
      <form id="reject-review" noValidate onSubmit={submit} className="grid gap-3">
        {formError && <Alert>{formError}</Alert>}
        <Textarea
          label="Reason for the maker"
          required
          rows={3}
          maxLength={500}
          placeholder="e.g. The photos are too dark to see the stitches. Add a clearer one."
          error={errors.reason?.message}
          {...register('reason')}
        />
      </form>
    </Modal>
  );
}
