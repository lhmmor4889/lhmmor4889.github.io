import { ArrowUpRight } from 'lucide-react';
import { CATEGORY_LABEL, padNo, type FolderEntry } from '../lib/projects';

/**
 * 상세 패널 안에서 다른 폴더로 이동하는 링크 버튼 (크기는 패널 기준 글자 크기를 따르는 em).
 * 누르면 패널이 그 폴더의 01 탭·맨 위로 바뀌고(DetailPanel navigate), 왼쪽 스택도 그 폴더로 이동한다(StackCarousel focusId).
 */
export function ProjectLink({ item, onNavigate }: { item: FolderEntry; onNavigate: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onNavigate(item.id)}
      className="group flex w-full items-center gap-[0.9em] rounded-[0.75em] border border-[var(--line)] px-[1.1em] py-[0.85em] text-left transition-colors hover:border-[var(--teal)]/40 hover:bg-[#F2F8F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--teal)]"
    >
      <span className="font-mono-meta shrink-0 text-[0.68em] text-[var(--muted)]">No.{padNo(item.no)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.94em] font-semibold text-[var(--ink)]">{item.doc.title}</span>
        <span className="text-[0.74em] text-[var(--muted)]">
          {CATEGORY_LABEL[item.category]} · {item.doc.tag}
        </span>
      </span>
      <ArrowUpRight className="h-[1em] w-[1em] shrink-0 text-[var(--muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--teal)]" />
    </button>
  );
}
