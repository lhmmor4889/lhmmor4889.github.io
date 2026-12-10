import { ArrowUpRight } from 'lucide-react';
import { GENRE_META } from '../lib/markdown';
import { padNo, type ProjectEntry } from '../lib/projects';

/** 드로어 안에서 다른 프로젝트로 이동하는 링크 버튼 */
export function ProjectLink({ item, onNavigate }: { item: ProjectEntry; onNavigate: (id: string) => void }) {
  const g = GENRE_META[item.post.genre];
  return (
    <button
      type="button"
      onClick={() => onNavigate(item.id)}
      className="group flex w-full items-center gap-4 rounded-xl border border-[var(--line)] px-5 py-4 text-left transition-colors hover:border-[var(--cobalt)]/40 hover:bg-[#F5F7FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cobalt)]"
    >
      <span className="font-mono-meta shrink-0 text-[12px] text-[var(--muted)]">No.{padNo(item.no)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-[var(--ink)] sm:text-[16px]">
          {item.post.title}
        </span>
        <span className="text-[13px]" style={{ color: g.ink }}>
          {g.index} {g.short}
        </span>
      </span>
      <ArrowUpRight
        size={18}
        className="shrink-0 text-[var(--muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--cobalt)]"
      />
    </button>
  );
}
