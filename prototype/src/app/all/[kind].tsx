import { Stack, useLocalSearchParams } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { FullList, type Kind, kinds } from '@/explore/lists';

export default function All() {
  const { kind } = useLocalSearchParams<{ kind: Kind }>();
  const { width } = useWindowDimensions();
  return (
    <>
      <Stack.Screen options={{ title: kinds.find((k) => k.kind === kind)!.title }} />
      <FullList kind={kind} width={width} />
    </>
  );
}
