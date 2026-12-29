// Client-side speech helpers.
// Browser-native Web Speech API powers free Text to Speech and Speech to Text immediately.
// Optional backend endpoints are used only when GEMINI_API_KEY is configured on the server.

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') {
    return null;
  }
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported() {
  return Boolean(getSpeechRecognitionConstructor());
}

export function getBrowserVoices() {
  if (!isSpeechSynthesisSupported()) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices() || [];
  return voices
    .slice()
    .sort((a, b) => {
      if (a.lang.startsWith('en') && !b.lang.startsWith('en')) return -1;
      if (!a.lang.startsWith('en') && b.lang.startsWith('en')) return 1;
      return a.name.localeCompare(b.name);
    });
}

export async function generateServerWav({ text, voice }) {
  const response = await fetch('/api/speech/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voice }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || 'Could not generate downloadable audio.');
    err.code = data.code;
    throw err;
  }
  return data;
}

export async function transcribeUploadedAudio({ audioBase64, mimeType }) {
  const response = await fetch('/api/speech/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || 'Could not transcribe the uploaded audio file.');
    err.code = data.code;
    throw err;
  }
  return data;
}
