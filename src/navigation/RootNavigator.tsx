import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../store';
import { initializeAuth } from '../store/slices/authSlice';
import { onboardingService } from '../services/supabase/onboarding';

import AuthScreen from '../screens/Auth/AuthScreen';
import OnboardingNavigator from './OnboardingNavigator';
import MainAppNavigator from './MainAppNavigator';
import LoadingScreen from '../screens/LoadingScreen';

const Stack = createStackNavigator();

const RootNavigator = () => {
  const dispatch = useDispatch();
  const { isLoading, isAuthenticated, user } = useSelector(
    (state: RootState) => state.auth
  );
  const { isCompleted: isOnboardingCompleted } = useSelector(
    (state: RootState) => state.onboarding
  );

  useEffect(() => {
    dispatch(initializeAuth());
  }, [dispatch]);

  useEffect(() => {
    const checkOnboardingStatus = async () => {
      if (user?.id) {
        const hasCompletedOnboarding = await onboardingService.getOnboardingStatus(user.id);
        if (hasCompletedOnboarding) {
          // Actualizar el estado de onboarding en Redux si es necesario
        }
      }
    };

    if (isAuthenticated) {
      checkOnboardingStatus();
    }
  }, [isAuthenticated, user]);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Auth" component={AuthScreen} />
        ) : !isOnboardingCompleted ? (
          <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
        ) : (
          <Stack.Screen name="MainApp" component={MainAppNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator; 