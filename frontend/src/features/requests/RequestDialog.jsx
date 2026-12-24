import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { CrochetHook } from '@/components/art/index.js';
import { Alert, Button, Input, Modal, Textarea } from '@/components/ui/index.js';
import { formatRupees } from '@/utils/money.js';
import { ColourField } from './ColourField.jsx';
import { emptyRequest, requestSchema, SERVER_FIELDS, toRequestBody } from './requestForm.js';
import { useSendRequestMutation } from './requestsApi.js';
import { SendingYarn } from './SendingYarn.jsx';
import { firstName } from './trackingText.js';

/**
 * "Request this design" form for a shop's design. No account: name, WhatsApp or
 * Instagram, and optional colour, size and notes. On success it goes to the tracking page.
 */
export function RequestDialog({ shop, offer, design, onClose }) {
  const navigate = useNavigate();
  const maker = firstName(shop.displayName);
  const [send, { isLoading }] = useSendRequestMutation();
  const [formError, setFormError] = useState('');
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm({ resolver: zodResolver(requestSchema), defaultValues: emptyRequest });

  // Runs after Modal's effect has opened the dialog (which focuses its Close button).
  useEffect(() => setFocus('name'), [setFocus]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError('');
    try {
      const confirmation = await send({
        handle: shop.handle,
        body: toRequestBody(values, design.id),
      }).unwrap();
      navigate(confirmation.trackingPath, { state: { sent: confirmation } });
    } catch (error) {
      let onField = false;
      for (const [path, message] of Object.entries(error?.fields ?? {})) {
        const field = SERVER_FIELDS[path];
        if (field) {
          setError(field, { type: 'server', message });
          onField = true;
        }
      }
      if (error?.fields?.design) {
        setFormError(`${shop.displayName} doesn’t offer this design right now.`);
      } else if (!onField) {
        setFormError(error?.message ?? 'Couldn’t send your request. Try again.');
      }
    }
  });

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isLoading}
      art={<CrochetHook color="pink" className="-my-1 h-18 rotate-12" />}
      title={`Request ${design.title}`}
      description={`From ${shop.displayName} · ${formatRupees(offer.price)} · ready in about ${offer.deliveryDays} ${offer.deliveryDays === 1 ? 'day' : 'days'}. No account or payment needed now.`}
      footer={
        <>
          <Button onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="request-design" variant="primary" loading={isLoading}>
            Send request
          </Button>
        </>
      }
    >
      <form id="request-design" noValidate onSubmit={onSubmit} className="grid gap-3">
        {formError && <Alert>{formError}</Alert>}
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
        <ColourField
          control={control}
          name="colour"
          label="Colour"
          placeholder="e.g. pink and white"
          error={errors.colour?.message}
        />
        <Input
          label="Size"
          optional
          placeholder={design.finishedSize ? `Standard: ${design.finishedSize}` : 'e.g. standard'}
          error={errors.size?.message}
          {...register('size')}
        />
        <Textarea
          label={`Notes for ${maker}`}
          optional
          rows={3}
          placeholder="e.g. add a pink bow, it’s a birthday gift"
          error={errors.notes?.message}
          {...register('notes')}
        />
        <div>
          <SendingYarn sending={isLoading} />
          <p className="text-[13px] text-muted">
            You won’t pay on this site. {maker} will confirm the details with you and share how to
            pay.
          </p>
        </div>
      </form>
    </Modal>
  );
}
