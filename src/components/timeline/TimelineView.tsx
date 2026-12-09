import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpLeft,
  Check,
  Link2,
} from 'lucide-react';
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

interface Slot {
  x: number;
  y: number;
  h: number;
  opacity: number;
}

const ACCENT = '#5EEAD4';
const STAGE_MUTED = '#94A3B8';
const STAGE_HEADER = 52;
const STAGE_FOOTER = 64;
const WHEEL_LOCK_MS = 380;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function isTypingElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/**
 * 무대 크기로부터 대각선 캐스케이드 슬롯을 계산한다.
 * 이전(좌상) ↘ 현재(중앙) ↘ 다음(우하), 그 바깥은 같은 대각선 연장선 위에서 투명 처리.
 */
function computeCascade(w: number, h: number) {
  const cardW = clamp(w * 0.64, 220, 340);
  const areaTop = STAGE_HEADER;
  const areaH = Math.max(320, h - STAGE_HEADER - STAGE_FOOTER);
  const curH = clamp(areaH * 0.36, 170, 214);
  const sideH = clamp(areaH * 0.22, 104, 128);
  const gap = Math.max(18, (areaH - curH - sideH * 2) / 2);
  const margin = Math.max(14, w * 0.05);

  const prev: Slot = { x: margin, y: areaTop, h: sideH, opacity: 0.5 };
  const cur: Slot = {
    x: (w - cardW) / 2,
    y: areaTop + sideH + gap,
    h: curH,
    opacity: 1,
  };
  const next: Slot = {
    x: w - cardW - margin,
    y: cur.y + curH + gap,
    h: sideH,
    opacity: 0.8,
  };
  const dx = cur.x - prev.x;
  const beforePrev: Slot = { x: prev.x - dx, y: prev.y - sideH - gap, h: sideH, opacity: 0 };
  const afterNext: Slot = { x: next.x + dx, y: next.y + sideH + gap, h: sideH, opacity: 0 };

  const slotFor = (offset: number): Slot => {
    if (offset <= -2) return beforePrev;
    if (offset === -1) return prev;
    if (offset === 0) return cur;
    if (offset === 1) return next;
    return afterNext;
  };

  // 카드 사이를 잇는 곡선 화살표 (S자 베지어, 끝은 아래 카드 윗변을 향함)
  const curve = (from: Slot, to: Slot) => {
    const sx = from.x + cardW * 0.18;
    const sy = from.y + from.h + 6;
    const ex = to.x + cardW * 0.42;
    const ey = to.y - 8;
    const bend = (ey - sy) * 0.75;
    return `M ${sx} ${sy} C ${sx} ${sy + bend}, ${ex} ${ey - bend}, ${ex} ${ey}`;
  };

  return {
    cardW,
    slotFor,
    prevArrow: curve(prev, cur),
    nextArrow: curve(cur, next),
  };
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
  const readerRef = useRef<HTMLDivElement | null>(null);
  const wheelLockRef = useRef<number>(0);
  const [stageSize, setStageSize] = useState({ w: 480, h: 680 });

  const safeIndex = clamp(activeIndex, 0, Math.max(0, posts.length - 1));
  const canPrev = safeIndex > 0;
  const canNext = safeIndex < posts.length - 1;
  const activePost = posts[safeIndex];

  const cascade = useMemo(
    () => computeCascade(stageSize.w, stageSize.h),
    [stageSize.w, stageSize.h],
  );

  const relatedPosts = useMemo(() => {
    if (!activePost) return [];
    return activePost.links
      .map((id) => ({ post: posts.find((p) => p.id === id), index: posts.findIndex((p) => p.id === id) }))
      .filter((r): r is { post: PostNode; index: number } => Boolean(r.post));
  }, [activePost, posts]);

  // 무대 크기 측정 (캐스케이드 좌표·화살표 계산용)
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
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

  const focusReaderOnMobile = () => {
    if (window.innerWidth < 1024) {
      readerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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

        {/* ───────── 우측: 다크 무대 대각선 캐스케이드 (약 40%) ───────── */}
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
              PREV ↘ NOW ↘ NEXT
            </span>
            <span className="font-mono-meta text-[10.5px]" style={{ color: STAGE_MUTED }}>
              휠 · ← → · 카드 클릭으로 이동
            </span>
          </div>

          {/* 곡선 화살표 레이어 */}
          <svg
            className="pointer-events-none absolute inset-0 z-0"
            width={stageSize.w}
            height={stageSize.h}
            aria-hidden="true"
          >
            <defs>
              <marker
                id="cascade-head-prev"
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
                id="cascade-head-next"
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
            <AnimatePresence>
              {canPrev && (
                <motion.path
                  key="arrow-prev"
                  d={cascade.prevArrow}
                  fill="none"
                  stroke={STAGE_MUTED}
                  strokeOpacity={0.7}
                  strokeWidth={1.6}
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  markerEnd="url(#cascade-head-prev)"
                  className="cascade-flow"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />
              )}
              {canNext && (
                <motion.path
                  key="arrow-next"
                  d={cascade.nextArrow}
                  fill="none"
                  stroke={ACCENT}
                  strokeOpacity={0.85}
                  strokeWidth={1.8}
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  markerEnd="url(#cascade-head-next)"
                  className="cascade-flow"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />
              )}
            </AnimatePresence>
          </svg>

          {/* 캐스케이드 카드 */}
          {posts.map((post, index) => {
            const offset = index - safeIndex;
            const slot = cascade.slotFor(offset);
            const isCenter = offset === 0;
            const isPrev = offset === -1;
            const isNext = offset === 1;
            const isVisible = Math.abs(offset) <= 1;
            const meta = GENRE_META[post.genre];
            const isPicked = selectedIds.has(post.id);

            const cardStyle: React.CSSProperties = isCenter
              ? {
                  backgroundColor: 'rgba(19, 34, 58, 0.97)',
                  border: `1.5px solid ${ACCENT}`,
                  boxShadow:
                    '0 0 0 4px rgba(94, 234, 212, 0.08), 0 24px 48px -16px rgba(94, 234, 212, 0.28)',
                }
              : isNext
              ? {
                  background:
                    'linear-gradient(160deg, rgba(22, 34, 58, 0.7) 0%, rgba(15, 118, 110, 0.3) 100%)',
                  border: '1.5px dashed rgba(94, 234, 212, 0.55)',
                }
              : {
                  backgroundColor: 'rgba(22, 34, 58, 0.55)',
                  border: '1.5px dashed rgba(148, 163, 184, 0.5)',
                };

            if (isCurateMode && isPicked && !isCenter) {
              cardStyle.boxShadow = '0 0 0 3px rgba(94, 234, 212, 0.35)';
            }

            return (
              <motion.div
                key={post.id}
                className="absolute left-0 top-0 z-10"
                style={{
                  width: cascade.cardW,
                  zIndex: isCenter ? 12 : 10,
                  pointerEvents: isVisible ? 'auto' : 'none',
                }}
                initial={false}
                animate={{
                  x: slot.x,
                  y: slot.y,
                  height: slot.h,
                  opacity:
                    isCurateMode && isPicked && isVisible
                      ? Math.max(0.75, slot.opacity)
                      : slot.opacity,
                }}
                transition={{ type: 'spring', stiffness: 240, damping: 30, mass: 0.9 }}
              >
                <div
                  role="button"
                  tabIndex={isVisible ? 0 : -1}
                  aria-label={isCenter ? `${post.title} (현재 시점)` : `${post.title}로 이동`}
                  onClick={() => (isCenter ? focusReaderOnMobile() : onChangeIndex(index))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (isCenter) focusReaderOnMobile();
                      else onChangeIndex(index);
                    }
                  }}
                  className={`flex h-full w-full flex-col overflow-hidden rounded-2xl text-left transition-[filter] cursor-pointer ${
                    isCenter ? 'p-4' : 'p-3.5 hover:brightness-125'
                  }`}
                  style={cardStyle}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-bold"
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
                        className="font-mono-meta shrink-0 text-[10.5px]"
                        style={{ color: isCenter ? ACCENT : STAGE_MUTED }}
                      >
                        {post.date}
                      </span>
                    )}
                  </div>

                  <h3
                    className={`mt-2 font-extrabold leading-snug tracking-tight ${
                      isCenter ? 'line-clamp-2 text-[15.5px] text-white' : 'line-clamp-2 text-[13px] text-slate-200'
                    }`}
                  >
                    {post.title}
                  </h3>

                  {isCenter ? (
                    <>
                      {post.metric && (
                        <span
                          className="font-mono-meta mt-2.5 inline-flex w-fit max-w-full truncate rounded-md px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: 'rgba(94, 234, 212, 0.14)',
                            color: ACCENT,
                          }}
                        >
                          {post.metric}
                        </span>
                      )}
                      <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-slate-300">
                        {post.summary}
                      </p>
                      <div className="mt-auto flex items-center justify-between pt-2 text-[10.5px]">
                        <span
                          className="font-mono-meta inline-flex items-center gap-1"
                          style={{ color: STAGE_MUTED }}
                        >
                          <Link2 className="h-3 w-3" style={{ color: ACCENT }} />
                          {post.links.length} connected
                        </span>
                        <span className="font-bold" style={{ color: ACCENT }}>
                          NOW · 좌측에서 읽는 중
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="mt-auto flex items-center justify-between gap-2 pt-1.5 text-[10.5px]">
                      <span
                        className="font-mono-meta truncate"
                        style={{ color: STAGE_MUTED }}
                      >
                        {post.metric ?? ''}
                      </span>
                      <span
                        className="inline-flex shrink-0 items-center gap-0.5 font-bold"
                        style={{ color: isNext ? ACCENT : STAGE_MUTED }}
                      >
                        {isPrev ? (
                          <>
                            <ArrowUpLeft className="h-3 w-3" /> 이전
                          </>
                        ) : (
                          <>
                            다음 <ArrowDownRight className="h-3 w-3" />
                          </>
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}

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
              <ArrowUpLeft className="h-4 w-4" />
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
                      backgroundColor: isActive
                        ? ACCENT
                        : GENRE_META[post.genre].color,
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
              <ArrowDownRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
