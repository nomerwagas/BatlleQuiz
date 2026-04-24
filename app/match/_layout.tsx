import { Stack } from 'expo-router';
import { Theme } from '@/constants/Theme';

export default function MatchLayout() {
  return (
    <Stack screenOptions={{ 
      headerStyle: { backgroundColor: Theme.colors.background },
      headerTintColor: Theme.colors.text,
      headerTitleStyle: { fontFamily: Theme.fonts.headline },
      headerShadowVisible: false,
    }}>
      <Stack.Screen name="searching" options={{ title: 'Find Match', headerShown: true }} />
      <Stack.Screen name="quiz" options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="result" options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="invites" options={{ title: 'Duel Requests', headerShown: true }} />
    </Stack>
  );
}
