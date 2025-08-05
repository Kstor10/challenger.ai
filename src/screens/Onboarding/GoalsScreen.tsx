import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Text, Button, CheckBox } from 'react-native-elements';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Goal } from '../../types';
import { useDispatch } from 'react-redux';
import { setGoals } from '../../store/slices/onboardingSlice';

const predefinedGoals: Omit<Goal, 'id'>[] = [
  {
    type: 'physical',
    description: 'Mejorar mi condición física',
  },
  {
    type: 'physical',
    description: 'Perder peso',
  },
  {
    type: 'mental',
    description: 'Reducir el estrés',
  },
  {
    type: 'mental',
    description: 'Mejorar la concentración',
  },
  {
    type: 'personal',
    description: 'Desarrollar nuevas habilidades',
  },
  {
    type: 'personal',
    description: 'Mejorar productividad',
  },
];

const GoalsScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);

  const handleGoalToggle = (description: string) => {
    setSelectedGoals(prev => 
      prev.includes(description)
        ? prev.filter(goal => goal !== description)
        : [...prev, description]
    );
  };

  const handleNext = () => {
    if (selectedGoals.length > 0) {
      dispatch(setGoals(selectedGoals));
      navigation.navigate('Interests');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        <Text h2 style={styles.title}>
          Tus Objetivos
        </Text>
        
        <Text style={styles.description}>
          Selecciona los objetivos que te gustaría alcanzar
        </Text>

        <View style={styles.goalsContainer}>
          {predefinedGoals.map((goal, index) => (
            <CheckBox
              key={index}
              title={goal.description}
              checked={selectedGoals.includes(goal.description)}
              onPress={() => handleGoalToggle(goal.description)}
              containerStyle={styles.checkboxContainer}
              textStyle={styles.checkboxText}
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Continuar"
          onPress={handleNext}
          disabled={selectedGoals.length === 0}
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
  goalsContainer: {
    marginTop: 20,
  },
  checkboxContainer: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    marginLeft: 0,
    marginRight: 0,
    marginVertical: 5,
  },
  checkboxText: {
    fontWeight: 'normal',
    fontSize: 16,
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

export default GoalsScreen; 