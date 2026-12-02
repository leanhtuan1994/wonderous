import { en } from './en';
import { zh } from './zh';
import { buildWonders } from './wonders';
import { globalEvents } from './global-events';
import type { Locale, LocaleStrings, StringKey, TimelineEvent } from './types';

export type * from './types';
export { collectibles, highlights } from './museum';

export const strings: Record<Locale, LocaleStrings> = { en, zh };

export function t(locale: Locale, key: StringKey, params: Record<string, number | string> = {}): string {
  return strings[locale][key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    params[name] === undefined ? placeholder : String(params[name]),
  );
}

const wonders: Partial<Record<Locale, ReturnType<typeof buildWonders>>> = {};

export function getWonders(locale: Locale) {
  return wonders[locale] ??= buildWonders(strings[locale]);
}

export const timelineStartYear = -3000;
export const timelineEndYear = 2200;

export function getTimelineEvents(locale: Locale): TimelineEvent[] {
  return [
    ...globalEvents(strings[locale]),
    ...getWonders(locale).map(wonder => ({
      year: wonder.startYr,
      description: t(locale, 'timelineLabelConstruction', { title: wonder.title }),
    })),
  ];
}

export function photoUrl(id: string, width: 400 | 800 | 1200 | 1600 | 2400 = 800): string {
  return `https://www.wonderous.info/unsplash/${id}-${width}.jpg`;
}

export function artifactImageUrl(id: string | number, size: 'small' | 'medium' | 'full' = 'full'): string {
  const suffix = { small: '_600', medium: '_2000', full: '' }[size];
  return `https://www.wonderous.info/met/${id}${suffix}.jpg`;
}
