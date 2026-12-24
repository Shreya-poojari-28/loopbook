import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { Padlock, SnippedStrand } from '@/components/art/index.js';
import { Alert, Button, Input } from '@/components/ui/index.js';
import { applyApiError } from '@/utils/formErrors.js';
import { useResetPasswordMutation } from './authApi.js';
import { resetPasswordSchema } from './authSchemas.js';
import { PasswordCard, PasswordResult, SlowNote } from './PasswordPageParts.jsx';

function NeedsNewLink({ title, children }) {
  return (
    <PasswordResult title={title} drawing={<SnippedStrand className="h-20" />}>
      <p className="text-[14px] text-muted">{children}</p>
      <Button as={Link} to="/forgot-password" variant="primary" className="w-full py-[11px]">
        Get a new link
      </Button>
    </PasswordResult>
  );
}

function NewPasswordForm({ token }) {
  const navigate = useNavigate();
  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const [formError, setFormError] = useState(null);
  const [expired, setExpired] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '' },
    mode: 'onTouched',
  });

  const onSubmit = async ({ password }) => {
    setFormError(null);
    const result = await resetPassword({ token, password });
    if (!result.error) {
      // `replace` also takes the used link out of the browser's history.
      navigate('/login', { replace: true, state: { passwordChanged: true } });
      return;
    }
    if (result.error.code === 'RESET_LINK_INVALID' || result.error.fields?.token) {
      setExpired(true);
      return;
    }
    setFormError(applyApiError(result.error, setError, ['password']));
  };

  if (expired) {
    return (
      <NeedsNewLink title="This link no longer works">
        It has expired or was already used. Links work once, for 30 minutes.
      </NeedsNewLink>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} aria-busy={isLoading} className="grid gap-4">
      <Padlock className="h-16" />
      <div>
        <h1 className="text-[1.45rem]">Choose a new password</h1>
        <p className="mt-1 text-[13.5px] text-muted">
          You’ll be signed out on all your devices, then sign in with the new one.
        </p>
      </div>
      {formError && <Alert>{formError}</Alert>}
      <Input
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.password?.message}
        {...register('password')}
      />
      <Button type="submit" variant="primary" loading={isLoading} className="w-full py-[11px]">
        Change password
      </Button>
      <SlowNote busy={isLoading} />
    </form>
  );
}

/**
 * /reset-password#token=…, opened from the reset email. The token is after the # so it's never
 * sent to a server in the address or a Referer header. Open to signed-in people too.
 */
export default function ResetPasswordPage() {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get('token');

  return (
    <PasswordCard>
      <title>Choose a new password · Loopbook</title>
      <meta name="robots" content="noindex" />
      {token ? (
        // Opening another link in the same tab starts over.
        <NewPasswordForm key={token} token={token} />
      ) : (
        <NeedsNewLink title="This link isn’t complete">
          Open the link in your email again, or copy all of it. You can also ask for a new one.
        </NeedsNewLink>
      )}
    </PasswordCard>
  );
}
