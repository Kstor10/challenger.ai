import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Text, Button, Icon } from 'react-native-elements';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useDispatch } from 'react-redux';
import { setInterests } from '../../store/slices/onboardingSlice';

interface Interest {
  id: string;
  name: string;
  icon: string;
  category: 'physical' | 'mental' | 'personal';
}

const interests: Interest[] = [
  { id: '1', name: 'Yoga', icon: 'self-improvement', category: 'physical' },
  { id: '2', name: 'Running', icon: 'directions-run', category: 'physical' },
  { id: '3', name: 'Meditación', icon: 'spa', category: 'mental' },
  { id: '4', name: 'Lectura', icon: 'book', category: 'mental' },
  { id: '5', name: 'Cocina', icon: 'restaurant', category: 'personal' },
  { id: '6', name: 'Música', icon: 'music-note', category: 'personal' },
  { id: '7', name: 'Fotografía', icon: 'camera-alt', category: 'personal' },
  { id: '8', name: 'Idiomas', icon: 'language', category: 'mental' },
  { id: '9', name: 'Gimnasio', icon: 'fitness-center', category: 'physical' },
  { id: '10', name: 'Arte', icon: 'palette', category: 'personal' },
];

const InterestsScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const handleInterestToggle = (id: string) => {
    setSelectedInterests(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  const handleNext = () => {
    if (selectedInterests.length > 0) {
      dispatch(setInterests(selectedInterests));
      navigation.navigate('Preferences');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content}>
        <Text h2 style={styles.title}>
          Tus Intereses
        </Text>
        
        <Text style={styles.description}>
          Selecciona las actividades que más te interesan
        </Text>

        <View style={styles.interestsGrid}>
          {interests.map((interest) => (
            <TouchableOpacity
              key={interest.id}
              style={[
                styles.interestItem,
                selectedInterests.includes(interest.id) && styles.selectedItem
              ]}
              onPress={() => handleInterestToggle(interest.id)}
            >
              <Icon
                name={interest.icon}
                type="material"
                size={32}
                color={selectedInterests.includes(interest.id) ? '#fff' : '#666'}
              />
              <Text style={[
                styles.interestText,
                selectedInterests.includes(interest.id) && styles.selectedText
              ]}>
                {interest.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Continuar"
          onPress={handleNext}
          disabled={selectedInterests.length === 0}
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
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  interestItem: {
    width: '48%',
    padding: 15,
    marginBottom: 15,
    borderRadius: 10,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedItem: {
    backgroundColor: '#007AFF',
  },
  interestText: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  selectedText: {
    color: '#fff',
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

export default InterestsScreen; 