import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { Alert, Button, Spinner, StatusChip } from '@/components/ui/index.js';
import { useGetAdminDesignQuery } from '../adminDesignsApi.js';
import { DesignForm } from './DesignForm.jsx';
import { emptyDesign, toFormValues } from './designForm.js';

function Header({ title, design }) {
  return (
    <div className="grid gap-2">
      <Link
        to="/admin/designs"
        className="w-fit text-[14px] font-medium text-muted no-underline hover:text-ink"
      >
        ← Designs
      </Link>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-[1.6rem]">{title}</h1>
        {design && <StatusChip kind="design" value={design.status} />}
        {design && (
          <Link to={`/designs/${design.slug}`} className="ml-auto text-[14px] font-medium">
            View design page
          </Link>
        )}
      </div>
    </div>
  );
}

function EditDesign({ id }) {
  const { data: design, isLoading, isError, error, refetch } = useGetAdminDesignQuery(id);
  // Built once per design: the form keeps its own state after that.
  const defaults = useMemo(() => (design ? toFormValues(design) : null), [design?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) {
    return (
      <div className="grid min-h-[30vh] place-items-center text-muted">
        <Spinner className="size-6" label="Loading the design" />
      </div>
    );
  }
  if (isError) {
    const missing = error?.status === 404 || error?.code === 'INVALID_ID';
    return (
      <div className="grid gap-4">
        <Header title={missing ? 'Design not found' : 'Edit design'} />
        <Alert>
          {missing
            ? 'There’s no design with this link. It may have been deleted.'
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

  const title = <title>{`Edit ${design.title} · Admin · Loopbook`}</title>;

  // Crocheters' originals belong to them; admins review or hide them instead.
  if (design.owner) {
    return (
      <div className="grid gap-4">
        {title}
        <Header title={design.title} design={design} />
        <Alert tone="info">
          This is {design.owner.name ?? 'a crocheter'}’s original design, so only they can edit it.
          You can approve or reject it in Reviews, or hide it from the Designs list.
        </Alert>
        <Button as={Link} to="/admin/reviews" className="w-fit">
          Go to reviews
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      {title}
      <Header title={design.title} design={design} />
      {design.status === 'hidden' && (
        <Alert tone="info">
          This design is hidden{design.hidden?.reason ? `: ${design.hidden.reason}` : ''}. You can
          still edit it; unhide it from the Designs list to show it again.
        </Alert>
      )}
      <DesignForm key={design.id} design={design} defaultValues={defaults} />
    </div>
  );
}

/** /admin/designs/new and /admin/designs/:id/edit */
export default function DesignEditorPage() {
  const { id } = useParams();
  if (id) return <EditDesign id={id} />;
  return (
    <div className="grid gap-5">
      <title>New design · Admin · Loopbook</title>
      <Header title="New library design" />
      <DesignForm design={null} defaultValues={emptyDesign()} />
    </div>
  );
}
