import { memo } from 'react';
import { GENRE_META } from '../../lib/markdown';
import { formatDate, padNo, type ProjectEntry } from '../../lib/projects';
import type { PostGenre } from '../../types/node';

/* ── 장르별 장식 그래픽 (수치·라벨 없는 순수 장식) ─────────────── */

const W = 200;
const H = 150;

function helixPath(phase: number): string {
  const pts: string[] = [];
  for (let x = 0; x <= W; x += 4) {
    const y = H / 2 + 42 * Math.sin((x / W) * Math.PI * 3 + phase);
    pts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

const HELIX_A = helixPath(0);
const HELIX_B = helixPath(Math.PI);
const HELIX_RUNGS = Array.from({ length: 17 }, (_, k) => {
  const x = 6 + k * 11.8;
  const dy = 42 * Math.sin((x / W) * Math.PI * 3);
  return { x, y1: H / 2 + dy, y2: H / 2 - dy };
});

function sigmoidPath(center: number): string {
  const pts: string[] = [];
  for (let x = 0; x <= W; x += 4) {
    const y = 128 - 96 / (1 + Math.exp(-(x - center) / 10));
    pts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

const AMP_CURVES = [78, 104, 132].map(sigmoidPath);

const CONTROL_POINTS = [72, 64, 80, 58, 70, 86, 62, 74, 54, 68, 78, 66, 60, 76];

function GenreGraphic({ genre, accent, muted }: { genre: PostGenre; accent: string; muted: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      {[30, 60, 90, 120].map((y) => (
        <line key={y} x1="0" x2={W} y1={y} y2={y} stroke={muted} strokeOpacity="0.22" strokeWidth="0.8" />
      ))}

      {genre === 'health' && (
        <>
          <path
            d="M0 34 C 28 30, 46 46, 70 48 S 112 70, 134 68 S 174 96, 200 104 L200 150 L0 150 Z"
            fill={accent}
            fillOpacity="0.14"
          />
          <path
            d="M0 34 C 28 30, 46 46, 70 48 S 112 70, 134 68 S 174 96, 200 104"
            fill="none"
            stroke={accent}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <line x1="0" x2={W} y1="82" y2="82" stroke={accent} strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.7" />
          {[
            [70, 48],
            [134, 68],
            [200, 104],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="4" fill={accent} />
          ))}
        </>
      )}

      {genre === 'bioinfo' && (
        <>
          {HELIX_RUNGS.map((r, k) => (
            <line
              key={k}
              x1={r.x}
              x2={r.x}
              y1={r.y1}
              y2={r.y2}
              stroke={accent}
              strokeOpacity={k % 2 ? 0.35 : 0.6}
              strokeWidth="1.6"
            />
          ))}
          <path d={HELIX_A} fill="none" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          <path d={HELIX_B} fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}

      {genre === 'diagnosis' && (
        <>
          <line x1="0" x2={W} y1="84" y2="84" stroke={accent} strokeWidth="1" strokeDasharray="5 4" strokeOpacity="0.8" />
          {AMP_CURVES.map((d, k) => (
            <path
              key={k}
              d={d}
              fill="none"
              stroke={accent}
              strokeOpacity={1 - k * 0.25}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ))}
        </>
      )}

      {genre === 'quality' && (
        <>
          <line x1="0" x2={W} y1="36" y2="36" stroke={accent} strokeWidth="1" strokeDasharray="5 4" strokeOpacity="0.7" />
          <line x1="0" x2={W} y1="68" y2="68" stroke={accent} strokeWidth="1.2" strokeOpacity="0.5" />
          <line x1="0" x2={W} y1="100" y2="100" stroke={accent} strokeWidth="1" strokeDasharray="5 4" strokeOpacity="0.7" />
          <polyline
            points={CONTROL_POINTS.map((y, k) => `${8 + k * 14.2},${y}`).join(' ')}
            fill="none"
            stroke={accent}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {CONTROL_POINTS.map((y, k) => (
            <rect key={k} x={8 + k * 14.2 - 3.2} y={y - 3.2} width="6.4" height="6.4" fill={accent} />
          ))}
        </>
      )}
    </svg>
  );
}

/* ── 카드 앞면 ─────────────────────────────────────────────── */

/**
 * 스택 카드의 앞면. 모든 치수는 카드 너비 기준 cqw 단위라서
 * 원근으로 카드가 커지고 작아져도 레이아웃 비율이 그대로 유지된다.
 * 스택에서는 윗부분(번호·장르·제목)만 보이므로 핵심 정보를 위쪽 30% 안에 둔다.
 */
export const ProjectCardFace = memo(function ProjectCardFace({ entry }: { entry: ProjectEntry }) {
  const { post, no, theme, accent } = entry;
  const genre = GENRE_META[post.genre];

  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{ background: theme.bg, color: theme.fg, padding: '3.6cqw 4.2cqw 3.8cqw' }}
    >
      <div
        className="font-mono-meta flex items-center justify-between whitespace-nowrap"
        style={{ fontSize: '1.5cqw', color: theme.muted, lineHeight: 1.4 }}
      >
        <span className="flex items-center" style={{ gap: '1.1cqw' }}>
          <span>No.{padNo(no)}</span>
          <span className="rounded-full" style={{ width: '0.7cqw', height: '0.7cqw', background: accent }} />
          <span style={{ color: accent }}>
            {genre.index} {genre.short}
          </span>
        </span>
        <span>{formatDate(post.date, false)}</span>
      </div>

      <h3
        className="line-clamp-2 font-bold"
        style={{ marginTop: '1.5cqw', fontSize: '3.5cqw', lineHeight: 1.24, letterSpacing: '-0.035em' }}
      >
        {post.title}
      </h3>

      <div style={{ marginTop: '2.4cqw', borderTop: `1px solid ${theme.line}` }} />

      <div className="flex min-h-0 flex-1" style={{ gap: '3cqw', paddingTop: '2.4cqw' }}>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-mono-meta" style={{ fontSize: '1.25cqw', color: theme.muted, letterSpacing: '0.08em' }}>
            KEY METRIC
          </span>
          <p
            className="line-clamp-2 font-bold"
            style={{ marginTop: '0.6cqw', fontSize: '3cqw', lineHeight: 1.26, letterSpacing: '-0.03em', color: accent }}
          >
            {post.metric ?? '—'}
          </p>
          <p
            className="line-clamp-4"
            style={{ marginTop: '1.8cqw', fontSize: '1.7cqw', lineHeight: 1.6, color: theme.muted }}
          >
            {post.summary}
          </p>
          <div className="mt-auto flex flex-wrap overflow-hidden" style={{ gap: '0.8cqw', maxHeight: '6.6cqw' }}>
            {post.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="whitespace-nowrap rounded-full"
                style={{
                  fontSize: '1.3cqw',
                  padding: '0.45cqw 1.3cqw',
                  border: `1px solid ${theme.line}`,
                  color: theme.fg,
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div
          className="relative shrink-0 overflow-hidden"
          style={{ width: '36%', background: theme.panel, borderRadius: '1.6cqw', padding: '2cqw' }}
        >
          <GenreGraphic genre={post.genre} accent={accent} muted={theme.muted} />
        </div>
      </div>
    </div>
  );
});
