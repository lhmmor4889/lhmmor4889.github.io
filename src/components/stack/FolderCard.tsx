import { memo, useId } from 'react';
import { COVER_THEME, entryTabTime, padNo, type StackEntry } from '../../lib/projects';
import { CoverCardFace } from './CoverCard';
import { CareerCardFace, ProjectCardFace } from './ProjectCard';
import { folderPath, folderTab, type FolderMetrics } from './folder';

interface FolderCardProps {
  entry: StackEntry;
  metrics: FolderMetrics;
  /** 탭 라벨 칸 너비(em) — 모든 폴더가 같은 값을 받아 탭 크기가 일정하다 */
  labelEm: number;
  /** 맨 앞(포커스) 폴더만 true — 시연 영상 재생 */
  playing: boolean;
}

/**
 * 서류 폴더 형태의 스택 카드.
 * 왼쪽 위로 솟은 탭(번호 · 기간 · 카테고리)과 본체를 한 장의 실루엣(SVG path)으로 칠해
 * 이음새 없이 이어진 종이처럼 보이게 하고, 위가 밝고 아래가 짙은 테두리로 종이 두께를 낸다.
 * 탭은 카드 박스(본체) 바깥 위쪽에 그려지므로 스택 배치·펼침 계산은 본체 기준 그대로다.
 */
export const FolderCard = memo(function FolderCard({ entry, metrics: m, labelEm, playing }: FolderCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const cover = entry.kind === 'cover';
  const theme = cover ? COVER_THEME : entry.theme;

  const tab = folderTab(m, labelEm);
  const path = folderPath(m, tab);

  const no = padNo(entry.no);
  const time = entryTabTime(entry);
  const tag = cover ? 'COVER' : entry.doc.tag;

  const dark = theme.dark;
  const edgeId = `${uid}-edge`;
  const sheenId = `${uid}-sheen`;
  const scoreInset = m.radius * 1.4;

  return (
    <>
      {/* 탭이 뒤 폴더 위로 드리우는 그림자 (실루엣 안쪽은 본체가 덮는다) */}
      <div
        aria-hidden="true"
        className="folder-tab-shadow"
        style={{
          left: m.radius * 0.5,
          width: tab.flatEnd + m.shoulder * 0.35 - m.radius * 0.5,
          top: -m.tabH,
          height: m.tabH + 2,
          borderRadius: `${m.radius}px ${m.tabH * 0.6}px 0 0`,
        }}
      />

      <svg
        aria-hidden="true"
        className="folder-shape absolute left-0"
        style={{ top: -m.tabH, width: m.w, height: m.h + m.tabH }}
        viewBox={`0 ${-m.tabH} ${m.w} ${m.h + m.tabH}`}
      >
        <defs>
          <linearGradient id={edgeId} gradientUnits="userSpaceOnUse" x1="0" y1={-m.tabH} x2="0" y2={m.h}>
            {dark ? (
              <>
                <stop offset="0" stopColor="#fff" stopOpacity="0.26" />
                <stop offset="0.22" stopColor="#fff" stopOpacity="0.11" />
                <stop offset="1" stopColor="#fff" stopOpacity="0.05" />
              </>
            ) : (
              <>
                <stop offset="0" stopColor="#111214" stopOpacity="0.07" />
                <stop offset="1" stopColor="#111214" stopOpacity="0.17" />
              </>
            )}
          </linearGradient>
          <linearGradient id={sheenId} gradientUnits="userSpaceOnUse" x1="0" y1={-m.tabH} x2="0" y2={m.h}>
            <stop offset="0" stopColor="#fff" stopOpacity={dark ? 0.06 : 0.22} />
            <stop offset="0.16" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.8" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity={dark ? 0.08 : 0.035} />
          </linearGradient>
        </defs>

        {/* 호버·클릭 판정은 이 실루엣으로만 (빈 영역은 뒤 카드로 통과) */}
        <path d={path} fill={theme.bg} pointerEvents="visiblePainted" />
        <path d={path} fill={`url(#${sheenId})`} />
        {/* 아카이브 폴더 아래쪽의 접힘 선 두 줄 */}
        {[0.03, 0.019].map((k) => (
          <line
            key={k}
            x1={scoreInset}
            x2={m.w - scoreInset}
            y1={m.h - m.w * k}
            y2={m.h - m.w * k}
            stroke={dark ? '#fff' : '#111214'}
            strokeOpacity={dark ? 0.07 : 0.06}
            strokeWidth="1"
          />
        ))}
        <path d={path} fill="none" stroke={theme.edge ?? `url(#${edgeId})`} strokeWidth="1" />
      </svg>

      {/* 본체 면 — 왼쪽 위는 탭으로 이어지므로 각지게 */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ borderRadius: `0 ${m.radius}px ${m.radius}px ${m.radius}px` }}
      >
        {entry.kind === 'cover' ? (
          <CoverCardFace />
        ) : entry.category === 'project' ? (
          <ProjectCardFace entry={entry} playing={playing} />
        ) : (
          <CareerCardFace entry={entry} />
        )}
      </div>

      {/* 탭 라벨: 번호(보조) · 날짜(주인공) · 카테고리 */}
      <div
        data-tab-label=""
        className="pointer-events-none absolute flex items-center whitespace-nowrap"
        style={{
          left: tab.labelX,
          width: tab.labelW,
          top: -m.tabH,
          height: m.tabH,
          fontSize: m.font,
          lineHeight: 1,
          paddingTop: m.tabH * 0.05,
        }}
      >
        <span
          className="font-mono-meta shrink-0"
          style={{ color: theme.muted, fontSize: '0.78em', fontWeight: 500, letterSpacing: '0.04em' }}
        >
          NO. {no}
        </span>
        {/* 날짜가 탭의 주인공 — 본문 글꼴 굵게 · 주 글자색 · 고정폭 숫자.
            번호 바로 옆에 붙여 두어 모든 폴더에서 같은 자리에 오고, 스택을 훑으면 날짜가 한 줄로 읽힌다. */}
        {/* 표지는 시안대로 `NO. 00 / 2026` 을 한 줄의 고정폭 메타로 */}
        <span
          data-tab-date=""
          className={cover ? 'font-mono-meta min-w-0 truncate' : 'min-w-0 truncate'}
          style={
            cover
              ? { marginLeft: '0.5em', color: theme.fg, fontSize: '0.86em', fontWeight: 500, letterSpacing: '0.06em', opacity: 0.82 }
              : {
                  marginLeft: '0.6em',
                  color: theme.fg,
                  fontSize: '1.1em',
                  fontWeight: 650,
                  letterSpacing: '0.01em',
                  fontVariantNumeric: 'tabular-nums',
                }
          }
        >
          {cover ? `/ ${time}` : time}
        </span>
        {/* 칩은 무채색으로 두고 색은 점 하나에만 — 날짜보다 한 단계 조용하게. 표지는 바탕 없이 라임 점 · 라임 글자 */}
        <span
          className={cover ? 'font-mono-meta inline-flex shrink-0 items-center rounded-full' : 'inline-flex shrink-0 items-center rounded-full'}
          style={{
            marginLeft: 'auto',
            background: cover ? 'transparent' : theme.chip,
            color: cover ? theme.accent : theme.fg,
            padding: '0.3em 0.66em',
            gap: '0.42em',
            fontSize: cover ? '0.8em' : '0.88em',
            fontWeight: cover ? 600 : 550,
            letterSpacing: cover ? '0.08em' : '-0.005em',
          }}
        >
          <span className="rounded-full" style={{ width: '0.5em', height: '0.5em', background: theme.accent }} />
          {tag}
        </span>
      </div>
    </>
  );
});
