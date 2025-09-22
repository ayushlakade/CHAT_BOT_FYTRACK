const MatcherService = require('../services/MatcherService');

class ChatHandler {
  constructor() {
    this.matcherSvcInstance = new MatcherService();

    this.postMessage = this.postMessage.bind(this);
    this.getFaqs = this.getFaqs.bind(this); 
  }

  async postMessage(req, res) {
    try {
      const { userId, message } = req.body;
      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        return res.status(400).json({ success: false, message: 'message is required in body' });
      }

      const answerPayload = await this.matcherSvcInstance.answerFor(message);
      return res.json({ success: true, data: answerPayload });
    } catch (err) {
      console.error('ChatHandler.postMessage error:', err);
      return res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  async getFaqs(req, res) {
    try {
      const faqs = await this.matcherSvcInstance.getAllFaqs();
      return res.json({ success: true, data: faqs });
    } catch (err) {
      console.error('ChatHandler.getFaqs error:', err);
      return res.status(500).json({ success: false, message: 'Failed to fetch FAQs' });
    }
  }
}

module.exports = ChatHandler;
