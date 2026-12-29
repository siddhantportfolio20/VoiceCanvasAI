import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileText,
  Pause,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import {
  generateServerWav,
  getBrowserVoices,
  isSpeechSynthesisSupported,
} from '../services/speechService.js';
import { summarizeText } from '../services/textService.js';
import {
  countWords,
  downloadDataUrl,
  downloadTextFile,
  estimateReadingSeconds,
  formatDuration,
  splitIntoSentences,
} from '../utils/textHelpers.js';

const SAMPLE_SCRIPTS = [
  {
    label: 'Podcast intro',
    text: 'Welcome back to VoiceCanvas Studio. Today we are exploring how browser-native web technologies make speech synthesis and live transcription accessible to everyone at zero cost. Grab a notebook, relax, and let us dive right in.',
  },
  {
    label: 'Study notes',
    text: 'Photosynthesis converts light energy into chemical energy inside chloroplasts. During the light-dependent reactions, plants absorb sunlight and split water molecules to release oxygen. In the Calvin cycle, carbon dioxide is transformed into glucose that fuels plant growth.',
  },
  {
    label: 'Product pitch',
    text: 'Meet a simpler way to turn rough drafts into clear audio and clean visuals. Write your script, listen for pacing with live sentence highlighting, and polish every transition before you publish.',
  },
];

const SERVER_VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];

export default function TextToSpeech({
  defaultRate,
  apiStatus,
  incomingText,
  onClearIncomingText,
  onAddHistory,
}) {
  const [text, setText] = useState(SAMPLE_SCRIPTS[0].text);
  const [voices, setVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [rate, setRate] = useState(defaultRate || 1);
  const [pitch, setPitch] = useState(1);

  const [playbackState, setPlaybackState] = useState('idle');
  const [activeSentenceIdx, setActiveSentenceIdx] = useState(-1);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [serverVoice, setServerVoice] = useState('Kore');
  const [wavLoading, setWavLoading] = useState(false);
  const [wavResult, setWavResult] = useState(null);
  const [wavError, setWavError] = useState('');

  const [summaryMode, setSummaryMode] = useState('short');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryResult, setSummaryResult] = useState(null);
  const [summaryError, setSummaryError] = useState('');

  const sessionTokenRef = useRef(0);
  const supported = useMemo(() => isSpeechSynthesisSupported(), []);
  const sentences = useMemo(() => splitIntoSentences(text), [text]);
  const wordCount = useMemo(() => countWords(text), [text]);
  const estSeconds = useMemo(() => estimateReadingSeconds(text, rate), [text, rate]);
  const serverWavAvailable = Boolean(apiStatus?.speech?.serverWavTtsAvailable);
  const aiSummarizerAvailable = Boolean(apiStatus?.text?.aiSummarizerAvailable);

  useEffect(() => {
    setRate(defaultRate || 1);
  }, [defaultRate]);

  useEffect(() => {
    if (incomingText) {
      setText(incomingText);
      stopSpeech();
      onClearIncomingText?.();
    }
  }, [incomingText]);

  useEffect(() => {
    if (!supported) {
      return undefined;
    }

    const loadVoices = () => {
      const available = getBrowserVoices();
      setVoices(available);
      if (available.length > 0 && !selectedVoiceURI) {
        const preferred = available.find((v) => v.default) || available[0];
        setSelectedVoiceURI(preferred.voiceURI);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      sessionTokenRef.current += 1;
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  function stopSpeech() {
    sessionTokenRef.current += 1;
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setPlaybackState('idle');
    setActiveSentenceIdx(-1);
  }

  function speakFromIndex(startIndex = 0) {
    setError('');
    if (!supported) {
      setError('Your browser does not support the Web Speech API for speech synthesis. Try Chrome, Edge, or Safari.');
      return;
    }
    if (sentences.length === 0) {
      setError('Please enter or paste some text before clicking Play.');
      return;
    }

    window.speechSynthesis.cancel();
    const myToken = sessionTokenRef.current + 1;
    sessionTokenRef.current = myToken;

    const chosenVoice = voices.find((v) => v.voiceURI === selectedVoiceURI) || null;
    setPlaybackState('playing');

    const speakNext = (index) => {
      if (sessionTokenRef.current !== myToken) return;
      if (index >= sentences.length) {
        setPlaybackState('idle');
        setActiveSentenceIdx(-1);
        return;
      }

      const item = sentences[index];
      setActiveSentenceIdx(index);

      const utterance = new SpeechSynthesisUtterance(item.text);
      utterance.rate = rate;
      utterance.pitch = pitch;
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }

      utterance.onend = () => {
        if (sessionTokenRef.current === myToken) {
          speakNext(index + 1);
        }
      };

      utterance.onerror = (event) => {
        if (sessionTokenRef.current !== myToken) return;
        if (event.error === 'interrupted' || event.error === 'canceled') return;
        setError(`Speech playback error: ${event.error || 'unknown error'}. Try choosing a different voice.`);
        setPlaybackState('idle');
        setActiveSentenceIdx(-1);
      };

      window.speechSynthesis.speak(utterance);
    };

    speakNext(startIndex);

    if (startIndex === 0) {
      onAddHistory?.({
        type: 'tts',
        typeLabel: 'Speech',
        sourceLabel: 'Web Speech API',
        title: sentences[0].text.slice(0, 80),
        previewText: `${wordCount} words · ${chosenVoice?.name || 'Default voice'} · ${rate.toFixed(1)}×`,
        payload: { text },
      });
    }
  }

  function handlePause() {
    if (!supported || playbackState !== 'playing') return;
    window.speechSynthesis.pause();
    setPlaybackState('paused');
  }

  function handleResume() {
    if (!supported || playbackState !== 'paused') return;
    window.speechSynthesis.resume();
    setPlaybackState('playing');
  }

  async function handleCopy() {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not copy automatically. Select the text and press Ctrl/Cmd + C.');
    }
  }

  async function handleGenerateWav() {
    setWavError('');
    setWavResult(null);
    if (!text.trim()) {
      setWavError('Enter some text before generating a downloadable WAV file.');
      return;
    }

    setWavLoading(true);
    try {
      const data = await generateServerWav({ text: text.trim(), voice: serverVoice });
      setWavResult(data);
      onAddHistory?.({
        type: 'tts',
        typeLabel: 'Speech WAV',
        sourceLabel: 'Gemini TTS',
        title: text.trim().slice(0, 80),
        previewText: `Voice: ${data.voice} · Downloadable WAV`,
        payload: { text },
      });
    } catch (err) {
      setWavError(err.message || 'Unable to generate downloadable WAV audio.');
    } finally {
      setWavLoading(false);
    }
  }

  async function handleSummarize(useAi) {
    setSummaryError('');
    if (text.trim().length < 40) {
      setSummaryError('Enter at least 40 characters of text to summarize.');
      return;
    }

    setSummaryLoading(true);
    try {
      const result = await summarizeText({ text: text.trim(), length: summaryMode, useAi });
      setSummaryResult(result);
    } catch (err) {
      setSummaryError(err.message || 'Unable to summarize the text right now.');
    } finally {
      setSummaryLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 border-b border-[var(--line-subtle)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-[var(--ink)] sm:text-[2.25rem]">
            Text to Speech
          </h1>
          <p className="mt-2 text-[0.85rem] text-[var(--ink-muted)]">
            Listen to any script with live sentence highlighting using your browser&apos;s free built-in voices.
          </p>
        </div>
        <p className="font-mono text-[0.7rem] uppercase tracking-[0.08em] text-[var(--ink-subtle)] tabular-nums whitespace-nowrap">
          {wordCount} words · {text.length} chars · ~{formatDuration(estSeconds)}
        </p>
      </div>

      {!supported && (
        <div className="flex items-start gap-3 rounded-[2px] border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-500">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Browser speech synthesis unavailable</p>
            <p className="mt-0.5 text-xs opacity-90">
              Try opening VoiceCanvas AI in Google Chrome, Microsoft Edge, or Safari for free built-in voice playback.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 rounded-[2px] border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-400" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="studio-panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <label htmlFor="tts-input" className="studio-label">
                Script editor
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {SAMPLE_SCRIPTS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      setText(sample.text);
                      setSummaryResult(null);
                    }}
                    className="studio-chip cursor-pointer whitespace-nowrap"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              id="tts-input"
              rows={7}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (playbackState !== 'idle') stopSpeech();
              }}
              placeholder="Type or paste text to read aloud..."
              className="studio-input w-full resize-y px-4 py-3 text-[0.92rem] leading-relaxed"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {playbackState === 'idle' && (
                  <button
                    type="button"
                    onClick={() => speakFromIndex(0)}
                    disabled={!supported || !text.trim()}
                    className="studio-btn-primary inline-flex h-10 cursor-pointer items-center gap-2 px-5 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Play
                  </button>
                )}

                {playbackState === 'playing' && (
                  <button
                    type="button"
                    onClick={handlePause}
                    className="studio-btn-contrast inline-flex h-10 cursor-pointer items-center gap-2 px-5 whitespace-nowrap"
                  >
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </button>
                )}

                {playbackState === 'paused' && (
                  <button
                    type="button"
                    onClick={handleResume}
                    className="studio-btn-primary inline-flex h-10 cursor-pointer items-center gap-2 px-5 whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Resume
                  </button>
                )}

                <button
                  type="button"
                  onClick={stopSpeech}
                  disabled={playbackState === 'idle'}
                  className="studio-btn inline-flex h-10 cursor-pointer items-center gap-2 px-4 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                >
                  <Square className="h-3 w-3" />
                  Stop
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!text.trim()}
                  className="studio-btn inline-flex h-9 cursor-pointer items-center gap-1.5 px-3 text-[0.68rem] disabled:opacity-40 whitespace-nowrap"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile('voicecanvas-script.txt', text)}
                  disabled={!text.trim()}
                  className="studio-btn inline-flex h-9 cursor-pointer items-center gap-1.5 px-3 text-[0.68rem] disabled:opacity-40 whitespace-nowrap"
                >
                  <Download className="h-3 w-3" />
                  Save .txt
                </button>
              </div>
            </div>
          </section>

          <section className="studio-panel p-6">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
              <h2 className="font-display text-sm font-bold uppercase tracking-[-0.01em] text-[var(--ink)]">
                Sentence reader
              </h2>
              <span className="font-mono text-[0.65rem] uppercase tracking-[0.08em] text-[var(--ink-subtle)]">
                {playbackState === 'playing'
                  ? 'Reading aloud'
                  : playbackState === 'paused'
                    ? 'Paused'
                    : 'Click any sentence to start there'}
              </span>
            </div>

            {sentences.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--ink-subtle)]">
                Your script sentences will appear here with live highlighting during playback.
              </p>
            ) : (
              <div className="pt-4 text-[0.94rem] leading-8 text-[var(--ink-muted)]">
                {sentences.map((s, idx) => {
                  const isActive = idx === activeSentenceIdx;
                  return (
                    <span
                      key={s.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => speakFromIndex(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          speakFromIndex(idx);
                        }
                      }}
                      className={`mr-1 inline cursor-pointer rounded-[2px] px-1.5 py-0.5 transition-colors ${
                        isActive
                          ? 'bg-[var(--accent)] font-medium text-black'
                          : 'hover:bg-[var(--ink)]/[0.06] hover:text-[var(--ink)]'
                      }`}
                    >
                      {s.text}
                    </span>
                  );
                })}
              </div>
            )}
          </section>

          <section className="studio-panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[var(--accent-text)]" />
                <h2 className="font-display text-sm font-bold uppercase tracking-[-0.01em] text-[var(--ink)]">
                  Text summarizer
                </h2>
              </div>

              <div className="studio-toggle-group">
                {[
                  { id: 'short', label: 'Short' },
                  { id: 'bullet', label: 'Bullets' },
                  { id: 'detailed', label: 'Detailed' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-active={summaryMode === opt.id}
                    onClick={() => setSummaryMode(opt.id)}
                    className="studio-toggle-btn cursor-pointer px-2.5 py-1 text-[0.64rem] whitespace-nowrap"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSummarize(false)}
                disabled={summaryLoading || text.trim().length < 40}
                className="studio-btn inline-flex h-9 cursor-pointer items-center gap-2 px-3.5 text-[0.68rem] disabled:opacity-45 whitespace-nowrap"
              >
                Local summary (free)
              </button>

              <button
                type="button"
                onClick={() => handleSummarize(true)}
                disabled={summaryLoading || !aiSummarizerAvailable || text.trim().length < 40}
                className="studio-btn-contrast inline-flex h-9 cursor-pointer items-center gap-2 px-3.5 text-[0.68rem] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
              >
                AI summary (optional key)
              </button>

              {summaryLoading && <LoadingSpinner size="sm" label="Summarizing..." />}
            </div>

            {!aiSummarizerAvailable && (
              <p className="mt-2.5 font-mono text-[0.68rem] text-[var(--ink-subtle)]">
                AI summary uses optional <code className="text-[var(--ink)]">GEMINI_API_KEY</code> on the server. Local summary runs offline by ranking key sentences.
              </p>
            )}

            {summaryError && (
              <p className="mt-3 font-mono text-xs text-rose-400">{summaryError}</p>
            )}

            {summaryResult && (
              <div className="mt-4 border-t border-[var(--line)] pt-4">
                <p className="studio-label">{summaryResult.label}</p>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--ink)]">
                  {summaryResult.summary}
                </p>
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="studio-panel space-y-5 p-6">
            <div className="flex items-center gap-2 border-b border-[var(--line)] pb-3">
              <Volume2 className="h-4 w-4 text-[var(--accent-text)]" />
              <h2 className="font-display text-sm font-bold uppercase tracking-[-0.01em] text-[var(--ink)]">
                Voice settings
              </h2>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tts-voice" className="studio-label block">
                Browser voice ({voices.length} available)
              </label>
              <select
                id="tts-voice"
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                disabled={voices.length === 0}
                className="studio-input w-full px-3 py-2.5 font-mono text-[0.78rem]"
              >
                {voices.length === 0 ? (
                  <option value="">No voices detected</option>
                ) : (
                  voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="tts-rate" className="studio-label">
                  Speed
                </label>
                <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ink)]">
                  {rate.toFixed(1)}×
                </span>
              </div>
              <input
                id="tts-rate"
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-full accent-[#ff4d00]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="tts-pitch" className="studio-label">
                  Pitch
                </label>
                <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ink)]">
                  {pitch.toFixed(1)}
                </span>
              </div>
              <input
                id="tts-pitch"
                type="range"
                min="0.7"
                max="1.3"
                step="0.1"
                value={pitch}
                onChange={(e) => setPitch(Number(e.target.value))}
                className="w-full accent-[#ff4d00]"
              />
            </div>
          </section>

          <section className="studio-panel space-y-3 p-6">
            <h2 className="font-display text-sm font-bold uppercase tracking-[-0.01em] text-[var(--ink)]">
              Downloadable audio (.wav)
            </h2>
            <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
              Browser-native speech playback is completely free, but the Web Speech API does not let websites export an audio file.
            </p>

            {serverWavAvailable ? (
              <div className="space-y-3 pt-1">
                <select
                  aria-label="Server TTS voice"
                  value={serverVoice}
                  onChange={(e) => setServerVoice(e.target.value)}
                  className="studio-input w-full px-3 py-2.5 font-mono text-[0.78rem]"
                >
                  {SERVER_VOICES.map((voice) => (
                    <option key={voice} value={voice}>
                      {voice}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleGenerateWav}
                  disabled={wavLoading || !text.trim()}
                  className="studio-btn-primary inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 px-4 disabled:opacity-45"
                >
                  {wavLoading ? <LoadingSpinner size="sm" label="Generating WAV..." /> : 'Generate WAV file'}
                </button>
                {wavError && <p className="font-mono text-xs text-rose-400">{wavError}</p>}
                {wavResult && (
                  <div className="space-y-2 border-t border-[var(--line)] pt-3">
                    <audio controls src={wavResult.dataUrl} className="w-full" />
                    <button
                      type="button"
                      onClick={() => downloadDataUrl('voicecanvas-speech.wav', wavResult.dataUrl)}
                      className="studio-btn-contrast inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 text-[0.68rem]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download WAV
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="border-t border-[var(--line)] pt-3 font-mono text-[0.68rem] leading-relaxed text-[var(--ink-subtle)]">
                Disabled until optional <code className="text-[var(--ink)]">GEMINI_API_KEY</code> is set in <code className="text-[var(--ink)]">.env</code>. Live playback stays free without any key.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
