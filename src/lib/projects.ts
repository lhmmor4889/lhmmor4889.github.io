import type { FolderCategory, FolderDoc } from '../types/folder';

export interface CardTheme {
  /** 폴더 면 */
  bg: string;
  /** 제목·주 글자 */
  fg: string;
  /** 보조 글자 (면 위 대비 4.5:1 이상) */
  muted: string;
  /** 구분선 */
  line: string;
  /** 그래픽 패널 바탕 */
  panel: string;
  /** 탭 카테고리 칩 바탕 */
  chip: string;
  /** 포인트 — 핵심 수치 · 장식 그래픽 · 탭 점 */
  accent: string;
  dark: boolean;
  /** (선택) 폴더 실루엣 테두리 단색 — 없으면 위가 밝고 아래가 짙은 종이 두께 그라데이션 */
  edge?: string;
}

/**
 * 카드 팔레트 — 표지(딥 포레스트 차콜 #121814 + 라임 #C8F169)와 어울리는 차분한 매트 아카이브 톤.
 * 쨍한 원색 없이 종이·돌·안개 같은 바탕에 짙은 녹·청록 계열 포인트 한 가지씩. 어두운 면(slate)만 밝은 라임 포인트.
 * 글자·보조 글자·포인트 대비는 모두 WCAG 4.5:1 이상.
 */
const THEMES = {
  /** 오프 화이트 */
  offwhite: {
    bg: '#F7F7F3',
    fg: '#141815',
    muted: '#5C625D',
    line: 'rgba(20, 24, 21, 0.1)',
    panel: '#EFEFEA',
    chip: 'rgba(20, 24, 21, 0.06)',
    accent: '#1F6E58',
    dark: false,
  },
  /** 딥 슬레이트 차콜 */
  slate: {
    bg: '#1B2226',
    fg: '#F2F4F3',
    muted: 'rgba(242, 244, 243, 0.68)',
    line: 'rgba(242, 244, 243, 0.12)',
    panel: 'rgba(255, 255, 255, 0.05)',
    chip: 'rgba(242, 244, 243, 0.1)',
    accent: '#8CE07A',
    dark: true,
  },
  /** 웜 샌드 페이퍼 */
  sand: {
    bg: '#EAE5D9',
    fg: '#1A1917',
    muted: '#5E5A50',
    line: 'rgba(26, 25, 23, 0.12)',
    panel: 'rgba(255, 255, 255, 0.4)',
    chip: 'rgba(26, 25, 23, 0.07)',
    accent: '#3D5A45',
    dark: false,
  },
  /** 쿨 미스트 그레이 */
  mist: {
    bg: '#E2E6E8',
    fg: '#161A1D',
    muted: '#535B60',
    line: 'rgba(22, 26, 29, 0.12)',
    panel: 'rgba(255, 255, 255, 0.42)',
    chip: 'rgba(22, 26, 29, 0.07)',
    accent: '#2B5468',
    dark: false,
  },
  /** 뮤트 올리브 웜 그레이 (LAIDD) */
  olive: {
    bg: '#E6E6DF',
    fg: '#181A17',
    muted: '#575A52',
    line: 'rgba(24, 26, 23, 0.12)',
    panel: 'rgba(255, 255, 255, 0.4)',
    chip: 'rgba(24, 26, 23, 0.07)',
    accent: '#3A5A40',
    dark: false,
  },
  /** 뮤트 세이지 스톤 */
  stone: {
    bg: '#DFE4DC',
    fg: '#171C18',
    muted: '#535A52',
    line: 'rgba(23, 28, 24, 0.12)',
    panel: 'rgba(255, 255, 255, 0.4)',
    chip: 'rgba(23, 28, 24, 0.07)',
    accent: '#2F5D46',
    dark: false,
  },
} satisfies Record<string, CardTheme>;

type ThemeName = keyof typeof THEMES;

/** 폴더별 색 */
const THEME_BY_ID: Record<string, ThemeName> = {
  fitif: 'offwhite',
  yuzenzaro: 'slate',
  'woori-bio': 'sand',
  'hy-gmp': 'mist',
  'mirae-kdt': 'stone',
  'laidd-bio': 'olive',
};
/** 새 폴더(위 표에 없는 id)는 차례로 이 색을 받는다 */
const THEME_FALLBACK: ThemeName[] = ['sand', 'offwhite', 'mist', 'stone'];

/**
 * 표지 폴더 — 딥 포레스트 차콜 바탕에 애시드 라임 포인트 (피그마 표지 시안).
 * 라임 #C8F169 · 차콜 #121814 는 View 커서 배지 등 화면 공통 포인트 색이기도 하다 (index.css --lime · --forest).
 */
export const COVER_THEME: CardTheme = {
  bg: '#121814',
  fg: '#F4F5F0',
  muted: 'rgba(244, 245, 240, 0.58)',
  line: 'rgba(244, 245, 240, 0.1)',
  panel: 'rgba(255, 255, 255, 0.025)',
  chip: 'rgba(200, 241, 105, 0.1)',
  accent: '#C8F169',
  dark: true,
  edge: 'rgba(200, 241, 105, 0.14)',
};

/** 좌측 레일 카테고리 — 00 표지 · 01 프로젝트 · 02 경력 · 교육 (key 'all' = 표지 카드로 이동) */
export type CategoryKey = 'all' | FolderCategory;

export interface CategoryMeta {
  key: CategoryKey;
  no: string;
  label: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { key: 'all', no: '00', label: '표지' },
  { key: 'project', no: '01', label: '프로젝트' },
  { key: 'career', no: '02', label: '경력 · 교육' },
];

export const CATEGORY_LABEL: Record<CategoryKey, string> = {
  all: '00 표지',
  project: '01 프로젝트',
  career: '02 경력 · 교육',
};

/** 스택 맨 앞의 표지 카드 (소개·연락처) */
export interface CoverEntry {
  kind: 'cover';
  id: 'cover';
  no: 0;
  category: 'all';
}

export interface FolderEntry {
  kind: 'folder';
  id: string;
  doc: FolderDoc;
  /** 스택 순서 번호 (표지 00 다음부터 01…) */
  no: number;
  category: FolderCategory;
  theme: CardTheme;
}

export type StackEntry = CoverEntry | FolderEntry;

export const COVER_ENTRY: CoverEntry = { kind: 'cover', id: 'cover', no: 0, category: 'all' };

/** 표지 → 프로젝트 → 경력 · 교육 (카테고리 안은 최신순, getAllFolders) — 맨 끝에서 다시 표지로 이어진다 */
export function buildStack(folders: FolderDoc[]): StackEntry[] {
  const list: FolderEntry[] = folders.map((doc, idx) => ({
    kind: 'folder',
    id: doc.id,
    doc,
    no: idx + 1,
    category: doc.category,
    theme: THEMES[THEME_BY_ID[doc.id] ?? THEME_FALLBACK[idx % THEME_FALLBACK.length]],
  }));
  return [COVER_ENTRY, ...list];
}

export function padNo(no: number): string {
  return String(no).padStart(2, '0');
}

/** 표지·ABOUT 서랍의 포트폴리오 연도 — 보는 사람의 현재 연도 (2027년이 되면 2027) */
export function currentYear(): string {
  return String(new Date().getFullYear());
}

/** 폴더 탭의 시기 표기 — 기간 구분자는 en dash 로 통일 */
export function entryTime(entry: StackEntry): string {
  if (entry.kind === 'cover') return currentYear();
  const time = entry.doc.time?.trim();
  return time ? time.replace(/\s*[~–—]\s*|\s+-\s+/, ' – ') : '—';
}

/** 폴더 탭에 쓰는 짧은 시기 — 끝의 괄호 보충(근무 기간 등)은 떼어 낸다.
    예: `2024.04 – 2026.01 (1년 10개월)` → `2024.04 – 2026.01`. 전체 표기는 상세 패널 머리에 그대로 나온다. */
export function entryTabTime(entry: StackEntry): string {
  return entryTime(entry).replace(/\s*\([^()]*\)\s*$/, '');
}

/** public 폴더 기준 경로 → 배포 경로(base) 를 붙인 URL */
export function assetUrl(path: string): string {
  if (/^(https?:)?\/\//.test(path)) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`;
}
