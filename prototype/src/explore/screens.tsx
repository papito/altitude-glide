import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { type ListKind, getList, useLibrary } from '@/data/library';
import { PhotoGrid } from '@/grid/photo-grid';
import { useTheme } from '@/theme';
import { resumeViewer } from '@/viewer/viewer-store';
import { FullList, type Kind, kinds, LineRow } from './lists';

// Each of the two screens has two routes: one that the tabs share, and one over the tabs.

export function Results() {
  const { kind, id, from } = useLocalSearchParams<{ kind: ListKind; id: string; from?: string }>();
  const theme = useTheme();
  const { folders } = useLibrary();
  const list = getList(kind, id);
  const children = kind === 'folder' ? (folders.find((f) => f.id === id)?.children ?? []) : [];
  useEffect(() => (from === 'viewer' ? resumeViewer : undefined), [from]);
  const top = children.length
    ? { height: children.length * 56, element: <View>{children.map((c) => <LineRow key={c.id} item={c} kind="folder" theme={theme} />)}</View> }
    : undefined;
  return (
    <>
      <Stack.Screen options={{ title: list.title }} />
      <PhotoGrid list={list} top={top} />
    </>
  );
}

export function SeeAll() {
  const { kind } = useLocalSearchParams<{ kind: Kind }>();
  const { width } = useWindowDimensions();
  return (
    <>
      <Stack.Screen options={{ title: kinds.find((k) => k.kind === kind)!.title }} />
      <FullList kind={kind} width={width} />
    </>
  );
}
