import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { GENRE_META } from '../lib/markdown';
import { formatDate, padNo, type ProjectEntry, type StackEntry } from '../lib/projects';
import { AboutBody } from './AboutBody';
import { ProjectLink } from './ProjectLink';

interface ProjectDrawerProps {
  entry: StackEntry | null;
  projects: ProjectEntry[];
  onClose: () => void;
  onNavigate: (id: string) => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function ProjectDrawer({ entry, projects, onClose, onNavigate }: ProjectDrawerProps) {
  const reduce = useReducedMotion() ?? false;
  const panelRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  const isOpen = entry !== null;

  /* 열릴 때 포커스 이동 · Esc 닫기 · 닫힐 때 포커스 복귀 */
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [isOpen]);

  /* 다른 항목으로 이동하면 맨 위부터 */
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [entry?.id]);

  return (
    <AnimatePresence>
      {entry && (
        <>
          <motion.div
            key="drawer-backdrop"
            className="fixed inset-0 z-40 bg-[#F7F7F5]/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.35 }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            key="drawer-panel"
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            className="fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-white shadow-[-30px_0_80px_-40px_rgba(17,18,20,0.45)] outline-none sm:w-[clamp(640px,54vw,1080px)] sm:rounded-l-[24px]"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: reduce ? 0 : 0.55, ease: EASE }}
          >
            <header className="flex items-center justify-between gap-4 border-b border-[var(--line)] px-6 py-4 sm:px-10 sm:py-5 lg:px-14">
              <DrawerKicker entry={entry} />
              <button
                type="button"
                onClick={onClose}
                aria-label="상세 닫기"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--line)] text-[var(--ink)] transition-colors hover:bg-[#F2F2EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt)]"
              >
                <X size={18} strokeWidth={2.2} />
              </button>
            </header>

            <div ref={scrollRef} className="drawer-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <AnimatePresence mode="wait" initial={false}>
                <motion.article
                  key={entry.id}
                  initial={{ opacity: 0, y: reduce ? 0 : 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reduce ? 0 : -6 }}
                  transition={{ duration: reduce ? 0 : 0.28, ease: EASE }}
                  className="mx-auto w-full max-w-[860px] px-6 pb-20 pt-8 sm:px-10 sm:pt-10 lg:px-14"
                >
                  {entry.kind === 'cover' ? (
                    <AboutBody projects={projects} onNavigate={onNavigate} />
                  ) : (
                    <ProjectBody entry={entry} projects={projects} onNavigate={onNavigate} />
                  )}
                </motion.article>
              </AnimatePresence>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function DrawerKicker({ entry }: { entry: StackEntry }) {
  if (entry.kind === 'cover') {
    return (
      <p className="font-mono-meta flex items-center gap-2 text-[12px] tracking-[0.06em] text-[var(--muted)] sm:text-[13px]">
        <span className="text-[var(--ink)]">00 · COVER</span>
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--cobalt)]" />
        <span>ABOUT &amp; CONTACT</span>
      </p>
    );
  }
  const genre = GENRE_META[entry.post.genre];
  return (
    <p className="font-mono-meta flex min-w-0 items-center gap-2 text-[12px] text-[var(--muted)] sm:text-[13px]">
      <span>No.{padNo(entry.no)}</span>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: genre.ink }} />
      <span className="truncate" style={{ color: genre.ink }}>
        {genre.index} {genre.label}
      </span>
    </p>
  );
}

interface ProjectBodyProps {
  entry: ProjectEntry;
  projects: ProjectEntry[];
  onNavigate: (id: string) => void;
}

function ProjectBody({ entry, projects, onNavigate }: ProjectBodyProps) {
  const { post, theme, accent } = entry;
  const linked = post.links
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is ProjectEntry => p !== undefined);

  return (
    <>
      <p className="font-mono-meta text-[12px] text-[var(--muted)] sm:text-[13px]">{formatDate(post.date)}</p>
      <h2
        id="drawer-title"
        className="mt-2 text-[28px] font-extrabold leading-[1.25] tracking-[-0.035em] text-[var(--ink)] sm:text-[34px] lg:text-[40px]"
      >
        {post.title}
      </h2>

      {post.metric && (
        <div className="mt-7 rounded-2xl px-6 py-5 sm:px-8 sm:py-6" style={{ background: theme.bg, color: theme.fg }}>
          <p className="font-mono-meta text-[11px] tracking-[0.1em] sm:text-[12px]" style={{ color: theme.muted }}>
            KEY METRIC
          </p>
          <p
            className="mt-1.5 text-[21px] font-bold leading-[1.35] tracking-[-0.025em] sm:text-[26px]"
            style={{ color: accent }}
          >
            {post.metric}
          </p>
        </div>
      )}

      {post.summary && (
        <p className="mt-7 text-[16px] leading-[1.8] text-[var(--ink-soft)] sm:text-[17.5px]">{post.summary}</p>
      )}

      {post.tags.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2" aria-label="기술 태그">
          {post.tags.map((tag) => (
            <li
              key={tag}
              className="rounded-full border border-[var(--line)] bg-[#FAFAF8] px-3 py-1.5 text-[13px] font-medium text-[var(--ink-soft)]"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}

      <hr className="my-10 border-[var(--line)]" />

      <div className="md-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content}</ReactMarkdown>
      </div>

      {linked.length > 0 && (
        <section className="mt-12" aria-labelledby="drawer-linked">
          <h3 id="drawer-linked" className="font-mono-meta text-[12px] tracking-[0.12em] text-[var(--muted)]">
            CONNECTED PROJECTS
          </h3>
          <ul className="mt-4 flex flex-col gap-2.5">
            {linked.map((item) => (
              <li key={item.id}>
                <ProjectLink item={item} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
