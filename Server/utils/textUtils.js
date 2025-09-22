const STOP_WORDS = new Set([
  'a','an','the','is','are','in','on','at','for','of','to','and','or','how','do','i','my','me','you','your','with','this','that','it','be','by','from','as','will','can'
]);

function normalizeText(input) {
  if (!input || typeof input !== 'string') return '';
  // remove non-alphanum characters (keeps spaces), convert to lower case
  return input
    .replace(/[\u{1F600}-\u{1F6FF}]/gu, ' ') // remove emojis (basic range)
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function tokenize(text) {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  const tokens = normalized.split(' ').filter(Boolean);
  return tokens.filter(t => !STOP_WORDS.has(t));
}

module.exports = {
  normalizeText,
  tokenize
};
