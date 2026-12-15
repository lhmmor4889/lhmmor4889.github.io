import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import ReactMarkdown, { type Options } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { assetUrl, CATEGORY_LABEL, entryTime, padNo, type FolderEntry, type StackEntry } from '../lib/projects';
import { AboutBody } from './AboutBody';
import { ProjectLink } from './ProjectLink';

interface DetailPanelProps {
  entry: StackEntry | null;
  folders: FolderEntry[];
  onClose: () => void;
  onNavigate: (id: string) => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;
/** 물결표 한 개(30일~36개월 같은 범위 표기)는 취소선으로 읽지 않는다 — 취소선은 ~~두 개~~ 만 */
const GFM: Options['remarkPlugins'] = [[remarkGfm, { singleTilde: false }]];
/** 열린 직후 이 시간 안의 배경 클릭은 무시 — 카드를 더블클릭해도 바로 닫히지 않게 */
const BACKDROP_GUARD_MS = 450;

/**
 * 우측 서류철 상세 패널. 스택은 왼쪽으로 물러나고(StackCarousel), 이 패널이 오른쪽에서 펼쳐진다.
 * 패널 위쪽에 서류철 인덱스 탭이 튀어나와 있다 — 폴더는 [01 핵심 요약] [02 아키텍처·데이터] [03 검증 성과] [04 링크],
 * 표지·ABOUT & CONTACT 는 탭 하나.
 * 기준 글자 크기(.drawer-type)가 화면 너비에 비례하고 안쪽 크기는 전부 em 이라, 큰 화면에서 함께 커진다.
 * 영상은 그리지 않는다 — 시연 영상은 왼쪽 스택의 폴더 앞면(열린 폴더 한 장)만 재생하고, 패널은 읽기 공간으로 쓴다.
 */
export function DetailPanel({ entry, folders, onClose, onNavigate }: DetailPanelProps) {
  const reduce = useReducedMotion() ?? false;
  const panelRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  const isOpen = entry !== null;
  const openedAt = useRef(0);
  const [tab, setTab] = useState(0);
  const [tabFor, setTabFor] = useState<string | null>(null);
  // 다른 폴더로 바뀌면 첫 탭부터 (렌더 중 상태 맞춤)
  if ((entry?.id ?? null) !== tabFor) {
    setTabFor(entry?.id ?? null);
    setTab(0);
  }

  /* 열릴 때 포커스 이동 · Esc 닫기 · 닫힐 때 포커스 복귀 */
  useEffect(() => {
    if (!isOpen) return;
    openedAt.current = performance.now();
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [isOpen]);

  /* 다른 항목·탭으로 바뀌면 맨 위부터 */
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [entry?.id, tab]);

  /**
   * CONNECTED FOLDERS · ABOUT 서랍에서 다른 폴더로 이동: 첫 탭(01 핵심 요약)·맨 위에서 시작하고,
   * 누른 버튼이 사라져 키보드 포커스를 잃지 않게 패널로 옮긴다. 왼쪽 스택은 App → StackCarousel(focusId)이 맞춘다.
   */
  const navigate = (id: string) => {
    setTab(0);
    scrollRef.current?.scrollTo({ top: 0 });
    panelRef.current?.focus({ preventScroll: true });
    onNavigate(id);
  };

  const tabs = entry?.kind === 'folder' ? entry.doc.tabs : [];
  const tabLabels = entry?.kind === 'folder' ? tabs.map((t) => t.label) : ['ABOUT & CONTACT'];

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (dir === 0 || tabLabels.length < 2) return;
    e.preventDefault();
    const next = (tab + dir + tabLabels.length) % tabLabels.length;
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <AnimatePresence>
      {entry && (
        <>
          <motion.div
            key="panel-backdrop"
            // 물러난 스택이 그대로 보이도록 흐림 없이 아주 옅게만 — 왼쪽을 누르면 닫힌다
            className="fixed inset-0 z-40 bg-gradient-to-r from-transparent via-[#F3F3F0]/10 to-[#F3F3F0]/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.35 }}
            onClick={(e) => {
              // 카드를 더블클릭하면 두 번째 클릭이 막 깔린 배경에 떨어져 곧바로 닫히던 문제 방지
              if (e.detail > 1 || performance.now() - openedAt.current < BACKDROP_GUARD_MS) return;
              onClose();
            }}
            aria-hidden="true"
          />
          <motion.aside
            key="panel"
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            // 너비 식은 StackCarousel 의 panelWidth 와 같다 — 바꾸면 함께 (물러난 스택의 위치·배율 계산)
            className="drawer-type fixed inset-y-0 right-0 z-50 flex w-full flex-col pt-[0.9em] outline-none sm:w-[clamp(680px,58vw,1560px)]"
            initial={{ x: '104%' }}
            animate={{ x: 0 }}
            exit={{ x: '104%' }}
            transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
          >
            {/* 서류철 인덱스 탭 */}
            <div
              role="tablist"
              aria-label="상세 항목"
              onKeyDown={onTabKey}
              className="panel-tabs relative z-[1] flex min-w-0 items-end gap-[0.3em] overflow-x-auto pl-[1em] pr-[3.6em] sm:pl-[1.6em]"
            >
              {tabLabels.map((label, k) => {
                const on = k === tab;
                return (
                  <button
                    key={label}
                    ref={(el) => {
                      tabRefs.current[k] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`panel-tab-${k}`}
                    aria-selected={on}
                    aria-controls="panel-body"
                    tabIndex={on ? 0 : -1}
                    onClick={() => setTab(k)}
                    className="panel-tab"
                    data-active={on ? '1' : undefined}
                  >
                    <span className="font-mono-meta panel-tab-no">{entry.kind === 'folder' ? padNo(k + 1) : '00'}</span>
                    <span className="whitespace-nowrap">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* 서류철 본체 */}
            <div className="panel-sheet flex min-h-0 flex-1 flex-col">
              <header className="flex items-center justify-between gap-[1em] border-b border-[var(--line)] px-[1.3em] py-[0.8em] sm:px-[2.2em] lg:px-[3em]">
                <PanelKicker entry={entry} />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="상세 닫기"
                  className="flex h-[2.3em] w-[2.3em] shrink-0 items-center justify-center rounded-full border border-[var(--line)] text-[var(--ink)] transition-colors hover:bg-[#F2F2EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]"
                >
                  <X className="h-[1em] w-[1em]" strokeWidth={2.2} />
                </button>
              </header>

              <div
                ref={scrollRef}
                id="panel-body"
                role="tabpanel"
                aria-labelledby={`panel-tab-${tab}`}
                className="drawer-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.article
                    key={`${entry.id}-${tab}`}
                    initial={{ opacity: 0, y: reduce ? 0 : 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: reduce ? 0 : -6 }}
                    transition={{ duration: reduce ? 0 : 0.26, ease: EASE }}
                    className="mx-auto w-full max-w-[48em] px-[1.3em] pb-[4em] pt-[1.8em] sm:px-[2.2em] sm:pt-[2.1em] lg:px-[3em]"
                  >
                    {entry.kind === 'cover' ? (
                      <AboutBody folders={folders} onNavigate={navigate} />
                    ) : (
                      <FolderBody
                        entry={entry}
                        tab={tab}
                        folders={folders}
                        onNavigate={navigate}
                        onTab={setTab}
                      />
                    )}
                  </motion.article>
                </AnimatePresence>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function PanelKicker({ entry }: { entry: StackEntry }) {
  if (entry.kind === 'cover') {
    return (
      <p className="font-mono-meta flex items-center gap-[0.6em] text-[0.7em] tracking-[0.06em] text-[var(--muted)]">
        <span className="text-[var(--ink)]">00 · 표지</span>
        <span className="h-[0.45em] w-[0.45em] rounded-full bg-[var(--teal)]" />
        <span>ABOUT &amp; CONTACT</span>
      </p>
    );
  }
  return (
    // 번호만 고정폭, 한글은 본문 글꼴 (고정폭 안에 한글이 섞이면 띄어쓰기가 벌어진다)
    <p className="flex min-w-0 items-center gap-[0.6em] text-[0.7em] text-[var(--muted)]">
      <span className="font-mono-meta">No.{padNo(entry.no)}</span>
      <span className="h-[0.45em] w-[0.45em] shrink-0 rounded-full bg-[var(--teal)]" />
      <span className="truncate text-[1.04em] font-medium text-[var(--ink-soft)]">
        {CATEGORY_LABEL[entry.category]} · {entry.doc.tag}
      </span>
      <span aria-hidden="true">·</span>
      <span className="shrink-0 font-semibold tabular-nums text-[var(--ink-soft)]">{entryTime(entry)}</span>
    </p>
  );
}

interface FolderBodyProps {
  entry: FolderEntry;
  tab: number;
  folders: FolderEntry[];
  onNavigate: (id: string) => void;
  onTab: (tab: number) => void;
}

function FolderBody({ entry, tab, folders, onNavigate, onTab }: FolderBodyProps) {
  const { doc, theme } = entry;
  const current = doc.tabs[tab];
  const isLast = tab >= doc.tabs.length - 1;
  const related = doc.related
    .map((id) => folders.find((f) => f.id === id))
    .filter((f): f is FolderEntry => f !== undefined);

  return (
    <>
      <h2
        id="drawer-title"
        className="text-[1.5em] font-extrabold leading-[1.26] tracking-[-0.035em] text-[var(--ink)] sm:text-[1.9em]"
      >
        {doc.title}
      </h2>

      {/* 01 탭: 제목 → 한 줄 지표 바 → 기간·기술 칩 → 본문. 큰 지표는 폴더 앞면이 이미 보여 주므로 여기선 한 줄로만 */}
      {tab === 0 && (
        <>
          {doc.metric && (
            <p
              className="mt-[0.9em] flex min-w-0 items-baseline gap-[0.75em] border-l-[3px] py-[0.15em] pl-[0.8em]"
              style={{ borderColor: theme.accent }}
            >
              <span className="font-mono-meta shrink-0 text-[0.62em] tracking-[0.1em] text-[var(--muted)]">KEY METRIC</span>
              <span className="min-w-0 truncate text-[0.98em] font-bold tracking-[-0.015em]" style={{ color: theme.accent }}>
                {doc.metric}
              </span>
            </p>
          )}
          <ul className="mt-[0.9em] flex flex-wrap gap-[0.4em]" aria-label="기간 · 기술 태그">
            {entry.doc.time && (
              <li className="font-mono-meta rounded-full bg-[var(--ink)] px-[0.85em] py-[0.38em] text-[0.7em] font-semibold tabular-nums text-white">
                {entryTime(entry)}
              </li>
            )}
            {doc.tags.map((t) => (
              <li
                key={t}
                className="rounded-full border border-[var(--line)] bg-[#FAFAF8] px-[0.85em] py-[0.38em] text-[0.74em] font-medium text-[var(--ink-soft)]"
              >
                {t}
              </li>
            ))}
          </ul>
        </>
      )}

      {current?.content && (
        <div className={`md-body md-body--lead ${tab === 0 ? 'mt-[1.7em] border-t border-[var(--line)] pt-[1.5em]' : 'mt-[1.1em]'}`}>
          <ReactMarkdown remarkPlugins={GFM}>{current.content}</ReactMarkdown>
        </div>
      )}

      {isLast && (
        <>
          {/* 공개 링크가 없는 경력 · 교육 폴더는 외부 링크 칸을 두지 않는다 (준비 중인 링크가 있는 것처럼 보이지 않게) */}
          {(doc.links.length > 0 || doc.category === 'project') && (
          <section className="mt-[1.8em]" aria-labelledby="panel-links">
            <h3 id="panel-links" className="font-mono-meta text-[0.66em] tracking-[0.12em] text-[var(--muted)]">
              EXTERNAL LINKS
            </h3>
            {doc.links.length > 0 ? (
              <ul className="mt-[0.9em] flex flex-col gap-[0.55em]">
                {doc.links.map((l) => (
                  <li key={l.href}>
                    <a
                      href={assetUrl(l.href)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-[0.9em] rounded-[0.75em] border border-[var(--line)] px-[1.1em] py-[0.85em] transition-colors hover:border-[var(--teal)]/40 hover:bg-[#F2F8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-[0.94em] font-semibold text-[var(--ink)]">{l.label}</span>
                        {l.description && (
                          <span className="block text-[0.74em] text-[var(--muted)]">{l.description}</span>
                        )}
                      </span>
                      <ArrowUpRight className="h-[1em] w-[1em] shrink-0 text-[var(--muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--teal)]" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-[0.9em] rounded-[0.8em] border border-dashed border-[var(--line-strong)] px-[1.1em] py-[0.85em] text-[0.86em] text-[var(--muted)]">
                공개 링크를 준비하고 있습니다.
              </p>
            )}
          </section>
          )}

          {related.length > 0 && (
            <section className="mt-[2em]" aria-labelledby="panel-related">
              <h3 id="panel-related" className="font-mono-meta text-[0.66em] tracking-[0.12em] text-[var(--muted)]">
                CONNECTED FOLDERS
              </h3>
              <ul className="mt-[0.9em] flex flex-col gap-[0.55em]">
                {related.map((item) => (
                  <li key={item.id}>
                    <ProjectLink item={item} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {!isLast && (
        <button
          type="button"
          onClick={() => onTab(tab + 1)}
          className="group mt-[2.4em] flex w-full items-center justify-between gap-[1em] rounded-[0.9em] border border-[var(--line)] px-[1.2em] py-[0.95em] text-left transition-colors hover:border-[var(--teal)]/40 hover:bg-[#F2F8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]"
        >
          <span>
            <span className="font-mono-meta block text-[0.64em] tracking-[0.1em] text-[var(--muted)]">NEXT</span>
            <span className="text-[0.98em] font-semibold text-[var(--ink)]">
              <span className="font-mono-meta mr-[0.5em] text-[var(--teal)]">{padNo(tab + 2)}</span>
              {doc.tabs[tab + 1].label}
            </span>
          </span>
          <ArrowRight className="h-[1.1em] w-[1.1em] shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--teal)]" />
        </button>
      )}
    </>
  );
}
