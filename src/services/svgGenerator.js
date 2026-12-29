// Built-in, zero-cost SVG Visual Studio generator.
// Creates customizable, deterministic vector illustrations and templates offline in the browser.
// Outputs are labeled as SVG templates.

export const VISUAL_STYLES = [
  { id: 'minimalist', label: 'Minimalist' },
  { id: 'illustration', label: 'Illustration' },
  { id: '3d', label: '3D Isometric' },
  { id: 'cartoon', label: 'Cartoon' },
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'realistic', label: 'Atmospheric' },
];

export const ASPECT_RATIOS = [
  { id: 'square', label: 'Square (1:1)', width: 1024, height: 1024 },
  { id: 'portrait', label: 'Portrait (3:4)', width: 768, height: 1024 },
  { id: 'landscape', label: 'Landscape (16:9)', width: 1024, height: 576 },
];

export const VISUAL_PALETTES = [
  {
    id: 'oceanic',
    label: 'Oceanic',
    bgTop: '#E6F4F5',
    bgBottom: '#B8DCE0',
    primary: '#0F766E',
    secondary: '#155E75',
    accent: '#F59E0B',
    ink: '#0F172A',
    muted: '#334155',
    light: '#F8FAFC',
    swatches: ['#0F766E', '#155E75', '#B8DCE0', '#F59E0B'],
  },
  {
    id: 'forest',
    label: 'Botanical',
    bgTop: '#EDF4EE',
    bgBottom: '#C7DBC8',
    primary: '#1E5631',
    secondary: '#3A7D44',
    accent: '#D97706',
    ink: '#132A1B',
    muted: '#35523D',
    light: '#F6FAF6',
    swatches: ['#1E5631', '#3A7D44', '#C7DBC8', '#D97706'],
  },
  {
    id: 'sunset',
    label: 'Dusk',
    bgTop: '#1E293B',
    bgBottom: '#475569',
    primary: '#E07A5F',
    secondary: '#3D5A80',
    accent: '#F2CC8F',
    ink: '#F8FAFC',
    muted: '#CBD5E1',
    light: '#FFF8F1',
    swatches: ['#1E293B', '#3D5A80', '#E07A5F', '#F2CC8F'],
  },
  {
    id: 'slate',
    label: 'Editorial Slate',
    bgTop: '#F1F5F9',
    bgBottom: '#CBD5E1',
    primary: '#0F172A',
    secondary: '#334155',
    accent: '#0D9488',
    ink: '#0F172A',
    muted: '#475569',
    light: '#FFFFFF',
    swatches: ['#0F172A', '#334155', '#CBD5E1', '#0D9488'],
  },
  {
    id: 'indigo',
    label: 'Midnight',
    bgTop: '#0F172A',
    bgBottom: '#1E3A5F',
    primary: '#38BDF8',
    secondary: '#0284C7',
    accent: '#2DD4BF',
    ink: '#F8FAFC',
    muted: '#94A3B8',
    light: '#E0F2FE',
    swatches: ['#0F172A', '#1E3A5F', '#38BDF8', '#2DD4BF'],
  },
];

export const VISUAL_TEMPLATES = [
  { id: 'auto', label: 'Auto (from prompt)' },
  { id: 'horizon', label: 'Horizon Scene' },
  { id: 'studio', label: 'Sound Studio Cover' },
  { id: 'botanical', label: 'Botanical Arch' },
  { id: 'isometric', label: 'Isometric Blocks' },
  { id: 'poster', label: 'Geometric Poster' },
  { id: 'waves', label: 'Abstract Waves' },
];

// Simple deterministic PRNG (Mulberry32) so seeds reliably reproduce variations.
function createSeededRandom(seed) {
  let state = (Number(seed) || 1) >>> 0;
  return function next() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function escapeXml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function hashPrompt(text) {
  let hash = 2166136261;
  const input = String(text || 'voicecanvas');
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function detectTemplateFromPrompt(prompt, style) {
  const lower = String(prompt || '').toLowerCase();
  if (style === '3d') {
    return 'isometric';
  }
  if (/\b(music|audio|podcast|sound|voice|wave|radio|beat|studio|mic|song)\b/.test(lower)) {
    return 'studio';
  }
  if (/\b(plant|leaf|leaves|garden|flower|forest|botanical|greenhouse|tree|nature|herb)\b/.test(lower)) {
    return 'botanical';
  }
  if (/\b(mountain|sunset|sunrise|ocean|sea|lake|coast|coastal|lighthouse|sky|desert|horizon|landscape)\b/.test(lower)) {
    return 'horizon';
  }
  if (/\b(city|building|architecture|cube|block|blocks|house|isometric|tech|server|desk|room|product|workspace)\b/.test(lower)) {
    return 'isometric';
  }
  if (/\b(flow|ribbon|calm|abstract|gradient|energy|wind|water)\b/.test(lower)) {
    return 'waves';
  }
  return 'poster';
}

function wrapText(text, maxCharsPerLine = 26) {
  const lines = [];
  const paragraphs = String(text || '').split(/\r\n?|\n/);

  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      if (lines.length > 0 && lines[lines.length - 1] !== '') {
        lines.push('');
      }
      continue;
    }

    let current = '';
    for (const word of words) {
      if (word.length > maxCharsPerLine) {
        if (current) {
          lines.push(current);
          current = '';
        }
        for (let i = 0; i < word.length; i += maxCharsPerLine) {
          lines.push(word.slice(i, i + maxCharsPerLine));
        }
        continue;
      }

      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length > maxCharsPerLine && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }

    if (current) {
      lines.push(current);
    }
  }

  return lines.length > 0 ? lines : ['Untitled Concept'];
}

function buildHorizonScene(w, h, p, rng, strokeWidth) {
  const horizonY = h * (0.56 + (rng() - 0.5) * 0.08);
  const sunX = w * (0.28 + rng() * 0.44);
  const sunY = h * (0.26 + rng() * 0.16);
  const sunR = Math.min(w, h) * (0.1 + rng() * 0.05);

  const ridge = (baseY, amp, peaks, fill, opacity) => {
    const pts = [`M 0 ${h}`, `L 0 ${baseY.toFixed(1)}`];
    for (let i = 1; i <= peaks; i += 1) {
      const x = (w / peaks) * i;
      const y = baseY - (rng() * amp + (i % 2 === 0 ? amp * 0.25 : 0));
      pts.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    pts.push(`L ${w} ${h}`, 'Z');
    return `<path d="${pts.join(' ')}" fill="${fill}" fill-opacity="${opacity}" ${strokeWidth > 0 ? `stroke="${p.ink}" stroke-opacity="0.28" stroke-width="${strokeWidth}"` : ''} />`;
  };

  const clouds = Array.from({ length: 3 }, () => {
    const cx = rng() * w;
    const cy = h * (0.12 + rng() * 0.2);
    const cw = w * (0.12 + rng() * 0.12);
    const ch = Math.max(10, h * 0.022);
    return `<rect x="${(cx - cw / 2).toFixed(1)}" y="${cy.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="${(ch / 2).toFixed(1)}" fill="${p.light}" fill-opacity="0.32" />`;
  }).join('\n');

  const reflections = Array.from({ length: 5 }, (_, idx) => {
    const ry = horizonY + 18 + idx * (h * 0.036);
    const rw = sunR * (1.5 - idx * 0.22);
    return `<rect x="${(sunX - rw / 2).toFixed(1)}" y="${ry.toFixed(1)}" width="${rw.toFixed(1)}" height="${Math.max(4, h * 0.008).toFixed(1)}" rx="4" fill="${p.accent}" fill-opacity="${(0.55 - idx * 0.08).toFixed(2)}" />`;
  }).join('\n');

  return `
    ${clouds}
    <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="${(sunR * 1.45).toFixed(1)}" fill="${p.accent}" fill-opacity="0.16" />
    <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="${sunR.toFixed(1)}" fill="${p.accent}" />
    ${ridge(horizonY + 10, h * 0.2, 6, p.secondary, 0.55)}
    ${ridge(horizonY + 42, h * 0.14, 5, p.primary, 0.85)}
    <rect x="0" y="${horizonY.toFixed(1)}" width="${w}" height="${(h - horizonY).toFixed(1)}" fill="url(#waterGrad)" fill-opacity="0.88" />
    ${reflections}
    <path d="M 0 ${(horizonY + h * 0.26).toFixed(1)} Q ${(w * 0.25).toFixed(1)} ${(horizonY + h * 0.2).toFixed(1)} ${(w * 0.55).toFixed(1)} ${(horizonY + h * 0.28).toFixed(1)} T ${w} ${(horizonY + h * 0.23).toFixed(1)} L ${w} ${h} L 0 ${h} Z" fill="${p.secondary}" fill-opacity="0.28" />
  `;
}

function buildStudioCover(w, h, p, rng, strokeWidth) {
  const cx = w * 0.5;
  const cy = h * 0.44;
  const baseR = Math.min(w, h) * 0.22;

  const rings = [1.85, 1.5, 1.2, 0.92].map((mult, idx) => (
    `<circle cx="${cx}" cy="${cy}" r="${(baseR * mult).toFixed(1)}" fill="none" stroke="${idx % 2 === 0 ? p.primary : p.accent}" stroke-opacity="${(0.18 + idx * 0.14).toFixed(2)}" stroke-width="${(strokeWidth || 2) + idx}" />`
  )).join('\n');

  const bars = 26;
  const barAreaW = Math.min(w * 0.72, 640);
  const startX = (w - barAreaW) / 2;
  const step = barAreaW / bars;
  const barWidth = step * 0.56;

  const waveform = Array.from({ length: bars }, (_, i) => {
    const centerBias = 1 - Math.abs(i - (bars - 1) / 2) / ((bars - 1) / 2);
    const height = Math.max(18, (0.28 + rng() * 0.72) * centerBias * Math.min(w, h) * 0.28);
    const x = startX + i * step;
    const y = cy - height / 2;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${height.toFixed(1)}" rx="${(barWidth / 2).toFixed(1)}" fill="${i % 4 === 0 ? p.accent : p.light}" fill-opacity="${(0.65 + centerBias * 0.35).toFixed(2)}" />`;
  }).join('\n');

  return `
    ${rings}
    <circle cx="${cx}" cy="${cy}" r="${(baseR * 0.85).toFixed(1)}" fill="${p.primary}" fill-opacity="0.92" ${strokeWidth > 0 ? `stroke="${p.ink}" stroke-width="${strokeWidth}"` : ''} />
    ${waveform}
    <circle cx="${cx + baseR * 1.15}" cy="${cy - baseR * 1.05}" r="${(baseR * 0.12).toFixed(1)}" fill="${p.accent}" />
  `;
}

function buildBotanicalScene(w, h, p, rng, strokeWidth) {
  const archW = Math.min(w * 0.58, h * 0.58);
  const archH = h * 0.68;
  const archX = (w - archW) / 2;
  const archY = h * 0.1;
  const r = archW / 2;

  const leaves = Array.from({ length: 7 }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const y = archY + archH * (0.26 + i * 0.085);
    const len = archW * (0.22 + rng() * 0.16);
    const angle = side * (22 + rng() * 24);
    const x = w * 0.5;
    return `
      <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
        <path d="M 0 0 C ${(side * len * 0.45).toFixed(1)} ${(-len * 0.42).toFixed(1)} ${(side * len * 0.85).toFixed(1)} ${(-len * 0.25).toFixed(1)} ${(side * len).toFixed(1)} ${(-len * 0.05).toFixed(1)} C ${(side * len * 0.72).toFixed(1)} ${(len * 0.24).toFixed(1)} ${(side * len * 0.28).toFixed(1)} ${(len * 0.18).toFixed(1)} 0 0 Z"
          fill="${i % 3 === 0 ? p.accent : i % 2 === 0 ? p.primary : p.secondary}"
          fill-opacity="${i % 3 === 0 ? '0.88' : '0.92'}"
          ${strokeWidth > 0 ? `stroke="${p.ink}" stroke-width="${strokeWidth}"` : ''} />
        <path d="M 0 0 Q ${(side * len * 0.45).toFixed(1)} ${(-len * 0.08).toFixed(1)} ${(side * len * 0.85).toFixed(1)} ${(-len * 0.05).toFixed(1)}" fill="none" stroke="${p.light}" stroke-opacity="0.45" stroke-width="2" />
      </g>
    `;
  }).join('\n');

  return `
    <path d="M ${archX.toFixed(1)} ${(archY + archH).toFixed(1)} L ${archX.toFixed(1)} ${(archY + r).toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(archX + archW).toFixed(1)} ${(archY + r).toFixed(1)} L ${(archX + archW).toFixed(1)} ${(archY + archH).toFixed(1)} Z" fill="${p.light}" fill-opacity="0.58" ${strokeWidth > 0 ? `stroke="${p.ink}" stroke-width="${strokeWidth}"` : ''} />
    <circle cx="${(w * 0.5 + archW * 0.18).toFixed(1)}" cy="${(archY + archH * 0.24).toFixed(1)}" r="${(archW * 0.14).toFixed(1)}" fill="${p.accent}" fill-opacity="0.85" />
    <path d="M ${(w * 0.5).toFixed(1)} ${(archY + archH).toFixed(1)} Q ${(w * 0.5 + (rng() - 0.5) * 32).toFixed(1)} ${(archY + archH * 0.58).toFixed(1)} ${(w * 0.5).toFixed(1)} ${(archY + archH * 0.18).toFixed(1)}" fill="none" stroke="${p.primary}" stroke-width="6" stroke-linecap="round" />
    ${leaves}
    <ellipse cx="${(w * 0.5).toFixed(1)}" cy="${(archY + archH).toFixed(1)}" rx="${(archW * 0.34).toFixed(1)}" ry="14" fill="${p.primary}" fill-opacity="0.16" />
  `;
}

function buildIsometricScene(w, h, p, rng, strokeWidth) {
  const isoCube = (cx, cy, size, height, topColor, leftColor, rightColor) => {
    const dx = size * 0.866;
    const dy = size * 0.5;
    const top = `${cx},${cy - height - dy} ${cx + dx},${cy - height} ${cx},${cy - height + dy} ${cx - dx},${cy - height}`;
    const left = `${cx - dx},${cy - height} ${cx},${cy - height + dy} ${cx},${cy + dy} ${cx - dx},${cy}`;
    const right = `${cx + dx},${cy - height} ${cx},${cy - height + dy} ${cx},${cy + dy} ${cx + dx},${cy}`;
    const strokeAttr = strokeWidth > 0 ? `stroke="${p.ink}" stroke-width="${strokeWidth}" stroke-linejoin="round"` : `stroke="${p.light}" stroke-opacity="0.18" stroke-width="1"`;
    return `
      <polygon points="${left}" fill="${leftColor}" ${strokeAttr} />
      <polygon points="${right}" fill="${rightColor}" ${strokeAttr} />
      <polygon points="${top}" fill="${topColor}" ${strokeAttr} />
    `;
  };

  const baseSize = Math.min(w, h) * 0.11;
  const cx = w * 0.5;
  const cy = h * 0.56;
  const offsets = [
    { gx: -2, gy: -1, hMult: 0.9 + rng() * 0.7 },
    { gx: -1, gy: -2, hMult: 1.2 + rng() * 0.9 },
    { gx: 0, gy: -2, hMult: 0.7 + rng() * 0.8 },
    { gx: -1, gy: -1, hMult: 1.5 + rng() * 1.1, accent: true },
    { gx: 0, gy: -1, hMult: 1.1 + rng() * 0.9 },
    { gx: 1, gy: -1, hMult: 0.8 + rng() * 0.7 },
    { gx: -1, gy: 0, hMult: 0.6 + rng() * 0.6 },
    { gx: 0, gy: 0, hMult: 1.3 + rng() * 0.8 },
    { gx: 1, gy: 0, hMult: 1.0 + rng() * 0.6, accent: true },
  ];

  const blocks = offsets.map((o) => {
    const px = cx + (o.gx - o.gy) * baseSize * 0.866;
    const py = cy + (o.gx + o.gy) * baseSize * 0.5;
    const bh = baseSize * o.hMult;
    return isoCube(
      px,
      py,
      baseSize * 0.92,
      bh,
      o.accent ? p.accent : p.light,
      o.accent ? p.primary : p.primary,
      o.accent ? p.secondary : p.secondary
    );
  }).join('\n');

  return `
    <ellipse cx="${cx}" cy="${(cy + baseSize * 1.25).toFixed(1)}" rx="${(baseSize * 3.1).toFixed(1)}" ry="${(baseSize * 0.78).toFixed(1)}" fill="${p.ink}" fill-opacity="0.1" />
    ${blocks}
  `;
}

function buildPosterScene(w, h, p, rng, strokeWidth) {
  const s = strokeWidth > 0 ? `stroke="${p.ink}" stroke-width="${strokeWidth}"` : '';
  const circleX = w * (0.28 + rng() * 0.44);
  const circleY = h * (0.26 + rng() * 0.22);
  const circleR = Math.min(w, h) * (0.18 + rng() * 0.08);
  const rectX = w * (0.12 + rng() * 0.14);
  const rectY = h * (0.4 + rng() * 0.1);
  const rectW = w * 0.44;
  const rectH = h * 0.28;

  return `
    <rect x="${(w * 0.08).toFixed(1)}" y="${(h * 0.08).toFixed(1)}" width="${(w * 0.84).toFixed(1)}" height="${(h * 0.68).toFixed(1)}" rx="20" fill="${p.light}" fill-opacity="0.42" />
    <circle cx="${circleX.toFixed(1)}" cy="${circleY.toFixed(1)}" r="${circleR.toFixed(1)}" fill="${p.accent}" fill-opacity="0.92" ${s} />
    <rect x="${rectX.toFixed(1)}" y="${rectY.toFixed(1)}" width="${rectW.toFixed(1)}" height="${rectH.toFixed(1)}" rx="16" fill="${p.primary}" fill-opacity="0.9" ${s} />
    <path d="M ${(w * 0.56).toFixed(1)} ${(h * 0.68).toFixed(1)} A ${(w * 0.18).toFixed(1)} ${(w * 0.18).toFixed(1)} 0 0 1 ${(w * 0.86).toFixed(1)} ${(h * 0.68).toFixed(1)} Z" fill="${p.secondary}" fill-opacity="0.9" ${s} />
    <line x1="${(w * 0.14).toFixed(1)}" y1="${(h * 0.16).toFixed(1)}" x2="${(w * 0.36).toFixed(1)}" y2="${(h * 0.16).toFixed(1)}" stroke="${p.primary}" stroke-width="6" stroke-linecap="round" />
    <circle cx="${(w * 0.8).toFixed(1)}" cy="${(h * 0.22).toFixed(1)}" r="${(Math.min(w, h) * 0.05).toFixed(1)}" fill="${p.primary}" />
  `;
}

function buildWavesScene(w, h, p, rng, strokeWidth) {
  const layers = [
    { y: 0.28, amp: 0.09, fill: p.light, opacity: 0.45 },
    { y: 0.42, amp: 0.12, fill: p.accent, opacity: 0.72 },
    { y: 0.55, amp: 0.1, fill: p.primary, opacity: 0.86 },
    { y: 0.68, amp: 0.09, fill: p.secondary, opacity: 0.94 },
  ];

  const paths = layers.map((layer) => {
    const baseY = h * (layer.y + (rng() - 0.5) * 0.04);
    const cp1y = baseY - h * layer.amp * (0.6 + rng() * 0.8);
    const cp2y = baseY + h * layer.amp * (0.6 + rng() * 0.8);
    const endY = baseY + (rng() - 0.5) * h * 0.06;
    return `<path d="M 0 ${baseY.toFixed(1)} C ${(w * 0.32).toFixed(1)} ${cp1y.toFixed(1)} ${(w * 0.66).toFixed(1)} ${cp2y.toFixed(1)} ${w} ${endY.toFixed(1)} L ${w} ${h} L 0 ${h} Z" fill="${layer.fill}" fill-opacity="${layer.opacity}" ${strokeWidth > 0 ? `stroke="${p.ink}" stroke-opacity="0.3" stroke-width="${strokeWidth}"` : ''} />`;
  }).join('\n');

  const orbX = w * (0.25 + rng() * 0.5);
  return `
    <circle cx="${orbX.toFixed(1)}" cy="${(h * 0.22).toFixed(1)}" r="${(Math.min(w, h) * 0.09).toFixed(1)}" fill="${p.accent}" />
    ${paths}
  `;
}

export function generateSvgVisual({
  prompt,
  headline,
  style = 'illustration',
  aspectRatio = 'square',
  paletteId = 'oceanic',
  template = 'auto',
  seed = 1,
  showCaption = true,
}) {
  const ratioObj = ASPECT_RATIOS.find((r) => r.id === aspectRatio) || ASPECT_RATIOS[0];
  const palette = VISUAL_PALETTES.find((pl) => pl.id === paletteId) || VISUAL_PALETTES[0];
  const resolvedTemplate =
    template === 'auto' ? detectTemplateFromPrompt(prompt, style) : template;

  const w = ratioObj.width;
  const h = ratioObj.height;
  const combinedSeed = (hashPrompt(prompt) ^ (Number(seed) * 2654435761)) >>> 0;
  const rng = createSeededRandom(combinedSeed);

  const strokeWidth = style === 'cartoon' ? 4 : style === 'illustration' ? 1.5 : 0;

  let sceneSvg = '';
  switch (resolvedTemplate) {
    case 'horizon':
      sceneSvg = buildHorizonScene(w, h, palette, rng, strokeWidth);
      break;
    case 'studio':
      sceneSvg = buildStudioCover(w, h, palette, rng, strokeWidth);
      break;
    case 'botanical':
      sceneSvg = buildBotanicalScene(w, h, palette, rng, strokeWidth);
      break;
    case 'isometric':
      sceneSvg = buildIsometricScene(w, h, palette, rng, strokeWidth);
      break;
    case 'waves':
      sceneSvg = buildWavesScene(w, h, palette, rng, strokeWidth);
      break;
    default:
      sceneSvg = buildPosterScene(w, h, palette, rng, strokeWidth);
      break;
  }

  const cinematicBars =
    style === 'cinematic'
      ? `
        <rect x="0" y="0" width="${w}" height="${Math.round(h * 0.08)}" fill="#020617" />
        <rect x="0" y="${Math.round(h * 0.92)}" width="${w}" height="${Math.round(h * 0.08)}" fill="#020617" />
      `
      : '';

  const atmosphericVignette =
    style === 'realistic' || style === 'cinematic'
      ? `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#vignetteGrad)" />`
      : '';

  const titleText = (headline || prompt || 'VoiceCanvas Studio').trim();
  const padX = Math.round(w * 0.07);
  const padY = Math.round(Math.min(w, h) * 0.04);
  const textWidth = w - padX * 2;
  const maxCaptionHeight = h * 0.82;
  const minFontSize = Math.max(9, Math.round(Math.min(w, h) * 0.018));
  let fontSize = Math.round(Math.min(w, h) * 0.052);
  let labelFontSize;
  let lines;
  let lineHeight;
  let captionHeight;

  while (fontSize >= minFontSize) {
    const maxCharsPerLine = Math.max(8, Math.floor(textWidth / (fontSize * 0.62)));
    lines = wrapText(titleText, maxCharsPerLine);
    lineHeight = fontSize * 1.2;
    labelFontSize = Math.max(8, Math.round(fontSize * 0.4));
    captionHeight =
      padY * 2 +
      labelFontSize * 1.4 +
      fontSize * 0.45 +
      lines.length * lineHeight;
    if (captionHeight <= maxCaptionHeight || fontSize === minFontSize) {
      break;
    }
    fontSize -= 1;
  }

  captionHeight = Math.min(h, captionHeight);
  const captionY = h - captionHeight;
  const labelY = captionY + padY + labelFontSize;
  const firstLineY = labelY + labelFontSize * 0.8 + fontSize;

  const captionSvg = showCaption
    ? `
      <rect x="0" y="${captionY}" width="${w}" height="${captionHeight}" fill="#020617" fill-opacity="0.72" />
      <text x="${padX}" y="${labelY}"
        font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="${labelFontSize}" font-weight="600"
        fill="#FFFFFF" fill-opacity="0.82" letter-spacing="0.06em">
        ${escapeXml(style.toUpperCase())} · ${escapeXml(resolvedTemplate.toUpperCase())}
      </text>
      ${lines
        .map(
          (line, idx) => `
          <text x="${padX}" y="${firstLineY + idx * lineHeight}"
            font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="${fontSize}" font-weight="700"
            fill="#FFFFFF">
            ${escapeXml(line)}
          </text>`
        )
        .join('')}
    `
    : '';

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${escapeXml(titleText)}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.bgTop}" />
      <stop offset="100%" stop-color="${palette.bgBottom}" />
    </linearGradient>
    <linearGradient id="waterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${palette.primary}" stop-opacity="0.72" />
      <stop offset="100%" stop-color="${palette.secondary}" stop-opacity="0.98" />
    </linearGradient>
    <radialGradient id="vignetteGrad" cx="50%" cy="46%" r="72%">
      <stop offset="52%" stop-color="#020617" stop-opacity="0" />
      <stop offset="100%" stop-color="#020617" stop-opacity="0.34" />
    </radialGradient>
    <linearGradient id="captionScrim" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#020617" stop-opacity="0" />
      <stop offset="100%" stop-color="#020617" stop-opacity="0.72" />
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="url(#bgGrad)" />
  ${sceneSvg}
  ${atmosphericVignette}
  ${cinematicBars}
  ${captionSvg}
</svg>`;

  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

  return {
    svgMarkup,
    dataUrl,
    mimeType: 'image/svg+xml',
    width: w,
    height: h,
    resolvedTemplate,
    provider: 'svg-template',
    providerLabel: 'SVG Template (No AI API)',
    isAiGenerated: false,
    seed,
  };
}
