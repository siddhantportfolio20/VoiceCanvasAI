import { Router } from 'express';
import { summarizeTextWithGemini } from '../services/geminiService.js';

const router = Router();

router.post('/summarize', async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const lengthMode =
    req.body?.length === 'bullet' || req.body?.length === 'detailed' ? req.body.length : 'short';

  if (!text || text.length < 40) {
    return res.status(400).json({ error: 'Please provide at least 40 characters of text to summarize.' });
  }
  if (text.length > 20000) {
    return res.status(400).json({ error: 'Text is too long. Please keep it under 20,000 characters.' });
  }

  try {
    const result = await summarizeTextWithGemini(text, lengthMode);
    return res.json(result);
  } catch (err) {
    const statusCode = err?.statusCode || 502;
    const msg = String(err?.message || '');
    const friendly =
      err?.code === 'GEMINI_NOT_CONFIGURED'
        ? msg
        : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
          ? 'Rate limit reached on the optional Gemini API key. You can still use the free local extractive summary.'
          : msg || 'Unable to generate an AI summary right now.';

    return res.status(statusCode).json({
      error: friendly,
      code: err?.code || 'SUMMARIZE_FAILED',
    });
  }
});

export default router;
