import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { asksForPhotoServer, photoServer, setPhotoServer, showLibrary } from '@/data/library';
import { activeGrid } from '@/grid/photo-grid';
import { viewers } from '@/viewer/viewer-store';

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
import { type Knob, knobs, options, titles, turn, values } from './knobs';
import { mineStatus, openMine } from './mine';
import { stats } from './probe';

/** The bar that is not part of the design: flips the variants of whatever screen is showing. */
export function Switcher() {
  const path = usePathname();
  const viewing = viewers.use((v) => v.stack.length > 0 && !v.hidden);
  const all = knobs.use((k) => k);
  const [open, setOpen] = useState(false);
  const [testing, setTesting] = useState(false);
  const status = mineStatus.use((m) => m.text);
  const knob: Knob = viewing ? 'details' : path === '/explore' ? 'explore' : 'jump';
  const label = (options[knob] as Record<string, string>)[all[knob]];
  const test = async () => {
    setOpen(false);
    viewers.set({ stack: [], hidden: false });
    if (router.canDismiss()) router.dismissAll();
    router.navigate('/');
    showLibrary('madeUp');
    knobs.set({ hud: 'on' });
    setTesting(true);
    const results = [];
    for (const engine of ['flatlist', 'legend'] as const) {
      knobs.set({ engine });
      await pause(1500);
      await activeGrid.current?.();
      results.push(stats.get().result);
    }
    knobs.set({ engine: 'flatlist' });
    stats.set({ result: `Done.\n${results.join('\n')}` });
    setTesting(false);
  };
  return (
    <>
      {all.hud === 'on' && <Hud testing={testing} />}
      {/* Hidden from a screen reader while Asset detail is open, so that a test of what can be reached there finds only Asset detail. */}
      <View style={[styles.bar, viewing ? { top: 110 } : { bottom: 104 }]} aria-hidden={viewing}>
        <Text style={styles.arrow} onPress={() => turn(knob, -1)} accessibilityRole="button" accessibilityLabel="Previous variant">‹</Text>
        <Text style={styles.label} onPress={() => setOpen(true)} numberOfLines={1}>{titles[knob]}: {label}</Text>
        <Text style={styles.arrow} onPress={() => turn(knob, 1)} accessibilityRole="button" accessibilityLabel="Next variant">›</Text>
        <Text style={styles.gear} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="All prototype options">⚙︎</Text>
      </View>
      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <ScrollView style={{ backgroundColor: '#1a1033' }} contentContainerStyle={{ padding: 18, paddingTop: 28, gap: 16, paddingBottom: 60 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={styles.heading}>Prototype options</Text>
            <Text style={[styles.heading, { color: '#ffd84d' }]} onPress={() => setOpen(false)} accessibilityRole="button">Done</Text>
          </View>
          <View style={{ gap: 6 }}>
            <Text style={{ color: '#cbbdf0' }}>My own Library. {status}</Text>
            <TextInput style={[styles.option, { color: '#fff', fontSize: 16 }]} placeholder="Code" placeholderTextColor="#9d8cc9" autoCapitalize="characters" autoCorrect={false}
              onSubmitEditing={(e) => void openMine(e.nativeEvent.text)} />
          </View>
          {asksForPhotoServer && (
            <View style={{ gap: 6 }}>
              <Text style={{ color: '#cbbdf0' }}>Photo server. This build has no dev server of its own, so its photos come from the one on the Mac (npm run prototype). That server’s address and port:</Text>
              <TextInput style={[styles.option, { color: '#fff', fontSize: 16 }]} defaultValue={photoServer()} placeholder="192.168.1.20:8081" placeholderTextColor="#9d8cc9"
                autoCapitalize="none" autoCorrect={false} keyboardType="url" onSubmitEditing={(e) => setPhotoServer(e.nativeEvent.text)} />
            </View>
          )}
          {(Object.keys(options) as Knob[]).map((k) => (
            <View key={k} style={{ gap: 6 }}>
              <Text style={{ color: '#cbbdf0' }}>{titles[k]}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {values(k).map((o) => (
                  <Pressable key={o.value} onPress={() => knobs.set({ [k]: o.value })} style={[styles.option, all[k] === o.value && { backgroundColor: '#ffd84d' }]}
                    accessibilityRole="button" accessibilityLabel={`${titles[k]}: ${o.label}`} accessibilityState={{ selected: all[k] === o.value }}>
                    <Text style={{ color: all[k] === o.value ? '#000' : '#fff', fontWeight: '600' }}>{o.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
          <Pressable style={[styles.option, { backgroundColor: '#ffd84d', alignSelf: 'flex-start' }]} onPress={test}>
            <Text style={{ fontWeight: '700' }}>Test the big grid (about 20 seconds)</Text>
          </Pressable>
        </ScrollView>
      </Modal>
    </>
  );
}

function Hud({ testing }: { testing: boolean }) {
  const s = stats.use((v) => v);
  const [fps, setFps] = useState({ js: 0, ui: 0, worst: 0 });
  const ui = useSharedValue({ frames: 0, since: 0 });
  const [uiFps, setUiFps] = useState(0);
  useFrameCallback(({ timestamp }) => {
    'worklet';
    const { frames, since } = ui.get();
    if (timestamp - since < 1000) return ui.set({ frames: frames + 1, since });
    if (since) scheduleOnRN(setUiFps, Math.round((frames * 1000) / (timestamp - since)));
    ui.set({ frames: 0, since: timestamp });
  });
  useEffect(() => {
    let frames = 0;
    let since = performance.now();
    let before = since;
    let worst = 0;
    let handle = requestAnimationFrame(function tick(now) {
      frames++;
      worst = Math.max(worst, now - before);
      before = now;
      if (now - since > 1000) {
        setFps({ js: Math.round((frames * 1000) / (now - since)), ui: 0, worst: Math.round(worst) });
        frames = worst = 0;
        since = now;
      }
      handle = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(handle);
  }, []);
  return (
    <View style={styles.hud} pointerEvents="none">
      <Text style={styles.hudText}>
        UI {uiFps} fps · JS {fps.js} fps · longest JS frame {fps.worst} ms{'\n'}
        {s.rows.toLocaleString('en-US')} rows, {s.mounted} mounted · {s.height.toLocaleString('en-US')} pt tall{'\n'}
        at {s.offset.toLocaleString('en-US')} · {s.day} · days loaded {s.loadedDays}/{s.days}
        {testing ? '\nTesting…' : s.result ? `\n${s.result}` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', backgroundColor: '#1a1033', borderRadius: 22, borderWidth: 1.5, borderColor: '#ffd84d', boxShadow: '0 2px 10px #0008' },
  arrow: { color: '#ffd84d', fontSize: 26, paddingHorizontal: 14, paddingBottom: 5 },
  label: { color: '#fff', fontWeight: '600', maxWidth: 230 },
  gear: { color: '#ffd84d', fontSize: 20, paddingRight: 14 },
  heading: { color: '#fff', fontSize: 20, fontWeight: '700' },
  option: { backgroundColor: '#3a2a66', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 },
  hud: { position: 'absolute', top: 110, left: 8, right: 8, backgroundColor: '#1a1033e6', borderRadius: 8, padding: 8 },
  hudText: { color: '#ffd84d', fontSize: 11, fontVariant: ['tabular-nums'] },
});
