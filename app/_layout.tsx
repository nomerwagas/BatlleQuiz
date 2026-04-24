import { ThemeProvider, DarkTheme } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { useFonts } from 'expo-font';
import { 
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_700Bold 
} from '@expo-google-fonts/plus-jakarta-sans';
import { 
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_700Bold 
} from '@expo-google-fonts/manrope';
import { useEffect, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';

import { GameProvider } from '@/contexts/GameContext';
import { Theme } from '@/constants/Theme';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/auth';
import { setOnline, goOffline } from '@/lib/presence';

export const unstable_settings = {
  anchor: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const StratosTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Theme.colors.primary,
    background: Theme.colors.background,
    card: Theme.colors.surface,
    text: Theme.colors.text,
    border: Theme.colors.surfaceHighlight,
    notification: Theme.colors.secondary,
  },
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    'PlusJakartaSans-Regular': PlusJakartaSans_400Regular,
    'PlusJakartaSans-Medium': PlusJakartaSans_500Medium,
    'PlusJakartaSans-Bold': PlusJakartaSans_700Bold,
    'Manrope-Regular': Manrope_400Regular,
    'Manrope-Medium': Manrope_500Medium,
    'Manrope-Bold': Manrope_700Bold,
  });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log('User logged in:', user.uid);
        setOnline(user.uid, user.email || 'User', 1000);
      } else {
        console.log('User logged out');
      }
    });

    return () => {
      if (auth.currentUser) {
        goOffline(auth.currentUser.uid);
      }
      unsubscribe();
    };
  }, []);

  if (!loaded && !error) {
    return null;
  }

  return (
    <GameProvider>
      <ThemeProvider value={StratosTheme}>
        <Stack screenOptions={{ 
          headerStyle: { backgroundColor: Theme.colors.background },
          headerTintColor: Theme.colors.text,
          headerTitleStyle: { fontFamily: Theme.fonts.headline },
          headerShadowVisible: false,
        }}>
          <Stack.Screen name="auth" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="match" options={{ headerShown: false }} />
          <Stack.Screen name="modal/lifeline" options={{ presentation: 'modal', title: 'Confirm Lifeline' }} />
        </Stack>
        <StatusBar style="light" />
      </ThemeProvider>
    </GameProvider>
  );
}
