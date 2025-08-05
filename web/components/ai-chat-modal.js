/**
 * AI Chat Modal Component
 * 
 * This component creates a floating chat button and modal for the AI assistant
 * To use: 
 * 1. Include this script in your HTML
 * 2. Add a trigger element with class "ai-chat-button" or call openAIChatModal() function
 */

import { processChatMessage, getChatHistory } from '../ai-service.js';
import { getCurrentUser } from '../supabase.js';

// Create a single instance of the chat modal
let chatModalInstance = null;

export class AIChatModal {
    constructor() {
        this.isOpen = false;
        this.isProcessing = false;
        this.userId = null;
        this.chatHistory = [];
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 3;
        
        // Create the modal if it doesn't exist
        this.createModal();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Try to get current user
        this.initializeUser();
    }
    
    async initializeUser() {
        try {
            const { data: user, error } = await getCurrentUser();
            if (user && !error) {
                console.log('AI Chat: User authenticated');
                this.userId = user.id;
                // Load chat history once we have the user
                this.loadChatHistory();
            } else {
                console.log('AI Chat: No authenticated user');
                // Still show welcome message for guests
                this.addWelcomeMessage();
            }
        } catch (error) {
            console.error('Error initializing AI chat user:', error);
            this.addWelcomeMessage();
        }
    }
    
    addWelcomeMessage() {
        const messagesContainer = document.querySelector('.ai-chat-messages');
        if (messagesContainer && messagesContainer.children.length === 0) {
            this.addMessage(
                "Hello! I'm your personal AI assistant for Challenger.AI. I can help you with your challenges, provide motivation, or answer questions about the app. How can I assist you today?",
                false
            );
        }
    }
    
    createModal() {
        // Check if modal already exists
        if (document.querySelector('.ai-chat-modal')) return;
        
        // Create modal HTML
        const modalHTML = `
            <div class="ai-chat-modal">
                <div class="ai-chat-header">
                    <div class="ai-chat-title">
                        <span class="ai-icon">AI</span>
                        <span>CHALLENGER ASSISTANT</span>
                    </div>
                    <button class="ai-chat-close" aria-label="Close chat">×</button>
                </div>
                <div class="ai-chat-body">
                    <div class="ai-chat-messages"></div>
                </div>
                <div class="ai-chat-input-container">
                    <textarea 
                        class="ai-chat-input" 
                        placeholder="Ask me anything about your challenges or for motivation..."
                        rows="1"
                        aria-label="Chat message"
                    ></textarea>
                    <button class="ai-chat-send" aria-label="Send message">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="22" y1="2" x2="11" y2="13"></line>
                            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                        </svg>
                    </button>
                </div>
                <div class="ai-chat-suggestions">
                    <div class="suggestion-label">Try asking about:</div>
                    <div class="suggestion-chips">
                        <button class="suggestion-chip">Today's challenge</button>
                        <button class="suggestion-chip">Motivation tips</button>
                        <button class="suggestion-chip">CHC tokens</button>
                        <button class="suggestion-chip">Streak benefits</button>
                    </div>
                </div>
                <div class="ai-chat-reconnect" style="display: none;">
                    <p>Connection lost. Trying to reconnect...</p>
                    <button class="reconnect-button">Reconnect Now</button>
                </div>
            </div>
        `;
        
        // Append to body
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Add CSS if it doesn't exist
        if (!document.querySelector('#ai-chat-styles')) {
            const styleEl = document.createElement('style');
            styleEl.id = 'ai-chat-styles';
            styleEl.textContent = this.getStyles();
            document.head.appendChild(styleEl);
        }
    }
    
    setupEventListeners() {
        // Open chat when chat button is clicked
        const chatButton = document.querySelector('.ai-chat-button');
        if (chatButton) {
            chatButton.addEventListener('click', () => this.openChat());
        }
        
        // Close chat when close button is clicked
        const closeButton = document.querySelector('.ai-chat-close');
        if (closeButton) {
            closeButton.addEventListener('click', () => this.closeChat());
        }
        
        // Send message when send button is clicked
        const sendButton = document.querySelector('.ai-chat-send');
        if (sendButton) {
            sendButton.addEventListener('click', () => this.sendMessage());
        }
        
        // Send message when Enter key is pressed (without Shift)
        const inputField = document.querySelector('.ai-chat-input');
        if (inputField) {
            inputField.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
                
                // Auto-resize textarea
                setTimeout(() => {
                    inputField.style.height = 'auto';
                    inputField.style.height = Math.min(inputField.scrollHeight, 120) + 'px';
                }, 0);
            });
            
            // Focus input when clicking anywhere in the input container
            const inputContainer = document.querySelector('.ai-chat-input-container');
            if (inputContainer) {
                inputContainer.addEventListener('click', () => {
                    inputField.focus();
                });
            }
        }
        
        // Handle suggestion chips
        const suggestionChips = document.querySelectorAll('.suggestion-chip');
        suggestionChips.forEach(chip => {
            chip.addEventListener('click', () => {
                const inputField = document.querySelector('.ai-chat-input');
                if (inputField) {
                    inputField.value = chip.textContent;
                    inputField.focus();
                    this.sendMessage();
                }
            });
        });
        
        // Reconnect button
        const reconnectButton = document.querySelector('.reconnect-button');
        if (reconnectButton) {
            reconnectButton.addEventListener('click', () => {
                this.reconnect();
            });
        }
        
        // Close the chat when clicking Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen) {
                this.closeChat();
            }
        });
    }
    
    reconnect() {
        const reconnectSection = document.querySelector('.ai-chat-reconnect');
        reconnectSection.style.display = 'none';
        
        // Re-initialize user
        this.initializeUser();
        
        // Reset reconnect attempts
        this.reconnectAttempts = 0;
    }
    
    async loadChatHistory() {
        if (!this.userId) return;
        
        try {
            const chatHistory = await getChatHistory(this.userId, 20);
            this.chatHistory = chatHistory || [];
            
            // Display chat history
            const chatMessages = document.querySelector('.ai-chat-messages');
            if (chatMessages) {
                chatMessages.innerHTML = '';
                
                if (this.chatHistory.length === 0) {
                    // Add welcome message if no history
                    this.addMessage(
                        "Hello! I'm your personal AI assistant for Challenger.AI. I can help you with your challenges, provide motivation, or answer questions about the app. How can I assist you today?",
                        false
                    );
                } else {
                    // Add messages from history
                    this.chatHistory.forEach(msg => {
                        this.addMessage(msg.message, msg.is_user_message);
                    });
                }
                
                // Scroll to bottom
                this.scrollToBottom();
            }
        } catch (error) {
            console.error('Error loading chat history:', error);
            
            // Show reconnect UI if multiple failures
            this.reconnectAttempts++;
            if (this.reconnectAttempts >= this.maxReconnectAttempts) {
                const reconnectSection = document.querySelector('.ai-chat-reconnect');
                if (reconnectSection) {
                    reconnectSection.style.display = 'block';
                }
            }
            
            // Add fallback welcome message
            this.addMessage(
                "Hello! I'm your personal AI assistant for Challenger.AI. How can I help you today?",
                false
            );
        }
    }
    
    async sendMessage() {
        const inputField = document.querySelector('.ai-chat-input');
        const message = inputField.value.trim();
        
        if (!message || this.isProcessing) return;
        
        // Clear input and reset height
        inputField.value = '';
        inputField.style.height = 'auto';
        
        // Add user message to chat
        this.addMessage(message, true);
        
        // Show typing indicator
        this.addTypingIndicator();
        
        // If not logged in, use a simulated response
        if (!this.userId) {
            await this.handleGuestMessage(message);
            return;
        }
        
        // Process message with AI
        this.isProcessing = true;
        try {
            const response = await processChatMessage(this.userId, message, this.chatHistory);
            
            // Remove typing indicator
            this.removeTypingIndicator();
            
            // Add AI response to chat
            this.addMessage(response, false);
            
            // Update chat history (normally this would be done via the service, but we'll update local copy too)
            this.chatHistory.push({ message, is_user_message: true, timestamp: new Date().toISOString() });
            this.chatHistory.push({ message: response, is_user_message: false, timestamp: new Date().toISOString() });
        } catch (error) {
            console.error('Error processing message:', error);
            
            // Remove typing indicator
            this.removeTypingIndicator();
            
            // Increment reconnect attempts
            this.reconnectAttempts++;
            
            // Show reconnect UI if multiple failures
            if (this.reconnectAttempts >= this.maxReconnectAttempts) {
                const reconnectSection = document.querySelector('.ai-chat-reconnect');
                if (reconnectSection) {
                    reconnectSection.style.display = 'block';
                }
                
                // Add error message
                this.addMessage("I'm having trouble connecting to my system. Please try reconnecting.", false);
            } else {
                // Add error message
                this.addMessage("I'm having trouble processing your request. Please try again.", false);
            }
        } finally {
            this.isProcessing = false;
        }
    }
    
    async handleGuestMessage(message) {
        // Simulate thinking time
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Remove typing indicator
        this.removeTypingIndicator();
        
        // Show login prompt for guests
        const lowerMessage = message.toLowerCase();
        let response;
        
        if (lowerMessage.includes('hello') || lowerMessage.includes('hi ')) {
            response = "Hello! I'm your AI assistant. To get personalized help with your challenges, please sign in or create an account. Would you like to know more about Challenger.AI?";
        } else if (lowerMessage.includes('challenge')) {
            response = "Challenger.AI offers daily personalized challenges to help you grow physically, mentally, and personally. Sign in to start receiving challenges tailored just for you!";
        } else if (lowerMessage.includes('token') || lowerMessage.includes('chc')) {
            response = "CHC tokens are our reward system. You earn them by completing challenges and can spend them in the marketplace. Create an account to start earning tokens!";
        } else if (lowerMessage.includes('login') || lowerMessage.includes('sign')) {
            response = "Great! You can <a href='#login' class='chat-link'>login or create an account here</a>. It only takes a minute to get started with your personalized challenge journey.";
        } else {
            response = "To get the full AI assistant experience including personalized advice, challenge recommendations, and progress tracking, please <a href='#login' class='chat-link'>sign in or create an account</a>.";
        }
        
        // Add AI response
        this.addMessage(response, false);
        
        // Add event listeners to any links in the response
        setTimeout(() => {
            const chatLinks = document.querySelectorAll('.chat-link');
            chatLinks.forEach(link => {
                link.addEventListener('click', () => {
                    this.closeChat(); // Close the chat when navigating to login
                });
            });
        }, 100);
    }
    
    addMessage(message, isUser) {
        const messagesContainer = document.querySelector('.ai-chat-messages');
        if (!messagesContainer) return;
        
        const messageElement = document.createElement('div');
        messageElement.className = isUser ? 'user-message' : 'ai-message';
        
        // Format message text (handle links, line breaks)
        const formattedMessage = this.formatMessage(message);
        messageElement.innerHTML = formattedMessage;
        
        messagesContainer.appendChild(messageElement);
        
        // Scroll to bottom
        this.scrollToBottom();
        
        // Add animation class
        setTimeout(() => {
            messageElement.classList.add('animated');
        }, 10);
    }
    
    formatMessage(text) {
        // Convert URLs to links
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        let formattedText = text.replace(urlRegex, url => `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
        
        // Convert line breaks to <br>
        formattedText = formattedText.replace(/\n/g, '<br>');
        
        return formattedText;
    }
    
    addTypingIndicator() {
        const messagesContainer = document.querySelector('.ai-chat-messages');
        if (!messagesContainer) return;
        
        // Remove existing indicator if any
        this.removeTypingIndicator();
        
        const indicator = document.createElement('div');
        indicator.className = 'typing-indicator';
        indicator.innerHTML = '<span></span><span></span><span></span>';
        
        messagesContainer.appendChild(indicator);
        
        // Scroll to bottom
        this.scrollToBottom();
    }
    
    removeTypingIndicator() {
        const indicator = document.querySelector('.typing-indicator');
        if (indicator) {
            indicator.remove();
        }
    }
    
    scrollToBottom() {
        const messagesContainer = document.querySelector('.ai-chat-messages');
        if (messagesContainer) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    }
    
    openChat() {
        if (this.isOpen) return;
        
        const modal = document.querySelector('.ai-chat-modal');
        modal.classList.add('active');
        this.isOpen = true;
        
        // Focus on input when opened
        setTimeout(() => {
            const input = document.querySelector('.ai-chat-input');
            if (input) input.focus();
        }, 300);
    }
    
    closeChat() {
        if (!this.isOpen) return;
        
        const modal = document.querySelector('.ai-chat-modal');
        modal.classList.remove('active');
        this.isOpen = false;
    }
    
    getStyles() {
        return `
            .ai-chat-modal {
                position: fixed;
                bottom: 30px;
                right: 30px;
                width: 380px;
                height: 520px;
                background: rgba(15, 15, 30, 0.95);
                border: 1px solid rgba(0, 255, 255, 0.3);
                border-radius: 12px;
                box-shadow: 0 0 30px rgba(0, 255, 255, 0.2);
                display: flex;
                flex-direction: column;
                z-index: 1000;
                opacity: 0;
                transform: translateY(20px);
                pointer-events: none;
                transition: all 0.3s ease;
                overflow: hidden;
            }
            
            .ai-chat-modal.active {
                opacity: 1;
                transform: translateY(0);
                pointer-events: auto;
            }
            
            .ai-chat-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 15px 20px;
                background: linear-gradient(90deg, rgba(0, 102, 255, 0.3) 0%, rgba(0, 255, 255, 0.3) 100%);
                border-bottom: 1px solid rgba(0, 255, 255, 0.2);
            }
            
            .ai-chat-title {
                display: flex;
                align-items: center;
                font-family: 'Orbitron', sans-serif;
                font-weight: bold;
                color: #fff;
            }
            
            .ai-chat-title .ai-icon {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 28px;
                height: 28px;
                background: linear-gradient(135deg, #00c6ff 0%, #0072ff 100%);
                border-radius: 50%;
                margin-right: 10px;
                font-family: 'Orbitron', sans-serif;
                font-weight: bold;
                font-size: 14px;
            }
            
            .ai-chat-close {
                background: transparent;
                border: none;
                color: #fff;
                font-size: 24px;
                cursor: pointer;
                padding: 0;
                display: flex;
                align-items: center;
                justify-content: center;
                width: 30px;
                height: 30px;
                transition: all 0.2s ease;
            }
            
            .ai-chat-close:hover {
                color: #0ff;
            }
            
            .ai-chat-body {
                flex: 1;
                overflow: hidden;
                position: relative;
            }
            
            .ai-chat-messages {
                height: 100%;
                overflow-y: auto;
                padding: 20px;
                scrollbar-width: thin;
                scrollbar-color: rgba(0, 255, 255, 0.5) rgba(15, 15, 30, 0.2);
            }
            
            .ai-chat-messages::-webkit-scrollbar {
                width: 6px;
            }
            
            .ai-chat-messages::-webkit-scrollbar-track {
                background: rgba(15, 15, 30, 0.2);
            }
            
            .ai-chat-messages::-webkit-scrollbar-thumb {
                background-color: rgba(0, 255, 255, 0.5);
                border-radius: 10px;
            }
            
            .user-message, .ai-message {
                max-width: 80%;
                margin-bottom: 15px;
                padding: 12px 16px;
                border-radius: 15px;
                font-family: 'Chakra Petch', sans-serif;
                line-height: 1.4;
                word-break: break-word;
                opacity: 0;
                transform: translateY(10px);
                transition: opacity 0.3s ease, transform 0.3s ease;
            }
            
            .user-message.animated, .ai-message.animated {
                opacity: 1;
                transform: translateY(0);
            }
            
            .user-message {
                background: rgba(0, 132, 255, 0.2);
                border: 1px solid rgba(0, 132, 255, 0.3);
                color: #fff;
                border-bottom-right-radius: 4px;
                margin-left: auto;
            }
            
            .ai-message {
                background: rgba(0, 255, 175, 0.1);
                border: 1px solid rgba(0, 255, 175, 0.3);
                color: rgba(255, 255, 255, 0.9);
                border-bottom-left-radius: 4px;
            }
            
            .chat-link {
                color: #00c6ff;
                text-decoration: underline;
                cursor: pointer;
            }
            
            .chat-link:hover {
                text-decoration: none;
                color: #0ff;
            }
            
            .typing-indicator {
                display: inline-flex;
                align-items: center;
                background: rgba(0, 255, 175, 0.1);
                border: 1px solid rgba(0, 255, 175, 0.3);
                padding: 12px 16px;
                border-radius: 15px;
                border-bottom-left-radius: 4px;
                margin-bottom: 15px;
            }
            
            .typing-indicator span {
                height: 8px;
                width: 8px;
                float: left;
                margin: 0 1px;
                background-color: rgba(255, 255, 255, 0.7);
                display: block;
                border-radius: 50%;
                opacity: 0.4;
            }
            
            .typing-indicator span:nth-of-type(1) {
                animation: typing 1s infinite 0s;
            }
            
            .typing-indicator span:nth-of-type(2) {
                animation: typing 1s infinite 0.2s;
            }
            
            .typing-indicator span:nth-of-type(3) {
                animation: typing 1s infinite 0.4s;
            }
            
            @keyframes typing {
                0% { transform: translateY(0px); }
                50% { transform: translateY(-5px); }
                100% { transform: translateY(0px); }
            }
            
            .ai-chat-input-container {
                display: flex;
                align-items: center;
                padding: 10px 15px;
                background: rgba(20, 20, 40, 0.8);
                border-top: 1px solid rgba(0, 255, 255, 0.2);
            }
            
            .ai-chat-input {
                flex: 1;
                background: rgba(10, 10, 20, 0.7);
                border: 1px solid rgba(0, 255, 255, 0.3);
                border-radius: 20px;
                padding: 10px 15px;
                color: #fff;
                font-family: 'Chakra Petch', sans-serif;
                max-height: 120px;
                min-height: 42px;
                resize: none;
                transition: all 0.2s ease;
            }
            
            .ai-chat-input:focus {
                outline: none;
                border-color: rgba(0, 255, 255, 0.6);
                box-shadow: 0 0 10px rgba(0, 255, 255, 0.2);
            }
            
            .ai-chat-send {
                background: linear-gradient(135deg, #00c6ff 0%, #0072ff 100%);
                border: none;
                border-radius: 50%;
                width: 40px;
                height: 40px;
                margin-left: 10px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: all 0.2s ease;
            }
            
            .ai-chat-send:hover {
                transform: scale(1.1);
            }
            
            .ai-chat-send svg {
                width: 20px;
                height: 20px;
                color: #fff;
            }
            
            .ai-chat-suggestions {
                padding: 10px 15px;
                background: rgba(20, 20, 40, 0.8);
                border-top: 1px solid rgba(0, 255, 255, 0.2);
            }
            
            .suggestion-label {
                font-size: 12px;
                color: rgba(255, 255, 255, 0.6);
                margin-bottom: 8px;
                font-family: 'Chakra Petch', sans-serif;
            }
            
            .suggestion-chips {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
            }
            
            .suggestion-chip {
                background: rgba(0, 132, 255, 0.1);
                border: 1px solid rgba(0, 132, 255, 0.3);
                border-radius: 16px;
                padding: 6px 12px;
                font-size: 12px;
                color: rgba(255, 255, 255, 0.8);
                cursor: pointer;
                transition: all 0.2s ease;
                font-family: 'Chakra Petch', sans-serif;
            }
            
            .suggestion-chip:hover {
                background: rgba(0, 132, 255, 0.2);
                color: #fff;
            }
            
            .ai-chat-reconnect {
                padding: 15px;
                background: rgba(255, 77, 77, 0.1);
                border-top: 1px solid rgba(255, 77, 77, 0.3);
                text-align: center;
                font-family: 'Chakra Petch', sans-serif;
            }
            
            .ai-chat-reconnect p {
                margin: 0 0 10px 0;
                color: rgba(255, 255, 255, 0.8);
            }
            
            .reconnect-button {
                background: linear-gradient(135deg, #0072ff 0%, #00c6ff 100%);
                border: none;
                border-radius: 20px;
                padding: 8px 16px;
                color: #fff;
                font-family: 'Chakra Petch', sans-serif;
                font-size: 14px;
                cursor: pointer;
                transition: all 0.2s ease;
            }
            
            .reconnect-button:hover {
                transform: scale(1.05);
                box-shadow: 0 0 10px rgba(0, 255, 255, 0.3);
            }
            
            @media (max-width: 600px) {
                .ai-chat-modal {
                    width: calc(100% - 30px);
                    height: 60vh;
                    bottom: 80px;
                    right: 15px;
                }
            }
        `;
    }
}

// Create a global function to open the chat modal
window.openAIChatModal = function() {
    if (!chatModalInstance) {
        chatModalInstance = new AIChatModal();
    }
    
    chatModalInstance.openChat();
};

// Initialize when script is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (!chatModalInstance) {
        chatModalInstance = new AIChatModal();
    }
    
    // Set up event listener for the chat button if it exists
    const chatButton = document.querySelector('.ai-chat-button');
    if (chatButton) {
        chatButton.addEventListener('click', window.openAIChatModal);
    }
}); 