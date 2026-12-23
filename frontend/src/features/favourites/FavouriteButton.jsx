import { useLocation, useNavigate } from 'react-router';
import { useAppSelector } from '@/app/hooks.js';
import { Button, useToast } from '@/components/ui/index.js';
import { selectAuthStatus, selectIsFavourite } from '@/features/auth/authSlice.js';
import { cn } from '@/utils/cn.js';
import { loginPath } from '@/utils/safeNext.js';
import { useSetFavouriteMutation } from './favouritesApi.js';

function Heart({ filled }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={cn('size-[18px]', filled ? 'fill-bad text-bad' : 'fill-none')}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M12 20.5S3.5 15.4 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 6.2-8.5 11.3-8.5 11.3Z" />
    </svg>
  );
}

/**
 * Heart that saves or removes a design. Guests go to sign in and come back to this page.
 * `labelled` shows "Save" / "Saved" next to the heart; without it, it's a round icon button.
 * `saved` overrides the account's list (the saved designs page knows its cards are saved).
 */
export function FavouriteButton({ design, labelled = false, saved: savedProp, className }) {
  const signedIn = useAppSelector(selectAuthStatus) === 'signedIn';
  const inAccount = useAppSelector((state) => selectIsFavourite(state, design.id));
  const saved = savedProp ?? inAccount;
  const [setFavourite, { isLoading }] = useSetFavouriteMutation();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const onClick = async () => {
    if (!signedIn) {
      navigate(loginPath(location));
      return;
    }
    // One change at a time, so a quick double click can't arrive out of order.
    if (isLoading) return;
    try {
      await setFavourite({ designId: design.id, saved: !saved }).unwrap();
    } catch (error) {
      toast(error?.message ?? 'Couldn’t update your saved designs. Try again.', { tone: 'error' });
    }
  };

  const label = saved ? `Saved. Remove ${design.title} from saved designs` : `Save ${design.title}`;

  if (labelled) {
    return (
      <Button onClick={onClick} aria-label={label} size="sm" className={className}>
        <Heart filled={saved} />
        {saved ? 'Saved' : 'Save'}
      </Button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        'grid size-10 place-items-center rounded-full border border-line bg-surface text-ink hover:border-field-line',
        className,
      )}
    >
      <Heart filled={saved} />
    </button>
  );
}
