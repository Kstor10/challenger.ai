import React from 'react';
import {
  View,
  StyleSheet,
  Image,
  Dimensions,
} from 'react-native';
import { Text, Button } from 'react-native-elements';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const WelcomeScreen = () => {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Image
          source={require('../../assets/welcome-image.png')}
          style={styles.image}
          resizeMode="contain"
        />
        
        <Text h1 style={styles.title}>
          ¡Bienvenido a Daily Challenge!
        </Text>
        
        <Text style={styles.description}>
          Personaliza tu experiencia para alcanzar tus objetivos de desarrollo personal, físico y mental.
        </Text>

        <Button
          title="Comenzar"
          onPress={() => navigation.navigate('Goals')}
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
    alignItems: 'center',
    padding: 20,
  },
  image: {
    width: width * 0.8,
    height: width * 0.8,
    marginVertical: 30,
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
    color: '#1E2022',
  },
  description: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginBottom: 40,
    paddingHorizontal: 20,
  },
  buttonContainer: {
    width: '100%',
    paddingHorizontal: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 10,
    paddingVertical: 15,
  },
});

export default WelcomeScreen; 