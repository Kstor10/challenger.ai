export interface User {
  id: string;
  email: string;
  username: string;
  profile: {
    goals: Goal[];
    interests: string[];
    preferences: UserPreferences;
  };
  stats: UserStats;
  subscription: SubscriptionTier;
  walletAddress?: string;
}

export interface Goal {
  id: string;
  type: 'physical' | 'mental' | 'personal';
  description: string;
  targetDate?: Date;
}

export interface UserPreferences {
  challengeFrequency: 'daily' | 'weekly';
  notificationsEnabled: boolean;
  preferredChallengeTypes: ('physical' | 'mental' | 'personal')[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface UserStats {
  totalPoints: number;
  challengesCompleted: number;
  currentStreak: number;
  chcBalance: number;
  badges: Badge[];
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  dateEarned: Date;
}

export type SubscriptionTier = 'basic' | 'premium' | 'elite';

export interface Challenge {
  id: string;
  title: string;
  description: string;
  type: 'physical' | 'mental' | 'personal';
  difficulty: 'easy' | 'medium' | 'hard';
  duration: number;
  points: number;
  chcReward: number;
  isPremium: boolean;
  requirements?: string[];
  completionCriteria?: CompletionCriteria;
}

export interface CompletionCriteria {
  type: 'time' | 'count' | 'boolean';
  target?: number;
  unit?: string;
} 