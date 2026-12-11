import { memo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PROFILE } from '../../content/profile';
import { COVER_THEME } from '../../lib/projects';

const { fg: FG, bg: BG, muted: MUTED, line: LINE, accent: LIME, edge: EDGE } = COVER_THEME;
const COPY = PROFILE.cover;

/**
 * 00 · COVER 표지 폴더의 본체 면 — 피그마 표지 시안(딥 포레스트 차콜 #121814 & 애시드 라임 #C8F169).
 * 번호·연도·COVER 는 폴더 탭(FolderCard)에, 큰 로고는 페이지 좌상단 헤더에 있으므로 여기엔 두지 않는다.
 *   헤더 줄: LEE / HM. — SELECTED WORK
 *   왼쪽: 라임 아이브로우 · 두 줄 헤드라인(흰색 / 라임) · 서브 카피
 *   오른쪽: FIG. 00 도식 — 흩어진 회색 노드 5개가 한 점에서 라임 신호 곡선으로 합쳐져 체크 박스로 (01 관찰 · 02 해석 · 03 활용)
 *   푸터: ABOUT & CONTACT 알약 (카드 전체가 버튼이라 모양만 — 누르면 ABOUT & CONTACT 서랍) · 이름 · 분야
 * 크기는 모두 cqw (카드 너비 기준) — 스택 어느 깊이에서도 비율이 같다.
 */
export const CoverCardFace = memo(function CoverCardFace() {
  return (
    <div className="absolute inset-0 flex flex-col" style={{ color: FG, padding: '0 4.4cqw 3.3cqw' }}>
      {/* 헤더 줄 — 오른쪽에 은은한 고정폭 메타 */}
      <div
        className="font-mono-meta flex shrink-0 items-center justify-end whitespace-nowrap"
        style={{ height: '4.4cqw', gap: '2.4cqw', fontSize: '1.02cqw', letterSpacing: '0.1em', color: MUTED, borderBottom: `1px solid ${LINE}` }}
      >
        <span>{PROFILE.brand}</span>
        <span aria-hidden="true">—</span>
        <span>SELECTED WORK</span>
      </div>

      <div className="flex min-h-0 flex-1 items-center" style={{ gap: '4cqw' }}>
        {/* 왼쪽 메인 카피 */}
        <div className="min-w-0 flex-1">
          <p
            className="font-mono-meta flex items-center whitespace-nowrap"
            style={{ gap: '1.1cqw', fontSize: '1.08cqw', letterSpacing: '0.12em', color: LIME, fontWeight: 500 }}
          >
            <span aria-hidden="true" style={{ width: '2.2cqw', height: '0.16cqw', minHeight: 1, background: LIME }} />
            {COPY.eyebrow}
          </p>
          <p
            className="whitespace-nowrap"
            style={{ marginTop: '2.1cqw', fontSize: '6.3cqw', fontWeight: 800, lineHeight: 1.13, letterSpacing: '-0.045em' }}
          >
            {COPY.headline[0]}
            <br />
            <span style={{ color: LIME }}>{COPY.headline[1]}</span>
          </p>
          <p style={{ marginTop: '2.3cqw', fontSize: '1.72cqw', lineHeight: 1.62, fontWeight: 500, color: 'rgba(244, 245, 240, 0.74)' }}>
            {COPY.sub.map((line, k) => (
              <span key={line} className="block">
                {line}
                {k < COPY.sub.length - 1 && <span className="sr-only"> </span>}
              </span>
            ))}
          </p>
        </div>

        <CoverFigure />
      </div>

      {/* 푸터 — CTA 알약 · 이름 · 분야 */}
      <div
        className="flex shrink-0 items-center justify-between whitespace-nowrap"
        style={{ gap: '2cqw', paddingTop: '2.5cqw', borderTop: `1px solid ${LINE}` }}
      >
        <span
          className="inline-flex items-center rounded-full"
          style={{ background: LIME, color: BG, fontSize: '1.3cqw', fontWeight: 700, padding: '1.15cqw 1.9cqw', gap: '1.1cqw', letterSpacing: '0.02em' }}
        >
          ABOUT &amp; CONTACT
          <ArrowUpRight aria-hidden="true" strokeWidth={2.6} style={{ width: '1.45cqw', height: '1.45cqw' }} />
        </span>
        <span className="flex items-baseline" style={{ gap: '1.3cqw' }}>
          <span style={{ fontSize: '1.6cqw', fontWeight: 650, letterSpacing: '-0.01em' }}>{PROFILE.name}</span>
          <span className="font-mono-meta" style={{ fontSize: '0.96cqw', letterSpacing: '0.1em', color: MUTED }}>
            {COPY.field}
          </span>
        </span>
      </div>
    </div>
  );
});

/* ── FIG. 00 도식 ─────────────────────────────────────────────── */

/** 도식 좌표계 (그리드 한 칸 39) — 피그마 시안의 그리드 영역을 그대로 옮긴 값 */
const FIG_W = 293;
const FIG_H = 195;
const GRID = 39;
/** 흩어진 관찰 신호 5개 → 두 갈래 접점 → 합류점 */
const NODES = [
  { x: 33, y: 55, r: 2.6, to: 'a' },
  { x: 62, y: 35, r: 2.6, to: 'a' },
  { x: 37, y: 98, r: 4, to: 'm' },
  { x: 24, y: 138, r: 2.6, to: 'b' },
  { x: 50, y: 164, r: 2.6, to: 'b' },
] as const;
const HUB = { a: { x: 80, y: 73 }, b: { x: 73, y: 124 } };
const MERGE = { x: 109, y: 98 };
const PEAK = { x: 174, y: 60 };
const BOX = { x: 220, y: 75, s: 46 };
/** 합류점에서 매끄럽게 떠올라 잠시 머문 뒤 체크 박스로 들어가는 라임 신호 */
const SIGNAL = `M${MERGE.x} ${MERGE.y} C138 ${MERGE.y} 146 ${PEAK.y} ${PEAK.x} ${PEAK.y} L198 ${PEAK.y} C211 ${PEAK.y} 213 ${MERGE.y} ${BOX.x} ${MERGE.y}`;
const GRAY = 'rgba(244, 245, 240, 0.34)';
const NODE = 'rgba(244, 245, 240, 0.62)';

function CoverFigure() {
  const at = (key: 'a' | 'b' | 'm') => (key === 'm' ? MERGE : HUB[key]);
  return (
    <div
      className="flex shrink-0 flex-col"
      style={{ width: '32cqw', padding: '1.9cqw', borderRadius: '1.6cqw', border: `1px solid ${EDGE}`, background: 'rgba(255, 255, 255, 0.025)' }}
    >
      <p
        className="font-mono-meta flex items-center justify-between whitespace-nowrap"
        style={{ fontSize: '1.02cqw', letterSpacing: '0.08em' }}
      >
        <span style={{ color: LIME, fontWeight: 600 }}>{COPY.figure.label}</span>
        <span style={{ color: 'rgba(244, 245, 240, 0.72)' }}>{COPY.figure.caption}</span>
      </p>

      <svg
        aria-hidden="true"
        viewBox={`0 0 ${FIG_W} ${FIG_H}`}
        className="block w-full"
        style={{ marginTop: '1.6cqw', height: 'auto', overflow: 'visible' }}
      >
        {/* 은은한 그리드 */}
        <g stroke="rgba(244, 245, 240, 0.07)" strokeWidth="1" shapeRendering="crispEdges">
          {Array.from({ length: Math.floor(FIG_W / GRID) + 1 }, (_, k) => (
            <line key={`v${k}`} x1={k * GRID + 0.5} x2={k * GRID + 0.5} y1="0" y2={FIG_H} />
          ))}
          {Array.from({ length: Math.floor(FIG_H / GRID) + 1 }, (_, k) => (
            <line key={`h${k}`} x1="0" x2={FIG_W} y1={k * GRID + 0.5} y2={k * GRID + 0.5} />
          ))}
          <rect x="0.5" y="0.5" width={FIG_W - 1} height={FIG_H - 1} fill="none" />
        </g>

        {/* 흩어진 회색 노드 → 접점 → 합류점 */}
        <g stroke={GRAY} strokeWidth="1" strokeLinecap="round">
          {NODES.map((n) => {
            const t = at(n.to);
            return <line key={`${n.x}-${n.y}`} x1={n.x} y1={n.y} x2={t.x} y2={t.y} />;
          })}
          <line x1={HUB.a.x} y1={HUB.a.y} x2={MERGE.x} y2={MERGE.y} />
          <line x1={HUB.b.x} y1={HUB.b.y} x2={MERGE.x} y2={MERGE.y} />
        </g>
        <g fill={NODE}>
          {NODES.map((n) => (
            <circle key={`${n.x}-${n.y}`} cx={n.x} cy={n.y} r={n.r} />
          ))}
          <circle cx={HUB.a.x} cy={HUB.a.y} r="2.1" />
          <circle cx={HUB.b.x} cy={HUB.b.y} r="2.1" />
        </g>

        {/* 기준선(점선) 위로 라임 신호 곡선 */}
        <line
          className="cover-fig-flow"
          x1={MERGE.x}
          y1={MERGE.y}
          x2={BOX.x}
          y2={MERGE.y}
          stroke="rgba(244, 245, 240, 0.32)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <path
          d={SIGNAL}
          fill="none"
          stroke={LIME}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ filter: 'drop-shadow(0 0 3px rgba(200, 241, 105, 0.45))' }}
        />
        <circle cx={MERGE.x} cy={MERGE.y} r="3.6" fill={LIME} />
        <circle cx={PEAK.x} cy={PEAK.y} r="3.2" fill={LIME} />

        {/* 둥근 사각 체크 박스 */}
        <rect
          x={BOX.x}
          y={BOX.y}
          width={BOX.s}
          height={BOX.s}
          rx="10"
          fill="rgba(200, 241, 105, 0.12)"
          stroke={LIME}
          strokeWidth="1.4"
        />
        <rect x={BOX.x + 8} y={BOX.y + 8} width={BOX.s - 16} height={BOX.s - 16} rx="6" fill={LIME} />
        <path
          d={`M${BOX.x + 15.5} ${BOX.y + 23.5} l5.5 5.5 l10 -11`}
          fill="none"
          stroke={BG}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* 3단계 라벨 — 마지막(활용)만 라임 */}
      <ol className="flex items-center justify-between whitespace-nowrap" style={{ marginTop: '1.5cqw' }}>
        {COPY.steps.map((step, k) => (
          <li key={step.no} className="flex items-baseline" style={{ gap: '0.6cqw' }}>
            <span
              className="font-mono-meta"
              style={{ fontSize: '0.98cqw', color: k === COPY.steps.length - 1 ? LIME : MUTED }}
            >
              {step.no}
            </span>
            <span style={{ fontSize: '1.2cqw', fontWeight: 550 }}>{step.label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
