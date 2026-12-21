import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Alert, Button, Checkbox, Input, Modal } from '@/components/ui/index.js';
import { applyApiError } from '@/utils/formErrors.js';
import { safeNext } from '@/utils/safeNext.js';
import { useLoginMutation, useRegisterMutation } from './authApi.js';
import { signInSchema, signUpSchema, SIGNUP_ROLES } from './authSchemas.js';
import { homeFor } from './homeFor.js';
import { RoleChoice } from './RoleChoice.jsx';

const YARN = [
  'bg-yarn-pink',
  'bg-yarn-yellow',
  'bg-yarn-mint',
  'bg-yarn-lilac',
  'bg-yarn-orange',
  'bg-yarn-blue',
];

const INTRO = {
  signin: {
    customer: 'Sign in to see and track all your requests.',
    crocheter: 'Sign in to manage your shop, requests and designs.',
  },
  signup: {
    customer: 'Create an account to keep all your requests in one place.',
    crocheter: 'Create your shop and get a link for your Instagram bio.',
  },
};

/** Shows a hint when the request is slow (the free API server may be waking up). */
function useSlowHint(active, afterMs = 4000) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => setSlow(true), afterMs);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [active, afterMs]);
  return slow;
}

/**
 * /login and /register for customers and crocheters (admins use the hidden /admin/login).
 * `?as=crocheter` preselects the role, `?next=/path` is where to go afterwards.
 */
export default function AuthPage({ mode }) {
  const signup = mode === 'signup';
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const role = SIGNUP_ROLES.includes(params.get('as')) ? params.get('as') : 'customer';
  const next = params.get('next');

  const [login, loginState] = useLoginMutation();
  const [register, registerState] = useRegisterMutation();
  const busy = loginState.isLoading || registerState.isLoading;
  const slow = useSlowHint(busy);
  const [formError, setFormError] = useState(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  const form = useForm({
    resolver: zodResolver(signup ? signUpSchema : signInSchema),
    defaultValues: signup
      ? { role, name: '', email: '', password: '', remember: true }
      : { email: '', password: '', remember: true },
    mode: 'onTouched',
  });
  const {
    register: field,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = form;

  // The role lives in the URL so "Create your shop" links can preselect it.
  const chooseRole = (value) => {
    const nextParams = new URLSearchParams(params);
    if (value === 'customer') nextParams.delete('as');
    else nextParams.set('as', value);
    setParams(nextParams, { replace: true });
    if (signup) setValue('role', value);
  };

  // Keep the other page's link carrying the same role and destination.
  const otherPage = (() => {
    const p = new URLSearchParams();
    if (role !== 'customer') p.set('as', role);
    if (next) p.set('next', next);
    const qs = p.toString();
    return `${signup ? '/login' : '/register'}${qs ? `?${qs}` : ''}`;
  })();

  const onSubmit = async (values) => {
    setFormError(null);
    const result = signup ? await register({ ...values, role }) : await login(values);
    if (result.error) {
      setFormError(
        applyApiError(result.error, setError, Object.keys(values), {
          CONFLICT: (error, set) => {
            if (!error.fields?.email) return error.message;
            set('email', { type: 'server', message: 'An account with this email already exists.' });
            return null;
          },
        }),
      );
      return;
    }
    navigate(safeNext(next, homeFor(result.data.user.role)), { replace: true });
  };

  const continueAsGuest = () => navigate(safeNext(next, '/designs'));

  return (
    <section className="border-line bg-surface mx-auto mt-2 grid max-w-[920px] overflow-hidden rounded-2xl border md:grid-cols-2">
      <title>{`${signup ? 'Create an account' : 'Sign in'} · Loopbook`}</title>

      <div className="bg-accent-soft grid content-between gap-6 p-[22px] md:p-8">
        <div>
          <p className="text-muted text-xs font-semibold tracking-[.08em] uppercase">Loopbook</p>
          <h1 className="mt-2 text-[clamp(1.7rem,3.2vw,2.3rem)]">
            Crochet designs, from picture to finished piece.
          </h1>
          <p className="text-muted mt-2.5 max-w-[36ch]">
            Customers pick a design, crocheters get the video and written pattern, and every request
            is tracked in one place.
          </p>
        </div>
        <div aria-hidden="true" className="hidden max-w-[260px] grid-cols-3 gap-3 md:grid">
          {YARN.map((c) => (
            <div key={c} className={`aspect-square rounded-full ${c} shadow-inner`} />
          ))}
        </div>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="grid content-start gap-4 p-[22px] md:p-8"
        aria-busy={busy}
      >
        <div>
          <h2>{signup ? 'Create your account' : 'Sign in'}</h2>
          <p className="text-muted mt-1 text-[13.5px]">{INTRO[mode][role]}</p>
        </div>

        <RoleChoice value={role} onChange={chooseRole} />

        {formError && <Alert>{formError}</Alert>}

        {signup && (
          <Input
            label={role === 'crocheter' ? 'Your name or shop name' : 'Your name'}
            autoComplete={role === 'crocheter' ? 'organization' : 'name'}
            placeholder={role === 'crocheter' ? 'Priya’s Loops' : 'Ananya'}
            error={errors.name?.message}
            {...field('name')}
          />
        )}
        <Input
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          error={errors.email?.message}
          {...field('email')}
        />
        <Input
          label="Password"
          type="password"
          autoComplete={signup ? 'new-password' : 'current-password'}
          hint={signup ? 'At least 8 characters.' : undefined}
          error={errors.password?.message}
          {...field('password')}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Checkbox label="Keep me signed in" {...field('remember')} />
          {!signup && (
            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="text-accent text-[13.5px] font-semibold underline underline-offset-3"
            >
              Forgot password?
            </button>
          )}
        </div>

        <Button type="submit" variant="primary" loading={busy} className="w-full py-[11px]">
          {signup
            ? role === 'crocheter'
              ? 'Create my shop'
              : 'Create account'
            : `Sign in as ${role}`}
        </Button>
        {slow && (
          <p role="status" className="text-muted -mt-2 text-center text-[12.5px]">
            Waking up the server, this can take up to a minute…
          </p>
        )}

        <p className="text-muted text-center text-[13.5px]">
          {signup ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={otherPage} className="text-accent font-semibold underline underline-offset-3">
            {signup ? 'Sign in' : role === 'crocheter' ? 'Create your shop' : 'Create an account'}
          </Link>
        </p>

        {role === 'customer' && (
          <>
            <div className="text-muted before:bg-line after:bg-line flex items-center gap-2.5 text-[12.5px] before:h-px before:flex-1 after:h-px after:flex-1">
              or
            </div>
            <Button onClick={continueAsGuest} className="w-full">
              Continue without an account
            </Button>
            <p className="text-muted -mt-1.5 text-center text-[12.5px]">
              You can still order from a crocheter’s shop link and follow it with your tracking
              link.
            </p>
          </>
        )}
      </form>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Forgot your password?"
        footer={
          <Button variant="primary" onClick={() => setForgotOpen(false)}>
            OK
          </Button>
        }
      >
        <p className="text-muted text-[14px]">
          Resetting a password by email isn’t available yet. Requests you sent without an account
          can still be followed with their tracking link.
        </p>
      </Modal>
    </section>
  );
}
