import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { StackCarousel } from './components/stack/StackCarousel';
import { DetailPanel } from './components/DetailPanel';
import { getAllFolders } from './lib/markdown';
import { buildStack, type FolderEntry } from './lib/projects';

/** 마크다운은 빌드 시점에 고정되므로 모듈 범위에서 한 번만 만든다 */
const STACK = buildStack(getAllFolders());
/** 표지(00) → 01 프로젝트 → 02 경력 · 교육 (카테고리 안은 최신순) → (다시 표지) */
const FOLDERS = STACK.filter((e): e is FolderEntry => e.kind === 'folder');

export default function App() {
  const [openId, setOpenId] = useState<string | null>(null);
  const openEntry = STACK.find((e) => e.id === openId) ?? null;

  return (
    <main className="relative h-[100svh] w-full overflow-hidden bg-[var(--bg)]">
      {/* focusId: 상세 패널에 열린 폴더 — 스택이 그 폴더를 포커스 자리로 옮겨 왼쪽·오른쪽이 늘 같은 폴더를 보인다 */}
      <StackCarousel
        entries={STACK}
        paused={openEntry !== null}
        focusId={openEntry?.id ?? null}
        onOpen={(entry) => setOpenId(entry.id)}
      />

      {/* 좌측 상단 로고 — 표지 폴더가 뒤로 넘어가도 식별되게. 크기는 index.css 의 --u 배율을 따른다 */}
      <h1 className="ui-logo pointer-events-none absolute z-20 select-none">
        LEE <span className="ui-logo-slash">/</span> HM.
        <span className="sr-only"> — 이하민 포트폴리오</span>
      </h1>

      {/* 우측 상단 고정 ABOUT & CONTACT — 표지 폴더 하단 버튼과 같은 서랍을 연다 */}
      <button
        type="button"
        onClick={() => setOpenId('cover')}
        aria-haspopup="dialog"
        className="about-button absolute z-30"
        data-hidden={openEntry ? '1' : undefined}
        tabIndex={openEntry ? -1 : 0}
      >
        ABOUT &amp; CONTACT
        <ArrowUpRight strokeWidth={2.4} aria-hidden="true" />
      </button>

      <DetailPanel entry={openEntry} folders={FOLDERS} onClose={() => setOpenId(null)} onNavigate={(id) => setOpenId(id)} />
    </main>
  );
}
