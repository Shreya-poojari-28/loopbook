import { Link } from 'react-router';
import { YarnLabel } from '@/components/art/index.js';
import { missingForList, shopReady } from './shopReady.js';

/** Whether customers find the saved shop in the list of crocheters, and why not. */
export function ListedTag({ shop }) {
  const missing = missingForList(shop);
  const { listed } = shopReady(shop);
  const shown = listed && missing.length === 0;
  return (
    <div className="grid justify-items-start gap-2">
      <YarnLabel tone={shown ? 'mint' : 'blush'} className="text-[14px]">
        {shown ? 'In the list of crocheters' : 'Not in the list of crocheters'}
      </YarnLabel>
      {shown ? (
        <p className="text-[13.5px] text-muted">
          New customers can find you there.{' '}
          <Link to="/crocheters" className="text-accent underline">
            See the list
          </Link>
        </p>
      ) : listed ? (
        <div className="text-[13.5px] text-muted">
          <p>Still missing:</p>
          <ul className="ml-4 list-disc">
            {missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-[13.5px] text-muted">
          You switched this off under Shop sign. Your shop link still works.
        </p>
      )}
    </div>
  );
}
