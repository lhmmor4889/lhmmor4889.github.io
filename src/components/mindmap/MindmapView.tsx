import { useEffect, useMemo, useRef, useState } from 'react';
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  BoxSelect,
  Hand,
  Link2,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { GENRE_META, GENRE_ORDER } from '../../lib/markdown';
import type { PostGenre, PostNode } from '../../types/node';

interface MindmapViewProps {
  posts: PostNode[];
  activePostId?: string;
  onFocusPost: (post: PostNode) => void;
  onOpenPost: (post: PostNode) => void;
  isCurateMode: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onSetSelectedIds: (ids: string[]) => void;
}

interface SimNode extends SimulationNodeDatum {
  id: string;
  post: PostNode;
  degree: number;
  radius: number;
  x: number;
  y: number;
}

interface SimEdge extends SimulationLinkDatum<SimNode> {
  id: string;
  kind: 'direct' | 'implicit';
  sourceId: string;
  targetId: string;
  crossGenre: boolean;
}

interface TransformState {
  x: number;
  y: number;
  k: number;
}

interface MarqueeBox {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  additive: boolean;
}

interface ClusterZone {
  genre: PostGenre;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  count: number;
}

/** 상단 안내 패널·하단 컨트롤과 겹치지 않도록 클러스터 구역을 배치할 여백 */
const ZONE_INSET = { top: 112, bottom: 72, side: 18, gap: 14 };
/** 구역 경계 안쪽에서 노드(라벨 포함)가 머무를 패딩 */
const ZONE_PAD = { x: 64, top: 62, bottom: 48 };

const STAGE_TEXT = '#F1F5F9';
const STAGE_MUTED = '#94A3B8';
const STAGE_BG = '#0F172A';
const ACCENT = '#5EEAD4';
const ACCENT_DEEP = '#0F766E';

function normalizedShares(weights: number[], minShare: number): number[] {
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => w / total);
  if (raw.length <= 1) return raw;
  const clamped = raw.map((s) => Math.max(minShare, s));
  const clampedTotal = clamped.reduce((a, b) => a + b, 0);
  return clamped.map((s) => s / clampedTotal);
}

/**
 * 존재하는 장르만으로 2열 그리드(4개면 2x2)를 만들고,
 * 노드 수가 많은 장르가 더 넓은 면적을 갖도록 행·열 비율을 가중한다.
 */
function computeZones(
  width: number,
  height: number,
  counts: Map<PostGenre, number>,
): Map<PostGenre, ClusterZone> {
  const genres = GENRE_ORDER.filter((g) => (counts.get(g) ?? 0) > 0);
  const zones = new Map<PostGenre, ClusterZone>();
  if (genres.length === 0) return zones;

  const cols = genres.length <= 2 ? genres.length : 2;
  const rows: PostGenre[][] = [];
  for (let i = 0; i < genres.length; i += cols) {
    rows.push(genres.slice(i, i + cols));
  }

  const weight = (g: PostGenre) => Math.pow(Math.max(counts.get(g) ?? 1, 1), 0.55);
  const { top, bottom, side, gap } = ZONE_INSET;
  const availW = Math.max(240, width - side * 2);
  const availH = Math.max(200, height - top - bottom - gap * (rows.length - 1));
  const rowShares = normalizedShares(
    rows.map((row) => Math.max(...row.map(weight))),
    0.36,
  );

  let y = top;
  rows.forEach((row, ri) => {
    const h = availH * rowShares[ri];
    const rowW = availW - gap * (row.length - 1);
    const colShares = normalizedShares(row.map(weight), 0.3);
    let x = side;
    row.forEach((genre, ci) => {
      const w = rowW * colShares[ci];
      zones.set(genre, {
        genre,
        x,
        y,
        w,
        h,
        cx: x + w / 2,
        cy: y + h / 2 + 8,
        count: counts.get(genre) ?? 0,
      });
      x += w + gap;
    });
    y += h + gap;
  });

  return zones;
}

function clampToZone(node: SimNode, zone: ClusterZone | undefined) {
  if (!zone) return;
  const x0 = zone.x + ZONE_PAD.x;
  const x1 = zone.x + zone.w - ZONE_PAD.x;
  const y0 = zone.y + ZONE_PAD.top;
  const y1 = zone.y + zone.h - ZONE_PAD.bottom;
  node.x = x0 > x1 ? zone.cx : Math.min(x1, Math.max(x0, node.x));
  node.y = y0 > y1 ? zone.cy : Math.min(y1, Math.max(y0, node.y));
}

function buildGraphData(posts: PostNode[]) {
  const postMap = new Map(posts.map((p) => [p.id, p]));
  const edgeMap = new Map<string, SimEdge>();
  const degreeMap = new Map<string, number>();

  for (const p of posts) {
    degreeMap.set(p.id, 0);
  }

  const pairKey = (a: string, b: string) => (a < b ? `${a}__${b}` : `${b}__${a}`);

  for (const post of posts) {
    for (const targetId of post.links) {
      const target = postMap.get(targetId);
      if (targetId === post.id || !target) continue;
      const key = pairKey(post.id, targetId);
      if (!edgeMap.has(key)) {
        edgeMap.set(key, {
          id: key,
          source: post.id,
          target: targetId,
          sourceId: post.id,
          targetId,
          kind: 'direct',
          crossGenre: post.genre !== target.genre,
        });
        degreeMap.set(post.id, (degreeMap.get(post.id) ?? 0) + 1);
        degreeMap.set(targetId, (degreeMap.get(targetId) ?? 0) + 1);
      }
    }
  }

  for (let i = 0; i < posts.length; i++) {
    for (let j = i + 1; j < posts.length; j++) {
      const a = posts[i];
      const b = posts[j];
      const key = pairKey(a.id, b.id);
      if (edgeMap.has(key)) continue;

      const sharedTag = a.tags.some((t) => b.tags.includes(t));
      if (sharedTag || a.genre === b.genre) {
        edgeMap.set(key, {
          id: key,
          source: a.id,
          target: b.id,
          sourceId: a.id,
          targetId: b.id,
          kind: 'implicit',
          crossGenre: a.genre !== b.genre,
        });
      }
    }
  }

  return { edges: Array.from(edgeMap.values()), degreeMap };
}

export function MindmapView({
  posts,
  activePostId,
  onFocusPost,
  onOpenPost,
  isCurateMode,
  selectedIds,
  onToggleSelect,
  onSetSelectedIds,
}: MindmapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const simRef = useRef<Simulation<SimNode, SimEdge> | null>(null);

  const [size, setSize] = useState({ width: 1080, height: 640 });
  const [nodes, setNodes] = useState<SimNode[]>([]);
  const [edges, setEdges] = useState<SimEdge[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [genreFilter, setGenreFilter] = useState<'ALL' | PostGenre>('ALL');
  const [transform, setTransform] = useState<TransformState>({ x: 0, y: 0, k: 1 });
  const [layoutSeed, setLayoutSeed] = useState(0);

  // 큐레이션 모드 내부 도구: 'marquee'(영역 드래그) 기본 활성 vs 'pan'(이동)
  const [curateTool, setCurateTool] = useState<'marquee' | 'pan'>('marquee');
  const [marquee, setMarquee] = useState<MarqueeBox | null>(null);
  const marqueeRef = useRef<MarqueeBox | null>(null);

  const dragNodeRef = useRef<{
    node: SimNode;
    startClientX: number;
    startClientY: number;
    moved: boolean;
  } | null>(null);

  const panRef = useRef<{
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const [isPanning, setIsPanning] = useState(false);

  const genreCounts = useMemo(() => {
    const counts = new Map<PostGenre, number>();
    for (const p of posts) counts.set(p.genre, (counts.get(p.genre) ?? 0) + 1);
    return counts;
  }, [posts]);

  const presentGenres = useMemo(
    () => GENRE_ORDER.filter((g) => (genreCounts.get(g) ?? 0) > 0),
    [genreCounts],
  );

  const zones = useMemo(
    () => computeZones(size.width, size.height, genreCounts),
    [size.width, size.height, genreCounts],
  );

  // 큐레이션 모드 진입 시 기본 도구를 Marquee로 세팅
  useEffect(() => {
    if (isCurateMode) {
      setCurateTool('marquee');
    } else {
      marqueeRef.current = null;
      setMarquee(null);
    }
  }, [isCurateMode]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (posts.length === 0) {
      setNodes([]);
      setEdges([]);
      return;
    }

    const { edges: rawEdges, degreeMap } = buildGraphData(posts);
    const indexInGenre = new Map<PostGenre, number>();

    const simNodes: SimNode[] = posts.map((post) => {
      const zone = zones.get(post.genre);
      const total = genreCounts.get(post.genre) ?? 1;
      const idx = indexInGenre.get(post.genre) ?? 0;
      indexInGenre.set(post.genre, idx + 1);

      const angle = (idx / total) * Math.PI * 2 - Math.PI / 2 + layoutSeed * 0.7;
      const spread = total > 1 && zone ? Math.min(zone.w, zone.h) * 0.24 : 0;
      const degree = degreeMap.get(post.id) ?? 1;

      return {
        id: post.id,
        post,
        degree,
        radius: 14 + Math.min(degree, 5) * 2.2,
        x: (zone?.cx ?? size.width / 2) + Math.cos(angle) * spread * 1.4,
        y: (zone?.cy ?? size.height / 2) + Math.sin(angle) * spread,
      };
    });

    const simEdges: SimEdge[] = rawEdges.map((e) => ({ ...e }));
    const zoneOf = (d: SimNode) => zones.get(d.post.genre);

    const simulation = forceSimulation<SimNode>(simNodes)
      .force(
        'link',
        forceLink<SimNode, SimEdge>(simEdges)
          .id((d) => d.id)
          .distance((l) => (l.kind === 'direct' ? 150 : 200))
          // 장르를 넘나드는 연결은 클러스터 구역을 흩뜨리지 않도록 아주 약하게
          .strength((l) => (l.crossGenre ? 0.015 : l.kind === 'direct' ? 0.45 : 0.06)),
      )
      .force('charge', forceManyBody<SimNode>().strength(-320).distanceMax(320))
      .force('x', forceX<SimNode>((d) => zoneOf(d)?.cx ?? size.width / 2).strength(0.2))
      .force('y', forceY<SimNode>((d) => zoneOf(d)?.cy ?? size.height / 2).strength(0.28))
      .force(
        'collide',
        forceCollide<SimNode>().radius((d) => d.radius + 50),
      )
      .alphaDecay(0.035);

    simRef.current = simulation;

    simulation.on('tick', () => {
      // 각 노드를 자기 장르 구역 안에 가둬 클러스터끼리 겹치지 않게 유지
      for (const n of simNodes) clampToZone(n, zoneOf(n));
      setNodes([...simNodes]);
      setEdges([...simEdges]);
    });

    return () => {
      simulation.stop();
      simRef.current = null;
    };
  }, [posts, zones, genreCounts, size.width, size.height, layoutSeed]);

  const neighborSet = useMemo(() => {
    if (!hoveredId) return null;
    const set = new Set<string>([hoveredId]);
    for (const e of edges) {
      if (e.kind !== 'direct') continue;
      if (e.sourceId === hoveredId) set.add(e.targetId);
      if (e.targetId === hoveredId) set.add(e.sourceId);
    }
    return set;
  }, [hoveredId, edges]);

  const hoveredPost = useMemo(
    () => (hoveredId ? posts.find((p) => p.id === hoveredId) ?? null : null),
    [hoveredId, posts],
  );

  // Marquee 박스 안에 실시간으로 걸린 노드 계산
  const marqueeHitIds = useMemo(() => {
    if (!marquee) return new Set<string>();
    const minSx = Math.min(marquee.startX, marquee.endX);
    const maxSx = Math.max(marquee.startX, marquee.endX);
    const minSy = Math.min(marquee.startY, marquee.endY);
    const maxSy = Math.max(marquee.startY, marquee.endY);

    const minGx = (minSx - transform.x) / transform.k;
    const maxGx = (maxSx - transform.x) / transform.k;
    const minGy = (minSy - transform.y) / transform.k;
    const maxGy = (maxSy - transform.y) / transform.k;

    const hits = new Set<string>();
    for (const n of nodes) {
      if (n.x >= minGx && n.x <= maxGx && n.y >= minGy && n.y <= maxGy) {
        hits.add(n.id);
      }
    }
    return hits;
  }, [marquee, nodes, transform]);

  const clientToSvg = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const clientToGraph = (clientX: number, clientY: number) => {
    const svgPt = clientToSvg(clientX, clientY);
    return {
      x: (svgPt.x - transform.x) / transform.k,
      y: (svgPt.y - transform.y) / transform.k,
    };
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    const pt = clientToSvg(e.clientX, e.clientY);
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setTransform((prev) => {
      const nextK = Math.min(2.2, Math.max(0.45, prev.k * factor));
      const ratio = nextK / prev.k;
      return {
        k: nextK,
        x: pt.x - (pt.x - prev.x) * ratio,
        y: pt.y - (pt.y - prev.y) * ratio,
      };
    });
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    if (dragNodeRef.current) return;

    const shouldMarquee = isCurateMode && (curateTool === 'marquee' || e.shiftKey);
    if (shouldMarquee) {
      const pt = clientToSvg(e.clientX, e.clientY);
      const box: MarqueeBox = {
        startX: pt.x,
        startY: pt.y,
        endX: pt.x,
        endY: pt.y,
        additive: e.shiftKey,
      };
      marqueeRef.current = box;
      setMarquee(box);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    panRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: transform.x,
      originY: transform.y,
    };
    setIsPanning(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (marqueeRef.current) {
      const pt = clientToSvg(e.clientX, e.clientY);
      const nextBox: MarqueeBox = {
        ...marqueeRef.current,
        endX: pt.x,
        endY: pt.y,
      };
      marqueeRef.current = nextBox;
      setMarquee(nextBox);
      return;
    }

    if (dragNodeRef.current) {
      const drag = dragNodeRef.current;
      const dx = e.clientX - drag.startClientX;
      const dy = e.clientY - drag.startClientY;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
      }
      const pt = clientToGraph(e.clientX, e.clientY);
      drag.node.fx = pt.x;
      drag.node.fy = pt.y;
      simRef.current?.alphaTarget(0.28).restart();
      return;
    }

    if (panRef.current) {
      const dx = e.clientX - panRef.current.startClientX;
      const dy = e.clientY - panRef.current.startClientY;
      setTransform((prev) => ({
        ...prev,
        x: panRef.current ? panRef.current.originX + dx : prev.x,
        y: panRef.current ? panRef.current.originY + dy : prev.y,
      }));
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (marqueeRef.current) {
      const box = marqueeRef.current;
      const w = Math.abs(box.endX - box.startX);
      const h = Math.abs(box.endY - box.startY);

      if (w > 8 || h > 8) {
        const hits = Array.from(marqueeHitIds);
        if (box.additive) {
          const merged = new Set([...selectedIds, ...hits]);
          onSetSelectedIds(Array.from(merged));
        } else if (hits.length > 0) {
          onSetSelectedIds(hits);
        }
      }

      marqueeRef.current = null;
      setMarquee(null);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      return;
    }

    if (dragNodeRef.current) {
      const drag = dragNodeRef.current;
      drag.node.fx = null;
      drag.node.fy = null;
      simRef.current?.alphaTarget(0);

      if (!drag.moved) {
        if (isCurateMode) {
          onToggleSelect(drag.node.id);
        } else {
          onFocusPost(drag.node.post);
          onOpenPost(drag.node.post);
        }
      }
      dragNodeRef.current = null;
      return;
    }

    if (panRef.current) {
      panRef.current = null;
      setIsPanning(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleNodePointerDown = (
    e: React.PointerEvent<SVGGElement>,
    node: SimNode,
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const pt = clientToGraph(e.clientX, e.clientY);
    node.fx = pt.x;
    node.fy = pt.y;
    dragNodeRef.current = {
      node,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
    };
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  /** 클러스터 라벨 클릭: 큐레이션 모드에선 장르 전체 선택 토글, 평소엔 장르 필터 토글 */
  const handleZoneLabelClick = (genre: PostGenre) => {
    if (isCurateMode) {
      const genreIds = posts.filter((p) => p.genre === genre).map((p) => p.id);
      const allPicked = genreIds.every((id) => selectedIds.has(id));
      if (allPicked) {
        onSetSelectedIds([...selectedIds].filter((id) => !genreIds.includes(id)));
      } else {
        onSetSelectedIds(Array.from(new Set([...selectedIds, ...genreIds])));
      }
      return;
    }
    setGenreFilter((cur) => (cur === genre ? 'ALL' : genre));
  };

  const zoomBy = (factor: number) => {
    const cx = size.width / 2;
    const cy = size.height / 2;
    setTransform((prev) => {
      const nextK = Math.min(2.2, Math.max(0.45, prev.k * factor));
      const ratio = nextK / prev.k;
      return {
        k: nextK,
        x: cx - (cx - prev.x) * ratio,
        y: cy - (cy - prev.y) * ratio,
      };
    });
  };

  const resetView = () => {
    setTransform({ x: 0, y: 0, k: 1 });
  };

  const relayout = () => {
    resetView();
    setLayoutSeed((s) => s + 1);
  };

  const isNodeSelected = (id: string) =>
    selectedIds.has(id) || marqueeHitIds.has(id);

  const isNodeEmphasized = (post: PostNode) => {
    const matchesGenre = genreFilter === 'ALL' || post.genre === genreFilter;
    if (!matchesGenre) return false;
    if (marquee) {
      return isNodeSelected(post.id);
    }
    if (isCurateMode && selectedIds.size > 0 && !hoveredId) {
      return selectedIds.has(post.id);
    }
    if (!neighborSet) return true;
    return neighborSet.has(post.id);
  };

  const svgCursor =
    isCurateMode && curateTool === 'marquee'
      ? 'cursor-crosshair'
      : isPanning
      ? 'cursor-grabbing'
      : 'cursor-grab';

  // 휠 줌이 페이지 스크롤로 새지 않도록 non-passive 리스너로 기본 동작 차단
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const block = (e: WheelEvent) => e.preventDefault();
    svg.addEventListener('wheel', block, { passive: false });
    return () => svg.removeEventListener('wheel', block);
  }, []);

  return (
    <section className="relative h-[calc(100vh-68px)] w-full bg-white p-3 sm:p-4">
      <div
        className="stage-canvas relative h-full w-full overflow-hidden rounded-[22px]"
        style={{ boxShadow: '0 24px 60px -24px rgba(15, 23, 42, 0.45)' }}
      >
        {/* 상단 좌측 타이틀 + 우측 필터/도구 */}
        <div className="pointer-events-none absolute left-4 right-4 top-4 z-20 flex flex-wrap items-start justify-between gap-3 sm:left-5 sm:right-5">
          <div
            className="stage-glass pointer-events-auto rounded-2xl px-4 py-3"
            style={isCurateMode ? { borderColor: ACCENT } : undefined}
          >
            <div
              className="font-mono-meta text-[10.5px] font-medium uppercase tracking-[0.16em]"
              style={{ color: ACCENT }}
            >
              JOB-GENRE CLUSTER MAP · {posts.length} NODES
              {isCurateMode ? ' · MARQUEE SELECT' : ''}
            </div>
            <h1 className="mt-0.5 text-[16px] font-black tracking-tight text-white sm:text-[18px]">
              {isCurateMode
                ? '공고에 맞는 노드를 드래그해 잠그세요'
                : '4개 직무 장르로 묶은 역량 마인드맵'}
            </h1>
            <p className="mt-0.5 text-[11.5px]" style={{ color: STAGE_MUTED }}>
              {isCurateMode
                ? '빈 공간 드래그: 영역 선택 · 노드 클릭: 개별 토글 · 구역 라벨 클릭: 장르 전체 선택'
                : '구역 라벨 클릭: 장르 강조 · 호버: 1촌 연결 · 클릭: 상세 글 열기'}
            </p>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {/* 큐레이션 모드 전용 도구 토글 (영역 드래그 vs 화면 이동) */}
            {isCurateMode && (
              <div
                className="stage-glass flex items-center gap-1 rounded-2xl p-1.5"
                style={{ borderColor: 'rgba(94, 234, 212, 0.45)' }}
              >
                {(
                  [
                    { key: 'marquee', label: '영역 드래그', Icon: BoxSelect },
                    { key: 'pan', label: '화면 이동', Icon: Hand },
                  ] as const
                ).map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCurateTool(key)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition-colors cursor-pointer"
                    style={
                      curateTool === key
                        ? { backgroundColor: ACCENT_DEEP, color: '#FFFFFF' }
                        : { color: ACCENT }
                    }
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* 장르 필터 칩 */}
            <div className="stage-glass flex flex-wrap items-center gap-1 rounded-2xl p-1.5">
              {(['ALL', ...presentGenres] as Array<'ALL' | PostGenre>).map((g) => {
                const active = genreFilter === g;
                const meta = g === 'ALL' ? null : GENRE_META[g];
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGenreFilter(g)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold transition-colors cursor-pointer hover:bg-white/5"
                    style={
                      active
                        ? { backgroundColor: ACCENT_DEEP, color: '#FFFFFF' }
                        : { color: '#CBD5E1' }
                    }
                  >
                    {meta && (
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                    )}
                    <span>{meta ? `${meta.index} ${meta.short}` : '전체'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 메인 다크 SVG 캔버스 */}
        <div ref={containerRef} className="absolute inset-0 select-none">
          {posts.length === 0 && (
            <div
              className="absolute inset-0 flex items-center justify-center text-[14px]"
              style={{ color: STAGE_MUTED }}
            >
              표시할 노드가 없습니다.
            </div>
          )}
          <svg
            ref={svgRef}
            width={size.width}
            height={size.height}
            onWheel={handleWheel}
            onPointerDown={handleSvgPointerDown}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerCancel={handleSvgPointerUp}
            className={`block h-full w-full ${svgCursor}`}
          >
            <g
              transform={`translate(${transform.x}, ${transform.y}) scale(${transform.k})`}
            >
              {/* 0. 장르 클러스터 구역 레이어 */}
              {Array.from(zones.values()).map((zone) => {
                const meta = GENRE_META[zone.genre];
                const dimmed = genreFilter !== 'ALL' && genreFilter !== zone.genre;
                const genrePicked =
                  isCurateMode &&
                  posts
                    .filter((p) => p.genre === zone.genre)
                    .every((p) => selectedIds.has(p.id));
                return (
                  <g
                    key={zone.genre}
                    style={{ opacity: dimmed ? 0.35 : 1, transition: 'opacity 180ms ease' }}
                  >
                    <rect
                      x={zone.x}
                      y={zone.y}
                      width={zone.w}
                      height={zone.h}
                      rx={22}
                      fill={meta.color}
                      fillOpacity={genrePicked ? 0.08 : 0.035}
                      stroke={meta.color}
                      strokeOpacity={genrePicked ? 0.6 : 0.2}
                      strokeWidth={1.2}
                      strokeDasharray="6 6"
                    />
                    <g
                      transform={`translate(${zone.x + 18}, ${zone.y + 28})`}
                      className="cursor-pointer"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleZoneLabelClick(zone.genre);
                      }}
                    >
                      <title>
                        {isCurateMode
                          ? `${meta.label} 노드 전체 선택/해제`
                          : `${meta.label} 강조 보기`}
                      </title>
                      <text
                        fill={meta.color}
                        fillOpacity={0.85}
                        fontSize={12.5}
                        fontWeight={800}
                        letterSpacing="-0.01em"
                      >
                        {meta.index} {meta.label}
                      </text>
                      <text
                        y={16}
                        fill={STAGE_MUTED}
                        fillOpacity={0.8}
                        fontSize={10}
                        fontFamily="'DM Mono', monospace"
                      >
                        {zone.count} NODE{zone.count > 1 ? 'S' : ''}
                        {isCurateMode ? (genrePicked ? ' · 전체 선택됨' : ' · 클릭해 전체 선택') : ''}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* 1. 엣지(연결선) 레이어 */}
              {edges.map((edge) => {
                const s = edge.source as SimNode;
                const t = edge.target as SimNode;
                if (
                  typeof s !== 'object' ||
                  typeof t !== 'object' ||
                  s.x == null ||
                  t.x == null
                ) {
                  return null;
                }

                const isConnectedHover =
                  hoveredId !== null &&
                  edge.kind === 'direct' &&
                  (edge.sourceId === hoveredId || edge.targetId === hoveredId);

                const bothSelected =
                  isCurateMode &&
                  isNodeSelected(edge.sourceId) &&
                  isNodeSelected(edge.targetId);

                const matchesFilter =
                  genreFilter === 'ALL' ||
                  (s.post.genre === genreFilter && t.post.genre === genreFilter);

                let stroke = edge.kind === 'direct' ? ACCENT : '#64748B';
                let strokeOpacity = edge.kind === 'direct' ? (edge.crossGenre ? 0.3 : 0.42) : 0.3;
                let strokeWidth = edge.kind === 'direct' ? 1.6 : 1;

                if (hoveredId) {
                  if (isConnectedHover) {
                    stroke = ACCENT;
                    strokeOpacity = 0.95;
                    strokeWidth = 2.4;
                  } else {
                    strokeOpacity = 0.07;
                  }
                } else if (isCurateMode && (selectedIds.size > 0 || marquee)) {
                  if (bothSelected) {
                    stroke = ACCENT;
                    strokeOpacity = edge.kind === 'direct' ? 0.85 : 0.45;
                    strokeWidth = edge.kind === 'direct' ? 2.2 : 1.2;
                  } else {
                    strokeOpacity = 0.07;
                  }
                } else if (!matchesFilter) {
                  strokeOpacity = 0.08;
                }

                return (
                  <line
                    key={edge.id}
                    x1={s.x}
                    y1={s.y}
                    x2={t.x}
                    y2={t.y}
                    stroke={stroke}
                    strokeOpacity={strokeOpacity}
                    strokeWidth={strokeWidth}
                    strokeDasharray={edge.kind === 'implicit' ? '4 5' : undefined}
                    style={{
                      transition: 'stroke-opacity 180ms ease, stroke-width 180ms ease',
                    }}
                  />
                );
              })}

              {/* 2. 노드(글) 레이어 */}
              {nodes.map((node) => {
                const isHovered = hoveredId === node.id;
                const isActive = activePostId === node.id;
                const isPicked = isCurateMode && isNodeSelected(node.id);
                const emphasized = isNodeEmphasized(node.post);
                const genreColor = GENRE_META[node.post.genre].color;
                const highlighted = isHovered || isActive || isPicked;
                const nodeOpacity = emphasized ? 1 : isCurateMode ? 0.4 : 0.22;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onPointerDown={(e) => handleNodePointerDown(e, node)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      onFocusPost(node.post);
                      onOpenPost(node.post);
                    }}
                    onPointerEnter={() => setHoveredId(node.id)}
                    onPointerLeave={() =>
                      setHoveredId((cur) => (cur === node.id ? null : cur))
                    }
                    className="cursor-pointer"
                    style={{
                      opacity: nodeOpacity,
                      transition: 'opacity 180ms ease',
                    }}
                  >
                    {/* 외곽 글로우 (선택/호버/포커스 시) */}
                    {highlighted && (
                      <circle
                        r={node.radius + (isPicked ? 12 : 10)}
                        fill={isPicked || isHovered ? ACCENT : genreColor}
                        fillOpacity={isPicked || isHovered ? 0.18 : 0.12}
                      />
                    )}

                    {/* 선택 시 점선 링 */}
                    {isPicked && (
                      <circle
                        r={node.radius + 7}
                        fill="none"
                        stroke={ACCENT}
                        strokeWidth={1.6}
                        strokeDasharray="3 3"
                      />
                    )}

                    {/* 메인 노드 원 */}
                    <circle
                      r={isHovered ? node.radius + 2.5 : node.radius}
                      fill={isHovered || isPicked ? ACCENT_DEEP : STAGE_BG}
                      stroke={highlighted ? ACCENT : genreColor}
                      strokeWidth={highlighted ? 2.8 : 2}
                      style={{
                        filter:
                          isHovered || isPicked
                            ? 'drop-shadow(0 0 12px rgba(94, 234, 212, 0.35))'
                            : 'none',
                        transition: 'all 160ms ease',
                      }}
                    />

                    {/* 중앙 장르 점 또는 선택 체크 표시 */}
                    {isPicked ? (
                      <path
                        d="M -5 0.5 L -1.5 4 L 5.5 -3.5"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ) : (
                      <circle
                        r={isHovered ? 4 : 4.5}
                        fill={isHovered ? '#FFFFFF' : genreColor}
                      />
                    )}

                    {/* 노드 라벨 */}
                    <g transform={`translate(0, ${node.radius + 18})`}>
                      <text
                        textAnchor="middle"
                        fill={STAGE_TEXT}
                        fontSize={isHovered || isPicked ? 12.5 : 11.5}
                        fontWeight={highlighted ? 800 : 700}
                        style={{
                          paintOrder: 'stroke',
                          stroke: STAGE_BG,
                          strokeWidth: 4,
                          strokeLinejoin: 'round',
                        }}
                      >
                        {node.post.title.length > 18
                          ? `${node.post.title.slice(0, 18)}…`
                          : node.post.title}
                      </text>

                      <text
                        y={15}
                        textAnchor="middle"
                        fill={isHovered || isPicked ? ACCENT : STAGE_MUTED}
                        fontSize={10}
                        fontFamily="'DM Mono', monospace"
                        style={{
                          paintOrder: 'stroke',
                          stroke: STAGE_BG,
                          strokeWidth: 3.5,
                        }}
                      >
                        {node.post.date}
                        {node.post.metric ? ` · ${node.post.metric}` : ''}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>

            {/* 3. Marquee 영역 선택 박스 (화면 좌표 기준 오버레이) */}
            {marquee && (
              <rect
                x={Math.min(marquee.startX, marquee.endX)}
                y={Math.min(marquee.startY, marquee.endY)}
                width={Math.abs(marquee.endX - marquee.startX)}
                height={Math.abs(marquee.endY - marquee.startY)}
                rx={8}
                fill="rgba(94, 234, 212, 0.1)"
                stroke={ACCENT}
                strokeWidth={1.6}
                strokeDasharray="6 4"
              />
            )}
          </svg>
        </div>

        {/* 하단 좌측: 호버 프리뷰 또는 범례 (큐레이션 바 열릴 때는 위쪽으로 회피) */}
        <div
          className={`pointer-events-none absolute left-4 z-20 max-w-[360px] transition-all sm:left-5 ${
            isCurateMode ? 'bottom-28' : 'bottom-4'
          }`}
        >
          {hoveredPost ? (
            <motion.div
              key={hoveredPost.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              className="stage-glass rounded-2xl p-4"
              style={{ borderColor: GENRE_META[hoveredPost.genre].color }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-bold"
                  style={{ color: GENRE_META[hoveredPost.genre].color }}
                >
                  {GENRE_META[hoveredPost.genre].index}{' '}
                  {GENRE_META[hoveredPost.genre].short} ·{' '}
                  <span className="font-mono-meta font-medium">{hoveredPost.date}</span>
                </span>
                <span
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold"
                  style={{ color: ACCENT }}
                >
                  {isCurateMode ? '클릭: 선택 / 더블클릭: 열기' : '클릭하여 열기'}
                  <ArrowUpRight className="h-3 w-3" />
                </span>
              </div>
              <div className="mt-1 text-[14px] font-extrabold text-white">
                {hoveredPost.title}
              </div>
              <p className="mt-1 line-clamp-2 text-[12px]" style={{ color: '#CBD5E1' }}>
                {hoveredPost.summary}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {hoveredPost.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md px-2 py-0.5 text-[10.5px] font-semibold"
                    style={{
                      backgroundColor: 'rgba(94, 234, 212, 0.1)',
                      color: ACCENT,
                    }}
                  >
                    #{tag}
                  </span>
                ))}
                <span
                  className="font-mono-meta ml-auto inline-flex items-center gap-1 text-[10.5px]"
                  style={{ color: STAGE_MUTED }}
                >
                  <Link2 className="h-3 w-3" style={{ color: ACCENT }} />
                  {hoveredPost.links.length}
                </span>
              </div>
            </motion.div>
          ) : (
            <div
              className="stage-glass inline-flex flex-wrap items-center gap-3 rounded-xl px-3.5 py-2 text-[11px]"
              style={{ color: '#CBD5E1' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-[2px] w-4" style={{ backgroundColor: ACCENT }} />
                직접 연결 (Links)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-[2px] w-4 border-t border-dashed border-[#64748B]" />
                같은 장르·공통 태그
              </span>
            </div>
          )}
        </div>

        {/* 하단 우측: 줌 / 리셋 / 재배치 컨트롤 */}
        <div
          className={`stage-glass absolute right-4 z-20 flex items-center gap-1 rounded-xl p-1.5 transition-all sm:right-5 ${
            isCurateMode ? 'bottom-28' : 'bottom-4'
          }`}
        >
          {(
            [
              { label: '확대', onClick: () => zoomBy(1.18), Icon: Plus, cls: 'h-4 w-4' },
              { label: '축소', onClick: () => zoomBy(0.84), Icon: Minus, cls: 'h-4 w-4' },
              { label: '화면 맞춤', onClick: resetView, Icon: Maximize2, cls: 'h-3.5 w-3.5' },
              { label: '노드 재배치', onClick: relayout, Icon: RefreshCw, cls: 'h-3.5 w-3.5' },
            ] as const
          ).map(({ label, onClick, Icon, cls }, i) => (
            <span key={label} className="inline-flex items-center gap-1">
              {i === 1 && (
                <span
                  className="font-mono-meta min-w-[44px] text-center text-[11px]"
                  style={{ color: STAGE_MUTED }}
                >
                  {Math.round(transform.k * 100)}%
                </span>
              )}
              {i === 2 && <span className="mx-0.5 h-4 w-[1px] bg-white/15" />}
              <button
                type="button"
                onClick={onClick}
                title={label}
                aria-label={label}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 transition-colors hover:bg-white/10 hover:text-[#5EEAD4] cursor-pointer"
              >
                <Icon className={cls} />
              </button>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
