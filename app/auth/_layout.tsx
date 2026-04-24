import { Stack } from 'expo-router';
import { Theme } from '@/constants/Theme';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ 
      headerStyle: { backgroundColor: Theme.colors.background },
      headerTintColor: Theme.colors.text,
      headerTitleStyle: { fontFamily: Theme.fonts.headline },
      headerShadowVisible: false,
    }}>
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="signup" options={{ headerShown: false }} />
    </Stack>
  );
}
