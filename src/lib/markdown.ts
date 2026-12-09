import type { PostCategory, PostGenre, PostNode } from '../types/node';

export const CATEGORY_COLOR: Record<PostCategory, string> = {
  FITIF: '#0F766E',
  유전자로: '#0369A1',
  Engineering: '#475569',
};

export interface GenreMeta {
  /** 원 숫자 표기 (①~④) */
  index: string;
  /** 클러스터 전체 라벨 */
  label: string;
  /** 칩·카드용 짧은 라벨 */
  short: string;
  /** 다크 무대(#0F172A) 위에서 쓰는 밝은 포인트 색 */
  color: string;
  /** 흰 배경 위에서 쓰는 진한 글자 색 */
  ink: string;
}

export const GENRE_ORDER: PostGenre[] = ['health', 'bioinfo', 'diagnosis', 'quality'];

export const GENRE_META: Record<PostGenre, GenreMeta> = {
  health: {
    index: '①',
    label: '디지털 헬스케어·임상데이터',
    short: '헬스케어·임상',
    color: '#5EEAD4',
    ink: '#0F766E',
  },
  bioinfo: {
    index: '②',
    label: '바이오인포매틱스·유전체',
    short: '바이오인포·유전체',
    color: '#7DD3FC',
    ink: '#0369A1',
  },
  diagnosis: {
    index: '③',
    label: '가축질병 진단·검역',
    short: '진단·검역',
    color: '#FCD34D',
    ink: '#B45309',
  },
  quality: {
    index: '④',
    label: '스마트품질·종자·그린바이오',
    short: '품질·종자',
    color: '#86EFAC',
    ink: '#15803D',
  },
};

type MetaValue = string | string[];

function stripQuotes(value: string): string {
  return value.trim().replace(/^['"]|['"]$/g, '');
}

/** `[a, b]` 인라인 배열과 YAML 블록 리스트(`- a`) 모두 지원 */
function parseArray(raw: MetaValue | undefined): string[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) return raw.map(stripQuotes).filter(Boolean);

  const trimmed = raw.trim();
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) {
    return trimmed ? [stripQuotes(trimmed)] : [];
  }
  const inner = trimmed.slice(1, -1).trim();
  if (!inner) return [];
  return inner.split(',').map(stripQuotes).filter(Boolean);
}

function asString(raw: MetaValue | undefined): string {
  return typeof raw === 'string' ? raw : '';
}

function parseFrontmatter(rawFile: string): {
  meta: Record<string, MetaValue>;
  content: string;
} {
  const normalized = rawFile.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { meta: {}, content: normalized.trim() };
  }

  const [, yamlBlock, body] = match;
  const meta: Record<string, MetaValue> = {};
  let listKey: string | null = null;

  for (const line of yamlBlock.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const listItem = trimmed.match(/^-\s+(.*)$/);
    if (listItem && listKey) {
      (meta[listKey] as string[]).push(stripQuotes(listItem[1]));
      continue;
    }

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    const value = trimmed.slice(colonIdx + 1).trim();

    if (value === '') {
      meta[key] = [];
      listKey = key;
    } else {
      meta[key] = stripQuotes(value);
      listKey = null;
    }
  }

  return { meta, content: body.trim() };
}

function normalizeCategory(value?: string): PostCategory {
  if (value === 'FITIF' || value === '유전자로' || value === 'Engineering') {
    return value;
  }
  return 'Engineering';
}

function normalizeGenre(value: string, category: PostCategory): PostGenre {
  if ((GENRE_ORDER as string[]).includes(value)) {
    return value as PostGenre;
  }
  return category === '유전자로' ? 'bioinfo' : 'health';
}

const rawModules = import.meta.glob<string>('/src/content/posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

export function getAllPosts(): PostNode[] {
  const posts: PostNode[] = Object.entries(rawModules).map(([filePath, raw]) => {
    const fallbackId = filePath.split('/').pop()?.replace(/\.md$/, '') ?? 'unknown';
    const { meta, content } = parseFrontmatter(raw);
    const category = normalizeCategory(asString(meta.category));

    return {
      id: asString(meta.id) || fallbackId,
      title: asString(meta.title) || fallbackId,
      date: asString(meta.date) || '2026-01-01',
      category,
      genre: normalizeGenre(asString(meta.genre), category),
      tags: parseArray(meta.tags),
      links: parseArray(meta.links),
      metric: asString(meta.metric) || undefined,
      summary: asString(meta.summary),
      content,
    };
  });

  return posts.sort((a, b) => a.date.localeCompare(b.date));
}
