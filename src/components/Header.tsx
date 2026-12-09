import { GitBranch, Clock3, Lock, SlidersHorizontal } from 'lucide-react';
import type { ViewMode } from '../types/node';

interface HeaderProps {
  viewMode: ViewMode;
  onChangeView: (mode: ViewMode) => void;
  totalCount: number;
  isLocked: boolean;
  scopeLabel?: string;
  isCurateMode: boolean;
  onToggleCurate: () => void;
}

export function Header({
  viewMode,
  onChangeView,
  totalCount,
  isLocked,
  scopeLabel,
  isCurateMode,
  onToggleCurate,
}: HeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.92)',
        borderColor: 'var(--border-line)',
      }}
    >
      <div className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between gap-3 px-5 sm:px-7">
        <div className="flex min-w-0 items-center gap-3">
          <a
            href="#top"
            className="shrink-0 text-[18px] font-black tracking-tight text-[#111827]"
          >
            LEE<span style={{ color: 'var(--accent-teal)' }}> / HM.</span>
          </a>
          <span className="hidden h-4 w-[1px] bg-[#E2E8F0] md:inline-block" />

          {isLocked && scopeLabel ? (
            <span
              className="inline-flex max-w-[260px] items-center gap-1.5 truncate rounded-full px-3 py-1 text-[11.5px] font-bold"
              style={{
                backgroundColor: 'var(--surface-mint)',
                color: 'var(--accent-deep)',
                border: '1px solid rgba(15, 118, 110, 0.28)',
              }}
            >
              <Lock className="h-3 w-3 shrink-0 text-[#0F766E]" />
              <span className="truncate">{scopeLabel}</span>
            </span>
          ) : (
            <p className="hidden truncate text-[12.5px] font-medium text-[#475569] md:block">
              어려운 생명과학·건강 데이터를 매일 쓰는 B2C 서비스로 풀어냅니다
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <span
            className="font-mono-meta hidden items-center rounded-md px-2.5 py-1 text-[11px] font-medium sm:inline-flex"
            style={{
              backgroundColor: 'var(--surface-neutral)',
              color: 'var(--text-muted)',
              border: '1px solid var(--border-line)',
            }}
          >
            {totalCount} NODES
          </span>

          {/* 잠금 열람(lock=1)에서는 큐레이션 버튼을 완전히 숨김 */}
          {!isLocked && (
            <button
              type="button"
              onClick={onToggleCurate}
              title="포트폴리오 영역 선택 및 잠금 링크 생성 (Shift + E)"
              className="inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[12px] font-bold transition-all cursor-pointer"
              style={
                isCurateMode
                  ? {
                      backgroundColor: 'var(--surface-mint-soft)',
                      color: 'var(--accent-deep)',
                      border: '1px solid var(--accent-teal)',
                    }
                  : {
                      backgroundColor: '#FFFFFF',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-line)',
                    }
              }
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {isCurateMode ? '선택 모드 ON' : '선택 공유'}
              </span>
            </button>
          )}

          <div
            className="inline-flex rounded-[10px] p-1"
            style={{
              backgroundColor: 'var(--surface-neutral)',
              border: '1px solid var(--border-line)',
            }}
            role="tablist"
            aria-label="보기 모드 전환"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'timeline'}
              onClick={() => onChangeView('timeline')}
              className="inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[12px] font-bold transition-colors cursor-pointer"
              style={
                viewMode === 'timeline'
                  ? { backgroundColor: 'var(--accent-deep)', color: '#FFFFFF' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <Clock3 className="h-3.5 w-3.5" />
              <span>Timeline</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'mindmap'}
              onClick={() => onChangeView('mindmap')}
              className="inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[12px] font-bold transition-colors cursor-pointer"
              style={
                viewMode === 'mindmap'
                  ? { backgroundColor: 'var(--accent-deep)', color: '#FFFFFF' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>Mindmap</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
