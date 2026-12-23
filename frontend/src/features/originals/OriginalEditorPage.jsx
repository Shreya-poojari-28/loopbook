import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  Alert,
  Button,
  Chip,
  Modal,
  Spinner,
  StatusChip,
  useToast,
} from '@/components/ui/index.js';
import { DesignForm } from '@/features/admin/designEditor/DesignForm.jsx';
import { useGetInboxRequestQuery } from '@/features/inbox/inboxApi.js';
import { useGetMyShopQuery } from '@/features/shops/shopsApi.js';
import { formatRupees } from '@/utils/money.js';
import {
  emptyOriginal,
  fromOrderValues,
  libraryState,
  orderProblem,
  toOriginalValues,
} from './originalForm.js';
import { useDeleteMyDesignMutation, useGetMyDesignQuery } from './originalsApi.js';

function Header({ title, design, onDelete }) {
  const lib = design ? libraryState(design) : null;
  return (
    <div className="grid gap-2">
      <Link
        to="/shop/designs"
        className="w-fit text-[14px] font-medium text-muted no-underline hover:text-ink"
      >
        ← My designs
      </Link>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-[1.6rem]">{title}</h1>
        {design && <StatusChip kind="design" value={design.status} />}
        {lib && <Chip tone={lib.tone}>{lib.label}</Chip>}
        {design && (
          <span className="ml-auto flex flex-wrap items-center gap-3">
            {design.status === 'published' && (
              <Link to={`/designs/${design.slug}`} className="text-[14px] font-medium">
                View design page
              </Link>
            )}
            <Button size="sm" variant="ghost" onClick={onDelete}>
              Delete
            </Button>
          </span>
        )}
      </div>
    </div>
  );
}

function DeleteDialog({ design, onClose }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [remove, { isLoading, error }] = useDeleteMyDesignMutation();
  const confirm = async () => {
    try {
      await remove({ id: design.id }).unwrap();
      toast(`“${design.title}” deleted`);
      navigate('/shop/designs', { replace: true });
    } catch {
      // Shown in the dialog.
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!isLoading}
      title={`Delete “${design.title}”?`}
      description="It leaves your shop and its photos are deleted. This can’t be undone."
      footer={
        <>
          <Button onClick={onClose} disabled={isLoading}>
            Keep it
          </Button>
          <Button variant="danger" loading={isLoading} onClick={confirm}>
            Delete design
          </Button>
        </>
      }
    >
      {error && <Alert>{error.message ?? 'Couldn’t delete the design. Try again.'}</Alert>}
    </Modal>
  );
}

function Loading() {
  return (
    <div className="grid min-h-[30vh] place-items-center text-muted">
      <Spinner className="size-6" label="Loading" />
    </div>
  );
}

function EditOriginal({ id }) {
  const { data: design, isLoading, isError, error, refetch } = useGetMyDesignQuery(id);
  const [deleting, setDeleting] = useState(false);
  // Built once per design: the form keeps its own state after that.
  const defaults = useMemo(() => (design ? toOriginalValues(design) : null), [design?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) return <Loading />;
  if (isError) {
    const missing = error?.status === 404 || error?.code === 'INVALID_ID';
    return (
      <div className="grid gap-4">
        <Header title={missing ? 'Design not found' : 'Edit design'} />
        <Alert>
          {missing
            ? 'There’s no design of yours with this link. It may have been deleted.'
            : (error?.message ?? 'Couldn’t load the design.')}
        </Alert>
        {!missing && (
          <Button className="w-fit" onClick={refetch}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <title>{`Edit ${design.title} · Loopbook`}</title>
      <Header title={design.title} design={design} onDelete={() => setDeleting(true)} />
      {design.status === 'hidden' ? (
        <Alert>
          An admin has hidden this design
          {design.hidden?.reason ? `: “${design.hidden.reason}”` : ''}. It’s not in your shop and
          can no longer be edited.
        </Alert>
      ) : (
        <DesignForm key={design.id} design={design} defaultValues={defaults} variant="original" />
      )}
      {deleting && <DeleteDialog design={design} onClose={() => setDeleting(false)} />}
    </div>
  );
}

/** What the form starts with when it comes from a custom order, or why it can't. */
function OrderNote({ request }) {
  const name = request.customer.name;
  const values = fromOrderValues(request);
  const filled = [
    values.price && `the price you agreed (${formatRupees(Number(values.price))})`,
    values.deliveryDays &&
      `the days it took (${values.deliveryDays} day${values.deliveryDays === '1' ? '' : 's'})`,
  ].filter(Boolean);
  return (
    <Alert tone="info">
      From custom order RQ-{request.number} for {name}.
      {filled.length > 0 && ` We filled in ${filled.join(' and ')}.`} Add photos of the piece you
      made: {name}’s reference photos and description aren’t copied, they’re theirs.
    </Alert>
  );
}

function OrderBlocked({ request, error }) {
  if (request?.madeDesign) {
    return (
      <Alert tone="info">
        <span className="flex flex-wrap items-center justify-between gap-3">
          This order is already a design: “{request.madeDesign.title}”.
          <Button as={Link} size="sm" to={`/shop/designs/${request.madeDesign.id}/edit`}>
            Open it
          </Button>
        </span>
      </Alert>
    );
  }
  const missing = error?.status === 404 || error?.code === 'INVALID_ID';
  return (
    <div className="grid gap-3">
      <Alert>
        {error
          ? missing
            ? 'There’s no order of yours with this link.'
            : (error.message ?? 'Couldn’t load the order.')
          : orderProblem(request)}
      </Alert>
      <div className="flex flex-wrap gap-2">
        <Button as={Link} size="sm" to="/inbox?status=done">
          Back to the inbox
        </Button>
        <Button as={Link} size="sm" variant="ghost" to="/shop/designs/new">
          Start a blank design
        </Button>
      </div>
    </div>
  );
}

function NewOriginal() {
  const [params] = useSearchParams();
  const from = params.get('from');
  const { data: shop, isLoading } = useGetMyShopQuery();
  const order = useGetInboxRequestQuery(from, { skip: !from });
  const request = from ? order.data : null;
  // Built once: the form keeps its own state after that.
  const defaults = useMemo(
    () => (request ? fromOrderValues(request) : emptyOriginal()),
    [request?.id], // eslint-disable-line react-hooks/exhaustive-deps
  );
  if (isLoading || (from && order.isLoading)) return <Loading />;
  const blocked =
    from && (order.isError || !request || request.madeDesign || orderProblem(request));
  return (
    <div className="grid gap-5">
      <title>New design · Loopbook</title>
      <Header title={from ? 'Turn an order into a design' : 'New design'} />
      {blocked ? (
        <OrderBlocked request={request} error={order.isError ? order.error : null} />
      ) : shop === null ? (
        <Alert tone="info">
          <span className="flex flex-wrap items-center justify-between gap-3">
            Set up your shop first: your designs are sold there.
            <Button as={Link} size="sm" to="/shop/settings">
              Set up my shop
            </Button>
          </span>
        </Alert>
      ) : (
        <>
          {request && <OrderNote request={request} />}
          <DesignForm
            key={request?.id ?? 'new'}
            design={null}
            defaultValues={defaults}
            variant="original"
            fromRequest={request}
          />
        </>
      )}
    </div>
  );
}

/** /shop/designs/new and /shop/designs/:id/edit */
export default function OriginalEditorPage() {
  const { id } = useParams();
  return id ? <EditOriginal key={id} id={id} /> : <NewOriginal />;
}
