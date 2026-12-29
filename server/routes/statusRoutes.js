import { Router } from 'express';
import { isGeminiConfigured } from '../services/geminiService.js';

const router = Router();

// Returns boolean capability flags only — never exposes secret values.
router.get('/status', (_req, res) => {
  const geminiConfigured = isGeminiConfigured();

  res.json({
    speech: {
      browserTtsAlwaysFree: true,
      browserSttAlwaysFree: true,
      serverWavTtsAvailable: geminiConfigured,
      serverFileTranscribeAvailable: geminiConfigured,
    },
    text: {
      localSummarizerAlwaysFree: true,
      aiSummarizerAvailable: geminiConfigured,
    },
    paidKeyRequired: false,
  });
});

export default router;
