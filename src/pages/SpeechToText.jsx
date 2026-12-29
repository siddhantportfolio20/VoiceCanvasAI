import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Mic,
  MicOff,
  Pause,
  Play,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import {
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  transcribeUploadedAudio,
} from '../services/speechService.js';
import { countWords, downloadTextFile, formatDuration } from '../utils/textHelpers.js';

const LANGUAGES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'en-IN', label: 'English (India)' },
  { code: 'es-ES', label: 'Spanish' },
  { code: 'fr-FR', label: 'French' },
  { code: 'de-DE', label: 'German' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'pt-BR', label: 'Portuguese (Brazil)' },
  { code: 'ja-JP', label: 'Japanese' },
];

export default function SpeechToText({ apiStatus, incomingText, onClearIncomingText, onSendToTts, onAddHistory }) {
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [language, setLanguage] = useState('en-US');
  const [status, setStatus] = useState('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [micPermission, setMicPermission] = useState('unknown');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const recognitionRef = useRef(null);
  const statusRef = useRef('idle');
  const transcriptRef = useRef('');
  const fileInputRef = useRef(null);

  const supported = useMemo(() => isSpeechRecognitionSupported(), []);
  const wordCount = useMemo(() => countWords(transcript), [transcript]);
  const serverFileTranscribeAvailable = Boolean(apiStatus?.speech?.serverFileTranscribeAvailable);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    if (incomingText) {
      setTranscript(incomingText);
      onClearIncomingText?.();
    }
  }, [incomingText]);

  useEffect(() => {
    if (status !== 'recording') {
      return undefined;
    }
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    return () => {
      statusRef.current = 'idle';
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  async function checkMicrophonePermission() {
    setError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicPermission('unavailable');
      setError('Microphone access is not available in this browser or context (HTTPS or localhost is required).');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMicPermission('granted');
      return true;
    } catch (err) {
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setMicPermission('denied');
        setError('Microphone permission was blocked. Allow microphone access in your browser site settings and try again.');
      } else if (err?.name === 'NotFoundError') {
        setMicPermission('unavailable');
        setError('No microphone was found on this device. Connect a microphone and re-check.');
      } else {
        setMicPermission('unavailable');
        setError(`Could not access microphone: ${err?.message || 'unknown error'}.`);
      }
      return false;
    }
  }

  function startRecognitionEngine() {
    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      setError('Your browser does not support live Speech Recognition. Try Chrome or Edge.');
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onresult = (event) => {
      let finalized = '';
      let interim = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalized += `${piece.trim()} `;
        } else {
          interim += piece;
        }
      }

      if (finalized) {
        setTranscript((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${finalized}`);
      }
      setInterimText(interim);
    };

    recognition.onerror = (event) => {
      if (event.error === 'aborted' || event.error === 'no-speech') return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicPermission('denied');
        setError('Microphone access was denied. Enable it in your browser permissions to start dictating.');
        setStatus('idle');
        statusRef.current = 'idle';
      } else if (event.error === 'network') {
        setError('Speech recognition requires an internet connection in this browser. Check your connection and try again.');
      } else {
        setError(`Recognition error: ${event.error}.`);
      }
    };

    recognition.onend = () => {
      setInterimText('');
      if (statusRef.current === 'recording') {
        try {
          recognition.start();
        } catch {
          // ignore
        }
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (err) {
      setError(`Could not start speech recognition: ${err?.message || 'try again'}.`);
    }
  }

  async function handleStart() {
    setError('');
    if (!supported) {
      setError('Live Speech Recognition is unavailable in this browser. Please use Chrome or Edge.');
      return;
    }

    const ok = await checkMicrophonePermission();
    if (!ok) return;

    setElapsedSeconds(0);
    setStatus('recording');
    statusRef.current = 'recording';
    startRecognitionEngine();
  }

  function handlePause() {
    if (status !== 'recording') return;
    setStatus('paused');
    statusRef.current = 'paused';
    setInterimText('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
  }

  function handleResume() {
    if (status !== 'paused') return;
    setStatus('recording');
    statusRef.current = 'recording';
    startRecognitionEngine();
  }

  function handleStop() {
    setStatus('idle');
    statusRef.current = 'idle';
    setInterimText('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    const clean = transcriptRef.current.trim();
    if (clean) {
      onAddHistory?.({
        type: 'stt',
        typeLabel: 'Transcript',
        sourceLabel: 'Web Speech API',
        title: clean.slice(0, 80),
        previewText: `${countWords(clean)} words · ${formatDuration(elapsedSeconds)}`,
        payload: { text: clean },
      });
    }
  }

  async function handleCopy() {
    if (!transcript.trim()) return;
    try {
      await navigator.clipboard.writeText(transcript);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Could not copy automatically. Select the text and press Ctrl/Cmd + C.');
    }
  }

  async function handleFileUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError('');
    if (file.size > 7 * 1024 * 1024) {
      setUploadError('Please choose an audio file smaller than 7 MB.');
      return;
    }

    setUploadLoading(true);
    try {
      const base64 = await readFileAsBase64(file);
      const data = await transcribeUploadedAudio({
        audioBase64: base64,
        mimeType: file.type || 'audio/mp3',
      });
      setTranscript((prev) => `${prev}${prev ? '\n\n' : ''}${data.transcript}`);
      onAddHistory?.({
        type: 'stt',
        typeLabel: 'Transcript',
        sourceLabel: 'Gemini Transcribe',
        title: data.transcript.slice(0, 80),
        previewText: `File: ${file.name}`,
        payload: { text: data.transcript },
      });
    } catch (err) {
      setUploadError(err.message || 'Could not transcribe this audio file.');
    } finally {
      setUploadLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 border-b border-[var(--line-subtle)] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[2rem] font-extrabold leading-none tracking-[-0.04em] text-[var(--ink)] sm:text-[2.25rem]">
            Speech to Text
          </h1>
          <p className="mt-2 text-[0.85rem] text-[var(--ink-muted)]">
            Dictate directly into your browser with live transcription powered by the free Web Speech API.
          </p>
        </div>
        <p className="font-mono text-[0.7rem] uppercase tracking-[0.08em] text-[var(--ink-subtle)] tabular-nums whitespace-nowrap">
          {formatDuration(elapsedSeconds)} · {wordCount} words
        </p>
      </div>

      {!supported && (
        <div className="flex items-start gap-3 rounded-[2px] border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-500">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Live recognition is not supported in this browser</p>
            <p className="mt-0.5 text-xs opacity-90">
              Open VoiceCanvas AI in Google Chrome or Microsoft Edge for free real-time microphone dictation. You can still type or paste notes below.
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
        <section className="studio-panel p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {status === 'idle' && (
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={!supported}
                  className="studio-btn-primary inline-flex h-10 cursor-pointer items-center gap-2 px-5 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <Mic className="h-3.5 w-3.5" />
                  Start Recording
                </button>
              )}

              {status === 'recording' && (
                <button
                  type="button"
                  onClick={handlePause}
                  className="studio-btn-contrast inline-flex h-10 cursor-pointer items-center gap-2 px-5 whitespace-nowrap"
                >
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </button>
              )}

              {status === 'paused' && (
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
                onClick={handleStop}
                disabled={status === 'idle'}
                className="studio-btn inline-flex h-10 cursor-pointer items-center gap-2 px-4 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
              >
                <Square className="h-3 w-3" />
                Stop
              </button>
            </div>

            <span className="inline-flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              {status === 'recording' && (
                <>
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" aria-hidden="true" />
                  Listening live
                </>
              )}
              {status === 'paused' && (
                <>
                  <MicOff className="h-3.5 w-3.5 text-amber-500" />
                  Paused
                </>
              )}
              {status === 'idle' && 'Ready to record'}
            </span>
          </div>

          <label htmlFor="stt-output" className="sr-only">
            Editable transcription
          </label>
          <textarea
            id="stt-output"
            rows={11}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Click Start Recording and speak clearly, or type/edit notes here..."
            className="studio-input w-full resize-y px-4 py-3 text-[0.92rem] leading-relaxed"
          />

          {interimText && (
            <p className="mt-2.5 font-mono text-xs italic text-[var(--accent-text)]">
              Hearing: {interimText}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!transcript.trim()}
                className="studio-btn inline-flex h-9 cursor-pointer items-center gap-1.5 px-3 text-[0.68rem] disabled:opacity-40 whitespace-nowrap"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile('voicecanvas-transcript.txt', transcript)}
                disabled={!transcript.trim()}
                className="studio-btn inline-flex h-9 cursor-pointer items-center gap-1.5 px-3 text-[0.68rem] disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="h-3 w-3" />
                Save .txt
              </button>
              <button
                type="button"
                onClick={() => {
                  setTranscript('');
                  setInterimText('');
                  setElapsedSeconds(0);
                }}
                disabled={!transcript && !interimText}
                className="studio-btn inline-flex h-9 cursor-pointer items-center gap-1.5 px-3 text-[0.68rem] text-rose-500 hover:border-rose-500/60 disabled:opacity-40 whitespace-nowrap"
              >
                <Trash2 className="h-3 w-3" />
                Clear
              </button>
            </div>

            <button
              type="button"
              onClick={() => onSendToTts?.(transcript)}
              disabled={!transcript.trim()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 px-3 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.06em] text-[var(--accent-text)] hover:underline disabled:opacity-40 whitespace-nowrap"
            >
              Read in Text to Speech
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        <div className="space-y-6">
          <section className="studio-panel space-y-4 p-6">
            <h2 className="border-b border-[var(--line)] pb-3 font-display text-sm font-bold uppercase tracking-[-0.01em] text-[var(--ink)]">
              Microphone &amp; language
            </h2>

            <div className="space-y-1.5">
              <label htmlFor="stt-language" className="studio-label block">
                Spoken language
              </label>
              <select
                id="stt-language"
                value={language}
                disabled={status === 'recording'}
                onChange={(e) => setLanguage(e.target.value)}
                className="studio-input w-full px-3 py-2.5 font-mono text-[0.78rem] disabled:opacity-50"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5 border-t border-[var(--line)] pt-4">
              <button
                type="button"
                onClick={checkMicrophonePermission}
                className="studio-btn inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 px-4"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Check microphone access
              </button>

              <p className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                {micPermission === 'granted' && (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    Microphone ready
                  </>
                )}
                {micPermission === 'denied' && (
                  <>
                    <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
                    Blocked — allow it in browser site settings
                  </>
                )}
                {micPermission === 'unavailable' && (
                  <>
                    <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                    No microphone detected
                  </>
                )}
                {micPermission === 'unknown' && 'Click above to verify permission before recording.'}
              </p>
            </div>

            {micPermission === 'denied' && (
              <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-[var(--ink-muted)]">
                <li>Click the lock or site-info icon beside the address bar.</li>
                <li>Set Microphone permission to Allow.</li>
                <li>Reload the page and press Start Recording again.</li>
              </ol>
            )}
          </section>

          <section className="studio-panel space-y-3 p-6">
            <h2 className="font-display text-sm font-bold uppercase tracking-[-0.01em] text-[var(--ink)]">
              Upload audio file
            </h2>
            <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
              Live dictation above is always free. Uploading pre-recorded MP3/WAV files uses optional server-side transcription.
            </p>

            {serverFileTranscribeAvailable ? (
              <div className="space-y-2 pt-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadLoading}
                  className="studio-btn-contrast inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 px-4 disabled:opacity-50"
                >
                  {uploadLoading ? (
                    <LoadingSpinner size="sm" label="Transcribing..." />
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5" />
                      Choose audio file
                    </>
                  )}
                </button>
                {uploadError && <p className="font-mono text-xs text-rose-400">{uploadError}</p>}
              </div>
            ) : (
              <p className="border-t border-[var(--line)] pt-3 font-mono text-[0.68rem] leading-relaxed text-[var(--ink-subtle)]">
                Disabled until optional <code className="text-[var(--ink)]">GEMINI_API_KEY</code> is added to <code className="text-[var(--ink)]">.env</code>. Live microphone transcription remains free with no key.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected audio file.'));
    reader.readAsDataURL(file);
  });
}
