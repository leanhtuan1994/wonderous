import type { en } from './en';

export type Locale = 'en' | 'zh';
export type LocaleStrings = typeof en;
export type StringKey = keyof LocaleStrings;

export type WonderId =
  | 'greatWall'
  | 'petra'
  | 'colosseum'
  | 'chichenItza'
  | 'machuPicchu'
  | 'tajMahal'
  | 'christRedeemer'
  | 'pyramidsGiza';

export interface TimelineEvent {
  year: number;
  description: string;
}

export interface SearchEntry {
  year: number;
  id: number;
  title: string;
  keywords: string;
  aspectRatio: number;
}

export interface Collectible {
  wonder: WonderId;
  artifactId: string;
  title: string;
  iconName: 'jewelry' | 'picture' | 'scroll' | 'statue' | 'textile' | 'vase';
}

export interface Highlight {
  wonder: WonderId;
  artifactId: string;
  title: string;
  culture: string;
  date: string;
}

export interface Wonder {
  id: WonderId;
  type: WonderId;
  bgColor: string;
  fgColor: string;
  title: string;
  subTitle: string;
  regionTitle: string;
  videoId: string;
  startYr: number;
  endYr: number;
  artifactStartYr: number;
  artifactEndYr: number;
  artifactCulture: string;
  artifactGeolocation: string;
  lat: number;
  lng: number;
  unsplashCollectionId: string;
  pullQuote1Top: string;
  pullQuote1Bottom: string;
  pullQuote1Author: string;
  pullQuote2: string;
  pullQuote2Author: string;
  callout1: string;
  callout2: string;
  videoCaption: string;
  mapCaption: string;
  historyInfo1: string;
  historyInfo2: string;
  constructionInfo1: string;
  constructionInfo2: string;
  locationInfo1: string;
  locationInfo2: string;
  highlightArtifacts: string[];
  hiddenArtifacts: string[];
  events: TimelineEvent[];
  photos: string[];
  facts: string[];
  imageIds: string[];
  searchSuggestions: string[];
  searchData: SearchEntry[];
}
