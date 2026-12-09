import { useEffect, useMemo, useRef, useState } from 'react';
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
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
import { CATEGORY_COLOR } from '../../lib/markdown';
import type { PostCategory, PostNode } from '../../types/node';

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
  sharedLabel?: string;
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

const CATEGORIES: Array<'ALL' | PostCategory> = [
  'ALL',
  'FITIF',
  '유전자로',
  'Engineering',
];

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
      if (targetId === post.id || !postMap.has(targetId)) continue;
      const key = pairKey(post.id, targetId);
      if (!edgeMap.has(key)) {
        edgeMap.set(key, {
          id: key,
          source: post.id,
          target: targetId,
          sourceId: post.id,
          targetId,
          kind: 'direct',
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

      const sharedTag = a.tags.find((t) => b.tags.includes(t));
      const sameCategory = a.category === b.category;

      if (sharedTag || sameCategory) {
        edgeMap.set(key, {
          id: key,
          source: a.id,
          target: b.id,
          sourceId: a.id,
          targetId: b.id,
          kind: 'implicit',
          sharedLabel: sharedTag ? `#${sharedTag}` : a.category,
        });
      }
    }
  }

  const edges = Array.from(edgeMap.values());
  return { edges, degreeMap };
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
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | PostCategory>('ALL');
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
    if (posts.length === 0) return;

    const { edges: rawEdges, degreeMap } = buildGraphData(posts);
    const cx = size.width / 2;
    const cy = size.height / 2;
    const spread = Math.min(size.width, size.height) * 0.27;

    const simNodes: SimNode[] = posts.map((post, idx) => {
      const angle = (idx / posts.length) * Math.PI * 2 - Math.PI / 2;
      const degree = degreeMap.get(post.id) ?? 1;
      const radius = 14 + Math.min(degree, 5) * 2.6;
      return {
        id: post.id,
        post,
        degree,
        radius,
        x: cx + Math.cos(angle) * spread + (layoutSeed % 2 === 0 ? 0 : 12),
        y: cy + Math.sin(angle) * spread,
      };
    });

    const simEdges: SimEdge[] = rawEdges.map((e) => ({ ...e }));

    const simulation = forceSimulation<SimNode>(simNodes)
      .force(
        'link',
        forceLink<SimNode, SimEdge>(simEdges)
          .id((d) => d.id)
          .distance((l) => (l.kind === 'direct' ? 165 : 230))
          .strength((l) => (l.kind === 'direct' ? 0.55 : 0.12)),
      )
      .force('charge', forceManyBody<SimNode>().strength(-560))
      .force('center', forceCenter(cx, cy))
      .force(
        'collide',
        forceCollide<SimNode>().radius((d) => d.radius + 54),
      )
      .alphaDecay(0.035);

    simRef.current = simulation;

    simulation.on('tick', () => {
      setNodes([...simNodes]);
      setEdges([...simEdges]);
    });

    return () => {
      simulation.stop();
      simRef.current = null;
    };
  }, [posts, size.width, size.height, layoutSeed]);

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
    e.preventDefault();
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
    const matchesCategory =
      categoryFilter === 'ALL' || post.category === categoryFilter;
    if (!matchesCategory) return false;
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

  return (
    <section className="relative flex h-[calc(100vh-68px)] w-full flex-col overflow-hidden bg-white">
      {/* 상단 좌측 타이틀 + 우측 필터/도구 */}
      <div className="pointer-events-none absolute left-5 right-5 top-5 z-20 flex flex-wrap items-start justify-between gap-3 sm:left-7 sm:right-7">
        <div
          className="pointer-events-auto rounded-2xl px-4 py-3 backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            border: isCurateMode
              ? '1.5px solid var(--accent-teal)'
              : '1px solid var(--border-line)',
            boxShadow: '0 8px 24px rgba(17, 24, 39, 0.05)',
          }}
        >
          <div
            className="font-mono-meta text-[10.5px] font-medium uppercase tracking-[0.16em]"
            style={{ color: 'var(--accent-teal)' }}
          >
            OBSIDIAN KNOWLEDGE GRAPH · {posts.length} NODES
            {isCurateMode ? ' · MARQUEE SELECT' : ''}
          </div>
          <h1 className="mt-0.5 text-[17px] font-black tracking-tight text-[#111827] sm:text-[19px]">
            {isCurateMode
              ? '영역을 드래그해 포트폴리오 노드를 잠그세요'
              : '연관성으로 탐색하는 프로젝트 마인드맵'}
          </h1>
          <p className="mt-0.5 text-[11.5px] text-[#64748B]">
            {isCurateMode
              ? '빈 공간 드래그: 영역 일괄 선택 · 노드 클릭: 개별 토글 · 더블클릭: 상세 보기'
              : '노드 드래그로 재배치 · 호버로 1촌 연결 강조 · 클릭하여 상세 글 열기'}
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* 큐레이션 모드 전용 도구 토글 (영역 드래그 vs 화면 이동) */}
          {isCurateMode && (
            <div
              className="flex items-center gap-1 rounded-2xl p-1.5 backdrop-blur-md"
              style={{
                backgroundColor: 'rgba(240, 253, 250, 0.96)',
                border: '1px solid rgba(15, 118, 110, 0.35)',
                boxShadow: '0 8px 24px rgba(15, 118, 110, 0.08)',
              }}
            >
              <button
                type="button"
                onClick={() => setCurateTool('marquee')}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition-colors cursor-pointer"
                style={
                  curateTool === 'marquee'
                    ? { backgroundColor: 'var(--accent-deep)', color: '#FFFFFF' }
                    : { color: 'var(--accent-deep)' }
                }
              >
                <BoxSelect className="h-3.5 w-3.5" />
                <span>영역 드래그</span>
              </button>
              <button
                type="button"
                onClick={() => setCurateTool('pan')}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition-colors cursor-pointer"
                style={
                  curateTool === 'pan'
                    ? { backgroundColor: 'var(--accent-deep)', color: '#FFFFFF' }
                    : { color: 'var(--accent-deep)' }
                }
              >
                <Hand className="h-3.5 w-3.5" />
                <span>화면 이동</span>
              </button>
            </div>
          )}

          {/* 카테고리 필터 칩 */}
          <div
            className="flex flex-wrap items-center gap-1.5 rounded-2xl p-1.5 backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.92)',
              border: '1px solid var(--border-line)',
              boxShadow: '0 8px 24px rgba(17, 24, 39, 0.05)',
            }}
          >
            {CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              const dotColor = cat === 'ALL' ? '#0F766E' : CATEGORY_COLOR[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition-colors cursor-pointer"
                  style={
                    active
                      ? { backgroundColor: 'var(--accent-deep)', color: '#FFFFFF' }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {cat !== 'ALL' && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: active ? '#5EEAD4' : dotColor }}
                    />
                  )}
                  <span>{cat === 'ALL' ? '전체' : cat}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 메인 옵시디언 SVG 캔버스 */}
      <div
        ref={containerRef}
        className="relative flex-1 w-full select-none"
        style={{
          backgroundColor: '#FFFFFF',
          backgroundImage: 'radial-gradient(#E2E8F0 1.1px, transparent 1.1px)',
          backgroundSize: '26px 26px',
        }}
      >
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
                categoryFilter === 'ALL' ||
                (s.post.category === categoryFilter &&
                  t.post.category === categoryFilter);

              let stroke = edge.kind === 'direct' ? '#0F766E' : '#CBD5E1';
              let strokeOpacity = edge.kind === 'direct' ? 0.48 : 0.42;
              let strokeWidth = edge.kind === 'direct' ? 1.8 : 1.1;

              if (hoveredId) {
                if (isConnectedHover) {
                  stroke = '#0F766E';
                  strokeOpacity = 0.92;
                  strokeWidth = 2.6;
                } else {
                  strokeOpacity = 0.1;
                }
              } else if (isCurateMode && (selectedIds.size > 0 || marquee)) {
                if (bothSelected) {
                  stroke = '#0F766E';
                  strokeOpacity = edge.kind === 'direct' ? 0.85 : 0.5;
                  strokeWidth = edge.kind === 'direct' ? 2.4 : 1.2;
                } else {
                  strokeOpacity = 0.1;
                }
              } else if (!matchesFilter) {
                strokeOpacity = 0.12;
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
              const dotColor = CATEGORY_COLOR[node.post.category];
              const nodeOpacity = emphasized
                ? 1
                : isCurateMode
                ? 0.36
                : 0.18;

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
                  {/* 외곽 소프트 민트 글로우 (선택/호버/포커스 시) */}
                  {(isHovered || isActive || isPicked) && (
                    <circle
                      r={node.radius + (isPicked ? 12 : 10)}
                      fill={isPicked || isHovered ? '#CCFBF1' : '#F0FDFA'}
                      fillOpacity={0.9}
                    />
                  )}

                  {/* 선택 시 점선 링 */}
                  {isPicked && (
                    <circle
                      r={node.radius + 7}
                      fill="none"
                      stroke="#0F766E"
                      strokeWidth={1.6}
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* 메인 노드 원 */}
                  <circle
                    r={isHovered ? node.radius + 2.5 : node.radius}
                    fill={isHovered || isPicked ? '#0F766E' : '#FFFFFF'}
                    stroke={isHovered || isActive || isPicked ? '#0F766E' : dotColor}
                    strokeWidth={isHovered || isActive || isPicked ? 2.8 : 2}
                    style={{
                      filter:
                        isHovered || isPicked
                          ? 'drop-shadow(0 8px 16px rgba(15, 118, 110, 0.28))'
                          : 'drop-shadow(0 2px 6px rgba(17, 24, 39, 0.08))',
                      transition: 'all 160ms ease',
                    }}
                  />

                  {/* 중앙 카테고리 점 또는 선택 체크 표시 */}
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
                      fill={isHovered ? '#FFFFFF' : dotColor}
                    />
                  )}

                  {/* 노드 라벨 */}
                  <g transform={`translate(0, ${node.radius + 18})`}>
                    <text
                      textAnchor="middle"
                      fill="#111827"
                      fontSize={isHovered || isPicked ? 13 : 12}
                      fontWeight={isHovered || isActive || isPicked ? 800 : 700}
                      style={{
                        paintOrder: 'stroke',
                        stroke: '#FFFFFF',
                        strokeWidth: 4,
                        strokeLinejoin: 'round',
                      }}
                    >
                      {node.post.title.length > 22
                        ? `${node.post.title.slice(0, 22)}…`
                        : node.post.title}
                    </text>

                    <text
                      y={16}
                      textAnchor="middle"
                      fill={isHovered || isPicked ? '#0F766E' : '#64748B'}
                      fontSize={10.5}
                      fontFamily="'DM Mono', monospace"
                      style={{
                        paintOrder: 'stroke',
                        stroke: '#FFFFFF',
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
              fill="rgba(240, 253, 250, 0.58)"
              stroke="#0F766E"
              strokeWidth={1.8}
              strokeDasharray="6 4"
            />
          )}
        </svg>
      </div>

      {/* 하단 좌측: 호버 프리뷰 또는 범례 (큐레이션 바 열릴 때는 위쪽으로 회피) */}
      <div
        className={`pointer-events-none absolute left-5 z-20 max-w-[360px] transition-all sm:left-7 ${
          isCurateMode ? 'bottom-28' : 'bottom-5'
        }`}
      >
        {hoveredPost ? (
          <motion.div
            key={hoveredPost.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="rounded-2xl bg-white/95 p-4 backdrop-blur-md"
            style={{
              border: '1.5px solid var(--accent-teal)',
              boxShadow: '0 14px 32px rgba(15, 118, 110, 0.14)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-mono-meta text-[10.5px] font-semibold uppercase"
                style={{ color: CATEGORY_COLOR[hoveredPost.category] }}
              >
                {hoveredPost.category} · {hoveredPost.date}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#0F766E]">
                {isCurateMode ? '클릭: 선택 / 더블클릭: 열기' : '클릭하여 열기'}
                <ArrowUpRight className="h-3 w-3" />
              </span>
            </div>
            <div className="mt-1 text-[14.5px] font-extrabold text-[#111827]">
              {hoveredPost.title}
            </div>
            <p className="mt-1 line-clamp-2 text-[12px] text-[#475569]">
              {hoveredPost.summary}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {hoveredPost.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md px-2 py-0.5 text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: 'var(--surface-mint)',
                    color: 'var(--accent-deep)',
                  }}
                >
                  #{tag}
                </span>
              ))}
              <span className="font-mono-meta ml-auto inline-flex items-center gap-1 text-[10.5px] text-[#64748B]">
                <Link2 className="h-3 w-3 text-[#0F766E]" />
                {hoveredPost.links.length}
              </span>
            </div>
          </motion.div>
        ) : (
          <div
            className="inline-flex flex-wrap items-center gap-3 rounded-xl px-3.5 py-2 text-[11px] text-[#475569] backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(248, 250, 252, 0.92)',
              border: '1px solid var(--border-line)',
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-[2px] w-4 bg-[#0F766E]" />
              직접 연결 (Links)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-[2px] w-4 border-t border-dashed border-[#94A3B8]" />
              공통 주제·태그
            </span>
          </div>
        )}
      </div>

      {/* 하단 우측: 줌 / 리셋 / 재배치 컨트롤 */}
      <div
        className={`absolute right-5 z-20 flex items-center gap-1 rounded-xl p-1.5 backdrop-blur-md transition-all sm:right-7 ${
          isCurateMode ? 'bottom-28' : 'bottom-5'
        }`}
        style={{
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          border: '1px solid var(--border-line)',
          boxShadow: '0 8px 24px rgba(17, 24, 39, 0.06)',
        }}
      >
        <button
          type="button"
          onClick={() => zoomBy(1.18)}
          title="확대"
          aria-label="확대"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#111827] hover:bg-[#F0FDFA] hover:text-[#0F766E] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
        <span className="font-mono-meta min-w-[44px] text-center text-[11px] text-[#64748B]">
          {Math.round(transform.k * 100)}%
        </span>
        <button
          type="button"
          onClick={() => zoomBy(0.84)}
          title="축소"
          aria-label="축소"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#111827] hover:bg-[#F0FDFA] hover:text-[#0F766E] cursor-pointer"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="mx-0.5 h-4 w-[1px] bg-[#E2E8F0]" />
        <button
          type="button"
          onClick={resetView}
          title="화면 맞춤"
          aria-label="화면 맞춤"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#111827] hover:bg-[#F0FDFA] hover:text-[#0F766E] cursor-pointer"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={relayout}
          title="노드 재배치"
          aria-label="노드 재배치"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#111827] hover:bg-[#F0FDFA] hover:text-[#0F766E] cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}
