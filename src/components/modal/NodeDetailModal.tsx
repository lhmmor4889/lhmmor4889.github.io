import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowRight, Calendar, Link2, X } from 'lucide-react';
import { GENRE_META } from '../../lib/markdown';
import type { PostNode } from '../../types/node';

interface NodeDetailModalProps {
  post: PostNode | null;
  allPosts: PostNode[];
  useLayoutTransition?: boolean;
  onClose: () => void;
  onSelectRelated: (target: PostNode) => void;
}

export function NodeDetailModal({
  post,
  allPosts,
  useLayoutTransition = true,
  onClose,
  onSelectRelated,
}: NodeDetailModalProps) {
  useEffect(() => {
    if (!post) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [post, onClose]);

  const relatedPosts = post
    ? post.links
        .map((id) => allPosts.find((item) => item.id === id))
        .filter((item): item is PostNode => Boolean(item))
    : [];

  return (
    <AnimatePresence>
      {post && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-post-title"
        >
          {/* 배경 딤 & 블러 (페이지 무드 유지) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0"
            style={{
              backgroundColor: 'rgba(17, 24, 39, 0.36)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
            }}
          />

          {/* 확장형 상세 카드 (타임라인에서는 layoutId 연동, 마인드맵에서는 부드러운 줌 확장) */}
          <motion.div
            layoutId={useLayoutTransition ? `post-card-${post.id}` : undefined}
            initial={useLayoutTransition ? undefined : { opacity: 0, scale: 0.92, y: 12 }}
            animate={useLayoutTransition ? undefined : { opacity: 1, scale: 1, y: 0 }}
            exit={useLayoutTransition ? undefined : { opacity: 0, scale: 0.94, y: 8 }}
            transition={{
              type: 'spring',
              stiffness: 290,
              damping: 30,
            }}
            className="relative z-10 flex max-h-[86vh] w-full max-w-[780px] flex-col overflow-hidden rounded-3xl bg-white"
            style={{
              border: '1.5px solid var(--accent-teal)',
              boxShadow: '0 32px 72px -12px rgba(17, 24, 39, 0.28)',
            }}
          >
            {/* 상단 메타 헤더 */}
            <div
              className="flex items-start justify-between gap-4 border-b px-6 py-5 sm:px-8"
              style={{
                backgroundColor: 'var(--surface-mint)',
                borderColor: 'rgba(15, 118, 110, 0.18)',
              }}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: GENRE_META[post.genre].ink }}
                  />
                  <span
                    className="text-[11.5px] font-bold"
                    style={{ color: GENRE_META[post.genre].ink }}
                  >
                    {GENRE_META[post.genre].index} {GENRE_META[post.genre].label}
                  </span>
                  <span className="text-[#CBD5E1]">·</span>
                  <span className="font-mono-meta inline-flex items-center gap-1 text-[11.5px] text-[#475569]">
                    <Calendar className="h-3.5 w-3.5 text-[#0F766E]" />
                    {post.date}
                  </span>
                  {post.metric && (
                    <span
                      className="font-mono-meta rounded-md px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: 'var(--surface-mint-soft)',
                        color: 'var(--accent-deep)',
                      }}
                    >
                      {post.metric}
                    </span>
                  )}
                </div>

                <h2
                  id="modal-post-title"
                  className="mt-2.5 text-[21px] font-black leading-snug tracking-tight text-[#111827] sm:text-[24px]"
                >
                  {post.title}
                </h2>
                <p className="mt-1.5 text-[13.5px] text-[#475569]">{post.summary}</p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="닫기"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#475569] transition-colors hover:bg-[#111827] hover:text-white cursor-pointer"
                style={{ border: '1px solid var(--border-line)' }}
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* 본문 영역 */}
            <div className="custom-scroll flex-1 overflow-y-auto px-6 py-6 sm:px-8">
              <div className="mb-5 flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md px-2.5 py-1 text-[11.5px] font-semibold"
                    style={{
                      backgroundColor: 'var(--surface-neutral)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-line)',
                    }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>

              <div className="md-body">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {post.content}
                </ReactMarkdown>
              </div>
            </div>

            {/* 하단 연결된 노드(Related Nodes) 이동 바 */}
            {relatedPosts.length > 0 && (
              <div
                className="border-t px-6 py-4 sm:px-8"
                style={{
                  backgroundColor: 'var(--surface-neutral)',
                  borderColor: 'var(--border-line)',
                }}
              >
                <div className="font-mono-meta mb-2.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                  <Link2 className="h-3.5 w-3.5 text-[#0F766E]" />
                  <span>CONNECTED NODES · 클릭하여 연관 노드로 이동</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {relatedPosts.map((target) => (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => onSelectRelated(target)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[12.5px] font-bold text-[#115E59] transition-all hover:border-[#0F766E] hover:bg-[#F0FDFA] cursor-pointer"
                      style={{ border: '1px solid var(--border-line)' }}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: GENRE_META[target.genre].ink }}
                      />
                      <span className="max-w-[220px] truncate">{target.title}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
