import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { Alert, Button, Input, Spinner } from '@/components/ui/index.js';
import { applyApiError } from '@/utils/formErrors.js';
import { safeNext } from '@/utils/safeNext.js';
import { useAdminLoginMutation } from './authApi.js';
import { adminSignInSchema } from './authSchemas.js';
import { useAuth } from './useAuth.js';

/** After signing in: the admin page from ?next=, or the dashboard. */
function adminDestination(next) {
  const path = safeNext(next, '/admin');
  return path === '/admin' || path.startsWith('/admin/') ? path : '/admin';
}

/**
 * Hidden admin sign-in (/admin/login): not linked anywhere, not indexed, and every
 * failure gets the same message from the API. Sessions last 8 hours and aren't remembered.
 */
export default function AdminLoginPage() {
  const { status, user, preview } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [adminLogin, { isLoading }] = useAdminLoginMutation();
  const [formError, setFormError] = useState(null);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminSignInSchema),
    defaultValues: { email: '', password: '', code: '' },
    mode: 'onTouched',
  });

  if (status === 'loading') {
    return (
      <div className="grid min-h-[40vh] place-items-center text-muted">
        <Spinner className="size-6" label="Checking your sign-in" />
      </div>
    );
  }
  if (status === 'signedIn' && !preview && user?.role === 'admin') {
    return <Navigate to={adminDestination(params.get('next'))} replace />;
  }

  const onSubmit = async (values) => {
    setFormError(null);
    const result = await adminLogin(values);
    if (result.error) {
      // A code works once: after any failure, type the next one.
      setValue('code', '');
      setFormError(applyApiError(result.error, setError, ['email', 'password', 'code']));
      setFocus(result.error.code === 'INVALID_CREDENTIALS' ? 'password' : 'code');
      return;
    }
    navigate(adminDestination(params.get('next')), { replace: true });
  };

  return (
    <section className="mx-auto mt-2 max-w-[420px] rounded-2xl border border-line bg-surface">
      <title>Sign in · Loopbook</title>
      <meta name="robots" content="noindex, nofollow" />
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        aria-busy={isLoading}
        className="grid gap-4 p-[22px] sm:p-8"
      >
        <div>
          <h1 className="text-[1.45rem]">Sign in</h1>
          <p className="mt-1 text-[13.5px] text-muted">Staff only.</p>
        </div>

        {formError && <Alert>{formError}</Alert>}

        <Input
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="username"
          spellCheck={false}
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          label="6-digit code from your authenticator app"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          placeholder="123 456"
          className="[&_input]:font-mono [&_input]:tracking-[.2em]"
          error={errors.code?.message}
          {...register('code')}
        />

        <Button type="submit" variant="primary" loading={isLoading} className="w-full py-[11px]">
          Sign in
        </Button>
        <p className="text-center text-[12.5px] text-muted">
          You stay signed in for 8 hours, then sign in again with a new code.
        </p>
      </form>
    </section>
  );
}
