import { LegendList, type LegendListRef } from '@legendapp/list/react-native';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { type ReactElement, type Ref, useCallback, useImperativeHandle, useRef } from 'react';
import { FlatList, ScrollView, type ScrollViewProps } from 'react-native';
import { GestureDetector, type NativeGesture } from 'react-native-gesture-handler';
import type { Layout, Row } from './layout';

export type EngineHandle = { scrollTo: (offset: number, animated?: boolean) => void };
type Props = {
  ref: Ref<EngineHandle>; engine: 'flatlist' | 'flashlist' | 'legend'; layout: Layout; scrollGesture: NativeGesture;
  renderRow: (row: Row) => ReactElement; onScroll: ScrollViewProps['onScroll']; bottom: number;
};

const keyOf = (row: Row) => `${row.kind}${row.day}-${row.start}`;

export function ListEngine({ ref, engine, layout, scrollGesture, renderRow, onScroll, bottom }: Props) {
  const flat = useRef<FlatList<Row>>(null);
  const flash = useRef<FlashListRef<Row>>(null);
  const legend = useRef<LegendListRef>(null);
  useImperativeHandle(ref, () => ({
    scrollTo(offset, animated = false) {
      const list = { flatlist: flat, flashlist: flash, legend }[engine].current;
      list?.scrollToOffset({ offset, animated });
    },
  }), [engine]);

  const Scroll = useCallback((props: ScrollViewProps) => (
    <GestureDetector gesture={scrollGesture}><ScrollView {...props} /></GestureDetector>
  ), [scrollGesture]);
  const renderItem = useCallback(({ item }: { item: Row }) => renderRow(item), [renderRow]);
  const shared = {
    data: layout.rows, renderItem, onScroll, scrollEventThrottle: 16, showsVerticalScrollIndicator: false, extraData: renderRow,
    contentContainerStyle: { paddingBottom: bottom }, contentInsetAdjustmentBehavior: 'never', style: { flex: 1 },
  } as const;

  if (engine === 'flashlist') {
    return <FlashList ref={flash} {...shared} keyExtractor={keyOf} getItemType={(r) => r.kind} drawDistance={600} renderScrollComponent={Scroll} />;
  }
  if (engine === 'legend') {
    return (
      <LegendList ref={legend} {...shared} keyExtractor={keyOf} getItemType={(r) => r.kind} drawDistance={600} recycleItems
        getFixedItemSize={(r) => r.height} estimatedItemSize={layout.cell} renderScrollComponent={(p) => <Scroll {...p} />} />
    );
  }
  return (
    <FlatList ref={flat} {...shared} keyExtractor={keyOf} getItemLayout={(_, index) => ({ index, length: layout.rows[index].height, offset: layout.rows[index].y })}
      windowSize={5} initialNumToRender={12} maxToRenderPerBatch={16} updateCellsBatchingPeriod={16} renderScrollComponent={(p) => <Scroll {...p} />} />
  );
}
