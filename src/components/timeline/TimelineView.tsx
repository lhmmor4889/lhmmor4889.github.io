import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp, Link2 } from 'lucide-react';
import { GENRE_META } from '../../lib/markdown';
import type { PostNode } from '../../types/node';

interface TimelineViewProps {
  posts: PostNode[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  isCurateMode: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
}

/**
 * 3D 궤도 위 카드 자세.
 * x·y는 카드 자기 크기 기준 %, z는 px — CSS `translate3d(x%, y%, z) rotateY() scale()`와 1:1 대응.
 */
interface Pose {
  x: number;
  y: number;
  z: number;
  rotateY: number;
  scale: number;
  opacity: number;
  blur: number;
}

// NOW는 z=0(원근 배율 1.0)에 둬서 글자가 리샘플링되지 않고 선명하게 렌더되도록 함
const POSE_NOW: Pose = { x: -10, y: 0, z: 0, rotateY: 0, scale: 1, opacity: 1, blur: 0 };
const POSE_NEXT: Pose = { x: 26, y: 102, z: -320, rotateY: -14, scale: 0.68, opacity: 0.58, blur: 0.6 };
const POSE_PREV: Pose = { x: 26, y: -102, z: -320, rotateY: -14, scale: 0.68, opacity: 0.38, blur: 0.8 };
// 무대 밖(숨김) 대기 자리: 같은 C자 궤도를 더 깊은 안쪽으로 연장
const POSE_BEFORE_PREV: Pose = { x: 46, y: -150, z: -520, rotateY: -22, scale: 0.5, opacity: 0, blur: 1.5 };
const POSE_AFTER_NEXT: Pose = { x: 46, y: 150, z: -520, rotateY: -22, scale: 0.5, opacity: 0, blur: 1.5 };

function poseFor(offset: number): Pose {
  if (offset <= -2) return POSE_BEFORE_PREV;
  if (offset === -1) return POSE_PREV;
  if (offset === 0) return POSE_NOW;
  if (offset === 1) return POSE_NEXT;
  return POSE_AFTER_NEXT;
}

const PERSPECTIVE = 950;
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const MOVE_MS = 550;
/** C자 호를 만들기 위해 한 축만 먼저 도착시키는 빠른 축 시간 */
const FAST_AXIS_MS = 320;

const ACCENT = '#5EEAD4';
const STAGE_MUTED = '#94A3B8';
const STAGE_HEADER = 52;
const STAGE_FOOTER = 64;
const WHEEL_LOCK_MS = 420;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function isTypingElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/** 외곽(X 이동) + 내부(Y·Z·회전·배율) 2단 transform. 합성 결과는 translate3d(x,y,z) rotateY scale */
function outerTransform(p: Pose) {
  return `translateX(${p.x}%)`;
}
function innerTransform(p: Pose) {
  return `translate3d(0, ${p.y}%, ${p.z}px) rotateY(${p.rotateY}deg) scale(${p.scale})`;
}

/**
 * 카드 로컬 좌표(lx, ly: 카드 중심 기준 px)를 원근 투영해 무대 2D 좌표로 변환.
 * SVG 화살표를 실제 렌더된 카드 모서리에 정확히 붙이기 위해 CSS 행렬을 그대로 재현한다.
 */
function project(
  pose: Pose,
  lx: number,
  ly: number,
  card: { w: number; h: number },
  origin: { x: number; y: number },
) {
  const r = (pose.rotateY * Math.PI) / 180;
  const sx = lx * pose.scale;
  const sy = ly * pose.scale;
  const X = (pose.x / 100) * card.w + sx * Math.cos(r);
  const Y = (pose.y / 100) * card.h + sy;
  const Z = pose.z - sx * Math.sin(r);
  const f = PERSPECTIVE / (PERSPECTIVE - Z);
  return { x: origin.x + X * f, y: origin.y + Y * f };
}

function computeOrbit(sceneW: number, sceneH: number) {
  const card = {
    w: clamp(sceneW * 0.58, 220, 320),
    h: clamp(sceneH * 0.27, 150, 186),
  };
  const origin = { x: sceneW / 2, y: sceneH / 2 };

  // PREV(우상단) 좌측 변 → NOW 윗변: 왼쪽으로 빠져나와 아래로 꺾이는 C자 윗호
  const s1 = project(POSE_PREV, -card.w / 2, -card.h * 0.12, card, origin);
  const e1 = project(POSE_NOW, -card.w * 0.3, -card.h / 2, card, origin);
  s1.x -= 6;
  e1.y -= 9;
  const upper = `M ${s1.x} ${s1.y} C ${s1.x - (s1.x - e1.x) * 0.7} ${s1.y}, ${e1.x} ${
    e1.y - Math.max(10, (e1.y - s1.y) * 0.8)
  }, ${e1.x} ${e1.y}`;

  // NOW 아랫변 → NEXT(우하단) 좌측 변: 아래로 내려가 오른쪽으로 꺾이는 C자 아랫호
  const s2 = project(POSE_NOW, -card.w * 0.3, card.h / 2, card, origin);
  const e2 = project(POSE_NEXT, -card.w / 2, card.h * 0.12, card, origin);
  s2.y += 9;
  e2.x -= 6;
  const lower = `M ${s2.x} ${s2.y} C ${s2.x} ${
    s2.y + Math.max(10, (e2.y - s2.y) * 0.8)
  }, ${e2.x - (e2.x - s2.x) * 0.7} ${e2.y}, ${e2.x} ${e2.y}`;

  return { card, upper, lower };
}

export function TimelineView({
  posts,
  activeIndex,
  onChangeIndex,
  isCurateMode,
  selectedIds,
  onToggleSelect,
}: TimelineViewProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const readerRef = useRef<HTMLDivElement | null>(null);
  const wheelLockRef = useRef<number>(0);
  const [sceneSize, setSceneSize] = useState({ w: 480, h: 560 });
  const reduceMotion = useReducedMotion();

  const safeIndex = clamp(activeIndex, 0, Math.max(0, posts.length - 1));
  const canPrev = safeIndex > 0;
  const canNext = safeIndex < posts.length - 1;
  const activePost = posts[safeIndex];

  // 직전 포커스 인덱스 기억 → 카드가 NOW로 "도착"하는지 NOW에서 "이탈"하는지 판별
  const [lastIndex, setLastIndex] = useState(safeIndex);
  const [fromIndex, setFromIndex] = useState(safeIndex);
  if (lastIndex !== safeIndex) {
    setFromIndex(lastIndex);
    setLastIndex(safeIndex);
  }

  const orbit = useMemo(
    () => computeOrbit(sceneSize.w, sceneSize.h),
    [sceneSize.w, sceneSize.h],
  );

  const relatedPosts = useMemo(() => {
    if (!activePost) return [];
    return activePost.links
      .map((id) => ({ post: posts.find((p) => p.id === id), index: posts.findIndex((p) => p.id === id) }))
      .filter((r): r is { post: PostNode; index: number } => Boolean(r.post));
  }, [activePost, posts]);

  // 3D 무대 크기 측정 (카드 크기·화살표 좌표 계산용)
  useLayoutEffect(() => {
    const el = sceneRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSceneSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [posts.length]);

  // 포커스가 바뀌면 좌측 리더를 맨 위로
  useEffect(() => {
    readerRef.current?.scrollTo({ top: 0 });
  }, [activePost?.id]);

  // 키보드: ←/↑ 이전, →/↓ 다음 (입력창·리더 내부·모달 열림 시 제외)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingElement(document.activeElement)) return;
      if (document.querySelector('[role="dialog"]')) return;
      const target = e.target as Element | null;
      if (target?.closest?.('[data-reader]')) return;

      if ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') && safeIndex > 0) {
        e.preventDefault();
        onChangeIndex(safeIndex - 1);
      } else if (
        (e.key === 'ArrowRight' || e.key === 'ArrowDown') &&
        safeIndex < posts.length - 1
      ) {
        e.preventDefault();
        onChangeIndex(safeIndex + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, onChangeIndex, posts.length]);

  // 무대 위 휠: 한 칸씩 시점 이동 (페이지 스크롤로 새지 않도록 non-passive)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const now = Date.now();
      if (now - wheelLockRef.current < WHEEL_LOCK_MS) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 12) return;
      wheelLockRef.current = now;
      if (delta > 0 && safeIndex < posts.length - 1) onChangeIndex(safeIndex + 1);
      else if (delta < 0 && safeIndex > 0) onChangeIndex(safeIndex - 1);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [safeIndex, onChangeIndex, posts.length]);

  if (posts.length === 0 || !activePost) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-[14px] text-[#64748B]">
        표시할 타임라인 노드가 없습니다.
      </div>
    );
  }

  const activeMeta = GENRE_META[activePost.genre];
  const activePicked = selectedIds.has(activePost.id);
  const moveMs = reduceMotion ? 0 : MOVE_MS;
  const fastMs = reduceMotion ? 0 : FAST_AXIS_MS;
  const fadeTransition = `opacity ${moveMs}ms ${EASE}, filter ${moveMs}ms ${EASE}, box-shadow 300ms ease`;

  const focusReaderOnMobile = () => {
    if (window.innerWidth < 1024) {
      readerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const cardBox: React.CSSProperties = {
    width: orbit.card.w,
    height: orbit.card.h,
    marginLeft: -orbit.card.w / 2,
    marginTop: -orbit.card.h / 2,
    transformStyle: 'preserve-3d',
  };

  return (
    <section
      className={`w-full bg-white lg:h-[calc(100vh-68px)] ${isCurateMode ? 'pb-28' : ''}`}
    >
      <div className="mx-auto grid h-full max-w-[1280px] grid-cols-1 gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6">
        {/* ───────── 좌측: 흰 배경 상세 리더 (약 60%) ───────── */}
        <div
          ref={readerRef}
          data-reader
          className="custom-scroll order-2 min-h-0 scroll-mt-20 px-1 sm:px-3 lg:order-1 lg:overflow-y-auto lg:pr-5"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={activePost.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="pb-10 pt-2 lg:pt-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="font-mono-meta text-[11px] font-medium uppercase tracking-[0.16em]"
                  style={{ color: 'var(--accent-teal)' }}
                >
                  CAREER TIMELINE · {String(safeIndex + 1).padStart(2, '0')} /{' '}
                  {String(posts.length).padStart(2, '0')}
                  {isCurateMode ? ' · CURATE MODE' : ''}
                </div>

                {isCurateMode && (
                  <button
                    type="button"
                    onClick={() => onToggleSelect(activePost.id)}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-extrabold transition-colors cursor-pointer"
                    style={
                      activePicked
                        ? { backgroundColor: 'var(--accent-teal)', color: '#FFFFFF' }
                        : {
                            backgroundColor: '#FFFFFF',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border-line)',
                          }
                    }
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{activePicked ? '공유 노드로 선택됨' : '공유 노드로 선택'}</span>
                  </button>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-bold"
                  style={{
                    color: activeMeta.ink,
                    backgroundColor: `${activeMeta.ink}12`,
                    border: `1px solid ${activeMeta.ink}33`,
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: activeMeta.ink }}
                  />
                  {activeMeta.index} {activeMeta.label}
                </span>
                <span className="font-mono-meta text-[12px] text-[#64748B]">
                  {activePost.date}
                </span>
              </div>

              <h1 className="mt-3 text-[23px] font-black leading-snug tracking-tight text-[#111827] sm:text-[27px]">
                {activePost.title}
              </h1>

              {/* 핵심 수치 + 3줄 요약 */}
              <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                {activePost.metric && (
                  <div
                    className="rounded-2xl px-4 py-3.5"
                    style={{
                      backgroundColor: 'var(--surface-mint)',
                      border: '1px solid rgba(15, 118, 110, 0.2)',
                      borderLeft: '4px solid var(--accent-teal)',
                    }}
                  >
                    <div className="font-mono-meta text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#0F766E]">
                      KEY METRIC
                    </div>
                    <div className="mt-1 text-[18px] font-black leading-snug tracking-tight text-[#115E59] sm:text-[20px]">
                      {activePost.metric}
                    </div>
                  </div>
                )}
                <div
                  className={`rounded-2xl px-4 py-3.5 ${activePost.metric ? '' : 'sm:col-span-2'}`}
                  style={{
                    backgroundColor: 'var(--surface-neutral)',
                    border: '1px solid var(--border-line)',
                  }}
                >
                  <div className="font-mono-meta text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#64748B]">
                    SUMMARY
                  </div>
                  <p className="mt-1 line-clamp-3 text-[13.5px] leading-relaxed text-[#334155]">
                    {activePost.summary}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {activePost.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md px-2.5 py-1 text-[11.5px] font-semibold"
                    style={{
                      backgroundColor: '#FFFFFF',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-line)',
                    }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>

              <div className="my-6 h-px w-full bg-[#E2E8F0]" />

              <div className="md-body">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{activePost.content}</ReactMarkdown>
              </div>

              {relatedPosts.length > 0 && (
                <div
                  className="mt-8 rounded-2xl px-4 py-4"
                  style={{
                    backgroundColor: 'var(--surface-neutral)',
                    border: '1px solid var(--border-line)',
                  }}
                >
                  <div className="font-mono-meta mb-2.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                    <Link2 className="h-3.5 w-3.5 text-[#0F766E]" />
                    <span>CONNECTED NODES · 클릭하여 해당 시점으로 이동</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {relatedPosts.map(({ post, index }) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => onChangeIndex(index)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[12.5px] font-bold text-[#115E59] transition-all hover:border-[#0F766E] hover:bg-[#F0FDFA] cursor-pointer"
                        style={{ border: '1px solid var(--border-line)' }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: GENRE_META[post.genre].ink }}
                        />
                        <span className="max-w-[240px] truncate">{post.title}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.article>
          </AnimatePresence>
        </div>

        {/* ───────── 우측: 다크 무대 3D 원근 C자 궤도 타임라인 (약 40%) ───────── */}
        <div
          ref={stageRef}
          className="stage-canvas relative order-1 h-[580px] select-none overflow-hidden rounded-[22px] lg:order-2 lg:h-full"
          style={{ boxShadow: '0 24px 60px -24px rgba(15, 23, 42, 0.45)' }}
        >
          {/* 무대 헤더 */}
          <div
            className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5"
            style={{ height: STAGE_HEADER }}
          >
            <span
              className="font-mono-meta text-[10.5px] font-medium uppercase tracking-[0.16em]"
              style={{ color: ACCENT }}
            >
              3D CHRONICLE · PREV → NOW → NEXT
            </span>
            <span className="font-mono-meta text-[10.5px]" style={{ color: STAGE_MUTED }}>
              휠 · ← → · 카드 클릭
            </span>
          </div>

          {/* 3D 원근 공간 (perspective 950px) */}
          <div
            ref={sceneRef}
            className="absolute inset-x-0"
            style={{
              top: STAGE_HEADER,
              bottom: STAGE_FOOTER,
              perspective: `${PERSPECTIVE}px`,
            }}
          >
            {/* C자 궤도 곡선 점선 화살표 (카드 뒤 평면 레이어) */}
            <svg
              className="pointer-events-none absolute inset-0"
              width={sceneSize.w}
              height={sceneSize.h}
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="orbit-head-past"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={STAGE_MUTED} />
                </marker>
                <marker
                  id="orbit-head-next"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={ACCENT} />
                </marker>
              </defs>
              <path
                d={orbit.upper}
                fill="none"
                stroke={STAGE_MUTED}
                strokeWidth={1.6}
                strokeDasharray="6 4"
                strokeLinecap="round"
                markerEnd="url(#orbit-head-past)"
                className="cascade-flow"
                style={{ opacity: canPrev ? 0.75 : 0.3, transition: `opacity ${moveMs}ms ${EASE}` }}
              />
              <path
                d={orbit.lower}
                fill="none"
                stroke={ACCENT}
                strokeWidth={1.8}
                strokeDasharray="6 4"
                strokeLinecap="round"
                markerEnd="url(#orbit-head-next)"
                className="cascade-flow"
                style={{ opacity: canNext ? 0.85 : 0.3, transition: `opacity ${moveMs}ms ${EASE}` }}
              />
            </svg>

            {/* preserve-3d 씬: 카드끼리 실제 Z 깊이로 앞뒤 정렬 */}
            <div className="absolute inset-0" style={{ transformStyle: 'preserve-3d' }}>
              {/* 빈 자리 기점 박스: 첫 항목엔 ORIGIN, 마지막 항목엔 LATEST */}
              {(
                [
                  { key: 'origin', pose: POSE_PREV, show: !canPrev, label: 'ORIGIN', sub: '기록의 시작점' },
                  { key: 'latest', pose: POSE_NEXT, show: !canNext, label: 'LATEST', sub: '가장 최근 기록' },
                ] as const
              ).map(({ key, pose, show, label, sub }) => (
                <div
                  key={key}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2"
                  style={{ ...cardBox, transform: outerTransform(pose) }}
                >
                  <div className="h-full w-full" style={{ transform: innerTransform(pose) }}>
                    <div
                      className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-2xl"
                      style={{
                        border: '1.5px dashed rgba(148, 163, 184, 0.45)',
                        backgroundColor: 'rgba(148, 163, 184, 0.04)',
                        opacity: show ? 0.55 : 0,
                        transition: `opacity ${moveMs}ms ${EASE}`,
                      }}
                    >
                      <span
                        className="font-mono-meta text-[13px] font-medium tracking-[0.3em]"
                        style={{ color: STAGE_MUTED }}
                      >
                        {label}
                      </span>
                      <span className="text-[11px]" style={{ color: STAGE_MUTED }}>
                        {sub}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* 타임라인 카드 (PREV · NOW · NEXT만 노출, 나머지는 궤도 바깥에서 대기) */}
              {posts.map((post, index) => {
                const offset = index - safeIndex;
                const fromOffset = index - fromIndex;
                const pose = poseFor(offset);
                const isCenter = offset === 0;
                const isPrev = offset === -1;
                const isNext = offset === 1;
                const isVisible = Math.abs(offset) <= 1;
                const meta = GENRE_META[post.genre];
                const isPicked = selectedIds.has(post.id);

                // NOW로 도착: 가로(X)가 먼저 → 바깥으로 불룩한 C자 호
                // NOW에서 이탈: 세로(Y)가 먼저 → 같은 호를 거슬러 올라가며 빠짐
                const arriving = offset === 0 && fromOffset !== 0;
                const leaving = fromOffset === 0 && offset !== 0;
                const xMs = arriving ? fastMs : moveMs;
                const yMs = leaving ? fastMs : moveMs;

                const faceStyle: React.CSSProperties = isCenter
                  ? {
                      backgroundColor: 'rgba(19, 34, 58, 0.97)',
                      border: `1.5px solid ${ACCENT}`,
                      boxShadow:
                        '0 0 0 4px rgba(94, 234, 212, 0.08), 0 0 36px -6px rgba(94, 234, 212, 0.35), 0 24px 48px -18px rgba(0, 0, 0, 0.6)',
                    }
                  : isNext
                  ? {
                      background:
                        'linear-gradient(160deg, rgba(22, 34, 58, 0.85) 0%, rgba(15, 118, 110, 0.32) 100%)',
                      border: '1.5px dashed rgba(94, 234, 212, 0.6)',
                    }
                  : {
                      backgroundColor: 'rgba(22, 34, 58, 0.8)',
                      border: '1.5px dashed rgba(148, 163, 184, 0.55)',
                    };

                if (isCurateMode && isPicked && !isCenter) {
                  faceStyle.boxShadow = `0 0 0 3px rgba(94, 234, 212, 0.4)`;
                }

                const go = () => (isCenter ? focusReaderOnMobile() : onChangeIndex(index));

                return (
                  <div
                    key={post.id}
                    aria-hidden={!isVisible}
                    className="absolute left-1/2 top-1/2"
                    style={{
                      ...cardBox,
                      transform: outerTransform(pose),
                      transition: `transform ${xMs}ms ${EASE}`,
                      pointerEvents: isVisible ? 'auto' : 'none',
                    }}
                  >
                    <div
                      className="relative h-full w-full"
                      style={{
                        transform: innerTransform(pose),
                        transition: `transform ${yMs}ms ${EASE}`,
                      }}
                    >
                      {/* NOW 카드 좌측 바깥: 왼쪽 본문 리더로 이어지는 진입 화살표 */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute right-full top-1/2 mr-2.5 hidden -translate-y-1/2 items-center lg:flex"
                        style={{
                          opacity: isCenter ? 1 : 0,
                          transition: `opacity ${isCenter ? moveMs : 150}ms ${EASE}`,
                          color: ACCENT,
                        }}
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span
                          className="h-[1.5px] w-5"
                          style={{
                            backgroundImage: `linear-gradient(to right, ${ACCENT}, transparent)`,
                          }}
                        />
                      </div>

                      <div
                        role="button"
                        tabIndex={isVisible ? 0 : -1}
                        aria-label={isCenter ? `${post.title} (현재 시점)` : `${post.title}로 이동`}
                        onClick={go}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            go();
                          }
                        }}
                        className={`flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl p-4 text-left cursor-pointer ${
                          isCenter ? '' : 'hover:outline-2 hover:outline-offset-2 hover:outline-[#5EEAD4]/50'
                        }`}
                        style={{
                          ...faceStyle,
                          opacity: pose.opacity,
                          filter: `blur(${pose.blur}px)`,
                          transition: fadeTransition,
                        }}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="inline-flex min-w-0 items-center gap-1.5 text-[11.5px] font-bold"
                              style={{ color: meta.color }}
                            >
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: meta.color }}
                              />
                              <span className="truncate">
                                {meta.index} {meta.short}
                              </span>
                            </span>

                            {isCurateMode ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleSelect(post.id);
                                }}
                                aria-pressed={isPicked}
                                className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold transition-colors cursor-pointer"
                                style={
                                  isPicked
                                    ? { backgroundColor: ACCENT, color: '#0F172A' }
                                    : {
                                        color: '#CBD5E1',
                                        border: '1px solid rgba(148, 163, 184, 0.45)',
                                      }
                                }
                              >
                                <Check className="h-3 w-3" />
                                {isPicked ? '선택됨' : '선택'}
                              </button>
                            ) : (
                              <span
                                className="font-mono-meta shrink-0 text-[11px]"
                                style={{ color: isCenter ? ACCENT : STAGE_MUTED }}
                              >
                                {post.date}
                              </span>
                            )}
                          </div>

                          <h3
                            className={`mt-2.5 line-clamp-2 text-[16px] font-extrabold leading-snug tracking-tight ${
                              isCenter ? 'text-white' : 'text-slate-200'
                            }`}
                          >
                            {post.title}
                          </h3>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          {post.metric ? (
                            <span
                              className="font-mono-meta inline-flex max-w-full truncate rounded-md px-2 py-0.5 text-[11.5px] font-medium"
                              style={{
                                backgroundColor: isCenter
                                  ? 'rgba(94, 234, 212, 0.14)'
                                  : 'rgba(148, 163, 184, 0.12)',
                                color: isCenter ? ACCENT : '#CBD5E1',
                              }}
                            >
                              {post.metric}
                            </span>
                          ) : (
                            <span />
                          )}
                          {isCurateMode && (
                            <span
                              className="font-mono-meta shrink-0 text-[10.5px]"
                              style={{ color: STAGE_MUTED }}
                            >
                              {post.date}
                            </span>
                          )}
                          {!isCurateMode && (isPrev || isNext) && (
                            <span
                              className="font-mono-meta shrink-0 text-[10px] font-medium tracking-[0.18em]"
                              style={{ color: isNext ? ACCENT : STAGE_MUTED }}
                            >
                              {isPrev ? 'PREV' : 'NEXT'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 무대 하단: 진행 점 네비게이터 */}
          <div
            className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 px-5"
            style={{ height: STAGE_FOOTER }}
          >
            <button
              type="button"
              onClick={() => canPrev && onChangeIndex(safeIndex - 1)}
              disabled={!canPrev}
              aria-label="이전 시점"
              className="stage-glass inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-200 transition-colors hover:text-[#5EEAD4] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronUp className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 overflow-x-auto py-2">
              {posts.map((post, idx) => {
                const isActive = idx === safeIndex;
                const picked = isCurateMode && selectedIds.has(post.id);
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => onChangeIndex(idx)}
                    title={`${post.date} · ${post.title}`}
                    aria-label={`${idx + 1}번째 시점: ${post.title}`}
                    aria-current={isActive ? 'step' : undefined}
                    className="shrink-0 rounded-full transition-all cursor-pointer"
                    style={{
                      width: isActive ? 22 : 8,
                      height: 8,
                      backgroundColor: isActive ? ACCENT : GENRE_META[post.genre].color,
                      opacity: isActive ? 1 : 0.45,
                      boxShadow: picked ? `0 0 0 2px #0F172A, 0 0 0 3.5px ${ACCENT}` : 'none',
                    }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => canNext && onChangeIndex(safeIndex + 1)}
              disabled={!canNext}
              aria-label="다음 시점"
              className="stage-glass inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-200 transition-colors hover:text-[#5EEAD4] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
