import { Platform, useColorScheme } from 'react-native';
import { knobs } from '@/proto/knobs';

// Altitude's tokens, from altitude/static/css/core.css.
const altitude = {
  light: { accent: '#1e7777', onAccent: '#f5f9f8', primary: '#4159d4', page: '#f4f5f7', raised: '#dfe1e6', text: '#12161f', dim: '#565b66', warning: '#976212', error: '#be2229' },
  dark: { accent: '#3bcfce', onAccent: '#0a1919', primary: '#005bff', page: '#353639', raised: '#484b52', text: '#f7f8fa', dim: '#babdc5', warning: '#ebb16b', error: '#f88a81' },
};
const system = {
  light: { page: '#ffffff', raised: '#ececf0' },
  dark: { page: Platform.OS === 'ios' ? '#000000' : '#131316', raised: '#26262a' },
};

export function useTheme() {
  const phone = useColorScheme();
  const palette = knobs.use((k) => k.palette);
  const chosen = knobs.use((k) => k.scheme);
  const scheme = (chosen === 'system' ? phone : chosen) === 'light' ? 'light' : 'dark';
  return { scheme, ...altitude[scheme], ...(palette === 'system' && system[scheme]) } as const;
}
export type Theme = ReturnType<typeof useTheme>;
