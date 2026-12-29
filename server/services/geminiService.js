// Optional server-side Gemini helper for free-tier enhancements ONLY:
// - Text summarization (gemini-helium)
// - Downloadable WAV TTS (gemini-3.8-flash-lite-tts on v1beta)
// - Uploaded audio transcription (gemini-3.5-transcribe on v1beta)
//
// Core VoiceCanvas AI features work WITHOUT GEMINI_API_KEY using browser APIs and SVG templates.

import { GoogleGenAI } from '@google/genai';

let cachedTextClient = null;
let cachedAudioClient = null;
let cachedKey = '';

function getConfiguredApiKey() {
  return (process.env.GEMINI_API_KEY || '').trim();
}

export function isGeminiConfigured() {
  return Boolean(getConfiguredApiKey());
}

function getTextClient() {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    return null;
  }
  if (!cachedTextClient || cachedKey !== apiKey) {
    cachedKey = apiKey;
    cachedTextClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
    cachedAudioClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
  }
  return cachedTextClient;
}

function getAudioClient() {
  getTextClient();
  return cachedAudioClient;
}

const ALLOWED_TTS_VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];

export async function summarizeTextWithGemini(text, lengthMode = 'short') {
  const ai = getTextClient();
  if (!ai) {
    const err = new Error('Optional GEMINI_API_KEY is not configured on the server.');
    err.statusCode = 503;
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  const targetGuidance =
    lengthMode === 'bullet'
      ? 'Return 3 to 5 clear, concise bullet points starting with "- ".'
      : lengthMode === 'detailed'
        ? 'Write a clear summary paragraph of 4 to 5 sentences preserving key facts.'
        : 'Write a concise summary of 2 to 3 sentences capturing the main point.';

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: text,
    system_instruction: `You are a clear, accurate editor. Summarize the provided text without inventing facts. ${targetGuidance}`,
    store: false,
  });

  const summary = interaction.output_text?.trim();
  if (!summary) {
    throw new Error('The AI service did not return a summary.');
  }
  return { summary, model: 'gemini-helium', isAiGenerated: true };
}

export async function synthesizeWavWithGemini(text, voice = 'Kore') {
  const audioAi = getAudioClient();
  if (!audioAi) {
    const err = new Error('Optional GEMINI_API_KEY is not configured on the server.');
    err.statusCode = 503;
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  const safeVoice = ALLOWED_TTS_VOICES.includes(voice) ? voice : 'Kore';

  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text,
        annotations: [
          {
            type: 'speech_metadata',
            style: 'Clear, natural, well-paced narrator',
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: 'en-US',
          voice: safeVoice,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('The TTS service did not return audio data.');
  }

  const normalized = normalizeAudioToWav(audio.data, audio.mime_type);

  return {
    dataUrl: `data:audio/wav;base64,${normalized}`,
    mimeType: 'audio/wav',
    voice: safeVoice,
    model: 'gemini-3.8-flash-lite-tts',
    isAiGenerated: true,
  };
}

function normalizeAudioToWav(base64Data, mimeType = '') {
  const normalizedMime = String(mimeType).toLowerCase();
  const pcmDetected =
    normalizedMime.includes('l16') ||
    normalizedMime.includes('pcm') ||
    normalizedMime.includes('raw') ||
    normalizedMime.includes('audio/x-pcm');

  if (!pcmDetected) {
    return base64Data;
  }

  const sampleRateMatch = normalizedMime.match(/(?:rate|sample_rate)[=:]?(\d+)/);
  const sampleRate = sampleRateMatch ? Number(sampleRateMatch[1]) : 24000;
  const pcmBytes = Buffer.from(base64Data, 'base64');
  const wavHeader = Buffer.alloc(44);

  wavHeader.write('RIFF', 0, 'ascii');
  wavHeader.writeUInt32LE(36 + pcmBytes.length, 4);
  wavHeader.write('WAVE', 8, 'ascii');
  wavHeader.write('fmt ', 12, 'ascii');
  wavHeader.writeUInt32LE(16, 16);
  wavHeader.writeUInt16LE(1, 20);
  wavHeader.writeUInt16LE(1, 22);
  wavHeader.writeUInt32LE(sampleRate, 24);
  wavHeader.writeUInt32LE(sampleRate * 2, 28);
  wavHeader.writeUInt16LE(2, 32);
  wavHeader.writeUInt16LE(16, 34);
  wavHeader.write('data', 36, 'ascii');
  wavHeader.writeUInt32LE(pcmBytes.length, 40);

  return Buffer.concat([wavHeader, pcmBytes]).toString('base64');
}

export async function transcribeAudioWithGemini(base64Data, mimeType) {
  const audioAi = getAudioClient();
  if (!audioAi) {
    const err = new Error('Optional GEMINI_API_KEY is not configured on the server.');
    err.statusCode = 503;
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.5-transcribe',
    input: [
      {
        type: 'audio',
        data: base64Data,
        mime_type: mimeType,
      },
      {
        type: 'text',
        text: 'Transcribe this audio accurately with proper punctuation.',
      },
    ],
    store: false,
  });

  const transcript = interaction.output_text?.trim();
  if (!transcript) {
    throw new Error('No speech was detected or transcription returned empty text.');
  }

  return {
    transcript,
    model: 'gemini-3.5-transcribe',
    isAiGenerated: true,
  };
}
