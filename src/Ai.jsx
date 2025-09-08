import React, { useState, useEffect, useRef } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import './ai.css';

const Ai = () => {
  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('chatMessages');
    return saved ? JSON.parse(saved) : [];
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedCodeIndex, setCopiedCodeIndex] = useState(null);
  const [copiedMsgIndex, setCopiedMsgIndex] = useState(null);
  const chatboxRef = useRef(null);
  const [autoScroll, setAutoScroll] = useState(true);

  useEffect(() => {
    localStorage.setItem('chatMessages', JSON.stringify(messages));
  }, [messages]);

  const handleScroll = () => {
    if (!chatboxRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatboxRef.current;
    if (scrollHeight - scrollTop - clientHeight < 50) {
      setAutoScroll(true);
    } else {
      setAutoScroll(false);
    }
  };

  useEffect(() => {
    if (chatboxRef.current) {
      chatboxRef.current.addEventListener('scroll', handleScroll);
    }
    return () => {
      if (chatboxRef.current) {
        chatboxRef.current.removeEventListener('scroll', handleScroll);
      }
    };
  }, []);

  useEffect(() => {
    if (autoScroll && chatboxRef.current) {
      chatboxRef.current.scrollTo({
        top: chatboxRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, autoScroll]);

  const formatTime = (date) => {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d)) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const copyToClipboard = (text, type, index) => {
    navigator.clipboard.writeText(text).then(() => {
      if (type === 'code') {
        setCopiedCodeIndex(index);
        setTimeout(() => setCopiedCodeIndex(null), 1500);
      } else if (type === 'msg') {
        setCopiedMsgIndex(index);
        setTimeout(() => setCopiedMsgIndex(null), 1500);
      }
    });
  };

  const renderMessageContent = (msg, msgIndex) => {
    const { text } = msg;
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const imageRegex = /!\$.*?\$\$(.*?)\$/g;

    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: text.slice(lastIndex, match.index) });
      }
      parts.push({ type: 'code', lang: match[1] || 'text', content: match[2] });
      lastIndex = codeBlockRegex.lastIndex;
    }
    if (lastIndex < text.length) {
      parts.push({ type: 'text', content: text.slice(lastIndex) });
    }

    const finalParts = [];
    parts.forEach((part) => {
      if (part.type === 'text') {
        let lastImgIndex = 0;
        let imgMatch;
        while ((imgMatch = imageRegex.exec(part.content)) !== null) {
          if (imgMatch.index > lastImgIndex) {
            finalParts.push({ type: 'text', content: part.content.slice(lastImgIndex, imgMatch.index) });
          }
          finalParts.push({ type: 'image', src: imgMatch[1] });
          lastImgIndex = imageRegex.lastIndex;
        }
        if (lastImgIndex < part.content.length) {
          finalParts.push({ type: 'text', content: part.content.slice(lastImgIndex) });
        }
      } else {
        finalParts.push(part);
      }
    });

    return (
      <div>
        {finalParts.map((part, i) => {
          if (part.type === 'text') {
            return (
              <span key={i} className="message-text">
                {part.content}
              </span>
            );
          }
          if (part.type === 'code') {
            return (
              <CodeBlock
                key={i}
                language={part.lang}
                code={part.content}
                copied={copiedCodeIndex === `${msgIndex}-${i}`}
                onCopy={() => copyToClipboard(part.content, 'code', `${msgIndex}-${i}`)}
              />
            );
          }
          if (part.type === 'image') {
            return (
              <img
                key={i}
                src={part.src}
                alt="Generated"
                className="message-image"
                loading="lazy"
              />
            );
          }
          return null;
        })}
      </div>
    );
  };

  const CodeBlock = ({ language, code, copied, onCopy }) => {
    return (
      <div className="code-block">
        <button
          onClick={onCopy}
          className="copy-code-btn"
          aria-label="Copy all code"
          title="Copy all code"
          type="button"
        >
          <CopyIcon />
          <span className={`tooltip ${copied ? 'visible' : ''}`}>Copied!</span>
        </button>
        <SyntaxHighlighter language={language} style={oneDark} showLineNumbers wrapLines>
          {code}
        </SyntaxHighlighter>
      </div>
    );
  };

  const CopyMessageButton = ({ text, copied, onCopy }) => (
    <button
      onClick={onCopy}
      className="copy-msg-btn"
      aria-label="Copy message text"
      title="Copy message text"
      type="button"
    >
      <CopyIcon />
      <span className={`tooltip ${copied ? 'visible' : ''}`}>Copied!</span>
    </button>
  );

  const CopyIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
    </svg>
  );

  const showHelp = () => {
    const helpText = `
Welcome to the Advanced Chatbot!

Commands you can use:
/image <prompt> or /generate image <prompt> - Generate an image from prompt
/clear - Clear the chat history
/help - Show this help message

You can also ask me to generate code snippets or normal chat questions.

Press Enter to send, Shift+Enter for newline.
    `.trim();

    setMessages((prev) => [
      ...prev,
      { text: helpText, sender: 'ai', timestamp: new Date() },
    ]);
  };

  const containsCodeBlock = (text) => {
    return /```/.test(text);
  };

  const delay = (ms) => new Promise((res) => setTimeout(res, ms));

  // Stream normal text very fast (1ms per char)
  const streamText = async (fullText) => {
    return new Promise((resolve) => {
      let index = 0;
      setMessages((prev) => [
        ...prev,
        { text: '', sender: 'ai', timestamp: new Date() },
      ]);
      const interval = setInterval(() => {
        index++;
        setMessages((prev) => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1] = {
            ...newMessages[newMessages.length - 1],
            text: fullText.slice(0, index),
            timestamp: new Date(),
          };
          return newMessages;
        });
        if (index >= fullText.length) {
          clearInterval(interval);
          resolve();
        }
      }, 1);
    });
  };

  // Stream code line by line + text char by char
  const streamCodeByLines = async (fullText) => {
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match;
    const segments = [];

    while ((match = codeBlockRegex.exec(fullText)) !== null) {
      if (match.index > lastIndex) {
        segments.push({ type: 'text', content: fullText.slice(lastIndex, match.index) });
      }
      segments.push({ type: 'code', lang: match[1] || 'text', content: match[2] });
      lastIndex = codeBlockRegex.lastIndex;
    }
    if (lastIndex < fullText.length) {
      segments.push({ type: 'text', content: fullText.slice(lastIndex) });
    }

    setMessages((prev) => [
      ...prev,
      { text: '', sender: 'ai', timestamp: new Date() },
    ]);

    let currentText = '';

    for (const segment of segments) {
      if (segment.type === 'text') {
        for (let i = 0; i < segment.content.length; i++) {
          currentText += segment.content[i];
          setMessages((prev) => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1] = {
              ...newMessages[newMessages.length - 1],
              text: currentText,
              timestamp: new Date(),
            };
            return newMessages;
          });
          await delay(1);
        }
      } else if (segment.type === 'code') {
        const codeLines = segment.content.split('\n');
        currentText += `\n\`\`\`${segment.lang}\n`;
        setMessages((prev) => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1] = {
            ...newMessages[newMessages.length - 1],
            text: currentText,
            timestamp: new Date(),
          };
          return newMessages;
        });
        await delay(10);

        for (const line of codeLines) {
          currentText += line + '\n';
          setMessages((prev) => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1] = {
              ...newMessages[newMessages.length - 1],
              text: currentText,
              timestamp: new Date(),
            };
            return newMessages;
          });
          await delay(5);
        }

        currentText += '```\n';
        setMessages((prev) => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1] = {
            ...newMessages[newMessages.length - 1],
            text: currentText,
            timestamp: new Date(),
          };
          return newMessages;
        });
        await delay(10);
      }
    }
  };

  // Clear chat and localStorage
  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem('chatMessages');
  };

  // Prepare messages for AI chat API
  const prepareChatMessages = () => {
    return messages.map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.text,
    }));
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userInput = input.trim();
    const userMessage = { text: userInput, sender: 'user', timestamp: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    if (userInput.toLowerCase() === '/clear') {
      clearChat();
      setLoading(false);
      return;
    }
    if (userInput.toLowerCase() === '/help') {
      showHelp();
      setLoading(false);
      return;
    }

    // Check for creator-related questions (case-insensitive)
    const creatorQuestions = [
      /who created you/i,
      /who is your creator/i,
      /kisne banaya/i,
      /kon create kiya/i,
      /kisne bnaya hai tumko/i,
      /who create you/i,
      /who is created you/i,
      /who is create you/i,
    ];
    if (creatorQuestions.some((regex) => regex.test(userInput))) {
      const creatorAnswer = `
I was thoughtfully created by Ziya Rashid, a talented software developer, who dedicated his skills and expertise to bring me to life. His expertise ensures that I am capable, reliable, and continuously improving to serve users better.
      `.trim();
      await streamText(creatorAnswer);
      setLoading(false);
      return;
    }

    try {
      if (
        userInput.toLowerCase().startsWith('/image ') ||
        userInput.toLowerCase().startsWith('/generate image ')
      ) {
        const prompt = userInput.replace(/\/(image|generate image)\s+/i, '').trim();
        if (!prompt) {
          await streamText('Please provide a prompt for image generation.');
          setLoading(false);
          return;
        }
        const response = await window.puter.ai.generateImage(prompt, { model: 'dall-e-3' });
        if (response.images && response.images.length > 0) {
          const aiMessageText = `!$${response.images[0]}$`;
          setMessages((prev) => [
            ...prev,
            { text: aiMessageText, sender: 'ai', timestamp: new Date() },
          ]);
        } else {
          await streamText('Sorry, no images were returned.');
        }
      } else {
        // Send full chat history + current user input to AI
        const chatHistory = prepareChatMessages();
        chatHistory.push({ role: 'user', content: userInput });

        const response = await window.puter.ai.chat(chatHistory, { model: 'gpt-4.1-nano' });
        const aiText = response.message.content;

        if (containsCodeBlock(aiText)) {
          await streamCodeByLines(aiText);
        } else {
          await streamText(aiText);
        }
      }
    } catch (error) {
      console.error('Error fetching AI response:', error);
      await streamText("Sorry, I couldn't process your request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!loading) handleSend();
    }
  };

  return (
    <div className="chatbot-container">
      <div className="chatbot" role="main" aria-label="Chatbot interface">
        <header className="chatbot-header">
          <img src="logo.png" alt="ZiyAI Logo" className="chatbot-logo" />
          <h4 className="chatbot-title">ZiyAI</h4>
        </header>

        <section
          className="chatbox"
          ref={chatboxRef}
          aria-live="polite"
          tabIndex={0}
          onScroll={handleScroll}
          style={{ overflowY: 'auto', maxHeight: '70vh' }}
        >
          {messages.length === 0 && (
            <p className="empty-message">
              Welcome! I'm <code>ZiyAI!</code> Ready to help – what can I do for you?
            </p>
          )}

          {messages.map((msg, idx) => (
            <article
              key={idx}
              className={`message ${msg.sender}`}
              aria-label={`${msg.sender === 'user' ? 'User  ' : 'AI'} message`}
            >
              {renderMessageContent(msg, idx)}
              <time dateTime={msg.timestamp ? new Date(msg.timestamp).toISOString() : undefined}>
                {msg.timestamp ? formatTime(new Date(msg.timestamp)) : ''}
              </time>
              {msg.sender === 'ai' && (
                <CopyMessageButton
                  text={msg.text}
                  copied={copiedMsgIndex === idx}
                  onCopy={() => copyToClipboard(msg.text, 'msg', idx)}
                />
              )}
            </article>
          ))}

          {loading && (
            <div aria-live="assertive" className="typing-indicator">
              AI is typing<TypingDots />
            </div>
          )}
        </section>

        <footer>
          <textarea
            aria-label="Chat input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Anything..."
            rows={3}
            disabled={loading}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            aria-disabled={loading || !input.trim()}
            className="send-btn"
            title="Send message"
          >
            <SendIcon />
          </button>
          <button
            onClick={clearChat}
            disabled={loading || messages.length === 0}
            aria-disabled={loading || messages.length === 0}
            className="clear-btn"
            title="Clear chat"
          >
            Clear Chat
          </button>
        </footer>
      </div>
    </div>
  );
};

const TypingDots = () => {
  const [dotCount, setDotCount] = React.useState(0);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setDotCount((count) => (count + 1) % 4);
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return <span aria-hidden="true">{'.'.repeat(dotCount)}</span>;
};

const SendIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    viewBox="0 0 24 24"
    width="24"
    height="24"
    aria-hidden="true"
    focusable="false"
  >
    <line x1="22" y1="2" x2="11" y2="13"></line>
    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
  </svg>
);

export default Ai;
