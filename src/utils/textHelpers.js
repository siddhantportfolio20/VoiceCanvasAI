// Small, beginner-friendly text and formatting helpers.

export function splitIntoSentences(text) {
  const clean = String(text || '');
  if (!clean.trim()) {
    return [];
  }

  const results = [];
  const regex = /[^.!?\n]+(?:[.!?]+|$)/g;
  let match;

  while ((match = regex.exec(clean)) !== null) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (!trimmed) {
      continue;
    }
    const leadingSpaces = raw.indexOf(trimmed);
    const start = match.index + leadingSpaces;
    const end = start + trimmed.length;
    results.push({
      id: results.length,
      text: trimmed,
      start,
      end,
    });
  }

  return results;
}

export function countWords(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

export function estimateReadingSeconds(text, rate = 1) {
  const words = countWords(text);
  if (!words) {
    return 0;
  }
  const wordsPerMinute = 155 * Math.max(0.5, Number(rate) || 1);
  return Math.max(1, Math.round((words / wordsPerMinute) * 60));
}

export function formatDuration(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatTimestamp(isoOrMs) {
  const date = new Date(isoOrMs);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'are', 'was', 'were', 'from',
  'have', 'has', 'had', 'not', 'but', 'you', 'your', 'they', 'their', 'them',
  'what', 'when', 'where', 'which', 'who', 'will', 'would', 'could', 'should',
  'into', 'about', 'there', 'been', 'being', 'more', 'some', 'such', 'only',
  'also', 'very', 'just', 'than', 'then', 'over', 'most', 'can', 'our', 'all',
  'one', 'two', 'out', 'its', 'may', 'new', 'use', 'used', 'using', 'like',
]);

// Transparent, local extractive summarizer (runs 100% offline in the browser).
// Scores sentences by important word frequency and returns the top sentences in reading order.
export function createLocalExtractiveSummary(text, lengthMode = 'short') {
  const sentences = splitIntoSentences(text);
  if (sentences.length === 0) {
    return '';
  }

  const maxSentences = lengthMode === 'detailed' ? 5 : lengthMode === 'bullet' ? 4 : 2;
  if (sentences.length <= maxSentences) {
    return lengthMode === 'bullet'
      ? sentences.map((s) => `- ${s.text}`).join('\n')
      : sentences.map((s) => s.text).join(' ');
  }

  const wordFreq = new Map();
  for (const s of sentences) {
    const words = s.text.toLowerCase().match(/[a-z0-9']+/g) || [];
    for (const w of words) {
      if (w.length > 2 && !STOP_WORDS.has(w)) {
        wordFreq.set(w, (wordFreq.get(w) || 0) + 1);
      }
    }
  }

  const scored = sentences.map((s, idx) => {
    const words = s.text.toLowerCase().match(/[a-z0-9']+/g) || [];
    let score = 0;
    let counted = 0;
    for (const w of words) {
      if (w.length > 2 && !STOP_WORDS.has(w)) {
        score += wordFreq.get(w) || 0;
        counted += 1;
      }
    }
    const normalized = counted > 0 ? score / Math.sqrt(counted) : 0;
    // Slight preference for opening sentence for context
    const positionBonus = idx === 0 ? 1.15 : 1;
    return { ...s, score: normalized * positionBonus };
  });

  const selected = scored
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.id - b.id);

  if (lengthMode === 'bullet') {
    return selected.map((s) => `- ${s.text}`).join('\n');
  }
  return selected.map((s) => s.text).join(' ');
}

export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadDataUrl(filename, dataUrl) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
