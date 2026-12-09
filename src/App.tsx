import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Header } from './components/Header';
import { TimelineView } from './components/timeline/TimelineView';
import { MindmapView } from './components/mindmap/MindmapView';
import { NodeDetailModal } from './components/modal/NodeDetailModal';
import { CurateBar } from './components/curate/CurateBar';
import { getAllPosts } from './lib/markdown';
import { filterPostsByScope, parseScopeFromUrl } from './lib/urlScope';
import type { PostNode, ViewMode } from './types/node';

export function App() {
  const allPosts = useMemo(() => getAllPosts(), []);
  const urlScope = useMemo(() => parseScopeFromUrl(), []);

  const visiblePosts = useMemo(
    () =>
      urlScope.isLocked
        ? filterPostsByScope(allPosts, urlScope.nodeIds)
        : allPosts,
    [allPosts, urlScope.isLocked, urlScope.nodeIds],
  );

  const [viewMode, setViewMode] = useState<ViewMode>(urlScope.view);
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    visiblePosts.length > 2 ? Math.min(2, visiblePosts.length - 1) : 0,
  );
  const [modalPost, setModalPost] = useState<PostNode | null>(null);

  // 큐레이션(영역 선택 & 잠금 링크 생성) 상태 — lock=1일 때는 절대 활성화되지 않음
  const [isCurateMode, setIsCurateMode] = useState<boolean>(
    urlScope.initialCurate,
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    urlScope.nodeIds
      ? urlScope.nodeIds.filter((id) => allPosts.some((p) => p.id === id))
      : [],
  );
  const [shareView, setShareView] = useState<ViewMode>(urlScope.view);
  const [shareLabel, setShareLabel] = useState<string>(urlScope.label);

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const activePostId = visiblePosts[activeIndex]?.id;

  // Shift + E 단축키로 큐레이션 모드 토글 (lock=1 및 입력창 포커스 시 비활성화)
  useEffect(() => {
    if (urlScope.isLocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setIsCurateMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [urlScope.isLocked]);

  const handleToggleCurate = () => {
    if (urlScope.isLocked) return;
    setIsCurateMode((prev) => {
      const next = !prev;
      if (next) setShareView(viewMode);
      return next;
    });
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleFocusPost = (target: PostNode) => {
    const idx = visiblePosts.findIndex((p) => p.id === target.id);
    if (idx !== -1) {
      setActiveIndex(idx);
    }
  };

  const handleSelectRelated = (target: PostNode) => {
    handleFocusPost(target);
    setModalPost(target);
  };

  return (
    <div id="top" className="min-h-screen bg-white text-[#111827]">
      <Header
        viewMode={viewMode}
        onChangeView={(mode) => {
          setViewMode(mode);
          if (isCurateMode) setShareView(mode);
        }}
        totalCount={visiblePosts.length}
        isLocked={urlScope.isLocked}
        scopeLabel={urlScope.label}
        isCurateMode={isCurateMode}
        onToggleCurate={handleToggleCurate}
      />

      <AnimatePresence mode="wait">
        {viewMode === 'timeline' ? (
          <motion.div
            key="timeline"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <TimelineView
              posts={visiblePosts}
              activeIndex={activeIndex}
              onChangeIndex={setActiveIndex}
              onOpenPost={setModalPost}
              isModalOpen={Boolean(modalPost)}
              isCurateMode={isCurateMode && !urlScope.isLocked}
              selectedIds={selectedIdSet}
              onToggleSelect={handleToggleSelect}
            />
          </motion.div>
        ) : (
          <motion.div
            key="mindmap"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.22 }}
          >
            <MindmapView
              posts={visiblePosts}
              activePostId={activePostId}
              onFocusPost={handleFocusPost}
              onOpenPost={setModalPost}
              isCurateMode={isCurateMode && !urlScope.isLocked}
              selectedIds={selectedIdSet}
              onToggleSelect={handleToggleSelect}
              onSetSelectedIds={setSelectedIds}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 잠금 공유 도크 (큐레이션 모드 전용) */}
      <AnimatePresence>
        {isCurateMode && !urlScope.isLocked && (
          <CurateBar
            selectedIds={selectedIds}
            totalCount={allPosts.length}
            shareView={shareView}
            shareLabel={shareLabel}
            onChangeShareView={setShareView}
            onChangeShareLabel={setShareLabel}
            onSelectAll={() => setSelectedIds(allPosts.map((p) => p.id))}
            onClearAll={() => setSelectedIds([])}
            onClose={() => setIsCurateMode(false)}
          />
        )}
      </AnimatePresence>

      <NodeDetailModal
        post={modalPost}
        allPosts={visiblePosts}
        useLayoutTransition={viewMode === 'timeline'}
        onClose={() => setModalPost(null)}
        onSelectRelated={handleSelectRelated}
      />
    </div>
  );
}

export default App;
