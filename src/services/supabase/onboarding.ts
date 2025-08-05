import { supabase } from '../../config/supabase';
import { User } from '../../types';

export const onboardingService = {
  async saveOnboardingData(userId: string, data: {
    goals: string[];
    interests: string[];
    preferences: {
      challengeFrequency: 'daily' | 'weekly';
      notificationsEnabled: boolean;
      preferredChallengeTypes: string[];
      difficulty: string;
    };
  }) {
    try {
      // Guardar datos del perfil
      const { error: profileError } = await supabase
        .from('user_profiles')
        .upsert({
          user_id: userId,
          goals: data.goals,
          interests: data.interests,
          preferences: data.preferences,
          created_at: new Date(),
          updated_at: new Date(),
        });

      if (profileError) throw profileError;

      // Crear registros iniciales de estadísticas
      const { error: statsError } = await supabase
        .from('user_stats')
        .upsert({
          user_id: userId,
          total_points: 0,
          challenges_completed: 0,
          current_streak: 0,
          chc_balance: 0,
        });

      if (statsError) throw statsError;

      return { success: true };
    } catch (error) {
      console.error('Error guardando datos de onboarding:', error);
      throw error;
    }
  },

  async getOnboardingStatus(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;

      return !!data;
    } catch (error) {
      console.error('Error obteniendo estado de onboarding:', error);
      return false;
    }
  },
}; 