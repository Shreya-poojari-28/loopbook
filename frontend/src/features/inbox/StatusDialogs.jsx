import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Button, Input, Modal, Textarea } from '@/components/ui/index.js';
import { todayIso } from '@/features/requests/customForm.js';
import { budgetText } from '@/features/requests/trackingText.js';
import { formatDate } from '@/utils/date.js';
import { formatRupees } from '@/utils/money.js';

const noteField = z.string().trim().max(300, 'Note can be at most 300 characters');

const acceptSchema = z.object({
  price: z
    .string()
    .trim()
    .min(1, 'Enter the price you agreed in the chat')
    .refine((v) => /^\d+$/.test(v), 'Use whole rupees, e.g. 950')
    .refine((v) => Number(v) <= 1_000_000, 'That price is too high'),
  agreedDate: z
    .string()
    .min(1, 'Enter the delivery date you agreed')
    .refine((v) => v >= todayIso(), 'The date has already passed'),
  note: noteField,
});

/** Puts the API's field errors under their inputs; returns a message for the rest. */
function applyErrors(error, setError, fields) {
  let onField = false;
  for (const [key, message] of Object.entries(error?.fields ?? {})) {
    if (fields.includes(key)) {
      setError(key, { type: 'server', message });
      onField = true;
    }
  }
  return onField ? '' : (error?.message ?? 'Couldn’t save. Try again.');
}

/** Accepting a custom request: the price and date agreed in the chat, for the tracking page. */
export function AcceptCustomDialog({ request, onSubmit, onClose }) {
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(acceptSchema),
    defaultValues: { price: '', agreedDate: '', note: '' },
  });
  // After Modal's effect has opened the dialog (which focuses its Close button).
  useEffect(() => setFocus('price'), [setFocus]);
  const c = request.custom ?? {};
  const budget = budgetText(c.budgetMin, c.budgetMax, formatRupees);
  const asked = [budget && `budget ${budget}`, c.neededBy && `needed by ${formatDate(c.neededBy)}`]
    .filter(Boolean)
    .join(', ');

  const submit = handleSubmit(async (values) => {
    setFormError('');
    setBusy(true);
    const error = await onSubmit({
      status: 'accepted',
      price: Number(values.price),
      agreedDate: values.agreedDate,
      ...(values.note.trim() ? { note: values.note.trim() } : {}),
    });
    setBusy(false);
    if (error) setFormError(applyErrors(error, setError, ['price', 'agreedDate', 'note']));
  });

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!busy}
      title={`Accept RQ-${request.number} from ${request.customer.name}`}
      description={`Enter what you agreed in the chat. ${request.customer.name} sees it on their tracking page${asked ? ` (they asked for: ${asked})` : ''}.`}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="accept-custom" variant="primary" loading={busy}>
            Accept request
          </Button>
        </>
      }
    >
      <form id="accept-custom" noValidate onSubmit={submit} className="grid gap-3">
        {formError && <Alert>{formError}</Alert>}
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <Input
            label="Agreed price (₹)"
            required
            inputMode="numeric"
            placeholder="e.g. 950"
            error={errors.price?.message}
            {...register('price')}
          />
          <Input
            label="Ready by"
            required
            type="date"
            min={todayIso()}
            error={errors.agreedDate?.message}
            {...register('agreedDate')}
          />
        </div>
        <Textarea
          label="Note for the customer"
          optional
          rows={2}
          error={errors.note?.message}
          {...register('note')}
        />
      </form>
    </Modal>
  );
}

const closeSchema = z.object({ note: noteField });

/** Declining a new request or cancelling an accepted one, with an optional note. */
export function CloseDialog({ request, status, onSubmit, onClose }) {
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(closeSchema), defaultValues: { note: '' } });
  const declining = status === 'declined';

  const submit = handleSubmit(async ({ note }) => {
    setFormError('');
    setBusy(true);
    const error = await onSubmit({ status, ...(note.trim() ? { note: note.trim() } : {}) });
    setBusy(false);
    if (error) setFormError(applyErrors(error, setError, ['note']));
  });

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!busy}
      title={
        declining
          ? `Decline RQ-${request.number} from ${request.customer.name}?`
          : `Cancel order RQ-${request.number}?`
      }
      description={`${request.customer.name} sees this on their tracking page. It can’t be undone.`}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            {declining ? 'Keep it' : 'Keep the order'}
          </Button>
          <Button type="submit" form="close-request" variant="danger" loading={busy}>
            {declining ? 'Decline request' : 'Cancel order'}
          </Button>
        </>
      }
    >
      <form id="close-request" noValidate onSubmit={submit} className="grid gap-3">
        {formError && <Alert>{formError}</Alert>}
        <Textarea
          label="Note for the customer"
          optional
          rows={2}
          placeholder={declining ? 'e.g. I’m fully booked this month' : 'e.g. Refunded on UPI'}
          error={errors.note?.message}
          {...register('note')}
        />
      </form>
    </Modal>
  );
}
