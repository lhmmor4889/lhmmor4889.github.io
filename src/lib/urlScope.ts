import type { PostNode, ViewMode } from '../types/node';

export interface UrlScopeState {
  view: ViewMode;
  nodeIds: string[] | null;
  isLocked: boolean;
  initialCurate: boolean;
  label: string;
}

export function parseScopeFromUrl(search: string = window.location.search): UrlScopeState {
  const params = new URLSearchParams(search);

  const rawView = params.get('view');
  const view: ViewMode = rawView === 'mindmap' ? 'mindmap' : 'timeline';

  const isLocked = params.get('lock') === '1' || params.get('lock') === 'true';
  const initialCurate = !isLocked && params.get('mode') === 'curate';

  const rawNodes = params.get('nodes');
  const nodeIds = rawNodes
    ? rawNodes
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
    : null;

  const label = (params.get('label') ?? '').trim();

  return {
    view,
    nodeIds: nodeIds && nodeIds.length > 0 ? nodeIds : null,
    isLocked,
    initialCurate,
    label,
  };
}

export function filterPostsByScope(
  allPosts: PostNode[],
  nodeIds: string[] | null,
): PostNode[] {
  if (!nodeIds || nodeIds.length === 0) {
    return allPosts;
  }

  const allowedSet = new Set(nodeIds);
  const filtered = allPosts.filter((post) => allowedSet.has(post.id));
  if (filtered.length === 0) {
    return allPosts;
  }

  // 스코프 밖의 끊어진 링크는 정리해 외부 열람자에게 닫힌 그래프만 노출
  const validIds = new Set(filtered.map((p) => p.id));
  return filtered.map((post) => ({
    ...post,
    links: post.links.filter((linkId) => validIds.has(linkId)),
  }));
}

export function buildLockedShareUrl(options: {
  view: ViewMode;
  nodeIds: string[];
  label?: string;
}): string {
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams();
  params.set('view', options.view);
  params.set('nodes', options.nodeIds.join(','));
  params.set('lock', '1');
  if (options.label && options.label.trim()) {
    params.set('label', options.label.trim());
  }
  return `${baseUrl}?${params.toString()}`;
}
