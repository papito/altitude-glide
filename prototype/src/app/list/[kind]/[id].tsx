import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { type ListKind, getList, useLibrary } from '@/data/library';
import { LineRow } from '@/explore/lists';
import { PhotoGrid } from '@/grid/photo-grid';
import { useTheme } from '@/theme';
import { resumeViewer } from '@/viewer/viewer-store';

export default function List() {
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
