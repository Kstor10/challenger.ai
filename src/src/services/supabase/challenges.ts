import { supabase } from '../../config/supabase';
import { Challenge } from '../../types';

export const challengesService = {
  async getDailyChallenges(userId: string): Promise<Challenge[]> {
    try {
      const { data, error } = await supabase
        .from('daily_challenges')
        .select('*')
        .eq('user_id', userId)
        .eq('date', new Date().toISOString().split('T')[0]);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error obteniendo desafíos diarios:', error);
      throw error;
    }
  },

  async completeChallenge(userId: string, challengeId: string) {
    try {
      const { error } = await supabase
        .from('completed_challenges')
        .insert({
          user_id: userId,
          challenge_id: challengeId,
          completed_at: new Date(),
        });

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('Error completando desafío:', error);
      throw error;
    }
  },
}; 