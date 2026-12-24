import { Stack } from 'expo-router';

export default function TabStack() {
  return <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />;
}
