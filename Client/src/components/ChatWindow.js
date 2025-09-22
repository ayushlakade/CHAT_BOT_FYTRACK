// src/components/ChatWindow.js
import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import DOMPurify from 'dompurify';
import './ChatWindow.css';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:3000'; 
// change if your backend runs at different host/port

export default function ChatWindow() {
  const [messages, setMessages] = useState([]); // { from: 'user'|'bot', text, html }
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    // auto-scroll to bottom when messages update
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // helper to add message to chat
  function pushMessage(msg) {
    setMessages(prev => [...prev, msg]);
  }

  async function handleSend(e) {
    e.preventDefault();
    const text = input && input.trim();
    if (!text) return;

    // add user message
    pushMessage({ from: 'user', text });

    setInput('');
    setLoading(true);

    try {
      const payload = {
        userId: 'frontend-user', // optional - pass if backend uses it
        message: text
      };

      const res = await axios.post(`${API_BASE}/api/chat/message`, payload, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (res.data && res.data.success) {
        const data = res.data.data || res.data; // your backend may return inside .data

        if (data.found) {
          // answer contains HTML (from DB); sanitize before rendering
          pushMessage({ from: 'bot', html: data.answer, text: null, question: data.question });
        } else {
          // suggestions or fallback
          if (data.suggestions && Array.isArray(data.suggestions) && data.suggestions.length) {
            pushMessage({
              from: 'bot',
              text: data.message || 'I could not find an exact answer. Did you mean:',
              suggestions: data.suggestions
            });
          } else {
            pushMessage({
              from: 'bot',
              text: data.message || 'Sorry, I could not find an answer.'
            });
          }
        }
      } else {
        pushMessage({ from: 'bot', text: 'Sorry, chatbot returned an error.' });
      }
    } catch (err) {
      console.error('Chat send error', err);
      pushMessage({ from: 'bot', text: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  // when user clicks a suggestion, send that question to backend
  async function handleSuggestionClick(suggestion) {
    const q = suggestion.question;
    setInput('');
    pushMessage({ from: 'user', text: q });
    setLoading(true);

    try {
      const payload = { userId: 'frontend-user', message: q };
      const res = await axios.post(`${API_BASE}/api/chat/message`, payload);
      if (res.data && res.data.success) {
        const data = res.data.data || res.data;
        if (data.found) {
          pushMessage({ from: 'bot', html: data.answer, text: null, question: data.question });
        } else {
          pushMessage({
            from: 'bot',
            text: data.message || 'No answer found.'
          });
        }
      } else {
        pushMessage({ from: 'bot', text: 'Chatbot error on suggestion.' });
      }
    } catch (err) {
      console.error('Suggestion click error', err);
      pushMessage({ from: 'bot', text: 'Network error.' });
    } finally {
      setLoading(false);
    }
  }

  // render message element
  function renderMessage(msg, idx) {
    if (msg.from === 'user') {
      return (
        <div key={idx} className="msg-row user-row">
          <div className="msg-bubble user-bubble">{msg.text}</div>
        </div>
      );
    } else {
      // Bot messages: may be plain text, may be suggestions, may be html
      if (msg.html) {
        // sanitize html
        const clean = DOMPurify.sanitize(msg.html);
        return (
          <div key={idx} className="msg-row bot-row">
            <div className="msg-bubble bot-bubble" dangerouslySetInnerHTML={{ __html: clean }} />
          </div>
        );
      } else if (msg.suggestions) {
        return (
          <div key={idx} className="msg-row bot-row">
            <div className="msg-bubble bot-bubble">
              <div>{msg.text}</div>
              <ul className="suggestions-list">
                {msg.suggestions.map((s, i) => (
                  <li key={i}>
                    <button className="suggestion-btn" onClick={() => handleSuggestionClick(s)}>
                      {s.question}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      } else {
        return (
          <div key={idx} className="msg-row bot-row">
            <div className="msg-bubble bot-bubble">{msg.text}</div>
          </div>
        );
      }
    }
  }

  return (
    <div className="chat-window">
      <div className="chat-messages" ref={scrollRef}>
        {messages.length === 0 && (
          <div className="welcome">
            <p>Hello — ask me about the product. Example: "How to Transfer Membership Plan"</p>
          </div>
        )}
        {messages.map((m, i) => renderMessage(m, i))}
      </div>

      <form className="chat-input-area" onSubmit={handleSend}>
        <input
          type="text"
          placeholder="Type your question..."
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()}>
          {loading ? '...' : 'Send'}
        </button>
      </form>
    </div>
  );
}
