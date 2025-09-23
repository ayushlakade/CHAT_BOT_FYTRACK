const MatcherService = require('../services/MatcherService');

class ChatHandler {
  constructor() {
    this.matcherSvcInstance = new MatcherService();
    this.postMessage = this.postMessage.bind(this);
    this.getFaqs = this.getFaqs.bind(this);
    this.getAnswer = this.getAnswer.bind(this);
    this.getAnswerByFaqId = this.getAnswerByFaqId.bind(this);
  }

  // helper: format answers into Step1, Step2...
  formatAnswerWithSteps(answerHtml) {
    if (!answerHtml) return answerHtml;

    const parts = answerHtml.split(/<br\s*\/?>|\n/);

    const formatted = parts
      .filter(line => line.trim() !== "")
      .map((line, idx) => `<div><strong>Step ${idx + 1}:</strong> ${line.trim()}</div>`)
      .join("");

    return formatted;
  }

  // Step 1: user asks a question → return suggestions or exact answer
  async postMessage(req, res) {
    try {
      const { message } = req.body;
      if (!message || typeof message !== "string") {
        return res.status(400).json({ success: false, message: "message is required" });
      }

      const result = await this.matcherSvcInstance.getSuggestionsFor(message);

      // Case 1: Only one keyword or invalid input → return fallback message
      if (message.trim().split(/\s+/).length === 1) {
        return res.json({
          success: true,
          found: false,
          message: "I don’t understand. Please type the proper question.",
        });
      }

      // Case 2: Suggestions exist
      if (result.suggestions && result.suggestions.length > 0) {
        return res.json({
          success: true,
          found: false,
          message: result.message,
          suggestions: result.suggestions.slice(0, 3), // limit to 3
          extraNote:
            "If you don’t find the relevant question in the suggestions, please type your question properly.",
        });
      }

      // Case 3: Nothing found
      return res.json({
        success: true,
        found: false,
        message: result.message || "Sorry, no matching FAQ found.",
      });
    } catch (err) {
      console.error("ChatHandler.postMessage error:", err);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  }

  // Step 2: user selects a question → return answer
  async getAnswer(req, res) {
    try {
      const { faqId } = req.body;
      if (!faqId) {
        return res.status(400).json({ success: false, message: "faqId is required" });
      }

      const answer = await this.matcherSvcInstance.getAnswerByFaqId(faqId);
      if (!answer) {
        return res.status(404).json({ success: false, message: "FAQ not found" });
      }

      return res.json({
        success: true,
        data: {
        question: answer.question,
        answer: this.formatAnswerWithSteps(answer.answer),
        }
      });
    } catch (err) {
      console.error("ChatHandler.getAnswer error:", err);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  }

  async getFaqs(req, res) {
    try {
      const faqs = await this.matcherSvcInstance.getAllFaqs();
      return res.json({ success: true, data: faqs });
    } catch (err) {
      console.error("ChatHandler.getFaqs error:", err);
      return res.status(500).json({ success: false, message: "Failed to fetch FAQs" });
    }
  }

  async getAnswerByFaqId(req, res) {
    try {
      const { faqId } = req.params;
      const faq = await this.matcherSvcInstance.getAnswerByFaqId(faqId);

      if (!faq) {
        return res.json({ success: false, message: "Answer not found." });
      }

      return res.json({
        success: true,
        question: faq.question,
        answer: this.formatAnswerWithSteps(faq.answer),
      });
    } catch (err) {
      console.error("ChatHandler.getAnswerByFaqId error:", err);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
}

module.exports = ChatHandler;
