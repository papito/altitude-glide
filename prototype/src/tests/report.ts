import { Share } from 'react-native';
import { createStore } from '@/store';

export const sections = ['Device', 'Local network permission', 'Server address', 'Login header on images', 'Video', 'Formats', 'What the server saw', 'Errors that nothing catches'] as const;
export type SectionName = (typeof sections)[number];

/** Every result is a line of text here, so that the screen and the shared report can't differ. */
const report = createStore(Object.fromEntries(sections.map((name) => [name, [] as string[]])) as Record<SectionName, string[]>);

export const useLines = (section: SectionName) => report.use((all) => all[section]);
export const add = (section: SectionName, line: string) => report.set({ [section]: [...report.get()[section], line] });
export const replace = (section: SectionName, lines: string[]) => report.set({ [section]: lines });
export const share = () =>
  Share.share({ title: 'Glide phone tests', message: sections.map((name) => `## ${name}\n\n${report.get()[name].join('\n') || 'Not run.'}`).join('\n\n') });

export const stamp = (at = new Date()) => `${at.toTimeString().slice(0, 8)}.${String(at.getMilliseconds()).padStart(3, '0')}`;

function show(value: unknown) {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Everything that an error carries. On iOS, Expo passes on no error code, so the text may be all that Glide gets. */
export function describe(error: unknown, indent = '  '): string {
  if (typeof error !== 'object' || error === null) return String(error);
  const e = error as Record<string, unknown>;
  const rest = Object.getOwnPropertyNames(e).filter((key) => !['name', 'message', 'code', 'cause', 'stack'].includes(key));
  return [
    `name: ${e.name}`,
    `message: ${e.message}`,
    e.code !== undefined && `code: ${e.code}`,
    ...rest.map((key) => `${key}: ${show(e[key])}`),
    e.cause !== undefined && `cause:\n${indent}  ${describe(e.cause, `${indent}  `)}`,
  ].filter(Boolean).join(`\n${indent}`);
}
