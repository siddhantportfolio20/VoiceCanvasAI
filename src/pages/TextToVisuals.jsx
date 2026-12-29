import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Edit3, RefreshCw } from 'lucide-react';
import { downloadSvgMarkup, exportSvgMarkupToPng } from '../services/imageService.js';
import {
  ASPECT_RATIOS,
  VISUAL_PALETTES,
  VISUAL_STYLES,
  VISUAL_TEMPLATES,
  generateSvgVisual,
} from '../services/svgGenerator.js';

const STARTER_PROMPTS = [
  'Quiet coastal lighthouse at sunrise',
  'Modern podcast studio cover art',
  'Sunlit botanical greenhouse study',
  'Isometric creative workspace blocks',
];

export default function TextToVisuals({ incomingVisual, onClearIncomingVisual, onAddHistory }) {
  const [prompt, setPrompt] = useState(STARTER_PROMPTS[1]);
  const [headline, setHeadline] = useState('');
  const [style, setStyle] = useState('illustration');
  const [aspectRatio, setAspectRatio] = useState('landscape');
  const [paletteId, setPaletteId] = useState('oceanic');
  const [template, setTemplate] = useState('auto');
  const [showCaption, setShowCaption] = useState(true);
  const [seed, setSeed] = useState(5);

  const [pngExporting, setPngExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const promptRef = useRef(null);

  useEffect(() => {
    if (incomingVisual) {
      setPrompt(incomingVisual.prompt || STARTER_PROMPTS[1]);
      setStyle(incomingVisual.style || 'illustration');
      setAspectRatio(incomingVisual.aspectRatio || 'landscape');
      if (incomingVisual.paletteId) setPaletteId(incomingVisual.paletteId);
      if (incomingVisual.template) setTemplate(incomingVisual.template);
      if (typeof incomingVisual.seed === 'number') setSeed(incomingVisual.seed);
      onClearIncomingVisual?.();
    }
  }, [incomingVisual]);

  const svgVisual = useMemo(
    () =>
      generateSvgVisual({
        prompt,
        headline: headline.trim() || prompt,
        style,
        aspectRatio,
        paletteId,
        template,
        seed,
        showCaption,
      }),
    [prompt, headline, style, aspectRatio, paletteId, template, seed, showCaption]
  );

  const currentRatio = ASPECT_RATIOS.find((r) => r.id === aspectRatio) || ASPECT_RATIOS[0];

  function recordTemplateHistory(nextSeed) {
    const generated = generateSvgVisual({
      prompt: prompt.trim() || 'Untitled Concept',
      headline: headline.trim() || prompt.trim() || 'Untitled Concept',
      style,
      aspectRatio,
      paletteId,
      template,
      seed: nextSeed,
      showCaption,
    });
    onAddHistory?.({
      type: 'visual',
      typeLabel: 'Visual',
      sourceLabel: 'SVG Template',
      title: prompt.trim() || 'Untitled Concept',
      previewText: `${style} · ${currentRatio.label} · Seed #${nextSeed}`,
      imageDataUrl: generated.dataUrl,
      payload: {
        prompt,
        style,
        aspectRatio,
        paletteId,
        template,
        seed: nextSeed,
        isAiGenerated: false,
      },
    });
  }

  function handlePrimaryGenerate() {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    recordTemplateHistory(nextSeed);
  }

  function handleVariation() {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    recordTemplateHistory(nextSeed);
  }

  async function handleDownloadPng() {
    setExportError('');
    setPngExporting(true);
    try {
      await exportSvgMarkupToPng(
        svgVisual.svgMarkup,
        svgVisual.width,
        svgVisual.height,
        `voicecanvas-template-${seed}.png`
      );
    } catch (err) {
      setExportError(err.message || 'Could not export PNG.');
    } finally {
      setPngExporting(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      {/* Architectural hero strip */}
      <div className="flex flex-col gap-4 border-b border-[var(--line-subtle)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-[var(--ink)] sm:text-[2.25rem]">
            Text to Visuals
          </h1>
          <p className="mt-2 max-w-2xl text-[0.85rem] text-[var(--ink-muted)]">
            Create customizable vector visuals offline for free, with the full prompt included in SVG and PNG exports.
          </p>
        </div>
      </div>

      {/* Main studio split grid */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-6 xl:grid-cols-[440px_1fr]">
        {/* Left controls panel */}
        <section className="studio-panel flex flex-col gap-4 overflow-y-auto p-6">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="visual-prompt" className="studio-label">
              Describe your visual
            </label>
            <textarea
              ref={promptRef}
              id="visual-prompt"
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Example: Modern podcast studio cover art..."
              className="studio-input h-[68px] w-full resize-none px-3 py-2.5 text-[0.84rem]"
            />
            <div className="mt-1 flex flex-wrap gap-1.5">
              {STARTER_PROMPTS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setPrompt(idea)}
                  className="studio-chip cursor-pointer text-left"
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="visual-style" className="studio-label">
                Style
              </label>
              <select
                id="visual-style"
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="studio-input w-full px-3 py-2.5 font-mono text-[0.8rem]"
              >
                {VISUAL_STYLES.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="visual-aspect" className="studio-label">
                Aspect ratio
              </label>
              <select
                id="visual-aspect"
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
                className="studio-input w-full px-3 py-2.5 font-mono text-[0.8rem]"
              >
                {ASPECT_RATIOS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="visual-template" className="studio-label">
              Template composition
            </label>
            <select
              id="visual-template"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              className="studio-input w-full px-3 py-2.5 font-mono text-[0.8rem]"
            >
              {VISUAL_TEMPLATES.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <span className="studio-label">Color palette</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {VISUAL_PALETTES.map((pal) => {
                const active = pal.id === paletteId;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => setPaletteId(pal.id)}
                    className={`flex cursor-pointer flex-col gap-1.5 rounded-[2px] border p-2 text-left transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[#ff4d00]/[0.05]'
                        : 'border-[var(--line)] bg-[var(--input-bg)] hover:border-[var(--line-strong)]'
                    }`}
                  >
                    <span className="flex h-1.5 overflow-hidden rounded-[1px]">
                      {pal.swatches.map((hex) => (
                        <span key={hex} className="h-full flex-1" style={{ backgroundColor: hex }} />
                      ))}
                    </span>
                    <span className="truncate font-mono text-[0.62rem] uppercase tracking-[0.05em] text-[var(--ink)]">
                      {pal.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="visual-headline" className="studio-label">
                Text inside the visual (optional)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[0.68rem] text-[var(--ink-muted)]">
                <input
                  type="checkbox"
                  checked={showCaption}
                  onChange={(e) => setShowCaption(e.target.checked)}
                  className="accent-[#ff4d00]"
                />
                Show text
              </label>
            </div>
            <input
              id="visual-headline"
              type="text"
              value={headline}
              disabled={!showCaption}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Defaults to the full prompt above"
              className="studio-input w-full px-3 py-2.5 font-mono text-[0.8rem] disabled:opacity-45"
            />
            <p className="font-mono text-[0.65rem] leading-relaxed text-[var(--ink-subtle)]">
              Leave blank to include the full prompt. Long text wraps and scales to fit.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrimaryGenerate}
            className="studio-btn-primary mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-2 py-3.5 whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Generate SVG visual
          </button>
        </section>

        {/* Right preview panel */}
        <section className="studio-panel flex min-h-[420px] flex-col p-6 xl:min-h-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3.5">
            <div>
              <h2 className="font-display text-base font-bold tracking-[-0.02em] text-[var(--ink)]">
                Preview
              </h2>
              <p className="mt-0.5 font-mono text-[0.68rem] text-[var(--ink-subtle)] tabular-nums">
                Template visual · {svgVisual.resolvedTemplate} · {currentRatio.width} × {currentRatio.height} · Seed #{seed}
              </p>
            </div>

            {svgVisual && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => promptRef.current?.focus()}
                  className="studio-btn inline-flex h-8 cursor-pointer items-center gap-1.5 px-3 text-[0.68rem] whitespace-nowrap"
                >
                  <Edit3 className="h-3 w-3" />
                  Edit prompt
                </button>
                <button
                  type="button"
                  onClick={handleVariation}
                  className="studio-btn inline-flex h-8 cursor-pointer items-center gap-1.5 px-3 text-[0.68rem] whitespace-nowrap"
                >
                  <RefreshCw className="h-3 w-3" />
                  Variation
                </button>
              </div>
            )}
          </div>

          <div className="my-4 flex min-h-[260px] flex-1 flex-col items-center justify-center rounded-[2px] border border-[var(--line)] bg-[var(--viewport-bg)] p-5 xl:min-h-0">
            {svgVisual.dataUrl && (
              <img
                src={svgVisual.dataUrl}
                alt={prompt || 'Generated visual preview'}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full border border-white/10 object-contain shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
              />
            )}
          </div>

          {exportError && (
            <p className="mb-2 font-mono text-xs text-rose-500">{exportError}</p>
          )}

          {svgVisual.dataUrl && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-3.5">
              <p className="font-mono text-[0.68rem] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                Source:{' '}
                <span className="text-[var(--ink)]">SVG Template</span>
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadSvgMarkup(svgVisual.svgMarkup, `voicecanvas-template-${seed}.svg`)}
                  className="studio-btn inline-flex h-9 cursor-pointer items-center gap-1.5 px-3.5 text-[0.68rem] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download SVG
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={pngExporting}
                  className="studio-btn-contrast inline-flex h-9 cursor-pointer items-center gap-1.5 px-4 text-[0.68rem] disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  {pngExporting ? 'Exporting...' : 'Download PNG'}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
