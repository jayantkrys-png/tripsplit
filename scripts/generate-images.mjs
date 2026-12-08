import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.cwd(), 'public', 'images');
fs.mkdirSync(outDir, { recursive: true });

function makeScene(name, skyTop, skyBot, sunColor, sunX, sunY, layers, accent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="sky-${name}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skyTop}"/>
      <stop offset="100%" stop-color="${skyBot}"/>
    </linearGradient>
    <radialGradient id="glow-${name}" cx="${sunX}" cy="${sunY}" r="0.55">
      <stop offset="0%" stop-color="${sunColor}" stop-opacity="0.85"/>
      <stop offset="60%" stop-color="${sunColor}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="${sunColor}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="900" fill="url(#sky-${name})"/>
  <rect width="1200" height="900" fill="url(#glow-${name})"/>
  <circle cx="${Math.round(sunX * 1200)}" cy="${Math.round(sunY * 900)}" r="92" fill="${sunColor}" opacity="0.9"/>
  ${layers}
  ${accent || ''}
</svg>`;
}

const scenes = {
  'rajasthan-fort.svg': makeScene(
    'raj',
    '#E8C5A0',
    '#C4885A',
    '#FFF3DC',
    0.72,
    0.26,
    `<path d="M0 640 Q280 560 560 620 T1200 590 L1200 900 L0 900 Z" fill="#9E5E3B" opacity="0.45"/>
     <path d="M110 660 L110 420 L150 420 L150 390 L185 390 L185 420 L270 420 L270 365 L325 340 L380 365 L380 420 L520 420 L520 385 L560 385 L560 420 L650 420 L650 660 Z" fill="#7B3A1D"/>
     <path d="M180 660 L180 540 A45 45 0 0 1 270 540 L270 660 Z" fill="#3B1A12"/>
     <path d="M350 660 L350 530 A40 40 0 0 1 430 530 L430 660 Z" fill="#3B1A12"/>
     <path d="M510 660 L510 545 A35 35 0 0 1 580 545 L580 660 Z" fill="#3B1A12"/>
     <path d="M0 660 Q360 610 740 675 T1200 650 L1200 900 L0 900 Z" fill="#5E2B16"/>`
  ),
  'jaipur.svg': makeScene(
    'jai',
    '#F0C7A8',
    '#D48E6A',
    '#FFF5E2',
    0.28,
    0.24,
    `<path d="M0 680 L1200 680 L1200 900 L0 900 Z" fill="#8C4A2B"/>
     <rect x="200" y="310" width="800" height="390" rx="12" fill="#A65536"/>
     <path d="M260 310 L320 230 L380 310 M460 310 L530 215 L600 310 M620 310 L690 215 L760 310 M820 310 L880 230 L940 310" fill="#B86240"/>
     <g fill="#FFF3E0" opacity="0.72">
       <path d="M275 430 A25 25 0 0 1 325 430 L325 480 L275 480 Z"/>
       <path d="M395 430 A25 25 0 0 1 445 430 L445 480 L395 480 Z"/>
       <path d="M515 415 A35 35 0 0 1 585 415 L585 480 L515 480 Z"/>
       <path d="M635 415 A35 35 0 0 1 705 415 L705 480 L635 480 Z"/>
       <path d="M755 430 A25 25 0 0 1 805 430 L805 480 L755 480 Z"/>
       <path d="M875 430 A25 25 0 0 1 925 430 L925 480 L875 480 Z"/>
     </g>
     <path d="M0 700 Q420 670 1200 710 L1200 900 L0 900 Z" fill="#4A2115"/>`
  ),
  'delhi.svg': makeScene(
    'del',
    '#E8D3BA',
    '#C7A27C',
    '#FFF7E8',
    0.5,
    0.28,
    `<path d="M0 670 Q600 630 1200 670 L1200 900 L0 900 Z" fill="#6F7F5E" opacity="0.5"/>
     <path d="M430 680 L430 330 L770 330 L770 680 L680 680 L680 480 A80 80 0 0 0 520 480 L520 680 Z" fill="#8B5A3C"/>
     <rect x="405" y="295" width="390" height="42" rx="6" fill="#73472D"/>
     <path d="M0 685 L1200 685 L1200 900 L0 900 Z" fill="#4B3427"/>`
  ),
  'pushkar.svg': makeScene(
    'pus',
    '#EED2B5',
    '#C9976B',
    '#FFF4DC',
    0.66,
    0.27,
    `<path d="M0 520 Q300 410 620 490 T1200 470 L1200 900 L0 900 Z" fill="#A0714D" opacity="0.55"/>
     <rect x="0" y="610" width="1200" height="290" fill="#5A7269" opacity="0.72"/>
     <path d="M100 610 L100 500 L220 500 L220 610 M240 610 L240 470 L380 470 L380 610 M410 610 L410 530 L560 530 L560 610" fill="#FFF8EE" opacity="0.82"/>
     <ellipse cx="790" cy="650" rx="220" ry="18" fill="#FFF4DC" opacity="0.3"/>`
  ),
  'udaipur.svg': makeScene(
    'udr',
    '#DFC7B2',
    '#B58E74',
    '#FFF6E4',
    0.34,
    0.25,
    `<path d="M0 510 Q260 400 580 470 T1200 450 L1200 640 L0 640 Z" fill="#7C6A5C" opacity="0.48"/>
     <rect x="0" y="610" width="1200" height="290" fill="#4E665E"/>
     <path d="M350 610 L350 495 L410 465 L470 495 L540 495 L590 455 L650 495 L740 495 L790 468 L840 495 L840 610 Z" fill="#FFF8EE" opacity="0.9"/>
     <path d="M470 720 Q600 705 730 720 L705 745 L495 745 Z" fill="#3B1A12"/>
     <line x1="600" y1="720" x2="600" y2="660" stroke="#E0B48A" stroke-width="3"/>`
  ),
  'kerala.svg': makeScene(
    'ker',
    '#CFE0CF',
    '#A8C0AA',
    '#FFF8E5',
    0.74,
    0.24,
    `<rect x="0" y="540" width="1200" height="360" fill="#517263"/>
     <path d="M0 540 Q320 480 760 535 T1200 510 L1200 560 L0 560 Z" fill="#6F7F5E"/>
     <path d="M410 595 Q600 565 790 595 L760 638 L440 638 Z" fill="#7B3A1D"/>
     <path d="M470 595 Q600 510 730 595 Z" fill="#C28A5C"/>
     <path d="M160 540 Q180 370 130 280 M130 280 Q80 300 55 340 M130 280 Q150 235 190 250 M130 280 Q185 300 215 335" stroke="#3B5239" stroke-width="10" fill="none" stroke-linecap="round"/>`
  ),
  'manali.svg': makeScene(
    'man',
    '#D5DFE2',
    '#B5C5C9',
    '#FFF9EB',
    0.25,
    0.22,
    `<path d="M0 640 L260 360 L490 540 L780 280 L1080 560 L1200 460 L1200 900 L0 900 Z" fill="#6D7E80"/>
     <path d="M780 280 L670 390 L735 385 L780 420 L835 380 L895 395 Z" fill="#FFFBF4" opacity="0.88"/>
     <path d="M260 360 L185 445 L245 435 L295 460 L345 440 Z" fill="#FFFBF4" opacity="0.82"/>
     <path d="M0 680 Q440 590 1200 660 L1200 900 L0 900 Z" fill="#465947"/>`
  ),
  'goa.svg': makeScene(
    'goa',
    '#F3CFA8',
    '#DF9671',
    '#FFF5DF',
    0.5,
    0.34,
    `<rect x="0" y="560" width="1200" height="170" fill="#637E79"/>
     <path d="M0 710 Q480 675 1200 725 L1200 900 L0 900 Z" fill="#C9A27C"/>
     <path d="M970 720 Q930 500 880 340 M880 340 Q810 355 775 395 M880 340 Q915 290 965 315 M880 340 Q950 375 980 415" stroke="#3B1A12" stroke-width="12" fill="none" stroke-linecap="round"/>`
  ),
  'kashmir.svg': makeScene(
    'kas',
    '#DDD6CC',
    '#BEA996',
    '#FFF8E9',
    0.64,
    0.24,
    `<path d="M0 570 L230 340 L520 510 L820 310 L1100 520 L1200 450 L1200 620 L0 620 Z" fill="#6F7A73"/>
     <rect x="0" y="610" width="1200" height="290" fill="#4D645E"/>
     <path d="M430 685 Q580 668 710 685 L680 706 L460 706 Z" fill="#7B3A1D"/>
     <path d="M510 685 L530 645 L620 645 L640 685 Z" fill="#E0B48A"/>`
  ),
  'lake.svg': makeScene(
    'lake',
    '#D9D5CB',
    '#AEB5AA',
    '#FFF9EC',
    0.5,
    0.28,
    `<path d="M0 540 L240 330 L510 470 L760 310 L1030 480 L1200 390 L1200 600 L0 600 Z" fill="#5D6B5D"/>
     <rect x="0" y="590" width="1200" height="310" fill="#465A54"/>
     <path d="M490 715 Q600 700 710 715 L685 738 L515 738 Z" fill="#3B1A12"/>
     <path d="M0 740 Q320 690 600 760 T1200 740 L1200 900 L0 900 Z" fill="#2F3B33" opacity="0.65"/>`
  ),
  'roadtrip.svg': makeScene(
    'road',
    '#ECD2B0',
    '#CF9B6D',
    '#FFF6E4',
    0.32,
    0.26,
    `<path d="M0 590 Q360 510 720 560 T1200 530 L1200 900 L0 900 Z" fill="#A8744B"/>
     <path d="M540 565 L650 565 L920 900 L280 900 Z" fill="#4A372C"/>
     <path d="M593 585 L603 585 L615 900 L585 900 Z" fill="#E0B48A" opacity="0.8"/>
     <rect x="520" y="640" width="140" height="72" rx="18" fill="#FFF8EE"/>
     <rect x="536" y="654" width="46" height="24" rx="6" fill="#6F7F5E"/>
     <rect x="592" y="654" width="52" height="24" rx="6" fill="#6F7F5E"/>
     <circle cx="552" cy="714" r="14" fill="#231510"/>
     <circle cx="630" cy="714" r="14" fill="#231510"/>`
  ),
  'planning.svg': makeScene(
    'plan',
    '#EFE3D3',
    '#DFCCB3',
    '#FFFBF4',
    0.75,
    0.25,
    `<rect x="210" y="230" width="780" height="460" rx="28" fill="#FFFBF4" stroke="#D6C6B3" stroke-width="6"/>
     <path d="M290 490 Q460 320 620 430 T910 350" fill="none" stroke="#7B3A1D" stroke-width="8" stroke-dasharray="14 12" stroke-linecap="round"/>
     <circle cx="290" cy="490" r="18" fill="#3B1A12"/>
     <circle cx="590" cy="415" r="16" fill="#C28A5C"/>
     <circle cx="910" cy="350" r="18" fill="#3F7A5A"/>`
  ),
  'friends.svg': makeScene(
    'frnd',
    '#ECE0CF',
    '#D9C2A5',
    '#FFF9F0',
    0.25,
    0.25,
    `<circle cx="430" cy="420" r="88" fill="#7B3A1D"/>
     <circle cx="590" cy="390" r="96" fill="#C28A5C"/>
     <circle cx="760" cy="430" r="84" fill="#8E9A78"/>
     <path d="M290 730 A140 140 0 0 1 570 730 Z" fill="#7B3A1D" opacity="0.88"/>
     <path d="M440 730 A150 150 0 0 1 740 730 Z" fill="#C28A5C" opacity="0.92"/>
     <path d="M620 730 A140 140 0 0 1 900 730 Z" fill="#8E9A78" opacity="0.9"/>`
  ),
  'ledger.svg': makeScene(
    'ledg',
    '#F0E5D7',
    '#DFCEB8',
    '#FFFBF4',
    0.68,
    0.22,
    `<rect x="280" y="190" width="640" height="540" rx="28" fill="#FFFBF4" stroke="#D6C6B3" stroke-width="6"/>
     <rect x="350" y="270" width="260" height="28" rx="14" fill="#3B1A12"/>
     <rect x="350" y="340" width="500" height="56" rx="16" fill="#F3EADF"/>
     <rect x="350" y="422" width="500" height="56" rx="16" fill="#F3EADF"/>
     <rect x="350" y="504" width="500" height="56" rx="16" fill="#E6EADF"/>
     <circle cx="805" cy="532" r="14" fill="#3F7A5A"/>`
  ),
  'settle.svg': makeScene(
    'setl',
    '#E8DDD0',
    '#D5C3AE',
    '#FFF9F0',
    0.5,
    0.24,
    `<rect x="240" y="250" width="720" height="400" rx="30" fill="#3B1A12"/>
     <circle cx="380" cy="390" r="46" fill="#C28A5C"/>
     <circle cx="820" cy="390" r="46" fill="#8E9A78"/>
     <line x1="450" y1="390" x2="740" y2="390" stroke="#E0B48A" stroke-width="6" stroke-linecap="round"/>
     <path d="M715 365 L748 390 L715 415" fill="none" stroke="#E0B48A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
     <rect x="440" y="485" width="320" height="48" rx="24" fill="#E6EADF"/>`
  ),
};

for (const [filename, svg] of Object.entries(scenes)) {
  fs.writeFileSync(path.join(outDir, filename), svg, 'utf8');
}

console.log(`Generated ${Object.keys(scenes).length} editorial SVG images in public/images/`);
