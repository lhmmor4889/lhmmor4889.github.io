import { useState } from 'react';
import { StackCarousel } from './components/stack/StackCarousel';
import { ProjectDrawer } from './components/ProjectDrawer';
import { getAllPosts } from './lib/markdown';
import { buildEntries, COVER_ENTRY, type StackEntry } from './lib/projects';

/** 마크다운은 빌드 시점에 고정되므로 모듈 범위에서 한 번만 만든다 */
const PROJECTS = buildEntries(getAllPosts());
/** 스택 순서: 표지 → 최신 프로젝트 → … → 가장 오래된 프로젝트 → (다시 표지) */
const STACK: StackEntry[] = [COVER_ENTRY, ...PROJECTS];

export default function App() {
  const [openId, setOpenId] = useState<string | null>(null);
  const openEntry = STACK.find((e) => e.id === openId) ?? null;

  return (
    <main className="relative h-[100svh] w-full overflow-hidden bg-[var(--bg)]">
      <StackCarousel entries={STACK} paused={openEntry !== null} onOpen={(entry) => setOpenId(entry.id)} />

      {/* 표지 카드가 뒤로 넘어가도 식별되도록 작고 얇은 워터마크 로고만 남긴다 */}
      <h1 className="pointer-events-none absolute left-5 top-5 z-20 select-none text-[13px] font-light leading-none tracking-[0.14em] text-[var(--ink)]/60 sm:left-8 sm:top-7 sm:text-[14px]">
        LEE / HM.
        <span className="sr-only"> — 이하민 포트폴리오</span>
      </h1>

      <ProjectDrawer
        entry={openEntry}
        projects={PROJECTS}
        onClose={() => setOpenId(null)}
        onNavigate={(id) => setOpenId(id)}
      />
    </main>
  );
}
