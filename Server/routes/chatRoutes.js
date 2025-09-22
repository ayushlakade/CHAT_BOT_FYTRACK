const express = require('express');
const router = express.Router();
const ChatHandlerClass = require('../controllers/ChatController.js');
const chatHandlerInstance = new ChatHandlerClass();

// POST - chat with bot
router.post('/message', chatHandlerInstance.postMessage);

// GET - fetch all FAQs
router.get('/faqs', chatHandlerInstance.getFaqs);

module.exports = router;
