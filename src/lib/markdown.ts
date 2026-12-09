import type { PostCategory, PostNode } from '../types/node';

export const CATEGORY_COLOR: Record<PostCategory, string> = {
  FITIF: '#0F766E',
  유전자로: '#0369A1',
  Engineering: '#475569',
};

function parseArray(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) {
    return trimmed ? [trimmed.replace(/^['"]|['"]$/g, '')] : [];
  }
  const inner = trimmed.slice(1, -1).trim();
  if (!inner) return [];
  return inner
    .split(',')
    .map((item) => item.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
}

function parseFrontmatter(rawFile: string): {
  meta: Record<string, string>;
  content: string;
} {
  const normalized = rawFile.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { meta: {}, content: normalized.trim() };
  }

  const [, yamlBlock, body] = match;
  const meta: Record<string, string> = {};

  for (const line of yamlBlock.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    const value = trimmed.slice(colonIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    meta[key] = value;
  }

  return { meta, content: body.trim() };
}

function normalizeCategory(value?: string): PostCategory {
  if (value === 'FITIF' || value === '유전자로' || value === 'Engineering') {
    return value;
  }
  return 'Engineering';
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

    return {
      id: meta.id || fallbackId,
      title: meta.title || fallbackId,
      date: meta.date || '2026-01-01',
      category: normalizeCategory(meta.category),
      tags: parseArray(meta.tags || '[]'),
      links: parseArray(meta.links || '[]'),
      metric: meta.metric || undefined,
      summary: meta.summary || '',
      content,
    };
  });

  return posts.sort((a, b) => a.date.localeCompare(b.date));
}
