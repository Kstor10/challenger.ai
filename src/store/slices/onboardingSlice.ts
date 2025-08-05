import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Goal } from '../../types';

interface OnboardingState {
  goals: string[];
  interests: string[];
  preferences: {
    challengeFrequency: 'daily' | 'weekly';
    notificationsEnabled: boolean;
    preferredChallengeTypes: ('physical' | 'mental' | 'personal')[];
  };
  currentStep: number;
  isCompleted: boolean;
}

const initialState: OnboardingState = {
  goals: [],
  interests: [],
  preferences: {
    challengeFrequency: 'daily',
    notificationsEnabled: true,
    preferredChallengeTypes: [],
  },
  currentStep: 0,
  isCompleted: false,
};

const onboardingSlice = createSlice({
  name: 'onboarding',
  initialState,
  reducers: {
    setGoals: (state, action: PayloadAction<string[]>) => {
      state.goals = action.payload;
      state.currentStep = Math.max(state.currentStep, 1);
    },
    setInterests: (state, action: PayloadAction<string[]>) => {
      state.interests = action.payload;
      state.currentStep = Math.max(state.currentStep, 2);
    },
    setPreferences: (state, action: PayloadAction<OnboardingState['preferences']>) => {
      state.preferences = action.payload;
      state.currentStep = Math.max(state.currentStep, 3);
    },
    completeOnboarding: (state) => {
      state.isCompleted = true;
    },
    resetOnboarding: () => initialState,
  },
});

export const {
  setGoals,
  setInterests,
  setPreferences,
  completeOnboarding,
  resetOnboarding,
} = onboardingSlice.actions;

export default onboardingSlice.reducer; 