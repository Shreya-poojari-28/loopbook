import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { Letter, Padlock } from '@/components/art/index.js';
import { Alert, Button, Input } from '@/components/ui/index.js';
import { applyApiError } from '@/utils/formErrors.js';
import { useForgotPasswordMutation } from './authApi.js';
import { forgotPasswordSchema } from './authSchemas.js';
import { PasswordCard, PasswordResult, SlowNote } from './PasswordPageParts.jsx';

const linkClass = 'font-semibold text-accent underline underline-offset-3';

/**
 * /forgot-password: asks for a reset email. The API gives the same answer whether or not the
 * email has an account, and so does this page.
 */
export default function ForgotPasswordPage() {
  // The sign-in page passes on the email typed there, and its ?as= and ?next=.
  const { state, search } = useLocation();
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();
  const [formError, setFormError] = useState(null);
  const [sentTo, setSentTo] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: typeof state?.email === 'string' ? state.email : '' },
    mode: 'onTouched',
  });

  const onSubmit = async (values) => {
    setFormError(null);
    const result = await forgotPassword(values);
    if (result.error) {
      setFormError(applyApiError(result.error, setError, ['email']));
      return;
    }
    setSentTo(values.email);
  };

  const backToSignIn = (
    <p className="text-center text-[13.5px] text-muted">
      <Link to={`/login${search}`} className={linkClass}>
        Back to sign in
      </Link>
    </p>
  );

  return (
    <PasswordCard>
      <title>Forgot password · Loopbook</title>
      {sentTo ? (
        <PasswordResult title="Check your email" drawing={<Letter className="h-20" />}>
          <p className="text-[14px] text-muted">
            If <strong className="break-words text-ink">{sentTo}</strong> has an account, a link to
            choose a new password is on its way. It works once, for 30 minutes.
          </p>
          <p className="text-[14px] text-muted">
            Nothing after a few minutes? Look in your spam folder, or check the address.
          </p>
          <Button onClick={() => setSentTo(null)} className="w-full">
            Try again
          </Button>
          {backToSignIn}
        </PasswordResult>
      ) : (
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          aria-busy={isLoading}
          className="grid gap-4"
        >
          <Padlock className="h-16" />
          <div>
            <h1 className="text-[1.45rem]">Forgot your password?</h1>
            <p className="mt-1 text-[13.5px] text-muted">
              Enter your account’s email and we’ll send you a link to choose a new one.
            </p>
          </div>
          {formError && <Alert>{formError}</Alert>}
          <Input
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" variant="primary" loading={isLoading} className="w-full py-[11px]">
            Email me a link
          </Button>
          <SlowNote busy={isLoading} />
          {backToSignIn}
          <p className="text-center text-[12.5px] text-muted">
            Sent a request without an account? You can still follow it with its tracking link.
          </p>
        </form>
      )}
    </PasswordCard>
  );
}
