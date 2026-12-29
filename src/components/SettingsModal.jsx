import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function SettingsModal({
  isOpen,
  onClose,
  theme,
  onChangeTheme,
  defaultRate,
  onChangeDefaultRate,
  apiStatus,
}) {
  if (!isOpen) {
    return null;
  }

  const geminiReady = Boolean(apiStatus?.text?.aiSummarizerAvailable);

  const capabilities = [
    {
      name: 'Browser Text to Speech',
      available: true,
      note: 'Web Speech API — free, no key required (live playback only)',
    },
    {
      name: 'Browser Speech to Text',
      available: true,
      note: 'Web Speech API — free, no key required (best in Chrome/Edge)',
    },
    {
      name: 'SVG Visual Studio',
      available: true,
      note: 'Built-in templates — free, offline, SVG & PNG export',
    },
    {
      name: 'Local Text Summarizer',
      available: true,
      note: 'Extractive algorithm — free, offline, no AI API needed',
    },
    {
      name: 'Optional Gemini Enhancements',
      available: geminiReady,
      note: geminiReady
        ? 'Configured for AI summaries, WAV downloads, and audio file transcription'
        : 'Optional: set GEMINI_API_KEY in .env for AI summaries and audio features',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Settings">
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="studio-panel relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto bg-[var(--sidebar-bg)]">
        <div className="flex items-center justify-between border-b-[1.5px] border-[var(--line)] px-6 py-4">
          <h2 className="font-display text-base font-bold uppercase tracking-[-0.02em] text-[var(--ink)]">
            Workspace Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="studio-btn inline-flex h-8 w-8 items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <section className="space-y-2.5">
            <h3 className="studio-label">Appearance</h3>
            <div className="studio-toggle-group">
              <button
                type="button"
                data-active={theme === 'dark'}
                onClick={() => onChangeTheme('dark')}
                className="studio-toggle-btn cursor-pointer px-4 py-1.5 whitespace-nowrap"
              >
                Dark mode
              </button>
              <button
                type="button"
                data-active={theme === 'light'}
                onClick={() => onChangeTheme('light')}
                className="studio-toggle-btn cursor-pointer px-4 py-1.5 whitespace-nowrap"
              >
                Light mode
              </button>
            </div>
          </section>

          <section className="space-y-2 border-t border-[var(--line)] pt-5">
            <div className="flex items-center justify-between">
              <label htmlFor="settings-default-rate" className="studio-label">
                Default speech speed
              </label>
              <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink)]">
                {defaultRate.toFixed(1)}×
              </span>
            </div>
            <input
              id="settings-default-rate"
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={defaultRate}
              onChange={(e) => onChangeDefaultRate(Number(e.target.value))}
              className="w-full accent-[#ff4d00]"
            />
          </section>

          <section className="space-y-3 border-t border-[var(--line)] pt-5">
            <div>
              <h3 className="studio-label">Feature availability</h3>
              <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                Optional API keys live strictly in the server <code className="font-mono text-[var(--ink)]">.env</code> file and are never entered in the browser.
              </p>
            </div>

            <ul className="divide-y divide-[var(--line)]">
              {capabilities.map((cap) => (
                <li key={cap.name} className="flex items-start gap-3 py-2.5">
                  {cap.available ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--ink)]">
                      {cap.name}{' '}
                      <span className="font-mono text-[0.65rem] uppercase tracking-[0.06em] text-[var(--ink-subtle)]">
                        · {cap.available ? 'Ready' : 'Not configured'}
                      </span>
                    </p>
                    <p className="text-xs text-[var(--ink-muted)]">{cap.note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex justify-end border-t border-[var(--line)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="studio-btn-primary cursor-pointer px-5 py-2.5"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
