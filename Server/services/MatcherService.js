const FaqDocument = require('../models/Faq');
const { tokenize, normalizeText } = require('../utils/textUtils');

class MatcherService {
  constructor() {
    // nothing to init yet
  }

  // existing matching methods...

  async getAllFaqs() {
    try {
      const faqs = await FaqDocument.find({}).lean();
      return faqs;
    } catch (err) {
      console.error('Error fetching FAQs:', err);
      throw new Error('Database query failed');
    }
  }
  
  // Compute Jaccard similarity between two token arrays
  _jaccardScore(tokensA, tokensB) {
    const setA = new Set(tokensA);
    const setB = new Set(tokensB);
    const intersection = [...setA].filter(x => setB.has(x)).length;
    const union = new Set([...setA, ...setB]).size;
    if (union === 0) return 0;
    return intersection / union;
  }

  // fetch FAQs and return best match (score and suggestions)
  async findBestMatchFor(query, topN = 3) {
    const rawFaqs = await FaqDocument.find({}).lean();
    if (!rawFaqs || rawFaqs.length === 0) {
      return {
        matched: null,
        score: 0,
        suggestions: [],
        message: 'No FAQs available in the database.'
      };
    }

    const userNorm = normalizeText(query);
    const userTokens = tokenize(userNorm);

    const scored = rawFaqs.map(f => {
      const faqNorm = normalizeText(f.question);
      const faqTokens = tokenize(faqNorm);

      // base score: jaccard
      let base = this._jaccardScore(userTokens, faqTokens);

      // boost: if faq question string contains user's phrase or vice versa
      const exactPhraseMatch = faqNorm.includes(userNorm) || userNorm.includes(faqNorm);
      if (exactPhraseMatch) base += 0.2;

      // boost for keyword subset: if most user tokens are in faq tokens
      if (userTokens.length > 0) {
        const matchedCount = userTokens.filter(t => faqTokens.includes(t)).length;
        if (matchedCount / userTokens.length >= 0.6) base += 0.15; // 60% tokens matched
      }

      // clamp to max 1
      const finalScore = Math.min(base, 1);

      return {
        faqId: f.faqId,
        question: f.question,
        answer: f.answer,
        category: f.category,
        subCategory: f.subCategory,
        score: finalScore
      };
    });

    // sort descending by score
    scored.sort((a, b) => b.score - a.score);

    const best = scored[0];
    // suggestions: topN question texts
    const suggestions = scored.slice(0, topN).map(s => ({
      faqId: s.faqId,
      question: s.question,
      score: s.score
    }));

    return {
      matched: best,
      suggestions
    };
  }

  // public helper to return answer or suggestions
  async answerFor(userQuestion) {
    const result = await this.findBestMatchFor(userQuestion, 5);
    const best = result.matched;

    // threshold to consider "good match"
    const GOOD_MATCH_THRESHOLD = 0.25; // tweakable

    if (!best) {
      return {
        found: false,
        message: 'No FAQs found in the database.',
        suggestions: []
      };
    }

    if (best.score >= GOOD_MATCH_THRESHOLD) {
      return {
        found: true,
        faqId: best.faqId,
        question: best.question,
        answer: best.answer,
        score: best.score
      };
    }

    // ✅ NEW: If user typed only one word → return suggestions, not answer
    const userTokens = userQuestion.trim().split(/\s+/);
    if (userTokens.length === 1) {
      return {
        found: false,
        message: 'Your query is too short. Did you mean:',
        suggestions: result.suggestions.slice(0, 3)
      };
    }

    // no good match: return top 3 suggestions
    return {
      found: false,
      message: 'No exact answer found. Did you mean one of these?',
      suggestions: result.suggestions.slice(0, 3)
    };
  }
}

module.exports = MatcherService;
