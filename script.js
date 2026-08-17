/**
 * AI Assistant Chatbot - Application Script
 * -------------------------------------------------------------
 * Features:
 * - Separated sendMessageToAI API integration layer
 * - Chat history stored in localStorage
 * - Light / Dark Theme toggle with persistent preference
 * - Interactive typing indicator & response copying/regeneration
 * - Graceful error handling for empty messages & simulated API errors
 */

// ==========================================================================
// 1. CONFIGURATION & STATE
// ==========================================================================

const LOCAL_STORAGE_CHAT_KEY = 'ai_assistant_chat_history';
const LOCAL_STORAGE_THEME_KEY = 'ai_assistant_theme';

// Array of chat messages: { id, sender ('user'|'ai'), text, timestamp }
let chatHistory = [];
let isGenerating = false;

// DOM Elements
const chatMessagesContainer = document.getElementById('chatMessages');
const chatForm = document.getElementById('chatForm');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const clearChatBtn = document.getElementById('clearChatBtn');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const promptPills = document.querySelectorAll('.prompt-pill');

// Initial Welcome Message
const WELCOME_MESSAGE = {
    id: 'welcome_1',
    sender: 'ai',
    text: "👋 Hello! I'm your **AI Assistant**. I'm here to help you learn **Web Development** (HTML, CSS, JavaScript) and understand **AI Concepts**.\n\nTry asking me a question or click one of the suggested prompts below to get started!",
    timestamp: getCurrentTimestamp()
};

// Simulated Knowledge Base / AI Responses for Web Dev & AI topics
const AI_KNOWLEDGE_BASE = [
    {
        keywords: ['js', 'javascript'],
        response: "⚡ **JavaScript (JS)** is the programming language of the Web! It allows you to create dynamically updating content, control multimedia, animate images, and build full-scale web applications.\n\n*Key Concepts for Beginners:*\n• **Variables**: `let name = 'Alice';`\n• **Functions**: `function greet() { return 'Hello!'; }`\n• **DOM Manipulation**: `document.getElementById('id').innerText = 'Hi!';`"
    },
    {
        keywords: ['html', 'markup'],
        response: "🌐 **HTML (HyperText Markup Language)** is the standard markup language for documents designed to be displayed in a web browser.\n\nIt forms the backbone/structure of web pages using elements like `<header>`, `<main>`, `<p>`, `<a>`, and `<div>`."
    },
    {
        keywords: ['project', 'idea'],
        response: "💡 **Great Beginner Web Dev & AI Project Ideas:**\n1. **AI Flashcard Generator**: A tool using HTML/CSS/JS where AI generates quiz cards.\n2. **Personal Portfolio Site**: Build a responsive showcase with a dark mode toggle.\n3. **Weather Dashboard**: Fetch live weather data from a free public API and display styled cards."
    },
    {
        keywords: ['css', 'style', 'flexbox'],
        response: "🎨 **CSS (Cascading Style Sheets)** controls the visual presentation and layout of HTML elements!\n\nPro Tip: Use **CSS Flexbox** or **Grid** for modern, responsive layouts without complex floating math."
    }
];

// ==========================================================================
// 2. AI INTEGRATION LAYER (SEPARATED API MODULE)
// ==========================================================================

/**
 * Sends a user message to the AI API endpoint.
 *
 * 🔒 SECURITY ARCHITECTURE NOTE FOR BEGINNERS:
 * In a real production application, NEVER expose secret API keys (e.g. OpenAI, Anthropic, Gemini)
 * inside frontend JavaScript code! Anyone inspecting the browser page could steal your key.
 *
 * Recommended Backend Setup:
 * Client (Frontend JS) ---> Your Backend Proxy Server (Node.js/Python/PHP) ---> AI Provider API
 * Your backend holds the secret API key in environment variables (.env) securely.
 *
 * @param {string} userMessage - Message sent by user
 * @returns {Promise<string>} - Resolves with the AI text response
 */
async function sendMessageToAI(userMessage) {
    // Simulate API Network Delay (800ms - 1500ms)
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 700));

    // Optional error simulation test (uncomment to test API error handling)
    // if (userMessage.toLowerCase().includes('error')) throw new Error('API server temporarily unavailable.');

    const cleanInput = userMessage.toLowerCase().trim();

    // Find matching topic response in knowledge base
    const match = AI_KNOWLEDGE_BASE.find(item =>
        item.keywords.some(keyword => cleanInput.includes(keyword))
    );

    if (match) {
        return match.response;
    }

    // Default friendly response
    return `🤖 Thank you for asking: "${escapeHTML(userMessage)}".\n\nI am currently operating in demo mode! You can ask me about **JavaScript**, **HTML**, **CSS**, or ask for a **project idea**.\n\nTo connect me to a live AI model like OpenAI or Gemini, see the code comments inside \`sendMessageToAI()\` in \`script.js\`!`;
}

// ==========================================================================
// 3. INITIALIZATION & EVEN LISTENERS
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadChatHistory();
    setupEventListeners();
});

function setupEventListeners() {
    // Send message on Form submit
    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleSendMessage();
    });

    // Send on 'Enter' key press (while Shift+Enter allows newlines)
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    });

    // Auto-resize textarea height
    userInput.addEventListener('input', () => {
        userInput.style.height = 'auto';
        userInput.style.height = `${Math.min(userInput.scrollHeight, 120)}px`;
    });

    // Clear Chat
    clearChatBtn.addEventListener('click', handleClearChat);

    // Theme Toggle
    themeToggleBtn.addEventListener('click', toggleTheme);

    // Prompt Suggestions Pills
    promptPills.forEach(pill => {
        pill.addEventListener('click', () => {
            const promptText = pill.getAttribute('data-prompt');
            if (promptText && !isGenerating) {
                userInput.value = promptText;
                handleSendMessage();
            }
        });
    });
}

// ==========================================================================
// 4. CHAT LOGIC & CONTROLLER
// ==========================================================================

/**
 * Processes user input, appends user bubble, triggers AI loading state,
 * and appends AI response bubble.
 */
async function handleSendMessage() {
    const text = userInput.value.trim();

    // Handle empty message validation gracefully
    if (!text) {
        shakeInput();
        return;
    }

    if (isGenerating) return;

    // Reset textarea
    userInput.value = '';
    userInput.style.height = 'auto';

    // 1. Add User Message
    const userMsgObj = {
        id: generateUniqueId(),
        sender: 'user',
        text: text,
        timestamp: getCurrentTimestamp()
    };
    addMessageToUI(userMsgObj);
    chatHistory.push(userMsgObj);
    saveChatHistory();

    // 2. Set Loading/Generating state and show Typing Indicator
    setGeneratingState(true);
    const typingElement = showTypingIndicator();

    try {
        // 3. Call AI API wrapper
        const aiResponseText = await sendMessageToAI(text);

        // Remove typing indicator
        removeTypingIndicator(typingElement);

        // 4. Add AI Message
        const aiMsgObj = {
            id: generateUniqueId(),
            sender: 'ai',
            text: aiResponseText,
            timestamp: getCurrentTimestamp()
        };
        addMessageToUI(aiMsgObj);
        chatHistory.push(aiMsgObj);
        saveChatHistory();

    } catch (error) {
        removeTypingIndicator(typingElement);
        // Handle API Errors gracefully
        const errorMsgObj = {
            id: generateUniqueId(),
            sender: 'ai',
            text: `⚠️ **Error:** ${error.message || 'Something went wrong while connecting to the AI.'} Please try again.`,
            timestamp: getCurrentTimestamp()
        };
        addMessageToUI(errorMsgObj);
        chatHistory.push(errorMsgObj);
        saveChatHistory();
    } finally {
        setGeneratingState(false);
    }
}

/**
 * Regenerates the response for the last user prompt.
 */
async function handleRegenerateResponse() {
    if (isGenerating) return;

    // Find last user message
    const lastUserMsg = [...chatHistory].reverse().find(m => m.sender === 'user');
    if (!lastUserMsg) return;

    setGeneratingState(true);
    const typingElement = showTypingIndicator();

    try {
        const newAiText = await sendMessageToAI(lastUserMsg.text);
        removeTypingIndicator(typingElement);

        const aiMsgObj = {
            id: generateUniqueId(),
            sender: 'ai',
            text: newAiText,
            timestamp: getCurrentTimestamp()
        };
        addMessageToUI(aiMsgObj);
        chatHistory.push(aiMsgObj);
        saveChatHistory();
    } catch (error) {
        removeTypingIndicator(typingElement);
        alert('Failed to regenerate response: ' + error.message);
    } finally {
        setGeneratingState(false);
    }
}

// ==========================================================================
// 5. UI RENDERING & DOM UTILITIES
// ==========================================================================

/**
 * Renders a single message object into the DOM.
 */
function addMessageToUI(msg) {
    const isUser = msg.sender === 'user';
    const row = document.createElement('div');
    row.className = `message-row ${isUser ? 'user-row' : 'bot-row'}`;
    row.dataset.id = msg.id;

    // Avatar
    const avatar = document.createElement('div');
    avatar.className = `avatar ${isUser ? 'user-avatar' : 'bot-avatar'}`;
    avatar.innerHTML = isUser ? '<i class="fa-solid fa-user"></i>' : '<i class="fa-solid fa-robot"></i>';

    // Content container
    const content = document.createElement('div');
    content.className = 'message-content';

    // Bubble
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = formatMessageText(msg.text);

    // Metadata (Timestamp & Action buttons)
    const meta = document.createElement('div');
    meta.className = 'message-meta';

    const timeSpan = document.createElement('span');
    timeSpan.innerText = msg.timestamp;
    meta.appendChild(timeSpan);

    // Copy & Regenerate buttons for AI messages
    if (!isUser) {
        const copyBtn = document.createElement('button');
        copyBtn.className = 'action-btn';
        copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
        copyBtn.onclick = () => copyToClipboard(msg.text, copyBtn);
        meta.appendChild(copyBtn);

        const regenBtn = document.createElement('button');
        regenBtn.className = 'action-btn';
        regenBtn.innerHTML = '<i class="fa-solid fa-arrows-rotate"></i> Regenerate';
        regenBtn.onclick = handleRegenerateResponse;
        meta.appendChild(regenBtn);
    }

    content.appendChild(bubble);
    content.appendChild(meta);

    row.appendChild(avatar);
    row.appendChild(content);

    chatMessagesContainer.appendChild(row);
    scrollToBottom();
}

/**
 * Displays a typing indicator bubble in the chat messages area.
 */
function showTypingIndicator() {
    const row = document.createElement('div');
    row.className = 'message-row bot-row typing-row';

    const avatar = document.createElement('div');
    avatar.className = 'avatar bot-avatar';
    avatar.innerHTML = '<i class="fa-solid fa-robot"></i>';

    const content = document.createElement('div');
    content.className = 'message-content';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = `
        <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
    `;

    content.appendChild(bubble);
    row.appendChild(avatar);
    row.appendChild(content);

    chatMessagesContainer.appendChild(row);
    scrollToBottom();
    return row;
}

function removeTypingIndicator(element) {
    if (element && element.parentNode) {
        element.parentNode.removeChild(element);
    }
}

/**
 * Sets input / button states during loading
 */
function setGeneratingState(generating) {
    isGenerating = generating;
    sendBtn.disabled = generating;
    userInput.disabled = generating;
    if (generating) {
        sendBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    } else {
        sendBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i>';
        userInput.focus();
    }
}

/**
 * Automatically scrolls chat container to the newest message.
 */
function scrollToBottom() {
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
}

/**
 * Shakes the text input field when the user submits an empty message.
 */
function shakeInput() {
    userInput.parentElement.classList.add('shake');
    setTimeout(() => {
        userInput.parentElement.classList.remove('shake');
    }, 500);
}

/**
 * Basic markdown-style formatting for bold, code blocks, and line breaks.
 */
function formatMessageText(text) {
    if (!text) return '';
    let formatted = escapeHTML(text);

    // Code blocks ```code```
    formatted = formatted.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');

    // Inline code `code`
    formatted = formatted.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Bold **text**
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Italics *text*
    formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Bullet points
    formatted = formatted.replace(/^• (.*$)/gim, '&bull; $1');

    // Line breaks
    formatted = formatted.replace(/\n/g, '<br>');

    return formatted;
}

function escapeHTML(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Copy AI response text to clipboard and provide visual feedback.
 */
function copyToClipboard(text, buttonEl) {
    navigator.clipboard.writeText(text).then(() => {
        const originalHTML = buttonEl.innerHTML;
        buttonEl.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
        buttonEl.style.color = '#10b981';
        setTimeout(() => {
            buttonEl.innerHTML = originalHTML;
            buttonEl.style.color = '';
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy: ', err);
    });
}

// ==========================================================================
// 6. LOCAL STORAGE & THEME MANAGEMENT
// ==========================================================================

function saveChatHistory() {
    try {
        localStorage.setItem(LOCAL_STORAGE_CHAT_KEY, JSON.stringify(chatHistory));
    } catch (e) {
        console.warn('Unable to save chat history to localStorage:', e);
    }
}

function loadChatHistory() {
    try {
        const saved = localStorage.getItem(LOCAL_STORAGE_CHAT_KEY);
        if (saved) {
            chatHistory = JSON.parse(saved);
        }
    } catch (e) {
        console.warn('Error parsing chat history from localStorage:', e);
        chatHistory = [];
    }

    chatMessagesContainer.innerHTML = '';

    // If no history exists, load default Welcome message
    if (chatHistory.length === 0) {
        chatHistory.push(WELCOME_MESSAGE);
        saveChatHistory();
    }

    chatHistory.forEach(msg => addMessageToUI(msg));
}

function handleClearChat() {
    if (confirm('Are you sure you want to clear the chat history?')) {
        chatHistory = [WELCOME_MESSAGE];
        saveChatHistory();
        chatMessagesContainer.innerHTML = '';
        addMessageToUI(WELCOME_MESSAGE);
    }
}

function initTheme() {
    const savedTheme = localStorage.getItem(LOCAL_STORAGE_THEME_KEY) || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem(LOCAL_STORAGE_THEME_KEY, newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    if (theme === 'dark') {
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
        themeToggleBtn.title = 'Switch to Light Mode';
    } else {
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
        themeToggleBtn.title = 'Switch to Dark Mode';
    }
}

function getCurrentTimestamp() {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function generateUniqueId() {
    return 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
}
