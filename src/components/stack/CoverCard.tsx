import { memo } from 'react';
import { PROFILE } from '../../content/profile';
import { GENRE_META } from '../../lib/markdown';

const BG = '#18191C';
const FG = '#F3F1EC';
const MUTED = 'rgba(243, 241, 236, 0.56)';
const LINE = 'rgba(243, 241, 236, 0.16)';

/**
 * 00 · COVER 표지 카드 앞면 — 짙은 차콜 에디토리얼 톤.
 * 스택에서는 윗부분만 보이므로 `00 · COVER` 와 워드마크를 위쪽 띠 안에 둔다.
 */
export const CoverCardFace = memo(function CoverCardFace() {
  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{ background: BG, color: FG, padding: '3.6cqw 4.2cqw 3.8cqw' }}
    >
      <div
        className="font-mono-meta flex items-center justify-between whitespace-nowrap"
        style={{ fontSize: '1.5cqw', color: MUTED, lineHeight: 1.4, letterSpacing: '0.06em' }}
      >
        <span className="flex items-center" style={{ gap: '1.1cqw' }}>
          <span style={{ color: FG }}>00 · COVER</span>
          <span className="rounded-full" style={{ width: '0.7cqw', height: '0.7cqw', background: '#7B93FF' }} />
          <span>ABOUT &amp; CONTACT</span>
        </span>
        <span>PORTFOLIO · 2026</span>
      </div>

      <p
        className="whitespace-nowrap font-extrabold"
        style={{ marginTop: '1.6cqw', fontSize: '10.4cqw', lineHeight: 0.92, letterSpacing: '-0.055em' }}
      >
        LEE <span style={{ color: MUTED, fontWeight: 300 }}>/</span> HM.
      </p>

      <div style={{ marginTop: '2.6cqw', borderTop: `1px solid ${LINE}` }} />

      <div className="flex min-h-0 flex-1" style={{ gap: '4cqw', paddingTop: '2.8cqw' }}>
        <p
          className="min-w-0 flex-1 font-semibold"
          style={{ fontSize: '3.1cqw', lineHeight: 1.38, letterSpacing: '-0.035em' }}
        >
          {PROFILE.slogan}
        </p>
        <ul
          className="font-mono-meta shrink-0"
          style={{ width: '27%', fontSize: '1.4cqw', lineHeight: 1.5, color: MUTED }}
          aria-label="핵심 직무 역량"
        >
          {PROFILE.competencies.map((c) => (
            <li
              key={c.title}
              className="flex items-center"
              style={{ gap: '1cqw', padding: '0.9cqw 0', borderBottom: `1px solid ${LINE}` }}
            >
              <span style={{ color: GENRE_META[c.genre].color }}>{GENRE_META[c.genre].index}</span>
              <span style={{ color: FG }}>{c.title}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex items-end justify-between" style={{ gap: '2cqw' }}>
        <span
          className="inline-flex items-center rounded-full font-semibold whitespace-nowrap"
          style={{
            background: FG,
            color: BG,
            fontSize: '1.65cqw',
            padding: '1.05cqw 2.2cqw',
            gap: '1cqw',
            letterSpacing: '0.02em',
          }}
        >
          ABOUT &amp; CONTACT <span aria-hidden="true">→</span>
        </span>
        <span className="font-mono-meta whitespace-nowrap" style={{ fontSize: '1.35cqw', color: MUTED }}>
          {PROFILE.name} · Life Science × Health Data
        </span>
      </div>
    </div>
  );
});
