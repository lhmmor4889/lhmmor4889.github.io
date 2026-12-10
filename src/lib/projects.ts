import { GENRE_META } from './markdown';
import type { PostGenre, PostNode } from '../types/node';

export interface CardTheme {
  bg: string;
  fg: string;
  muted: string;
  line: string;
  panel: string;
  dark: boolean;
}

const THEMES = {
  teal: {
    bg: '#0F3B37',
    fg: '#F1FBF8',
    muted: 'rgba(241, 251, 248, 0.64)',
    line: 'rgba(241, 251, 248, 0.16)',
    panel: 'rgba(255, 255, 255, 0.05)',
    dark: true,
  },
  paper: {
    bg: '#FFFFFF',
    fg: '#111214',
    muted: '#62666D',
    line: '#E6E6E1',
    panel: '#F6F6F3',
    dark: false,
  },
  ink: {
    bg: '#131518',
    fg: '#F4F4F1',
    muted: 'rgba(244, 244, 241, 0.58)',
    line: 'rgba(255, 255, 255, 0.12)',
    panel: 'rgba(255, 255, 255, 0.04)',
    dark: true,
  },
  mist: {
    bg: '#DCE6EE',
    fg: '#0E2233',
    muted: '#4A5E70',
    line: 'rgba(14, 34, 51, 0.14)',
    panel: 'rgba(255, 255, 255, 0.45)',
    dark: false,
  },
  stone: {
    bg: '#E9E6DF',
    fg: '#1C1B18',
    muted: '#66625A',
    line: 'rgba(28, 27, 24, 0.13)',
    panel: 'rgba(255, 255, 255, 0.45)',
    dark: false,
  },
  night: {
    bg: '#0B1B33',
    fg: '#EEF5FF',
    muted: 'rgba(238, 245, 255, 0.62)',
    line: 'rgba(238, 245, 255, 0.14)',
    panel: 'rgba(255, 255, 255, 0.05)',
    dark: true,
  },
  sand: {
    bg: '#F1E6D2',
    fg: '#2A1D0C',
    muted: '#6E5B40',
    line: 'rgba(42, 29, 12, 0.14)',
    panel: 'rgba(255, 255, 255, 0.4)',
    dark: false,
  },
  sage: {
    bg: '#DCE6D5',
    fg: '#14241A',
    muted: '#4E6152',
    line: 'rgba(20, 36, 26, 0.14)',
    panel: 'rgba(255, 255, 255, 0.42)',
    dark: false,
  },
} satisfies Record<string, CardTheme>;

type ThemeName = keyof typeof THEMES;

/** 장르별로 돌려 쓰는 카드 테마 (같은 장르 안에서도 카드가 서로 달라 보이게) */
const GENRE_THEMES: Record<PostGenre, ThemeName[]> = {
  health: ['teal', 'paper', 'ink', 'mist', 'stone'],
  bioinfo: ['night', 'mist'],
  diagnosis: ['sand', 'ink'],
  quality: ['sage', 'paper'],
};

export interface ProjectEntry {
  kind: 'project';
  id: string;
  post: PostNode;
  /** 날짜 오름차순 일련번호 (1부터) */
  no: number;
  theme: CardTheme;
  /** 테마 명암에 맞춘 장르 포인트 색 */
  accent: string;
}

/** 스택 맨 앞의 표지 카드 (소개·연락처) */
export interface CoverEntry {
  kind: 'cover';
  id: 'cover';
}

export const COVER_ENTRY: CoverEntry = { kind: 'cover', id: 'cover' };

export type StackEntry = CoverEntry | ProjectEntry;

/** 날짜 오름차순 글 목록 → 최신 글이 맨 앞에 오는 카드 엔트리 목록 */
export function buildEntries(postsAsc: PostNode[]): ProjectEntry[] {
  const seen: Record<PostGenre, number> = { health: 0, bioinfo: 0, diagnosis: 0, quality: 0 };

  const entries = postsAsc.map((post, idx) => {
    const pool = GENRE_THEMES[post.genre];
    const theme = THEMES[pool[seen[post.genre] % pool.length]];
    seen[post.genre] += 1;
    const genre = GENRE_META[post.genre];
    return {
      kind: 'project' as const,
      id: post.id,
      post,
      no: idx + 1,
      theme,
      accent: theme.dark ? genre.color : genre.ink,
    };
  });

  return entries.reverse();
}

export function padNo(no: number): string {
  return String(no).padStart(2, '0');
}

export function formatDate(date: string, withDay = true): string {
  const [y, m, d] = date.split('-');
  return withDay ? `${y}.${m}.${d}` : `${y}.${m}`;
}
