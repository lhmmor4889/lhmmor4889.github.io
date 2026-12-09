import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Link2,
} from 'lucide-react';
import { CATEGORY_COLOR } from '../../lib/markdown';
import type { PostNode } from '../../types/node';

interface TimelineViewProps {
  posts: PostNode[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onOpenPost: (post: PostNode) => void;
  isModalOpen: boolean;
  isCurateMode: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
}

const CARD_STRIDE = 404;

function getCardVisualState(offset: number) {
  if (offset === 0) {
    return { scale: 1.04, opacity: 1, y: 0, zIndex: 20 };
  }
  if (offset < 0) {
    const dist = Math.abs(offset);
    return {
      scale: Math.max(0.84, 0.92 - (dist - 1) * 0.04),
      opacity: dist === 1 ? 0.38 : dist === 2 ? 0.22 : 0.12,
      y: 8,
      zIndex: Math.max(1, 10 - dist),
    };
  }
  const opacityByDist = offset === 1 ? 0.84 : offset === 2 ? 0.52 : 0.26;
  return {
    scale: Math.max(0.85, 0.96 - (offset - 1) * 0.05),
    opacity: opacityByDist,
    y: offset === 1 ? 4 : 10,
    zIndex: Math.max(1, 15 - offset),
  };
}

function isTypingElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function TimelineView({
  posts,
  activeIndex,
  onChangeIndex,
  onOpenPost,
  isModalOpen,
  isCurateMode,
  selectedIds,
  onToggleSelect,
}: TimelineViewProps) {
  const wheelLockRef = useRef<number>(0);

  const safeIndex = Math.min(activeIndex, Math.max(0, posts.length - 1));
  const canPrev = safeIndex > 0;
  const canNext = safeIndex < posts.length - 1;
  const activePost = posts[safeIndex];

  const goPrev = () => {
    if (canPrev) onChangeIndex(safeIndex - 1);
  };

  const goNext = () => {
    if (canNext) onChangeIndex(safeIndex + 1);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isModalOpen || isTypingElement(document.activeElement)) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (safeIndex > 0) onChangeIndex(safeIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (safeIndex < posts.length - 1) onChangeIndex(safeIndex + 1);
      } else if (e.key === 'Enter' && activePost) {
        e.preventDefault();
        onOpenPost(activePost);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, activePost, isModalOpen, onChangeIndex, onOpenPost, posts.length]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (isModalOpen) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 320) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 18) return;

    wheelLockRef.current = now;
    if (delta > 0 && canNext) {
      onChangeIndex(safeIndex + 1);
    } else if (delta < 0 && canPrev) {
      onChangeIndex(safeIndex - 1);
    }
  };

  if (posts.length === 0) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-[14px] text-[#64748B]">
        표시할 타임라인 노드가 없습니다.
      </div>
    );
  }

  return (
    <section
      className={`relative flex min-h-[calc(100vh-68px)] flex-col justify-between overflow-hidden bg-white pt-8 sm:pt-10 ${
        isCurateMode ? 'pb-32' : 'pb-8 sm:pb-10'
      }`}
      onWheel={handleWheel}
    >
      {/* 상단 컨텍스트 안내 바 */}
      <div className="mx-auto flex w-full max-w-[1160px] flex-wrap items-end justify-between gap-4 px-5 sm:px-7">
        <div>
          <div
            className="font-mono-meta text-[11px] font-medium uppercase tracking-[0.16em]"
            style={{ color: 'var(--accent-teal)' }}
          >
            CONNECTED FOCUS TIMELINE · {String(safeIndex + 1).padStart(2, '0')} /{' '}
            {String(posts.length).padStart(2, '0')}
            {isCurateMode ? ' · CURATE MODE' : ''}
          </div>
          <h1 className="mt-1.5 text-[24px] font-black tracking-tight text-[#111827] sm:text-[28px]">
            시간의 흐름으로 읽는 문제 해결과 구현 기록
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono-meta mr-2 hidden text-[11px] text-[#64748B] sm:inline">
            {isCurateMode
              ? '우측 상단 체크로 공유할 노드 선택'
              : '← / → 이동 · 클릭하여 확장'}
          </span>
          <button
            type="button"
            onClick={goPrev}
            disabled={!canPrev}
            aria-label="이전 시점"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed hover:border-[#0F766E] hover:bg-[#F0FDFA]"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-primary)' }}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={!canNext}
            aria-label="다음 시점"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed hover:border-[#0F766E] hover:bg-[#F0FDFA]"
            style={{ borderColor: 'var(--border-line)', color: 'var(--text-primary)' }}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* 중앙 연결형 노드 캐러셀 스테이지 */}
      <div className="relative my-6 flex h-[430px] w-full items-center justify-center select-none sm:h-[460px]">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-25 w-16 sm:w-32"
          style={{
            background: 'linear-gradient(to right, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-25 w-16 sm:w-32"
          style={{
            background: 'linear-gradient(to left, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
          }}
        />

        {/* 전체를 관통하는 타임라인 연결선 */}
        <div
          className="pointer-events-none absolute left-0 right-0 top-[56px] z-0 h-[2px]"
          style={{ backgroundColor: 'var(--border-line)' }}
        />
        <motion.div
          className="pointer-events-none absolute left-0 top-[56px] z-1 h-[2px]"
          style={{ backgroundColor: 'var(--accent-teal)' }}
          animate={{ width: '50%' }}
          transition={{ duration: 0.4 }}
        />

        <motion.div
          className="relative flex h-full w-full items-center justify-center"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onDragEnd={(_, info) => {
            if (info.offset.x < -55 && canNext) {
              onChangeIndex(safeIndex + 1);
            } else if (info.offset.x > 55 && canPrev) {
              onChangeIndex(safeIndex - 1);
            }
          }}
        >
          {posts.map((post, index) => {
            const offset = index - safeIndex;
            const visual = getCardVisualState(offset);
            const isCenter = offset === 0;
            const isPicked = selectedIds.has(post.id);
            const dotColor = CATEGORY_COLOR[post.category];

            // 큐레이션 모드에서는 선택된 카드가 뒤쪽에 있어도 잘 보이도록 최소 투명도 보정
            const cardOpacity =
              isCurateMode && isPicked ? Math.max(0.72, visual.opacity) : visual.opacity;

            return (
              <motion.div
                key={post.id}
                className="absolute flex w-[340px] flex-col items-center sm:w-[364px]"
                initial={false}
                animate={{
                  x: offset * CARD_STRIDE,
                  y: visual.y,
                  scale: visual.scale,
                  opacity: cardOpacity,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 28,
                  mass: 0.85,
                }}
                style={{ zIndex: visual.zIndex }}
              >
                {/* 타임라인 노드 시점 마커 */}
                <div className="mb-5 flex flex-col items-center">
                  <span
                    className="font-mono-meta mb-2 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors"
                    style={
                      isCenter
                        ? { backgroundColor: 'var(--accent-deep)', color: '#FFFFFF' }
                        : isCurateMode && isPicked
                        ? {
                            backgroundColor: 'var(--surface-mint-soft)',
                            color: 'var(--accent-deep)',
                          }
                        : {
                            backgroundColor: 'var(--surface-neutral)',
                            color: 'var(--text-muted)',
                            border: '1px solid var(--border-line)',
                          }
                    }
                  >
                    {post.date}
                  </span>
                  <div className="relative flex items-center justify-center">
                    {isCenter && (
                      <motion.span
                        layoutId="active-node-pulse"
                        className="absolute h-6 w-6 rounded-full"
                        style={{ backgroundColor: 'rgba(15, 118, 110, 0.2)' }}
                      />
                    )}
                    <span
                      className="relative z-10 h-3.5 w-3.5 rounded-full border-2 transition-transform"
                      style={{
                        backgroundColor:
                          isCenter || (isCurateMode && isPicked)
                            ? 'var(--accent-teal)'
                            : '#FFFFFF',
                        borderColor:
                          isCenter || (isCurateMode && isPicked)
                            ? 'var(--accent-teal)'
                            : '#CBD5E1',
                      }}
                    />
                  </div>
                </div>

                {/* 인터랙티브 노드 카드 */}
                <motion.article
                  layoutId={`post-card-${post.id}`}
                  onClick={() => {
                    if (isCenter) {
                      onOpenPost(post);
                    } else {
                      onChangeIndex(index);
                    }
                  }}
                  whileHover={
                    isCenter
                      ? { y: -4 }
                      : { opacity: Math.min(1, cardOpacity + 0.15) }
                  }
                  className="group relative flex h-[306px] w-full flex-col justify-between rounded-2xl p-6 text-left transition-shadow cursor-pointer"
                  style={{
                    backgroundColor:
                      isCurateMode && isPicked
                        ? '#FFFFFF'
                        : isCenter
                        ? '#FFFFFF'
                        : 'var(--surface-neutral)',
                    border:
                      isCurateMode && isPicked
                        ? '2px solid var(--accent-teal)'
                        : isCenter
                        ? '1.5px solid var(--accent-teal)'
                        : '1px solid var(--border-line)',
                    boxShadow:
                      isCurateMode && isPicked
                        ? '0 0 0 4px rgba(204, 251, 241, 0.7), 0 18px 40px -12px rgba(15, 118, 110, 0.18)'
                        : isCenter
                        ? '0 22px 48px -12px rgba(15, 118, 110, 0.16), 0 6px 16px -4px rgba(17, 24, 39, 0.06)'
                        : '0 4px 12px rgba(17, 24, 39, 0.03)',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span
                          className="font-mono-meta text-[11px] font-medium uppercase"
                          style={{ color: dotColor }}
                        >
                          {post.category}
                        </span>
                      </div>

                      {isCurateMode ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleSelect(post.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition-colors cursor-pointer"
                          style={
                            isPicked
                              ? {
                                  backgroundColor: 'var(--accent-teal)',
                                  color: '#FFFFFF',
                                }
                              : {
                                  backgroundColor: '#FFFFFF',
                                  color: 'var(--text-secondary)',
                                  border: '1px solid var(--border-line)',
                                }
                          }
                        >
                          <Check className="h-3 w-3" />
                          <span>{isPicked ? '선택됨' : '선택'}</span>
                        </button>
                      ) : (
                        post.metric && (
                          <span
                            className="font-mono-meta rounded-md px-2 py-0.5 text-[10.5px] font-medium"
                            style={{
                              backgroundColor: isCenter
                                ? 'var(--surface-mint-soft)'
                                : '#FFFFFF',
                              color: 'var(--accent-deep)',
                              border: isCenter
                                ? 'none'
                                : '1px solid var(--border-line)',
                            }}
                          >
                            {post.metric}
                          </span>
                        )
                      )}
                    </div>

                    <h2 className="mt-3.5 line-clamp-2 text-[18px] font-extrabold leading-snug tracking-tight text-[#111827]">
                      {post.title}
                    </h2>
                    <p className="mt-2.5 line-clamp-3 text-[13.5px] leading-relaxed text-[#475569]">
                      {post.summary}
                    </p>
                  </div>

                  <div>
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: isCenter
                              ? 'var(--surface-mint)'
                              : '#FFFFFF',
                            color: isCenter
                              ? 'var(--accent-deep)'
                              : 'var(--text-secondary)',
                            border: '1px solid var(--border-line)',
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    <div
                      className="mt-4 flex items-center justify-between border-t pt-3.5"
                      style={{ borderColor: 'var(--border-line)' }}
                    >
                      <span className="font-mono-meta inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                        <Link2 className="h-3.5 w-3.5 text-[#0F766E]" />
                        {post.links.length} connected
                      </span>

                      <span
                        className="inline-flex items-center gap-1 text-[12px] font-bold transition-transform group-hover:translate-x-0.5"
                        style={{
                          color: isCenter ? 'var(--accent-teal)' : 'var(--text-muted)',
                        }}
                      >
                        {isCenter ? '상세 보기' : '포커스 이동'}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </motion.article>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* 하단 미니 타임라인 네비게이터 */}
      <div className="mx-auto w-full max-w-[920px] px-5 sm:px-7">
        <div
          className="flex items-center justify-between gap-2 overflow-x-auto rounded-2xl px-4 py-3"
          style={{
            backgroundColor: 'var(--surface-neutral)',
            border: '1px solid var(--border-line)',
          }}
        >
          {posts.map((post, idx) => {
            const isActive = idx === safeIndex;
            const isPast = idx < safeIndex;
            const isPicked = selectedIds.has(post.id);

            return (
              <button
                key={post.id}
                type="button"
                onClick={() => onChangeIndex(idx)}
                className="group flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-xl px-2 py-1.5 transition-colors cursor-pointer hover:bg-white"
              >
                <div className="flex w-full items-center gap-1.5">
                  <span
                    className="h-[2px] flex-1 rounded-full transition-colors"
                    style={{
                      backgroundColor:
                        idx === 0
                          ? 'transparent'
                          : isPast || isActive
                          ? 'var(--accent-teal)'
                          : '#CBD5E1',
                    }}
                  />
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full transition-transform"
                    style={{
                      backgroundColor: isActive
                        ? 'var(--accent-teal)'
                        : isCurateMode && isPicked
                        ? 'var(--accent-deep)'
                        : isPast
                        ? '#5EEAD4'
                        : '#CBD5E1',
                      boxShadow:
                        isCurateMode && isPicked
                          ? '0 0 0 3px #CCFBF1'
                          : 'none',
                      transform: isActive ? 'scale(1.3)' : 'scale(1)',
                    }}
                  />
                  <span
                    className="h-[2px] flex-1 rounded-full transition-colors"
                    style={{
                      backgroundColor:
                        idx === posts.length - 1
                          ? 'transparent'
                          : isPast
                          ? 'var(--accent-teal)'
                          : '#CBD5E1',
                    }}
                  />
                </div>
                <span
                  className="font-mono-meta text-[10px] transition-colors"
                  style={{
                    color:
                      isActive || (isCurateMode && isPicked)
                        ? 'var(--accent-deep)'
                        : 'var(--text-muted)',
                    fontWeight: isActive || (isCurateMode && isPicked) ? 700 : 400,
                  }}
                >
                  {post.date.slice(2, 7)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
