-- Supabase SQL schema for Challenger.AI

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgcrypto for extra secure hash functions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Profiles table to store user profile data
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE,
    display_name TEXT,
    avatar_url TEXT,
    bio TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    token_balance DECIMAL DEFAULT 0,
    total_tokens_earned DECIMAL DEFAULT 0,
    streak_count INTEGER DEFAULT 0,
    last_streak_date DATE,
    level INTEGER DEFAULT 1,
    xp_points INTEGER DEFAULT 0,
    preferred_challenge_types TEXT[] DEFAULT '{"PHYSICAL", "MENTAL", "GROWTH"}',
    max_difficulty INTEGER DEFAULT 5,
    subscription_tier TEXT DEFAULT 'Basic',
    subscription_expires_at TIMESTAMP WITH TIME ZONE,
    timezone TEXT DEFAULT 'UTC',
    notification_preferences JSONB DEFAULT '{"challenges": true, "achievements": true, "community": true, "promotions": false}'::jsonb
);

-- Function to create a profile after user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name, avatar_url)
  VALUES (
    NEW.id, 
    NEW.email, -- Use email as default username
    SPLIT_PART(NEW.email, '@', 1), -- Use part before @ as display name
    'https://i.pravatar.cc/150?u=' || NEW.id::text -- Default avatar
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile after auth.users insert
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Challenges table to store all possible challenges
CREATE TABLE challenges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('PHYSICAL', 'MENTAL', 'GROWTH')),
    difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 10),
    xp_reward INTEGER NOT NULL,
    token_reward DECIMAL NOT NULL,
    duration_minutes INTEGER,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_premium BOOLEAN DEFAULT FALSE,
    requirements JSONB DEFAULT '{}'::jsonb,
    tags TEXT[]
);

-- User challenges table to track assigned and completed challenges
CREATE TABLE user_challenges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    challenge_id UUID REFERENCES challenges(id),
    date DATE NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'skipped')),
    completed_at TIMESTAMP WITH TIME ZONE,
    proof_data JSONB DEFAULT '{}'::jsonb,
    reward_claimed BOOLEAN DEFAULT FALSE,
    feedback TEXT,
    rating SMALLINT CHECK (rating BETWEEN 1 AND 5),
    UNIQUE(user_id, date) -- One challenge per day per user
);

-- Achievements table to define available achievements
CREATE TABLE achievements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    image_url TEXT,
    category TEXT NOT NULL,
    required_value INTEGER NOT NULL,
    xp_reward INTEGER NOT NULL,
    token_reward DECIMAL NOT NULL,
    is_hidden BOOLEAN DEFAULT FALSE,
    is_special BOOLEAN DEFAULT FALSE
);

-- User achievements to track earned achievements
CREATE TABLE user_achievements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    achievement_id UUID REFERENCES achievements(id),
    earned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, achievement_id)
);

-- Leaderboard table for various timeframes (daily, weekly, monthly, all-time)
CREATE TABLE leaderboard (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    timeframe TEXT NOT NULL CHECK (timeframe IN ('day', 'week', 'month', 'all')),
    score DECIMAL NOT NULL DEFAULT 0,
    position INTEGER,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, timeframe)
);

-- Create a function to automatically update leaderboard
CREATE OR REPLACE FUNCTION update_leaderboard()
RETURNS TRIGGER AS $$
BEGIN
    -- Update daily leaderboard
    INSERT INTO leaderboard (user_id, timeframe, score)
    VALUES (NEW.user_id, 'day', (SELECT COUNT(*) FROM user_challenges
           WHERE user_id = NEW.user_id
           AND status = 'completed'
           AND date = CURRENT_DATE))
    ON CONFLICT (user_id, timeframe) 
    DO UPDATE SET 
        score = (SELECT COUNT(*) FROM user_challenges
                WHERE user_id = NEW.user_id
                AND status = 'completed'
                AND date = CURRENT_DATE),
        last_updated = NOW();
                
    -- Update weekly leaderboard
    INSERT INTO leaderboard (user_id, timeframe, score)
    VALUES (NEW.user_id, 'week', (SELECT COUNT(*) FROM user_challenges
           WHERE user_id = NEW.user_id
           AND status = 'completed'
           AND date >= date_trunc('week', CURRENT_DATE)
           AND date <= CURRENT_DATE))
    ON CONFLICT (user_id, timeframe) 
    DO UPDATE SET 
        score = (SELECT COUNT(*) FROM user_challenges
                WHERE user_id = NEW.user_id
                AND status = 'completed'
                AND date >= date_trunc('week', CURRENT_DATE)
                AND date <= CURRENT_DATE),
        last_updated = NOW();
                
    -- Update monthly leaderboard
    INSERT INTO leaderboard (user_id, timeframe, score)
    VALUES (NEW.user_id, 'month', (SELECT COUNT(*) FROM user_challenges
           WHERE user_id = NEW.user_id
           AND status = 'completed'
           AND date >= date_trunc('month', CURRENT_DATE)
           AND date <= CURRENT_DATE))
    ON CONFLICT (user_id, timeframe) 
    DO UPDATE SET 
        score = (SELECT COUNT(*) FROM user_challenges
                WHERE user_id = NEW.user_id
                AND status = 'completed'
                AND date >= date_trunc('month', CURRENT_DATE)
                AND date <= CURRENT_DATE),
        last_updated = NOW();
                
    -- Update all-time leaderboard
    INSERT INTO leaderboard (user_id, timeframe, score)
    VALUES (NEW.user_id, 'all', (SELECT COUNT(*) FROM user_challenges
           WHERE user_id = NEW.user_id
           AND status = 'completed'))
    ON CONFLICT (user_id, timeframe) 
    DO UPDATE SET 
        score = (SELECT COUNT(*) FROM user_challenges
                WHERE user_id = NEW.user_id
                AND status = 'completed'),
        last_updated = NOW();
                
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for updating leaderboard when challenge is completed
CREATE TRIGGER update_leaderboard_trigger
AFTER UPDATE OF status ON user_challenges
FOR EACH ROW
WHEN (OLD.status != 'completed' AND NEW.status = 'completed')
EXECUTE PROCEDURE update_leaderboard();

-- Marketplace items table
CREATE TABLE marketplace_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    price DECIMAL NOT NULL,
    image_url TEXT,
    category TEXT NOT NULL CHECK (category IN ('challenge_pack', 'booster', 'cosmetic', 'premium')),
    is_available BOOLEAN DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE,
    quantity_available INTEGER DEFAULT -1, -- -1 means unlimited
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    item_data JSONB DEFAULT '{}'::jsonb -- Flexible field for item-specific data
);

-- Purchases table to track marketplace transactions
CREATE TABLE purchases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    item_id UUID REFERENCES marketplace_items(id),
    price DECIMAL NOT NULL,
    purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_consumed BOOLEAN DEFAULT FALSE,
    consumed_at TIMESTAMP WITH TIME ZONE
);

-- Chat history table to store AI conversations
CREATE TABLE chat_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    is_user_message BOOLEAN DEFAULT TRUE,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    context JSONB DEFAULT '{}'::jsonb
);

-- Friend connections for social features
CREATE TABLE friend_connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    friend_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'blocked')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (user_id, friend_id)
);

-- Create a trigger for friend connections to make them mutual
CREATE OR REPLACE FUNCTION handle_friend_connection()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'accepted' AND 
       NOT EXISTS (SELECT 1 FROM friend_connections 
                 WHERE user_id = NEW.friend_id AND friend_id = NEW.user_id) THEN
        INSERT INTO friend_connections (user_id, friend_id, status)
        VALUES (NEW.friend_id, NEW.user_id, 'accepted');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_friend_connection_accepted
    AFTER UPDATE OF status ON friend_connections
    FOR EACH ROW
    WHEN (NEW.status = 'accepted')
    EXECUTE PROCEDURE handle_friend_connection();

-- RLS (Row Level Security) policies

-- Profiles table
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all profiles" 
ON profiles FOR SELECT 
USING (true);

CREATE POLICY "Users can update own profile" 
ON profiles FOR UPDATE 
USING (auth.uid() = id);

-- Challenges table
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view challenges" 
ON challenges FOR SELECT 
USING (true);

-- User challenges table
ALTER TABLE user_challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own challenges" 
ON user_challenges FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own challenges" 
ON user_challenges FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own challenges" 
ON user_challenges FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Achievements tables
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view achievements" 
ON achievements FOR SELECT 
USING (true);

CREATE POLICY "Users can view own achievements" 
ON user_achievements FOR SELECT 
USING (auth.uid() = user_id);

-- Leaderboard
ALTER TABLE leaderboard ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view leaderboard" 
ON leaderboard FOR SELECT 
USING (true);

-- Marketplace items
ALTER TABLE marketplace_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view marketplace items" 
ON marketplace_items FOR SELECT 
USING (true);

CREATE POLICY "Users can view own purchases" 
ON purchases FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own purchases" 
ON purchases FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Chat history
ALTER TABLE chat_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own chat history" 
ON chat_history FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own chat messages" 
ON chat_history FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Friend connections
ALTER TABLE friend_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own friend connections" 
ON friend_connections FOR SELECT 
USING (auth.uid() = user_id OR auth.uid() = friend_id);

CREATE POLICY "Users can insert own friend connections" 
ON friend_connections FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own friend connections" 
ON friend_connections FOR UPDATE 
USING (auth.uid() = user_id OR auth.uid() = friend_id);

-- Insert sample data for testing

-- Sample challenges
INSERT INTO challenges (title, description, type, difficulty, xp_reward, token_reward, duration_minutes, image_url)
VALUES
('Complete 50 Pushups', 'Break it down into 5 sets of 10 throughout the day. Push yourself to the limit!', 'PHYSICAL', 3, 250, 5, 30, 'https://i.imgur.com/sample1.jpg'),
('Meditate for 15 Minutes', 'Find a quiet place and clear your mind. Focus on your breathing to reduce stress.', 'MENTAL', 2, 150, 3, 15, 'https://i.imgur.com/sample2.jpg'),
('Read 30 Pages of a Book', 'Dive into a book that challenges your perspective. Take notes on key insights.', 'GROWTH', 2, 200, 4, 60, 'https://i.imgur.com/sample3.jpg'),
('Take a Cold Shower', 'Build mental resilience with this bracing challenge. Start warm and gradually reduce the temperature.', 'PHYSICAL', 4, 300, 6, 10, 'https://i.imgur.com/sample4.jpg'),
('Learn 5 New Words in a Foreign Language', 'Expand your vocabulary in a language of your choice. Practice using them in sentences.', 'GROWTH', 2, 180, 3, 20, 'https://i.imgur.com/sample5.jpg');

-- Sample achievements
INSERT INTO achievements (title, description, image_url, category, required_value, xp_reward, token_reward)
VALUES
('First Challenge', 'Complete your first daily challenge', 'https://i.imgur.com/achievement1.jpg', 'progress', 1, 100, 2),
('Week Warrior', 'Complete challenges for 7 consecutive days', 'https://i.imgur.com/achievement2.jpg', 'streak', 7, 300, 5),
('Mind Master', 'Complete 10 mental challenges', 'https://i.imgur.com/achievement3.jpg', 'category', 10, 250, 4),
('Fitness Fanatic', 'Complete 15 physical challenges', 'https://i.imgur.com/achievement4.jpg', 'category', 15, 350, 6),
('Growth Guru', 'Complete 20 personal growth challenges', 'https://i.imgur.com/achievement5.jpg', 'category', 20, 400, 8);

-- Sample marketplace items
INSERT INTO marketplace_items (name, description, price, image_url, category, is_featured)
VALUES
('Premium Challenge Pack', 'Exclusive high-reward challenges for 7 days', 25, 'https://i.imgur.com/X4TDjOI.png', 'challenge_pack', true),
('Streak Shield', 'Protect your streak for one missed day', 15, 'https://i.imgur.com/5YrDTX6.png', 'booster', true),
('Double XP Booster', 'Double all XP rewards for 3 days', 20, 'https://i.imgur.com/booster1.jpg', 'booster', false),
('Neon Avatar Frame', 'Limited edition profile enhancement', 50, 'https://i.imgur.com/pQ1UCjK.png', 'cosmetic', true),
('Elite Membership - 1 Month', 'Access to all premium features for 30 days', 100, 'https://i.imgur.com/premium1.jpg', 'premium', false); 