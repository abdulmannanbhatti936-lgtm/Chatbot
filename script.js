/**
 * DeepChat — Frontend Logic
 * Handles: AJAX, Persistent History, Theme Switching, UI Updates
 */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const chatHistory = document.getElementById('chatHistory');
    const messagesContainer = document.getElementById('messagesContainer');
    const chatMessages = document.getElementById('chatMessages');
    const welcomeScreen = document.getElementById('welcomeScreen');
    const userInput = document.getElementById('userInput');
    const sendMessageBtn = document.getElementById('sendMessage');
    const newChatBtn = document.getElementById('newChat');
    const clearChatBtn = document.getElementById('clearChat');
    const themeToggle = document.getElementById('themeToggle');
    const typingIndicator = document.getElementById('typingIndicator');
    const openSidebarBtn = document.getElementById('openSidebar');
    const closeSidebarBtn = document.getElementById('closeSidebar');
    const sidebar = document.getElementById('sidebar');
    const modelSelector = document.querySelector('.model-selector-container');
    const modelSelectTrigger = document.getElementById('modelSelectTrigger');
    const activeModelName = document.getElementById('activeModelName');
    const modelOptions = document.querySelectorAll('.model-option');

    // State
    let currentChat = [];
    let allChats = JSON.parse(localStorage.getItem('deepchat_history')) || [];
    let isLoading = false;
    let selectedModel = localStorage.getItem('deepchat_model') || 'gemini-1.5-flash-latest';

    // --- Initialization ---
    initTheme();
    initModel();
    renderHistory();

    // --- Event Listeners ---

    // Send Message
    sendMessageBtn.addEventListener('click', sendMessage);
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Input Validation
    userInput.addEventListener('input', () => {
        sendMessageBtn.disabled = userInput.value.trim() === '' || isLoading;
        // Auto-resize textarea
        userInput.style.height = 'auto';
        userInput.style.height = Math.min(userInput.scrollHeight, 150) + 'px';
    });

    // Theme Toggle
    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('deepchat_theme', newTheme);
    });

    // Sidebar Mobile
    openSidebarBtn.addEventListener('click', () => sidebar.classList.add('open'));
    closeSidebarBtn.addEventListener('click', () => sidebar.classList.remove('open'));

    // New Chat
    newChatBtn.addEventListener('click', startNewChat);

    // Clear Chat
    clearChatBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear this chat?')) {
            chatMessages.innerHTML = '';
            currentChat = [];
            welcomeScreen.style.display = 'block';
        }
    });

    // Model Selector Toggle
    modelSelectTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        modelSelector.classList.toggle('open');
    });

    // Close dropdown on outside click
    document.addEventListener('click', () => {
        modelSelector.classList.remove('open');
    });

    // Model Selection
    modelOptions.forEach(option => {
        option.addEventListener('click', () => {
            selectedModel = option.dataset.model;
            const modelName = option.dataset.name;
            
            // Update UI
            activeModelName.textContent = modelName;
            modelOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
            
            // Save & Close
            localStorage.setItem('deepchat_model', selectedModel);
            modelSelector.classList.remove('open');
        });
    });

    // Suggestion Chips
    document.querySelectorAll('.suggestion-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            userInput.value = chip.textContent;
            sendMessage();
        });
    });

    // --- Core Functions ---

    async function sendMessage() {
        const text = userInput.value.trim();
        if (text === '' || isLoading) return;

        // UI Updates
        welcomeScreen.style.display = 'none';
        appendMessage('user', text);
        userInput.value = '';
        userInput.style.height = 'auto';
        sendMessageBtn.disabled = true;
        setLoading(true);

        // Update State
        const userMsg = { role: 'user', content: text };
        currentChat.push(userMsg);

        try {
            const response = await fetch('chat.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    messages: currentChat,
                    model: selectedModel
                })
            });

            const data = await response.json();

            if (data.error) {
                appendMessage('ai', '⚠️ Error: ' + data.error);
            } else if (data.choices && data.choices[0].message) {
                const aiMsg = data.choices[0].message;
                appendMessage('ai', aiMsg.content);
                currentChat.push(aiMsg);
                
                // Save to history if it's a new chat session
                saveToPersistentHistory();
            }
        } catch (error) {
            appendMessage('ai', '⚠️ Failed to connect to server. Ensure PHP is running.');
            console.error('Fetch error:', error);
        } finally {
            setLoading(false);
        }
    }

    function appendMessage(role, content) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${role}`;
        
        const avatar = document.createElement('div');
        avatar.className = `avatar ${role === 'ai' ? 'ai-avatar' : ''}`;
        avatar.textContent = role === 'ai' ? '✧' : 'U';

        const bubble = document.createElement('div');
        bubble.className = 'bubble';
        bubble.innerHTML = formatContent(content);

        msgDiv.appendChild(avatar);
        msgDiv.appendChild(bubble);
        chatMessages.appendChild(msgDiv);
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    function formatContent(text) {
        // Simple Markdown-like formatting
        // Code blocks
        text = text.replace(/```(\w+)?\n([\s\S]*?)```/g, (_, lang, code) => 
            `<pre><code>${escapeHtml(code.trim())}</code></pre>`
        );
        // Inline code
        text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
        // Bold
        text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // New lines
        text = text.replace(/\n/g, '<br>');
        
        return text;
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function setLoading(state) {
        isLoading = state;
        typingIndicator.style.display = state ? 'flex' : 'none';
        if (state) messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    function initTheme() {
        const savedTheme = localStorage.getItem('deepchat_theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    function initModel() {
        const option = Array.from(modelOptions).find(opt => opt.dataset.model === selectedModel);
        if (option) {
            activeModelName.textContent = option.dataset.name;
            modelOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
        }
    }

    function startNewChat() {
        chatMessages.innerHTML = '';
        currentChat = [];
        welcomeScreen.style.display = 'block';
        if (window.innerWidth <= 768) sidebar.classList.remove('open');
    }

    function saveToPersistentHistory() {
        if (currentChat.length < 2) return;
        
        // We use the first user message as the title
        const title = currentChat[0].content;
        const chatId = Date.now();
        
        // check if this chat is already saved (simple check by initial message)
        const exists = allChats.some(c => c.title === title);
        if (!exists) {
            allChats.unshift({ id: chatId, title: title, messages: currentChat });
            if (allChats.length > 20) allChats.pop(); // Keep last 20 chats
            localStorage.setItem('deepchat_history', JSON.stringify(allChats));
            renderHistory();
        }
    }

    function renderHistory() {
        chatHistory.innerHTML = '';
        allChats.forEach(chat => {
            const item = document.createElement('div');
            item.className = 'history-item';
            item.textContent = chat.title;
            item.title = chat.title;
            item.onclick = () => loadChat(chat);
            chatHistory.appendChild(item);
        });
    }

    function loadChat(chat) {
        currentChat = [...chat.messages];
        chatMessages.innerHTML = '';
        welcomeScreen.style.display = 'none';
        currentChat.forEach(msg => appendMessage(msg.role, msg.content));
        if (window.innerWidth <= 768) sidebar.classList.remove('open');
    }
});
