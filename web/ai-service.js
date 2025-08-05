// AI Service for Challenger.AI
// Handles interaction with Deepseek AI for personalized challenges and AI chat

import { supabase } from './supabase.js';

// Constants
const AI_MODELS = {
  PERSONALIZATION: 'deepseek-r1-chat',
  CHAT: 'deepseek-r1-chat',
};

/**
 * Fetch AI personalized challenge for a user
 * @param {string} userId - The user's ID
 * @param {Object} userPreferences - User preferences for challenges
 * @returns {Promise<Object>} - The personalized challenge data
 */
export async function getPersonalizedChallenge(userId, userPreferences = null) {
  try {
    // If userPreferences is not provided, fetch from DB
    if (!userPreferences) {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
        
      if (error) throw error;
      
      userPreferences = {
        preferredTypes: profile.preferred_challenge_types || ['PHYSICAL', 'MENTAL', 'GROWTH'],
        maxDifficulty: profile.max_difficulty || 5,
        interests: profile.interests || [],
        completedChallenges: []
      };
      
      // Get recently completed challenges
      const { data: recentChallenges, error: challengeError } = await supabase
        .from('user_challenges')
        .select(`
          *,
          challenge:challenges(*)
        `)
        .eq('user_id', userId)
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(10);
        
      if (!challengeError && recentChallenges) {
        userPreferences.completedChallenges = recentChallenges.map(c => ({
          title: c.challenge.title,
          type: c.challenge.type,
          difficulty: c.challenge.difficulty
        }));
      }
    }
    
    // For demo purposes, we'll use a simulated AI response if no API key
    if (!getAIApiKey()) {
      return simulateAIPersonalization(userPreferences);
    }
    
    // Prepare data for the AI model
    const prompt = buildPersonalizationPrompt(userPreferences);
    
    // Call the AI model
    const response = await callAIModel(AI_MODELS.PERSONALIZATION, prompt);
    
    // Parse the AI response into a challenge
    return parseAIChallenge(response, userPreferences);
  } catch (error) {
    console.error('Error getting personalized challenge:', error);
    // Fallback to a random challenge from the database
    return getFallbackChallenge(userPreferences);
  }
}

/**
 * Process a chat message through the AI
 * @param {string} userId - The user's ID
 * @param {string} message - The user's message
 * @param {Array} chatHistory - Previous chat messages
 * @returns {Promise<string>} - The AI response
 */
export async function processChatMessage(userId, message, chatHistory = []) {
  try {
    // Save user message to chat history
    await saveChatMessage(userId, message, true);
    
    // For demo purposes, use simulated response if no API key
    if (!getAIApiKey()) {
      const response = simulateAIChatResponse(message, chatHistory);
      await saveChatMessage(userId, response, false);
      return response;
    }
    
    // Prepare prompt with chat history context
    const prompt = buildChatPrompt(userId, message, chatHistory);
    
    // Call the AI model
    const response = await callAIModel(AI_MODELS.CHAT, prompt);
    
    // Save AI response to chat history
    await saveChatMessage(userId, response, false);
    
    return response;
  } catch (error) {
    console.error('Error processing chat message:', error);
    const fallbackResponse = "I apologize, but I'm having trouble connecting to my system. Please try again later.";
    await saveChatMessage(userId, fallbackResponse, false);
    return fallbackResponse;
  }
}

/**
 * Save a chat message to the database
 * @param {string} userId - The user's ID
 * @param {string} message - The message content
 * @param {boolean} isUserMessage - Whether the message is from the user (true) or AI (false)
 */
async function saveChatMessage(userId, message, isUserMessage) {
  try {
    await supabase
      .from('chat_history')
      .insert({
        user_id: userId,
        message: message,
        is_user_message: isUserMessage,
        timestamp: new Date().toISOString()
      });
  } catch (error) {
    console.error('Error saving chat message:', error);
  }
}

/**
 * Get the user's chat history
 * @param {string} userId - The user's ID
 * @param {number} limit - Maximum number of messages to return
 * @returns {Promise<Array>} - Array of chat messages
 */
export async function getChatHistory(userId, limit = 20) {
  try {
    const { data, error } = await supabase
      .from('chat_history')
      .select('*')
      .eq('user_id', userId)
      .order('timestamp', { ascending: false })
      .limit(limit);
      
    if (error) throw error;
    
    return data ? data.reverse() : [];
  } catch (error) {
    console.error('Error fetching chat history:', error);
    return [];
  }
}

// Helper functions

/**
 * Call the AI model with a prompt
 * @param {string} model - The AI model to use
 * @param {string} prompt - The prompt to send to the AI
 * @returns {Promise<string>} - The AI response
 */
async function callAIModel(model, prompt) {
  const apiKey = getAIApiKey();
  const apiUrl = getAIApiUrl();
  
  if (!apiKey || !apiUrl) {
    throw new Error('AI API key or URL not configured');
  }
  
  const response = await fetch(`${apiUrl}/${model}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      prompt: prompt,
      max_tokens: 500,
      temperature: 0.7
    })
  });
  
  if (!response.ok) {
    throw new Error(`AI API call failed: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.text || data.response || '';
}

/**
 * Get AI API key from environment variables
 * @returns {string|null} - The API key or null if not found
 */
function getAIApiKey() {
  // In a real app, this would use environment variables or a secure store
  return window.ENV?.AI_API_KEY || null;
}

/**
 * Get AI API URL from environment variables
 * @returns {string} - The API URL
 */
function getAIApiUrl() {
  // In a real app, this would use environment variables
  return window.ENV?.AI_API_URL || 'https://api.deepseek.com';
}

/**
 * Build a prompt for challenge personalization
 * @param {Object} userPreferences - User preferences
 * @returns {string} - The prompt for the AI
 */
function buildPersonalizationPrompt(userPreferences) {
  const { preferredTypes, maxDifficulty, interests, completedChallenges } = userPreferences;
  
  let recentChallengesText = '';
  if (completedChallenges && completedChallenges.length > 0) {
    recentChallengesText = 'Recently completed challenges:\n';
    completedChallenges.forEach(challenge => {
      recentChallengesText += `- ${challenge.title} (Type: ${challenge.type}, Difficulty: ${challenge.difficulty})\n`;
    });
  }
  
  return `
You are an AI assistant for Challenger.AI, a personal growth app. Create a personalized daily challenge for a user with the following preferences:

Preferred challenge types: ${preferredTypes.join(', ')}
Maximum difficulty level (1-10): ${maxDifficulty}
Interests: ${interests.join(', ') || 'General self-improvement'}

${recentChallengesText}

Create ONE challenge that:
1. Fits one of their preferred types
2. Has a difficulty of ${maxDifficulty} or less
3. Is specific, actionable, and can be completed in one day
4. Is different from their recent challenges
5. Will be motivating and engaging

Format your response as JSON with the following fields:
- title: A concise challenge title (5-10 words)
- description: A detailed challenge description (1-3 sentences)
- type: PHYSICAL, MENTAL, or GROWTH
- difficulty: A number between 1-10
- xp_reward: XP reward amount (50-300, based on difficulty)
- token_reward: CHC token reward (1-10, based on difficulty)
- duration_minutes: Estimated time to complete in minutes
`;
}

/**
 * Build a prompt for the AI chat assistant
 * @param {string} userId - The user's ID
 * @param {string} message - The user's message
 * @param {Array} chatHistory - Previous chat messages
 * @returns {string} - The prompt for the AI
 */
function buildChatPrompt(userId, message, chatHistory) {
  let historyText = '';
  
  if (chatHistory && chatHistory.length > 0) {
    chatHistory.forEach(entry => {
      const prefix = entry.is_user_message ? 'User' : 'Assistant';
      historyText += `${prefix}: ${entry.message}\n`;
    });
  }
  
  return `
You are Challenger.AI's motivational AI assistant. You help users with their daily challenges, provide motivation, and answer questions about the app.

${historyText}

User: ${message}

Respond in a friendly, encouraging, and motivational tone. Keep your response concise and focused on helping the user achieve their goals.
`;
}

/**
 * Parse the AI response into a challenge object
 * @param {string} aiResponse - The AI model's response
 * @param {Object} userPreferences - User preferences for fallback
 * @returns {Object} - The parsed challenge
 */
function parseAIChallenge(aiResponse, userPreferences) {
  try {
    // Try to parse the JSON response from the AI
    // Typically we need to extract the JSON part from the response
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const challengeData = JSON.parse(jsonMatch[0]);
      
      // Validate and fill in missing fields
      return {
        title: challengeData.title || 'Daily Challenge',
        description: challengeData.description || 'Complete this challenge to earn rewards.',
        type: ['PHYSICAL', 'MENTAL', 'GROWTH'].includes(challengeData.type) 
          ? challengeData.type 
          : userPreferences.preferredTypes[0],
        difficulty: Number(challengeData.difficulty) || Math.floor(Math.random() * userPreferences.maxDifficulty) + 1,
        xp_reward: Number(challengeData.xp_reward) || Math.floor(Math.random() * 250) + 50,
        token_reward: Number(challengeData.token_reward) || Math.floor(Math.random() * 10) + 1,
        duration_minutes: Number(challengeData.duration_minutes) || 30
      };
    }
    
    // If JSON parsing fails, fall back to a default challenge
    return getFallbackChallenge(userPreferences);
  } catch (error) {
    console.error('Error parsing AI challenge:', error);
    return getFallbackChallenge(userPreferences);
  }
}

/**
 * Get a fallback challenge when AI fails
 * @param {Object} userPreferences - User preferences
 * @returns {Object} - A fallback challenge
 */
async function getFallbackChallenge(userPreferences) {
  try {
    // Try to get a random challenge from the database that matches preferences
    const { data: challenges, error } = await supabase
      .from('challenges')
      .select('*')
      .in('type', userPreferences.preferredTypes)
      .lte('difficulty', userPreferences.maxDifficulty)
      .limit(10);
      
    if (error || !challenges || challenges.length === 0) {
      throw new Error('No suitable challenges found');
    }
    
    // Pick a random challenge
    const randomIndex = Math.floor(Math.random() * challenges.length);
    return challenges[randomIndex];
  } catch (error) {
    console.error('Error getting fallback challenge:', error);
    
    // Last resort - return a hardcoded challenge
    const types = userPreferences.preferredTypes || ['PHYSICAL', 'MENTAL', 'GROWTH'];
    const randomType = types[Math.floor(Math.random() * types.length)];
    const difficulty = Math.min(userPreferences.maxDifficulty || 5, 10);
    
    return {
      title: 'Daily Growth Challenge',
      description: 'Take at least 15 minutes today to work on a skill you want to improve.',
      type: randomType,
      difficulty: difficulty,
      xp_reward: difficulty * 40,
      token_reward: Math.ceil(difficulty / 2),
      duration_minutes: 15
    };
  }
}

/**
 * Simulate AI personalization when no API key is available
 * @param {Object} userPreferences - User preferences
 * @returns {Object} - A simulated personalized challenge
 */
function simulateAIPersonalization(userPreferences) {
  const { preferredTypes, maxDifficulty } = userPreferences;
  
  // Pick a random preferred type
  const type = preferredTypes[Math.floor(Math.random() * preferredTypes.length)];
  
  // Set difficulty based on max preference
  const difficulty = Math.floor(Math.random() * maxDifficulty) + 1;
  
  // Challenge templates based on type
  const templates = {
    PHYSICAL: [
      {
        title: 'Morning Stretching Routine',
        description: 'Complete a 10-minute full-body stretching routine right after waking up.',
        duration_minutes: 10
      },
      {
        title: 'Take 10,000 Steps',
        description: 'Walk a total of 10,000 steps throughout the day. Check your progress on your phone or fitness tracker.',
        duration_minutes: 60
      },
      {
        title: 'Desk Break Exercises',
        description: 'Every hour, take a 2-minute break to do simple exercises like squats, stretches, or push-ups.',
        duration_minutes: 20
      }
    ],
    MENTAL: [
      {
        title: 'Mindful Meditation',
        description: 'Spend 10 minutes in quiet meditation, focusing on your breath and clearing your mind.',
        duration_minutes: 10
      },
      {
        title: 'Memory Challenge',
        description: 'Memorize a short poem or quote and recite it perfectly by the end of the day.',
        duration_minutes: 15
      },
      {
        title: 'Digital Detox Hour',
        description: 'Spend one hour completely away from all digital devices. Use this time for reflection or creativity.',
        duration_minutes: 60
      }
    ],
    GROWTH: [
      {
        title: 'Learn Something New',
        description: "Spend 20 minutes learning about a topic you're curious about but haven't explored before.",
        duration_minutes: 20
      },
      {
        title: 'Random Act of Kindness',
        description: 'Perform an unexpected kind gesture for someone in your life or a stranger.',
        duration_minutes: 15
      },
      {
        title: 'Gratitude Journaling',
        description: "Write down three things you're grateful for today and why they matter to you.",
        duration_minutes: 10
      }
    ]
  };
  
  // Select a random challenge from the appropriate type
  const typeTemplates = templates[type];
  const selectedTemplate = typeTemplates[Math.floor(Math.random() * typeTemplates.length)];
  
  // Calculate rewards based on difficulty
  const xpReward = difficulty * 50;
  const tokenReward = Math.ceil(difficulty / 2);
  
  return {
    ...selectedTemplate,
    type,
    difficulty,
    xp_reward: xpReward,
    token_reward: tokenReward
  };
}

/**
 * Simulate AI chat response when no API key is available
 * @param {string} message - The user's message
 * @param {Array} chatHistory - Previous chat messages (unused in simulation)
 * @returns {string} - A simulated AI response
 */
function simulateAIChatResponse(message, chatHistory) {
  const lowerMessage = message.toLowerCase();
  
  // Check for common question patterns
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi ')) {
    return "Hello! I'm your Challenger.AI assistant. How can I help you today?";
  }
  
  if (lowerMessage.includes('help')) {
    return "I can help you with your challenges, provide motivation, or answer questions about Challenger.AI. What would you like to know?";
  }
  
  if (lowerMessage.includes('challenge') && (lowerMessage.includes('how') || lowerMessage.includes('what'))) {
    return "Your daily challenges are personalized based on your preferences. Complete them to earn XP and CHC tokens. You can find today's challenge on your dashboard!";
  }
  
  if (lowerMessage.includes('token') || lowerMessage.includes('chc')) {
    return "CHC tokens are earned by completing challenges. You can spend them in the marketplace on special items, challenge packs, or streak shields.";
  }
  
  if (lowerMessage.includes('motivat')) {
    return "Remember, every small step counts toward your goals. Consistency beats intensity in the long run. Keep showing up for yourself!";
  }
  
  if (lowerMessage.includes('hard') || lowerMessage.includes('difficult')) {
    return "It's normal to find challenges difficult sometimes. Try breaking them down into smaller steps. Remember that growth happens outside your comfort zone!";
  }
  
  // Default responses for when no pattern matches
  const defaultResponses = [
    "I'm here to support your growth journey. What specific aspect of your challenges would you like help with?",
    "That's an interesting point. How can I help you move forward with your goals today?",
    "Remember that small, consistent actions lead to big results over time. How else can I assist you?",
    "The fact that you're here shows your commitment to growth. That's already a win! What can I help you with next?",
    "Your challenges are designed to push you just beyond your comfort zone. That's where growth happens!"
  ];
  
  return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
} 