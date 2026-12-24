/**
 * Simple illustrated cover cards for seed and tutorial designs (SVG, converted to PNG by Cloudinary).
 * Replace them with real photos through the admin editor.
 */

const SIZE = 800;

const INK = '#3A3A3A';
const eyes = (left, right, y) =>
  `<circle cx="${left}" cy="${y}" r="14" fill="${INK}"/><circle cx="${right}" cy="${y}" r="14" fill="${INK}"/>`;

const shapes = {
  ball: ({ fg }) => `
    <circle cx="400" cy="360" r="190" fill="${fg}"/>
    <path d="M250 260 Q400 330 550 260 M225 360 Q400 440 575 360 M250 460 Q400 530 550 460" stroke="#fff" stroke-opacity=".45" stroke-width="14" fill="none" stroke-linecap="round"/>`,
  square: ({ fg }) => `
    <rect x="200" y="160" width="400" height="400" rx="18" fill="${fg}"/>
    <rect x="255" y="215" width="290" height="290" rx="14" fill="#F6C344"/>
    <rect x="310" y="270" width="180" height="180" rx="10" fill="#E86A5D"/>
    <rect x="360" y="320" width="80" height="80" rx="8" fill="#fff"/>`,
  bag: ({ fg }) => `
    <path d="M310 250 Q310 140 400 140 Q490 140 490 250" stroke="${fg}" stroke-width="26" fill="none"/>
    <path d="M220 250 H580 L540 570 H260 Z" fill="${fg}"/>
    <path d="M250 320 H550 M245 390 H555 M255 460 H545 M262 520 H538" stroke="#fff" stroke-opacity=".35" stroke-width="10"/>`,
  hat: ({ fg }) => `
    <path d="M220 470 Q220 200 400 200 Q580 200 580 470 Z" fill="${fg}"/>
    <rect x="200" y="450" width="400" height="90" rx="22" fill="${fg}" opacity=".85"/>
    <path d="M250 455 V535 M300 455 V535 M350 455 V535 M400 455 V535 M450 455 V535 M500 455 V535 M550 455 V535" stroke="#fff" stroke-opacity=".35" stroke-width="10"/>
    <circle cx="400" cy="175" r="55" fill="#fff"/>`,
  bee: ({ fg, accent }) => `
    <ellipse cx="330" cy="250" rx="80" ry="55" fill="#fff" opacity=".9"/>
    <ellipse cx="470" cy="250" rx="80" ry="55" fill="#fff" opacity=".9"/>
    <ellipse cx="400" cy="380" rx="200" ry="160" fill="${accent}"/>
    <path d="M330 232 Q300 380 330 530 L380 535 Q350 380 380 225 Z M450 225 Q480 380 450 535 L500 528 Q530 380 500 235 Z" fill="${fg}"/>
    <circle cx="275" cy="360" r="16" fill="${fg}"/>`,
  daisy: ({ fg, accent }) =>
    Array.from({ length: 9 }, (_, i) => {
      const a = (i * 360) / 9;
      return `<ellipse cx="400" cy="230" rx="55" ry="120" fill="${fg}" stroke="#E8DCC0" stroke-width="4" transform="rotate(${a} 400 360)"/>`;
    }).join('') + `<circle cx="400" cy="360" r="85" fill="${accent}"/>`,
  top: ({ fg }) => `
    <path d="M290 160 L320 160 L350 250 H450 L480 160 L510 160 L560 300 V500 H240 V300 Z" fill="${fg}"/>
    <path d="M260 340 H540 M250 400 H550 M250 460 H550" stroke="#fff" stroke-opacity=".45" stroke-width="12" stroke-dasharray="26 16"/>`,
  blanket: ({ fg }) => `
    <rect x="170" y="170" width="460" height="380" rx="24" fill="${fg}"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M200 ${215 + i * 44} H600" stroke="#fff" stroke-opacity=".4" stroke-width="10" stroke-dasharray="8 12"/>`).join('')}
    <path d="M520 550 Q600 520 630 450" stroke="${fg}" stroke-width="30" fill="none" opacity=".7"/>`,
  bunny: ({ fg, accent }) => `
    <ellipse cx="335" cy="200" rx="40" ry="110" fill="#FFF8EE" stroke="#E9D9C4" stroke-width="6"/>
    <ellipse cx="465" cy="200" rx="40" ry="110" fill="#FFF8EE" stroke="#E9D9C4" stroke-width="6"/>
    <circle cx="400" cy="380" r="160" fill="#FFF8EE" stroke="#E9D9C4" stroke-width="6"/>
    <path d="M335 360 q15 12 30 0 M435 360 q15 12 30 0" stroke="#3A3A3A" stroke-width="7" fill="none" stroke-linecap="round"/>
    <ellipse cx="400" cy="480" rx="80" ry="65" fill="${fg}"/>
    <path d="M400 420 q20 -40 50 -30 q-15 30 -50 30" fill="${accent}"/>`,
  lotus: ({ fg, accent }) => `
    <path d="M400 190 Q470 320 400 460 Q330 320 400 190 Z" fill="${fg}"/>
    <path d="M400 460 Q260 420 230 270 Q350 300 400 460 Z M400 460 Q540 420 570 270 Q450 300 400 460 Z" fill="${fg}" opacity=".8"/>
    <path d="M400 460 Q230 470 170 380 Q300 360 400 460 Z M400 460 Q570 470 630 380 Q500 360 400 460 Z" fill="${fg}" opacity=".6"/>
    <ellipse cx="400" cy="500" rx="230" ry="40" fill="${accent}"/>`,
  bear: ({ fg }) => `
    <circle cx="275" cy="235" r="65" fill="${fg}"/><circle cx="525" cy="235" r="65" fill="${fg}"/>
    <circle cx="400" cy="370" r="190" fill="${fg}"/>
    <ellipse cx="400" cy="430" rx="80" ry="62" fill="#fff" opacity=".8"/>${eyes(330, 470, 350)}
    <ellipse cx="400" cy="405" rx="22" ry="15" fill="${INK}"/>`,
  rabbit: ({ fg }) => `
    <ellipse cx="330" cy="200" rx="42" ry="115" fill="${fg}"/><ellipse cx="470" cy="200" rx="42" ry="115" fill="${fg}"/>
    <circle cx="400" cy="400" r="165" fill="${fg}"/>${eyes(340, 460, 385)}
    <ellipse cx="400" cy="425" rx="16" ry="11" fill="${INK}"/>`,
  bird: ({ fg }) => `
    <circle cx="400" cy="370" r="190" fill="${fg}"/>${eyes(335, 465, 325)}
    <path d="M360 365 H440 L400 415 Z" fill="#F28C38"/>
    <path d="M215 380 Q180 460 260 480 M585 380 Q620 460 540 480" stroke="#fff" stroke-opacity=".6" stroke-width="16" fill="none"/>`,
  turtle: ({ fg, accent }) => `
    <circle cx="600" cy="390" r="65" fill="${accent}"/><circle cx="620" cy="375" r="9" fill="${INK}"/>
    <rect x="250" y="450" width="70" height="90" rx="30" fill="${accent}"/><rect x="460" y="450" width="70" height="90" rx="30" fill="${accent}"/>
    <path d="M190 470 Q200 210 385 210 Q570 210 580 470 Z" fill="${fg}"/>
    <path d="M300 440 L340 330 H430 L470 440 M340 330 L310 250 M430 330 L460 250" stroke="#fff" stroke-opacity=".5" stroke-width="12" fill="none"/>`,
  octopus: ({ fg }) => `
    ${[230, 300, 370, 440, 510].map((x) => `<rect x="${x}" y="400" width="60" height="170" rx="30" fill="${fg}"/>`).join('')}
    <circle cx="400" cy="330" r="185" fill="${fg}"/>${eyes(335, 465, 345)}
    <path d="M375 385 q25 22 50 0" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>`,
  dino: ({ fg, accent }) => `
    <path d="M200 320 L240 240 L280 300 L330 210 L370 290 L420 220 L450 310 Z" fill="${accent}"/>
    <path d="M150 500 Q200 270 390 285 Q440 290 450 240 Q460 170 550 180 Q640 190 630 260 Q620 310 560 315 Q560 520 420 520 Z" fill="${fg}"/>
    <rect x="280" y="480" width="65" height="90" rx="26" fill="${fg}"/><rect x="430" y="480" width="65" height="90" rx="26" fill="${fg}"/>
    <circle cx="560" cy="230" r="13" fill="${INK}"/>`,
  axolotl: ({ fg, accent }) => `
    <path d="M250 300 L150 230 M235 370 H130 M250 440 L150 510 M550 300 L650 230 M565 370 H670 M550 440 L650 510" stroke="${accent}" stroke-width="36" stroke-linecap="round"/>
    <ellipse cx="400" cy="370" rx="195" ry="160" fill="${fg}"/>${eyes(310, 490, 360)}
    <path d="M360 410 q40 32 80 0" stroke="${INK}" stroke-width="8" fill="none" stroke-linecap="round"/>`,
  mushroom: ({ fg }) => `
    <rect x="315" y="360" width="170" height="210" rx="60" fill="#FFF8EE"/>${eyes(365, 435, 450)}
    <path d="M190 390 Q200 170 400 170 Q600 170 610 390 Z" fill="${fg}"/>
    <circle cx="310" cy="300" r="34" fill="#fff"/><circle cx="420" cy="240" r="28" fill="#fff"/><circle cx="500" cy="325" r="38" fill="#fff"/>`,
  elephant: ({ fg }) => `
    <circle cx="225" cy="340" r="115" fill="${fg}" opacity=".75"/><circle cx="575" cy="340" r="115" fill="${fg}" opacity=".75"/>
    <circle cx="400" cy="340" r="160" fill="${fg}"/>
    <rect x="362" y="370" width="76" height="200" rx="38" fill="${fg}" stroke="#fff" stroke-opacity=".5" stroke-width="8"/>${eyes(335, 465, 325)}`,
  frog: ({ fg }) => `
    <circle cx="300" cy="235" r="72" fill="${fg}"/><circle cx="500" cy="235" r="72" fill="${fg}"/>
    <ellipse cx="400" cy="385" rx="215" ry="165" fill="${fg}"/>
    <circle cx="300" cy="230" r="42" fill="#fff"/><circle cx="500" cy="230" r="42" fill="#fff"/>${eyes(300, 500, 232)}
    <path d="M310 410 Q400 480 490 410" stroke="${INK}" stroke-width="10" fill="none" stroke-linecap="round"/>`,
  whale: ({ fg }) => `
    <path d="M560 340 Q590 230 680 220 Q670 290 620 330 Q680 350 690 400 Q600 420 560 380 Z" fill="${fg}"/>
    <path d="M150 380 Q160 230 350 230 Q520 230 590 360 Q570 530 360 530 Q150 530 150 380 Z" fill="${fg}"/>
    <path d="M165 430 Q330 510 540 440 Q480 530 360 530 Q200 530 165 430 Z" fill="#fff" opacity=".7"/><circle cx="260" cy="365" r="15" fill="${INK}"/>`,
  pouch: ({ fg, accent }) => `
    <path d="M290 270 Q180 380 220 500 Q250 580 400 580 Q550 580 580 500 Q620 380 510 270 Z" fill="${fg}"/>
    <path d="M280 180 Q400 240 520 180 L510 270 H290 Z" fill="${fg}" opacity=".8"/>
    <path d="M285 270 H515 M400 270 Q330 330 340 390 M400 270 Q470 330 460 390" stroke="${accent}" stroke-width="16" fill="none" stroke-linecap="round"/>`,
  cardigan: ({ fg }) => `
    <path d="M310 170 L200 230 L150 520 L230 535 L265 350 V560 H535 V350 L570 535 L650 520 L600 230 L490 170 L400 330 Z" fill="${fg}"/>
    <path d="M400 330 V560" stroke="#fff" stroke-width="10"/>
    <circle cx="425" cy="380" r="11" fill="#fff"/><circle cx="425" cy="440" r="11" fill="#fff"/><circle cx="425" cy="500" r="11" fill="#fff"/>`,
  ripple: ({ fg, accent }) => `
    <rect x="170" y="170" width="460" height="390" rx="24" fill="${fg}"/>
    ${[230, 300, 370, 440, 510].map((y, i) => `<path d="M180 ${y} L255 ${y - 40} L330 ${y} L400 ${y - 40} L470 ${y} L545 ${y - 40} L620 ${y}" stroke="${i % 2 ? '#fff' : accent}" stroke-width="22" fill="none"/>`).join('')}`,
  scarf: ({ fg }) => `
    <path d="M230 200 H570 V300 H230 Z" fill="${fg}"/><path d="M270 280 H390 V570 H270 Z" fill="${fg}"/><path d="M420 280 H530 V500 H420 Z" fill="${fg}" opacity=".8"/>
    <path d="M270 380 H390 M270 440 H390 M270 500 H390 M420 370 H530 M420 430 H530" stroke="#fff" stroke-opacity=".6" stroke-width="16"/>`,
  bucketHat: ({ fg }) => `
    <path d="M270 400 L300 220 Q400 170 500 220 L530 400 Z" fill="${fg}"/><path d="M270 385 H530 L640 520 Q400 590 160 520 Z" fill="${fg}" opacity=".85"/>
    <path d="M272 385 H528" stroke="#fff" stroke-opacity=".7" stroke-width="18"/>`,
  bow: ({ fg }) => `
    <path d="M400 360 Q270 200 190 270 Q160 370 190 460 Q270 520 400 360 Z M400 360 Q530 200 610 270 Q640 370 610 460 Q530 520 400 360 Z" fill="${fg}"/>
    <path d="M385 380 L310 570 L365 550 L400 400 L435 550 L490 570 L415 380 Z" fill="${fg}" opacity=".8"/><rect x="355" y="310" width="90" height="100" rx="28" fill="${fg}" stroke="#fff" stroke-width="8"/>`,
  socks: ({ fg }) => `
    <path d="M250 180 H360 V430 Q350 540 210 540 Q150 520 180 460 L250 410 Z M460 180 H570 V430 Q560 540 420 540 Q380 520 400 460 L460 410 Z" fill="${fg}"/>
    <path d="M250 225 H360 M460 225 H570" stroke="#fff" stroke-opacity=".7" stroke-width="20"/>`,
  bandana: ({ fg }) => `
    <path d="M130 240 Q400 180 670 240 L600 290 Q500 480 400 550 Q300 480 200 290 Z" fill="${fg}"/>
    ${[
      [320, 310],
      [400, 310],
      [480, 310],
      [360, 385],
      [440, 385],
      [400, 455],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="18" fill="#fff" opacity=".75"/>`)
      .join('')}`,
  basket: ({ fg, accent }) => `
    ${[270, 350, 450, 530].map((x, i) => `<circle cx="${x}" cy="${i % 3 ? 240 : 280}" r="68" fill="${accent}"/><circle cx="${x}" cy="${i % 3 ? 240 : 280}" r="24" fill="#fff"/>`).join('')}
    <path d="M190 310 H610 L560 570 H240 Z" fill="${fg}"/>
    <path d="M205 370 H595 M218 430 H582 M230 490 H570" stroke="#fff" stroke-opacity=".45" stroke-width="12" stroke-dasharray="28 14"/>`,
  bouquet: ({ fg, accent }) => `
    <path d="M400 580 L280 300 M400 580 V250 M400 580 L520 300" stroke="#5E9A5B" stroke-width="16"/>
    ${[
      [280, 270],
      [400, 215],
      [520, 270],
      [340, 340],
      [460, 340],
    ]
      .map(
        ([x, y], i) =>
          `<circle cx="${x}" cy="${y}" r="62" fill="${i % 2 ? accent : fg}"/><circle cx="${x}" cy="${y}" r="22" fill="#fff" opacity=".7"/>`,
      )
      .join('')}
    <path d="M280 420 H520 L430 590 H370 Z" fill="#fff" stroke="#E8DCC0" stroke-width="6"/>`,
  rug: ({ fg, accent }) => `
    ${[210, 165, 120, 75, 35].map((r, i) => `<circle cx="400" cy="370" r="${r}" fill="${i % 2 ? accent : fg}"/>`).join('')}`,
  hanger: ({ fg }) => `
    <circle cx="400" cy="150" r="24" stroke="${fg}" stroke-width="12" fill="none"/>
    <path d="M400 175 L280 430 M400 175 L520 430 M400 175 V430" stroke="${fg}" stroke-width="14"/>
    <path d="M400 430 Q300 380 310 290 Q390 320 400 430 Q410 320 490 290 Q500 380 400 430 Z" fill="#5E9A5B"/>
    <path d="M270 420 H530 L490 560 H310 Z" fill="${fg}"/>`,
  star: ({ fg }) => `
    <path d="M400 170 L455 300 L595 312 L488 404 L522 542 L400 468 L278 542 L312 404 L205 312 L345 300 Z" fill="${fg}" stroke="${fg}" stroke-width="30" stroke-linejoin="round"/>${eyes(360, 440, 365)}`,
  apple: ({ fg }) => `
    <path d="M400 270 Q330 200 250 250 Q170 330 240 470 Q310 590 400 540 Q490 590 560 470 Q630 330 550 250 Q470 200 400 270 Z" fill="${fg}"/>
    <path d="M400 270 Q395 200 430 160" stroke="#7A5230" stroke-width="16" fill="none"/><path d="M430 210 Q490 150 540 185 Q500 240 430 210 Z" fill="#5E9A5B"/>`,
  strawberry: ({ fg }) => `
    <path d="M400 580 Q210 440 220 310 Q240 220 400 250 Q560 220 580 310 Q590 440 400 580 Z" fill="${fg}"/>
    <path d="M400 270 L300 285 L335 235 L280 195 L365 205 L400 150 L435 205 L520 195 L465 235 L500 285 Z" fill="#5E9A5B"/>
    ${[
      [310, 350],
      [400, 340],
      [490, 350],
      [355, 420],
      [445, 420],
      [400, 490],
    ]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="13" fill="#fff"/>`)
      .join('')}`,
};

const escapeXml = (text) =>
  text.replace(
    /[<>&'"]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c],
  );

/** An 800x800 SVG card: background, illustration, title and a small caption. */
export function coverSvg({ title, art, caption = 'Loopbook sample' }) {
  const draw = shapes[art.shape];
  if (!draw) throw new Error(`No art for shape "${art.shape}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">
  <rect width="${SIZE}" height="${SIZE}" fill="${art.bg}"/>
  <circle cx="400" cy="370" r="270" fill="#fff" opacity=".35"/>
  ${draw(art)}
  <text x="400" y="690" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="52" font-weight="700" fill="#33302C">${escapeXml(title)}</text>
  <text x="400" y="745" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#33302C" opacity=".55">${escapeXml(caption)}</text>
</svg>`;
}
