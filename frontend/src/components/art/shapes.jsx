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

/** A basket full of yarn, 180 × 150. */
export function BasketOfYarnShape(props) {
  return (
    <g {...props}>
      <HookShape color="lilac" transform="translate(104 4) rotate(14)" />
      <HookShape color="orange" transform="translate(58 10) rotate(-16)" />
      <BallShape color="yellow" transform="translate(58 26)" />
      <BallShape color="pink" transform="translate(20 42)" />
      <BallShape color="mint" transform="translate(94 42)" />
      <path d="M134 88c16-4 24 6 20 16s4 18 14 14" strokeWidth="6.5" />
      <path d="M134 88c16-4 24 6 20 16s4 18 14 14" stroke={yarn('mint')} strokeWidth="3" />
      <BasketShape />
      <rect x="17" y="80" width="144" height="15" rx="7.5" fill={yarn('orange')} />
      <path
        d="M29 90l6-5M43 90l6-5M57 90l6-5M71 90l6-5M85 90l6-5M99 90l6-5M113 90l6-5M127 90l6-5M141 90l6-5"
        strokeWidth="1.7"
        opacity=".6"
      />
    </g>
  );
}

/** A parcel tied up with yarn, 88 × 88. */
export function ParcelShape({ color = 'blue', ...props }) {
  return (
    <g {...props}>
      <path d="M12 38h64v34c0 6-3 9-9 9H21c-6 0-9-3-9-9Z" fill={yarn('cream')} />
      <rect x="7" y="26" width="74" height="17" rx="6" fill={yarn(color)} />
      <path d="M44 28v52" strokeWidth="10" />
      <path d="M44 28v52" stroke={yarn('pink')} strokeWidth="6" />
      <path d="M44 27C34 27 23 22 25 13c2-7 15-4 19 14Z" fill={yarn('pink')} />
      <path d="M44 27c10 0 21-5 19-14-2-7-15-4-19 14Z" fill={yarn('pink')} />
      <circle cx="44" cy="26" r="5" fill={yarn('pink')} />
      <path
        d="M20 53l3 3.5 3-3.5M29 64l3 3.5 3-3.5M55 53l3 3.5 3-3.5M64 64l3 3.5 3-3.5"
        strokeWidth="1.7"
        opacity=".32"
      />
    </g>
  );
}

/** The bunny, 130 × 164. */
export function MascotShape(props) {
  return (
    <g {...props}>
      {/* ears */}
      <path d="M46 54C34 40 30 14 40 8s20 18 20 42Z" fill={yarn('cream')} />
      <path d="M84 54c14-10 24-30 17-39S80 24 72 48Z" fill={yarn('cream')} />
      <path d="M48 45c-6-10-8-22-5-26 4-2 9 10 10 24Z" fill={yarn('pink')} stroke="none" />
      <path d="M82 45c8-7 13-17 11-22-4-3-11 8-14 19Z" fill={yarn('pink')} stroke="none" />
      {/* feet and body */}
      <ellipse cx="46" cy="150" rx="15" ry="10" fill={yarn('cream')} />
      <ellipse cx="84" cy="150" rx="15" ry="10" fill={yarn('cream')} />
      <path
        d="M65 96c22 0 32 15 32 32 0 16-12 24-32 24s-32-8-32-24c0-17 10-32 32-32Z"
        fill={yarn('cream')}
      />
      {/* head */}
      <path
        d="M65 40c25 0 40 14 40 33s-15 33-40 33-40-14-40-33 15-33 40-33Z"
        fill={yarn('cream')}
      />
      {/* crochet stitches */}
      <g strokeWidth="1.7" opacity=".32">
        <path d="M58 47l3 3.5 3-3.5M69 47l3 3.5 3-3.5M47 52l3 3.5 3-3.5M80 52l3 3.5 3-3.5M52 97l3 3.5 3-3.5M63 98l3 3.5 3-3.5M74 97l3 3.5 3-3.5M40 128l3 3.5 3-3.5M85 128l3 3.5 3-3.5M42 139l3 3.5 3-3.5M83 139l3 3.5 3-3.5" />
      </g>
      {/* face */}
      <ellipse cx="38" cy="82" rx="7" ry="4.5" fill={yarn('pink')} stroke="none" />
      <ellipse cx="92" cy="82" rx="7" ry="4.5" fill={yarn('pink')} stroke="none" />
      <g stroke="none">
        <circle cx="49" cy="72" r="5.5" fill="#2f2022" />
        <circle cx="81" cy="72" r="5.5" fill="#2f2022" />
        <circle cx="47" cy="70" r="1.8" fill="#fff" />
        <circle cx="79" cy="70" r="1.8" fill="#fff" />
      </g>
      <path d="M61.5 78h7L65 82Z" fill={yarn('pink')} strokeWidth="1.7" />
      <path d="M65 82v2.5c-1.5 3.5-6 3.5-7.5.5M65 84.5c1.5 3.5 6 3.5 7.5.5" strokeWidth="1.9" />
      {/* yarn ball and paws */}
      <BallShape color="mint" tail transform="translate(43.5 103) scale(.68)" />
      <path d="M35 114c-5 6-1 14 7 14 6 0 9-4 7-8" fill={yarn('cream')} />
      <path d="M95 114c5 6 1 14-7 14-6 0-9-4-7-8" fill={yarn('cream')} />
    </g>
  );
}
