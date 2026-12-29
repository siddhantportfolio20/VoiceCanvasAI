import { Router } from 'express';
import { synthesizeWavWithGemini, transcribeAudioWithGemini } from '../services/geminiService.js';

const router = Router();

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/webm',
  'audio/ogg',
  'audio/m4a',
  'audio/mp4',
]);

router.post('/tts', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const voice = typeof req.body?.voice === 'string' ? req.body.voice : 'Kore';

  if (!text) {
    return res.status(400).json({ error: 'Please enter some text to synthesize.' });
  }
  if (text.length > 3000) {
    return res.status(400).json({
      error: 'Server audio synthesis supports up to 3,000 characters per clip.',
    });
  }

  try {
    const result = await synthesizeWavWithGemini(text, voice);
    return res.json(result);
  } catch (err) {
    const statusCode = err?.statusCode || 502;
    return res.status(statusCode).json({
      error: formatGeminiError(err, 'Unable to generate downloadable audio right now.'),
      code: err?.code || 'TTS_FAILED',
    });
  }
});

router.post('/transcribe', async (req, res) => {
  const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
  const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
  const mimeType = rawMime.split(';')[0];

  if (!audioBase64) {
    return res.status(400).json({ error: 'No audio data was received.' });
  }
  if (!ALLOWED_AUDIO_MIME_TYPES.has(mimeType)) {
    return res.status(400).json({
      error: 'Unsupported audio format. Please upload MP3, WAV, WebM, OGG, or M4A.',
    });
  }
  if (audioBase64.length > 10 * 1024 * 1024) {
    return res.status(400).json({
      error: 'Audio file is too large. Please keep uploads under 7 MB.',
    });
  }

  try {
    const result = await transcribeAudioWithGemini(audioBase64, mimeType);
    return res.json(result);
  } catch (err) {
    const statusCode = err?.statusCode || 502;
    return res.status(statusCode).json({
      error: formatGeminiError(err, 'Unable to transcribe this audio file right now.'),
      code: err?.code || 'TRANSCRIBE_FAILED',
    });
  }
});

function formatGeminiError(err, fallbackMessage) {
  const msg = String(err?.message || '');
  if (err?.code === 'GEMINI_NOT_CONFIGURED') {
    return msg;
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return 'Rate limit reached on the optional Gemini API key. Wait a moment and try again, or keep using the free browser-native speech tools.';
  }
  if (msg.includes('401') || msg.includes('403') || msg.includes('API_KEY_INVALID')) {
    return 'The configured GEMINI_API_KEY was rejected. Check your server .env file or continue using the free browser-native tools.';
  }
  return msg || fallbackMessage;
}

export default router;
