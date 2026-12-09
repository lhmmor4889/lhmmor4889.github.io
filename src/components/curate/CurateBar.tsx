import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  ExternalLink,
  Lock,
  RotateCcw,
  X,
} from 'lucide-react';
import { buildLockedShareUrl } from '../../lib/urlScope';
import type { ViewMode } from '../../types/node';

interface CurateBarProps {
  selectedIds: string[];
  totalCount: number;
  shareView: ViewMode;
  shareLabel: string;
  onChangeShareView: (view: ViewMode) => void;
  onChangeShareLabel: (label: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function CurateBar({
  selectedIds,
  totalCount,
  shareView,
  shareLabel,
  onChangeShareView,
  onChangeShareLabel,
  onSelectAll,
  onClearAll,
  onClose,
}: CurateBarProps) {
  const [copied, setCopied] = useState(false);

  const hasSelection = selectedIds.length > 0;
  const lockedUrl = hasSelection
    ? buildLockedShareUrl({
        view: shareView,
        nodeIds: selectedIds,
        label: shareLabel,
      })
    : '';

  const handleCopy = async () => {
    if (!lockedUrl) return;
    const ok = await copyText(lockedUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handlePreview = () => {
    if (!lockedUrl) return;
    window.open(lockedUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-24px)] max-w-[940px] -translate-x-1/2 rounded-2xl bg-white/95 px-4 py-3 backdrop-blur-md"
      style={{
        border: '1.5px solid var(--accent-teal)',
        boxShadow: '0 20px 48px -10px rgba(17, 24, 39, 0.22)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* 좌측: 선택 카운트 및 전체/초기화 */}
        <div className="flex items-center gap-2">
          <span
            className="font-mono-meta inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold"
            style={{
              backgroundColor: hasSelection
                ? 'var(--surface-mint-soft)'
                : 'var(--surface-neutral)',
              color: hasSelection ? 'var(--accent-deep)' : 'var(--text-muted)',
            }}
          >
            <Lock className="h-3.5 w-3.5" />
            <span>
              {selectedIds.length} / {totalCount} 선택
            </span>
          </span>

          <button
            type="button"
            onClick={onSelectAll}
            className="rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold text-[#475569] hover:bg-[#F8FAFC] hover:text-[#111827] cursor-pointer"
            style={{ border: '1px solid var(--border-line)' }}
          >
            전체
          </button>
          <button
            type="button"
            onClick={onClearAll}
            disabled={!hasSelection}
            title="선택 해제"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            style={{ border: '1px solid var(--border-line)' }}
          >
            <RotateCcw className="h-3 w-3" />
            <span>초기화</span>
          </button>
        </div>

        {/* 중앙: 수신자용 라벨 + 기본 시작 뷰 */}
        <div className="flex flex-1 flex-wrap items-center justify-center gap-2 min-w-[240px]">
          <input
            type="text"
            value={shareLabel}
            onChange={(e) => onChangeShareLabel(e.target.value)}
            placeholder="포트폴리오 라벨 (예: FITIF 핵심)"
            maxLength={32}
            className="h-9 min-w-[170px] flex-1 max-w-[240px] rounded-lg bg-[#F8FAFC] px-3 text-[12px] font-medium text-[#111827] outline-none placeholder:text-[#94A3B8] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/30"
            style={{ border: '1px solid var(--border-line)' }}
          />

          <div
            className="inline-flex items-center rounded-lg p-0.5 text-[11px] font-bold"
            style={{
              backgroundColor: 'var(--surface-neutral)',
              border: '1px solid var(--border-line)',
            }}
            title="링크 열람 시 처음 보여줄 기본 화면"
          >
            <button
              type="button"
              onClick={() => onChangeShareView('timeline')}
              className="rounded-md px-2.5 py-1 transition-colors cursor-pointer"
              style={
                shareView === 'timeline'
                  ? { backgroundColor: '#FFFFFF', color: 'var(--accent-deep)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              시작: Timeline
            </button>
            <button
              type="button"
              onClick={() => onChangeShareView('mindmap')}
              className="rounded-md px-2.5 py-1 transition-colors cursor-pointer"
              style={
                shareView === 'mindmap'
                  ? { backgroundColor: '#FFFFFF', color: 'var(--accent-deep)' }
                  : { color: 'var(--text-muted)' }
              }
            >
              시작: Mindmap
            </button>
          </div>
        </div>

        {/* 우측: 잠금 미리보기 & 링크 복사 */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePreview}
            disabled={!hasSelection}
            className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-[12px] font-bold text-[#115E59] transition-colors hover:bg-[#F0FDFA] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            style={{ border: '1px solid var(--accent-teal)' }}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>미리보기</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!hasSelection}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-extrabold text-white transition-opacity hover:opacity-92 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            style={{ backgroundColor: 'var(--accent-deep)' }}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#5EEAD4]" />
                <span>링크 복사됨</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>잠금 링크 복사</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="선택 모드 종료"
            title="선택 모드 종료 (Shift + E)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 생성된 잠금 URL 실시간 확인 줄 */}
      {hasSelection && (
        <div
          className="font-mono-meta mt-2 truncate rounded-lg px-3 py-1 text-[10.5px] text-[#475569]"
          style={{
            backgroundColor: 'var(--surface-mint)',
            border: '1px solid rgba(15, 118, 110, 0.16)',
          }}
        >
          {lockedUrl}
        </div>
      )}
    </motion.div>
  );
}
