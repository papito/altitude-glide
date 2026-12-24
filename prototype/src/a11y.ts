import { useEffect, useState } from 'react';
import { AccessibilityInfo, type HostInstance, Platform } from 'react-native';
import { type Asset, formatTime, monthName } from '@/data/library';
import { knobs } from '@/proto/knobs';

function useSetting(event: 'screenReaderChanged' | 'reduceMotionChanged') {
  const [on, setOn] = useState(false);
  useEffect(() => {
    void (event === 'screenReaderChanged' ? AccessibilityInfo.isScreenReaderEnabled() : AccessibilityInfo.isReduceMotionEnabled()).then(setOn);
    const heard = AccessibilityInfo.addEventListener(event, setOn);
    return () => heard.remove();
  }, [event]);
  return on;
}

/** React Native's web version always answers yes, which is what shows the Previous and Next buttons in a browser. */
export const useScreenReader = () => useSetting('screenReaderChanged');

export function useReducedMotion() {
  const phone = useSetting('reduceMotionChanged');
  return knobs.use((k) => k.motion) === 'reduced' || phone;
}

/** Moves the screen reader to a view. In a browser it moves the keyboard focus instead, so that it can be checked on a Mac. */
export function moveFocus(to: HostInstance | null | undefined) {
  if (!to) return;
  if (Platform.OS === 'web') (to as unknown as HTMLElement).focus();
  else AccessibilityInfo.sendAccessibilityEvent(to, 'focus');
}

export function spokenDay(date: number | null) {
  if (date === null) return 'No date';
  const d = new Date(date);
  return `${d.getUTCDate()} ${monthName(d.getUTCMonth())} ${d.getUTCFullYear()}`;
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What a screen reader says for a photo or video, in the grid and in Asset detail. */
export function labelOf(a: Asset, marked = true) {
  const seconds = Math.round(a.ms / 1000);
  const length = `${seconds >= 60 ? `${plural(Math.floor(seconds / 60), 'minute')} ` : ''}${plural(seconds % 60, 'second')}`;
  const kind = a.kind === 'video' ? `Video, ${length}` : a.kind === 'animated' ? 'Animated image' : 'Photo';
  const date = a.date === null ? 'No date' : `${spokenDay(a.date)}, ${formatTime(a.date)}`;
  return `${kind}, ${date}${marked && a.triaged ? ', triaged' : ''}`;
}
