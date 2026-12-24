import { yarn } from './yarnColors.js';

/** Pieces that several drawings share. Each is a <g> drawn from 0,0. */

/** A ball of yarn, 64 × 64, with its loose tail if `tail`. */
export function BallShape({ color = 'pink', tail = false, ...props }) {
  return (
    <g {...props}>
      {tail && (
        <>
          <path d="M46 52c7 6 14 5 18 1s9-3 10 2" strokeWidth="6.5" />
          <path d="M46 52c7 6 14 5 18 1s9-3 10 2" stroke={yarn(color)} strokeWidth="3" />
        </>
      )}
      <path
        d="M32 7.6c13.9 0 24.6 10.4 24.6 24.2S46 56.6 32.2 56.6 7.5 46.2 7.5 32.4 18.2 7.6 32 7.6Z"
        fill={yarn(color)}
      />
      <g strokeWidth="1.7" opacity=".55">
        <path d="M11 26C21 15 35 10 47 13" />
        <path d="M9 35C21 21 40 15 53 21" />
        <path d="M11 43C25 29 43 23 56 30" />
        <path d="M18 51C25 40 40 33 56 37" />
        <path d="M27 55C32 47 43 42 53 44" />
        <path d="M16 18c-3 9-2 21 5 32" />
      </g>
      <path d="M20 17c3-2.5 6-4 9-4.5" stroke="#fff" strokeWidth="3" opacity=".7" />
    </g>
  );
}

/** A crochet hook standing upright, 24 × 100. */
export function HookShape({ color = 'lilac', ...props }) {
  return (
    <g {...props}>
      <path
        d="M6 54V13c0-5.5 2.6-9 5.8-9 3.6 0 6.2 3.5 5.9 9.3-.1 2-1.8 2-2.6.6l-2.6-3.4c-.8 5 0 8 1.5 10.5V54Z"
        fill="var(--color-yarn-cream)"
      />
      <rect x="4" y="50" width="12" height="46" rx="6" fill={yarn(color)} />
      <path d="M8 60h4M8 66h4M8 72h4" strokeWidth="1.7" opacity=".6" />
    </g>
  );
}

/** The woven part of a basket, without its rim. */
export function BasketShape() {
  return (
    <g>
      <path
        d="M24 86h130c-1 20-5 38-11 52-1.5 4-4 6-8 6H43c-4 0-6.5-2-8-6-6-14-10-32-11-52Z"
        fill={yarn('cream')}
      />
      <g strokeWidth="1.7" opacity=".5">
        <path d="M28 104h122M32 120h114" />
        <path d="M48 96v8M72 96v8M96 96v8M120 96v8M60 104v16M84 104v16M108 104v16M132 104v16M48 120v14M72 120v14M96 120v14M120 120v14" />
      </g>
    </g>
  );
}
