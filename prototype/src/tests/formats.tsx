import { Image, type ImageProps } from 'expo-image';
import { useMemo, useState } from 'react';
import { Modal, PixelRatio, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { gif, large, login, server } from './media';
import { Button, Buttons, Note, Section } from './parts';
import { add, stamp } from './report';

type Shown = { n: number; base: string; what: 'gif' | 'shrunk' | 'whole'; pressed: number };

export function Formats() {
  const base = server.use((s) => s.base);
  const [shown, setShown] = useState<Shown>();
  const show = (what: Shown['what']) => setShown({ n: (shown?.n ?? 0) + 1, base, what, pressed: Date.now() });
  return (
    <Section name="Formats">
      <Buttons>
        <Button title="Animated GIF" onPress={() => show('gif')} disabled={!base} />
        <Button title="50 megapixels, shrunk to the view" onPress={() => show('shrunk')} disabled={!base} />
        <Button title="50 megapixels, every pixel" onPress={() => show('whole')} disabled={!base} />
      </Buttons>
      <Note>
        “Every pixel” turns off allowDownscaling, which zooming needs. An image this large may then close the app, so share the results first.
      </Note>
      {!base && <Note>Check a Server address first.</Note>}
      {shown?.what === 'gif' && (
        <Timed key={shown.n} what="Animated GIF" since={shown.pressed} source={{ uri: `${shown.base}/media/${gif}`, headers: login }} contentFit="contain"
          style={{ width: '100%', aspectRatio: 16 / 9 }} />
      )}
      {shown && shown.what !== 'gif' && <Zoom key={shown.n} base={shown.base} since={shown.pressed} whole={shown.what === 'whole'} onClose={() => setShown(undefined)} />}
    </Section>
  );
}

/** Times an image from the press of its button. */
function Timed({ what, since, ...props }: { what: string; since: number } & ImageProps) {
  const said = (text: string) => add('Formats', `${stamp()} ${what}: ${text} ${Date.now() - since} ms`);
  return (
    <Image {...props} cachePolicy="none" accessibilityLabel={what}
      onLoad={({ source: { width, height, mediaType, isAnimated } }) => said(`${JSON.stringify({ width, height, mediaType, isAnimated })} loaded in`)}
      onDisplay={() => said('on screen after')}
      onError={({ error }) => said(`failed with “${error}” after`)} />
  );
}

function Zoom({ base, since, whole, onClose }: { base: string; since: number; whole: boolean; onClose: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fitted = { width: W, height: (W * large.height) / large.width };
  // The zoom at which one pixel of the image covers one pixel of the screen.
  const actual = large.width / (W * PixelRatio.get());
  const [zoom, setZoom] = useState(1);
  const source = useMemo(() => ({ uri: `${base}/media/${large.file}`, headers: login }), [base]);
  const [scale, tx, ty] = [useSharedValue(1), useSharedValue(0), useSharedValue(0)];
  const [startScale, startX, startY, focalX, focalY] = [useSharedValue(1), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];

  const keepInside = () => {
    'worklet';
    const maxX = Math.max(0, (fitted.width * scale.get() - W) / 2);
    const maxY = Math.max(0, (fitted.height * scale.get() - H) / 2);
    tx.set(Math.max(-maxX, Math.min(maxX, tx.get())));
    ty.set(Math.max(-maxY, Math.min(maxY, ty.get())));
  };
  const pan = usePanGesture({
    maxPointers: 1,
    onActivate: () => {
      'worklet';
      startX.set(tx.get());
      startY.set(ty.get());
    },
    onUpdate: (e) => {
      'worklet';
      tx.set(startX.get() + e.translationX);
      ty.set(startY.get() + e.translationY);
      keepInside();
    },
  });
  const pinch = usePinchGesture({
    onActivate: (e) => {
      'worklet';
      startScale.set(scale.get());
      startX.set(tx.get());
      startY.set(ty.get());
      focalX.set(e.focalX - W / 2);
      focalY.set(e.focalY - H / 2);
    },
    onUpdate: (e) => {
      'worklet';
      const next = Math.max(1, Math.min(actual * 3, startScale.get() * e.scale));
      const ratio = next / startScale.get();
      scale.set(next);
      tx.set(e.focalX - W / 2 - (focalX.get() - startX.get()) * ratio);
      ty.set(e.focalY - H / 2 - (focalY.get() - startY.get()) * ratio);
      keepInside();
    },
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(setZoom, scale.get());
    },
  });
  const gestures = useSimultaneousGestures(pan, pinch);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: tx.get() }, { translateY: ty.get() }, { scale: scale.get() }] }));
  const zoomTo = (to: number) => {
    scale.set(withTiming(to));
    tx.set(withTiming(0));
    ty.set(withTiming(0));
    setZoom(to);
  };

  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      {/* Gestures don't reach a modal on Android without a root view of its own. */}
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000' }}>
        <GestureDetector gesture={gestures}>
          <Animated.View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} collapsable={false}>
            <Animated.View style={[fitted, moved]}>
              <Timed what={`50 megapixels, ${whole ? 'every pixel' : 'shrunk to the view'}`} since={since} source={source} allowDownscaling={!whole}
                contentFit="contain" style={{ flex: 1 }} />
            </Animated.View>
          </Animated.View>
        </GestureDetector>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, paddingBottom: insets.bottom + 12, gap: 8, backgroundColor: '#000b' }}>
          <Text style={{ color: '#fff', fontSize: 14 }}>
            Zoom {zoom.toFixed(1)}×. One pixel of the image covers {(zoom / actual).toFixed(2)} pixels of the screen. The thin lines stay black and white only
            if every pixel was kept.
          </Text>
          <Buttons>
            <Button title="Fit" onPress={() => zoomTo(1)} />
            <Button title="Actual pixels" onPress={() => zoomTo(actual)} />
            <Button title="Close" onPress={onClose} />
          </Buttons>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
