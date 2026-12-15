import { applyGraduation } from './graduation';
import type { FolderCategory, FolderDoc, FolderLink, FolderTab } from '../types/folder';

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

/* ── 한국어 굵게(**) 보정 ──
   CommonMark 은 닫는 ** 바로 앞이 문장부호이고 바로 뒤가 글자면 닫는 기호로 보지 않는다.
   그래서 `**미래 eGFR(회귀)**과` 처럼 괄호로 끝나는 굵은 글씨 뒤에 조사가 붙으면 ** 가 그대로 보인다.
   그런 자리에만 보이지 않는 단어 결합 문자(&#8288;)를 끼워 넣는다 — & 가 문장부호라 규칙을 만족하고,
   화면에는 아무것도 보이지 않으며 줄바꿈도 생기지 않는다. 여는 ** 도 같은 방식으로 맞춘다. */
const PUNCT = /[\p{P}\p{S}]/u;
const SPACE = /\s/u;
const WORD_JOINER = '&#8288;';

function isWordChar(ch: string | undefined): boolean {
  return ch !== undefined && !SPACE.test(ch) && !PUNCT.test(ch);
}

function fixCjkEmphasisLine(line: string): string {
  if (!line.includes('**')) return line;
  // 인라인 코드 안의 ** 는 건드리지 않는다
  const code: [number, number][] = [];
  for (const m of line.matchAll(/(`+)[^`]*?\1/g)) code.push([m.index, m.index + m[0].length]);
  const inCode = (i: number) => code.some(([a, b]) => i >= a && i < b);

  const runs: number[] = [];
  for (let i = 0; i < line.length - 1; i += 1) {
    if (line[i] === '*' && line[i + 1] === '*' && line[i - 1] !== '*' && line[i + 2] !== '*' && !inCode(i)) {
      runs.push(i);
      i += 1;
    }
  }

  const inserts: number[] = [];
  for (let k = 0; k + 1 < runs.length; k += 2) {
    const open = runs[k];
    const close = runs[k + 1];
    if (isWordChar(line[open - 1]) && PUNCT.test(line[open + 2] ?? ' ')) inserts.push(open);
    if (PUNCT.test(line[close - 1] ?? ' ') && isWordChar(line[close + 2])) inserts.push(close + 2);
  }
  let out = line;
  for (const at of inserts.sort((a, b) => b - a)) out = out.slice(0, at) + WORD_JOINER + out.slice(at);
  return out;
}

function fixCjkEmphasis(markdown: string): string {
  let fenced = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
      return fenced ? line : fixCjkEmphasisLine(line);
    })
    .join('\n');
}

/** 본문을 `# 제목` 단위로 나눠 상세 패널의 인덱스 탭으로 */
function splitTabs(content: string): FolderTab[] {
  const tabs: FolderTab[] = [];
  let current: { label: string; lines: string[] } | null = null;
  for (const line of content.split('\n')) {
    const heading = line.match(/^#\s+(.+?)\s*$/);
    if (heading) {
      if (current) tabs.push({ label: current.label, content: current.lines.join('\n').trim() });
      current = { label: heading[1], lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) tabs.push({ label: current.label, content: current.lines.join('\n').trim() });
  return tabs.map((t) => ({ ...t, content: fixCjkEmphasis(t.content) }));
}

/** `라벨 | 주소` 또는 `라벨 | 주소 | 설명` 형식의 링크 목록 */
function parseLinks(raw: MetaValue | undefined): FolderLink[] {
  return parseArray(raw)
    .map((item) => {
      const [label, href, description] = item.split('|').map((s) => s.trim());
      return { label, href, description: description || undefined };
    })
    .filter((l) => l.label && l.href);
}

function pick<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

const rawModules = import.meta.glob<string>('/src/content/folders/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const ONGOING = /현재|재직|진행/;

/**
 * `time` 의 시작·끝 시점 → 비교용 숫자 (YYYYMMDD).
 * 연월만 있으면 시작은 그 달 1일, 끝은 그 달 말일로 본다. 끝이 '현재'·'재직'·'진행' 이면 가장 최근으로 본다.
 * 끝의 괄호 보충(`(1년 10개월)`)은 날짜가 아니므로 떼고 읽는다. 날짜가 없으면 맨 뒤로 간다.
 */
function timeRange(time: string | undefined): { start: number; end: number } {
  const text = (time ?? '').replace(/\([^()]*\)/g, '');
  const dates = [...text.matchAll(/(\d{4})(?:\.(\d{1,2}))?(?:\.(\d{1,2}))?/g)];
  if (dates.length === 0) return { start: 0, end: 0 };
  const key = (m: RegExpMatchArray, isEnd: boolean) =>
    Number(m[1]) * 10000 + (m[2] ? Number(m[2]) : isEnd ? 12 : 1) * 100 + (m[3] ? Number(m[3]) : isEnd ? 31 : 1);
  return {
    start: key(dates[0], false),
    end: ONGOING.test(text) ? Number.MAX_SAFE_INTEGER : key(dates[dates.length - 1], true),
  };
}

/**
 * 모든 폴더 — 프로젝트 먼저(좌측 레일 묶음), 카테고리 안에서는 최신순:
 * 시작 시점이 늦은 것 → 같으면 끝 시점이 늦은 것 → 그래도 같으면 order 작은 것.
 */
export function getAllFolders(): FolderDoc[] {
  const folders: FolderDoc[] = Object.entries(rawModules).map(([filePath, raw]) => {
    const fallbackId = filePath.split('/').pop()?.replace(/\.md$/, '') ?? 'unknown';
    const { meta, content } = parseFrontmatter(applyGraduation(raw));
    const category = pick<FolderCategory>(asString(meta.category), ['project', 'career'], 'project');
    const id = asString(meta.id) || fallbackId;

    return {
      id,
      category,
      order: Number(asString(meta.order)) || 99,
      name: asString(meta.name) || id,
      title: asString(meta.title) || id,
      time: asString(meta.time) || undefined,
      tag: asString(meta.tag),
      metric: asString(meta.metric) || undefined,
      summary: asString(meta.summary),
      tags: parseArray(meta.tags),
      highlights: parseArray(meta.highlights),
      flow: parseArray(meta.flow),
      video: asString(meta.video) || undefined,
      poster: asString(meta.poster) || undefined,
      image: asString(meta.image) || undefined,
      links: parseLinks(meta.links),
      related: parseArray(meta.related),
      tabs: splitTabs(content),
      draft: asString(meta.draft) === 'true',
    };
  });

  const rank: Record<FolderCategory, number> = { project: 0, career: 1 };
  return folders
    .map((doc) => ({ doc, ...timeRange(doc.time) }))
    .sort(
      (a, b) =>
        rank[a.doc.category] - rank[b.doc.category] || b.start - a.start || b.end - a.end || a.doc.order - b.doc.order,
    )
    .map(({ doc }) => doc);
}
