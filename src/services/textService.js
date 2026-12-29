import { createLocalExtractiveSummary } from '../utils/textHelpers.js';

// Summarizes text via optional server-side Gemini (gemini-helium),
// or uses a transparent local extractive summary when no API key is configured.
export async function summarizeText({ text, length = 'short', useAi = false }) {
  if (!useAi) {
    return {
      summary: createLocalExtractiveSummary(text, length),
      model: 'local-extractive',
      isAiGenerated: false,
      label: 'Local extractive summary (No AI API)',
    };
  }

  const response = await fetch('/api/text/summarize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, length }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || 'Could not generate an AI summary.');
    err.code = data.code;
    throw err;
  }

  return {
    ...data,
    label: 'AI summary (gemini-helium)',
  };
}
