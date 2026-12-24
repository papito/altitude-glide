import { Stack } from 'expo-router';
import { Brand } from '@/brand';
import { Index, Segments, Shelves } from '@/explore/variants';
import { knobs } from '@/proto/knobs';

export default function Explore() {
  const variant = knobs.use((k) => k.explore);
  return (
    <>
      <Stack.Screen options={{ title: 'Explore', headerLargeTitle: variant !== 'segments', headerTitleAlign: 'left', headerTitle: () => <Brand /> }} />
      {variant === 'shelves' && <Shelves />}
      {variant === 'segments' && <Segments />}
      {variant === 'index' && <Index />}
    </>
  );
}
