const express = require('express');
const router = express.Router();
const ChatHandlerClass = require('../controllers/ChatController.js');
const chatHandlerInstance = new ChatHandlerClass();

router.post('/message', chatHandlerInstance.postMessage);  // suggestions
router.post('/answer', chatHandlerInstance.getAnswer);     // answer for faqId
router.get('/faqs', chatHandlerInstance.getFaqs);
// GET answer by faqId
router.get('/answer/:faqId', chatHandlerInstance.getAnswerByFaqId);


module.exports = router;
