const FaqDocument = require('../models/Faq');
const { tokenize, normalizeText } = require('../utils/textUtils');
const cheerio = require("cheerio");

class MatcherService {
  constructor() { }

  _jaccardScore(tokensA, tokensB) {
    const setA = new Set(tokensA);
    const setB = new Set(tokensB);
    const intersection = [...setA].filter(x => setB.has(x)).length;
    const union = new Set([...setA, ...setB]).size;
    if (union === 0) return 0;
    return intersection / union;
  }

  async findBestMatches(query, topN = 5) {
    const faqs = await FaqDocument.find({}).lean();
    if (!faqs || faqs.length === 0) return [];

    const userNorm = normalizeText(query);
    const userTokens = tokenize(userNorm);

    return faqs.map(f => {
      const faqNorm = normalizeText(f.question);
      const faqTokens = tokenize(faqNorm);

      let score = this._jaccardScore(userTokens, faqTokens);

      // Boost if contains substring
      if (faqNorm.includes(userNorm) || userNorm.includes(faqNorm)) score += 0.2;

      // Boost if majority tokens matched
      if (userTokens.length > 0) {
        const matched = userTokens.filter(t => faqTokens.includes(t)).length;
        if (matched / userTokens.length >= 0.6) score += 0.15;
      }

      return {
        faqId: f.faqId,
        question: f.question,
        answer: f.answer,
        score: Math.min(score, 1)
      };
    })
      .sort((a, b) => b.score - a.score)
      .slice(0, topN);
  }

  // 👇 For handling user input
  // services/MatcherService.js

  async getSuggestionsFor(userInput) {
    const tokens = tokenize(normalizeText(userInput));

    // Case 1: only one token (one word search)
    if (tokens.length <= 1) {
      return {
        found: false,
        message: "I didn't understand. Please type a proper question.",
        suggestions: []
      };
    }

    // Case 2: Multiple keywords → search DB for matches
    const matches = await this.findBestMatches(userInput, 3);

    if (!matches || matches.length === 0) {
      return {
        found: false,
        message: "No similar questions found. Try rephrasing your query.",
        suggestions: []
      };
    }

    return {
      found: false,
      message: "Did you mean one of these questions?",
      suggestions: matches
    };
  }

  _formatAnswerWithSteps(htmlAnswer) {
    if (!htmlAnswer) return "";

    const $ = cheerio.load(`<div id="wrapper">${htmlAnswer}</div>`); // wrap for safe parsing
    let stepCounter = 1;

    $("#wrapper").children().each((_, el) => {
      let text = $(el).text().trim();
      if (!text) return;
      console.log("------------------------------------------",text);

      // Remove any existing Step X
      text = text.replace(/^\s*Step\s*\d+[:.-]?\s*/i, "").trim();

      // Prepend step number

      if(text) $(el).html(`<strong>Step ${stepCounter++}:</strong> ${text}`);

    });

    return $("#wrapper").html(); // return only inner HTML, not full document
  }

  // 👇 For returning the actual answer when user selects a question
  async getAnswerByFaqId(faqId) {
    const faq = await FaqDocument.findOne({ faqId }).lean();
    if (!faq) return null;

    return {
      question: faq.question,
      answer: this._formatAnswerWithSteps(faq.answer)  // ✅ Add step numbers
    };
  }
}

module.exports = MatcherService;


