import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.38.4/+esm'

// Initialize the Supabase client with your project URL and anon key
// You'll need to replace these with your actual Supabase project credentials
const supabaseUrl = 'https://your-supabase-project-url.supabase.co'
const supabaseKey = 'your-supabase-anon-key'

// IMPORTANT: For production, replace the above values with your actual Supabase credentials
// For demo purposes, the app will use simulated responses when these values are not set
const supabase = createClient(supabaseUrl, supabaseKey)

// Database table names
const TABLES = {
  USERS: 'users',
  PROFILES: 'profiles',
  CHALLENGES: 'challenges',
  USER_CHALLENGES: 'user_challenges',
  LEADERBOARD: 'leaderboard',
  ACHIEVEMENTS: 'achievements',
  USER_ACHIEVEMENTS: 'user_achievements',
  MARKETPLACE_ITEMS: 'marketplace_items',
  PURCHASES: 'purchases',
  CHAT_HISTORY: 'chat_history',
}

// Authentication functions
async function signUp(email, password, metadata = {}) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: metadata }
  })
  return { data, error }
}

async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })
  return { data, error }
}

async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser()
  return { data, error }
}

// User profile functions
async function getProfile(userId) {
  const { data, error } = await supabase
    .from(TABLES.PROFILES)
    .select('*')
    .eq('user_id', userId)
    .single()
  
  return { data, error }
}

async function updateProfile(userId, updates) {
  const { data, error } = await supabase
    .from(TABLES.PROFILES)
    .update(updates)
    .eq('user_id', userId)
  
  return { data, error }
}

// Challenge functions
async function getTodayChallenge(userId) {
  const today = new Date().toISOString().split('T')[0]
  
  const { data, error } = await supabase
    .from(TABLES.USER_CHALLENGES)
    .select(`
      *,
      challenge:${TABLES.CHALLENGES}(*)
    `)
    .eq('user_id', userId)
    .eq('date', today)
    .single()
  
  return { data, error }
}

async function generateChallengeForUser(userId) {
  // First get user preferences
  const { data: profile } = await getProfile(userId)
  
  // Get random challenge matching user preferences
  const { data: challenges, error } = await supabase
    .from(TABLES.CHALLENGES)
    .select('*')
    .in('type', profile.preferred_challenge_types)
    .lte('difficulty', profile.max_difficulty)
    .limit(10)
  
  if (error || !challenges.length) return { error: error || 'No suitable challenges found' }
  
  // Select a random challenge
  const randomIndex = Math.floor(Math.random() * challenges.length)
  const selectedChallenge = challenges[randomIndex]
  
  // Assign challenge to user
  const today = new Date().toISOString().split('T')[0]
  const { data, error: assignError } = await supabase
    .from(TABLES.USER_CHALLENGES)
    .insert({
      user_id: userId,
      challenge_id: selectedChallenge.id,
      date: today,
      status: 'pending'
    })
  
  return { 
    data: { ...selectedChallenge, user_challenge: data },
    error: assignError 
  }
}

async function completeChallenge(userChallengeId, proof = null) {
  const updates = {
    status: 'completed',
    completed_at: new Date().toISOString(),
    proof_data: proof
  }
  
  const { data, error } = await supabase
    .from(TABLES.USER_CHALLENGES)
    .update(updates)
    .eq('id', userChallengeId)
  
  if (!error) {
    // Update user stats, award tokens, etc.
    // This would involve multiple operations that should be in a transaction
    // For simplicity, we're just marking the challenge as complete
  }
  
  return { data, error }
}

// Leaderboard functions
async function getLeaderboard(timeframe = 'week', limit = 10) {
  const { data, error } = await supabase
    .from(TABLES.LEADERBOARD)
    .select(`
      *,
      user:${TABLES.PROFILES}(username, avatar_url)
    `)
    .eq('timeframe', timeframe)
    .order('score', { ascending: false })
    .limit(limit)
  
  return { data, error }
}

// Marketplace functions
async function getMarketplaceItems(category = null, limit = 20) {
  let query = supabase
    .from(TABLES.MARKETPLACE_ITEMS)
    .select('*')
  
  if (category) {
    query = query.eq('category', category)
  }
  
  const { data, error } = await query
    .order('featured', { ascending: false })
    .limit(limit)
  
  return { data, error }
}

async function purchaseItem(userId, itemId) {
  // Start by getting the item price and user balance
  const { data: item, error: itemError } = await supabase
    .from(TABLES.MARKETPLACE_ITEMS)
    .select('price')
    .eq('id', itemId)
    .single()
  
  if (itemError) return { error: itemError }
  
  const { data: profile, error: profileError } = await getProfile(userId)
  if (profileError) return { error: profileError }
  
  // Check if user has enough tokens
  if (profile.token_balance < item.price) {
    return { error: 'Insufficient token balance' }
  }
  
  // Create purchase record and update token balance
  // This should be a transaction but we'll do it in sequence for simplicity
  
  // 1. Create purchase record
  const { error: purchaseError } = await supabase
    .from(TABLES.PURCHASES)
    .insert({
      user_id: userId,
      item_id: itemId,
      price: item.price,
      purchased_at: new Date().toISOString()
    })
  
  if (purchaseError) return { error: purchaseError }
  
  // 2. Update user token balance
  const { data, error: updateError } = await supabase
    .from(TABLES.PROFILES)
    .update({ token_balance: profile.token_balance - item.price })
    .eq('user_id', userId)
  
  return { data, error: updateError }
}

// AI Chat functions
async function saveChatMessage(userId, message, isUser = true) {
  const { data, error } = await supabase
    .from(TABLES.CHAT_HISTORY)
    .insert({
      user_id: userId,
      message,
      is_user_message: isUser,
      timestamp: new Date().toISOString()
    })
  
  return { data, error }
}

async function getChatHistory(userId, limit = 50) {
  const { data, error } = await supabase
    .from(TABLES.CHAT_HISTORY)
    .select('*')
    .eq('user_id', userId)
    .order('timestamp', { ascending: false })
    .limit(limit)
  
  return { data: data?.reverse(), error }
}

// Export all functions
export {
  supabase,
  TABLES,
  signUp,
  signIn,
  signOut,
  getCurrentUser,
  getProfile,
  updateProfile,
  getTodayChallenge,
  generateChallengeForUser,
  completeChallenge,
  getLeaderboard,
  getMarketplaceItems,
  purchaseItem,
  saveChatMessage,
  getChatHistory
} 