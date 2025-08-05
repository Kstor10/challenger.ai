import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Switch,
} from 'react-native';
import { Text, Button, Slider } from 'react-native-elements';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { setPreferences, completeOnboarding } from '../../store/slices/onboardingSlice';
import { onboardingService } from '../../services/supabase/onboarding';
import { RootState } from '../../store';

const PreferencesScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  
  const [preferences, setPreferencesState] = useState({
    challengeFrequency: 'daily',
    notificationsEnabled: true,
    preferredChallengeTypes: ['physical', 'mental', 'personal'],
    difficulty: 'beginner',
    reminderTime: new Date(),
  });

  const [challengesPerDay, setChallengesPerDay] = useState(3);

  const { goals, interests } = useSelector((state: RootState) => state.onboarding);
  const user = useSelector((state: RootState) => state.auth.user);

  const handleComplete = async () => {
    try {
      if (!user?.id) {
        throw new Error('Usuario no autenticado');
      }

      // Guardar preferencias en Redux
      dispatch(setPreferences(preferences));
      dispatch(completeOnboarding());

      // Guardar datos en Supabase
      await onboardingService.saveOnboardingData(user.id, {
        goals,
        interests,
        preferences: {
          ...preferences,
          challengesPerDay,
        },
      });

      // Navegar a la pantalla principal
      navigation.navigate('MainApp');
    } catch (error) {
      console.error('Error al completar onboarding:', error);
      // Mostrar mensaje de error al usuario
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        <Text h2 style={styles.title}>
          Personaliza tu Experiencia
        </Text>
        
        <Text style={styles.description}>
          Configura tus preferencias para obtener desafíos más relevantes
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frecuencia de Desafíos</Text>
          <View style={styles.sliderContainer}>
            <Text style={styles.sliderLabel}>
              {challengesPerDay} desafíos por día
            </Text>
            <Slider
              value={challengesPerDay}
              onValueChange={setChallengesPerDay}
              minimumValue={1}
              maximumValue={5}
              step={1}
              thumbStyle={styles.sliderThumb}
              trackStyle={styles.sliderTrack}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notificaciones</Text>
          <View style={styles.switchContainer}>
            <Text>Activar notificaciones</Text>
            <Switch
              value={preferences.notificationsEnabled}
              onValueChange={(value) =>
                setPreferencesState(prev => ({
                  ...prev,
                  notificationsEnabled: value
                }))
              }
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Nivel de Dificultad</Text>
          <View style={styles.difficultyButtons}>
            {['beginner', 'intermediate', 'advanced'].map((level) => (
              <Button
                key={level}
                title={level.charAt(0).toUpperCase() + level.slice(1)}
                type={preferences.difficulty === level ? 'solid' : 'outline'}
                onPress={() => setPreferencesState(prev => ({
                  ...prev,
                  difficulty: level
                }))}
                containerStyle={styles.difficultyButton}
              />
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Comenzar mi Viaje"
          onPress={handleComplete}
          containerStyle={styles.buttonContainer}
          buttonStyle={styles.button}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    marginBottom: 10,
    color: '#1E2022',
  },
  description: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  sliderContainer: {
    marginHorizontal: 10,
  },
  sliderLabel: {
    textAlign: 'center',
    marginBottom: 10,
  },
  sliderThumb: {
    backgroundColor: '#007AFF',
  },
  sliderTrack: {
    height: 4,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  difficultyButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  difficultyButton: {
    flex: 1,
    marginHorizontal: 5,
  },
  footer: {
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  buttonContainer: {
    width: '100%',
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 10,
    paddingVertical: 15,
  },
});

export default PreferencesScreen; 