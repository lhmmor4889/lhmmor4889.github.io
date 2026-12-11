import { memo, type ReactNode } from 'react';
import { useMediaReady } from '../../lib/media';
import { assetUrl, padNo, type FolderEntry } from '../../lib/projects';
import { VideoSlot } from '../VideoSlot';

/*
 * 폴더 본체 면 (번호·시기·카테고리는 폴더 탭에 있다).
 * 모든 치수는 카드 너비 기준 cqw 라서 원근으로 카드가 커지고 작아져도 비율이 유지된다.
 * 스택에서는 윗부분만 보이므로 제목을 맨 위 띠 안에 둔다. 배경은 폴더 실루엣이 칠한다.
 *
 * 앞면은 두 가지다.
 * - 미디어 앞면: 실제 파일이 열릴 때만 — 제목 띠 아래 본문 전체를 시연 영상(프로젝트 video)이나
 *   기관·현장 이미지(경력 · 교육 image)로 채운다. 호버(펼침) 때만 핵심 지표 한 줄과 View → 배지가 떠오른다.
 * - 에디토리얼 앞면: 그 밖의 모든 폴더 (지금은 경력 · 교육 4장). 제목 · 큰 지표 · 한 줄 설명 + 오른쪽 FIG. 업무 흐름 도식(md 의 flow).
 *   자잘한 목록은 앞면에 두지 않는다. 가짜 대시보드 목업은 그리지 않는다 — 도식은 md 에 적힌 실제 업무 단계만 잇는다.
 */

const TITLE_STYLE = { fontSize: '3.5cqw', lineHeight: 1.26, letterSpacing: '-0.03em', fontWeight: 650 } as const;
/** 제목 위 여백 — 스택 더미에서 앞 카드의 탭 위로 제목 첫 줄이 보이는 띠(StackCarousel PILE_GAP)와 함께 맞춘 값 */
const TITLE_PAD_TOP = '2.2cqw';

/** 미디어 앞면: 제목 띠 + 본문 전체를 채우는 미디어 + 호버 캡션 */
function MediaFace({ entry, children }: { entry: FolderEntry; children: ReactNode }) {
  const { doc, theme } = entry;
  return (
    <div className="absolute inset-0 flex flex-col" style={{ color: theme.fg }}>
      <div className="shrink-0" style={{ padding: `${TITLE_PAD_TOP} 4.2cqw 2.3cqw` }}>
        <h3 className="line-clamp-2" style={TITLE_STYLE}>
          {doc.title}
        </h3>
      </div>
      {/* 좌우·아래는 본체 모서리까지 붙인다 — 둥근 모서리는 FolderCard 의 overflow:hidden 이 자른다 */}
      <div className="face-media">
        {children}
        <div className="face-caption" aria-hidden="true">
          <p className="face-caption-metric">{doc.metric ?? '지표 정리 중'}</p>
          <span className="face-caption-view">
            View <span aria-hidden="true">→</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/** 고정폭 소제목 (KEY METRIC · FIG.) */
function Label({ children, color }: { children: string; color: string }) {
  return (
    <span className="font-mono-meta block" style={{ fontSize: '1.15cqw', color, letterSpacing: '0.12em', fontWeight: 500 }}>
      {children}
    </span>
  );
}

/**
 * 에디토리얼 앞면 — 1초 만에 강점이 읽히는 포스터.
 * 위: 제목(최대 두 줄) · 가는 선. 왼쪽: 큰 디스플레이 지표(metric) + 한 줄 설명(highlights 첫 줄).
 * 오른쪽: 표지 FIG. 00 과 결을 맞춘 그리드 프레임 속 3단계 업무 흐름 도식(flow).
 * 색은 폴더 팔레트(theme)의 글자·보조 글자·선·포인트만 쓴다.
 */
function EditorialFace({ entry }: { entry: FolderEntry }) {
  const { doc, theme } = entry;
  const lead = doc.highlights[0] ?? doc.summary;
  return (
    <div className="absolute inset-0 flex flex-col" style={{ color: theme.fg, padding: `${TITLE_PAD_TOP} 4.2cqw 3.4cqw` }}>
      <h3 className="line-clamp-2" style={TITLE_STYLE}>
        {doc.title}
      </h3>
      <div style={{ marginTop: '2cqw', borderTop: `1px solid ${theme.line}` }} />
      <div className="flex min-h-0 flex-1 items-center" style={{ gap: '3.6cqw', paddingTop: '2.4cqw' }}>
        {/* 왼쪽 블록은 도식 상자와 같은 높이에서 세로 가운데 — View 칩도 설명 바로 아래에 둬 빈 띠가 생기지 않게 */}
        <div className="flex min-w-0 flex-1 flex-col">
          <Label color={theme.muted}>KEY METRIC</Label>
          <p
            className="line-clamp-3"
            style={{
              marginTop: '1.1cqw',
              fontSize: '4.2cqw',
              lineHeight: 1.18,
              letterSpacing: '-0.04em',
              fontWeight: 800,
              color: doc.metric ? theme.accent : theme.muted,
            }}
          >
            {doc.metric ?? '지표 정리 중'}
          </p>
          {lead && (
            <p className="line-clamp-2" style={{ marginTop: '1.7cqw', fontSize: '1.75cqw', lineHeight: 1.5, fontWeight: 550, color: theme.muted }}>
              {lead}
            </p>
          )}
          <span
            className="inline-flex w-fit items-center whitespace-nowrap rounded-full font-semibold"
            style={{
              marginTop: '2.8cqw',
              fontSize: '1.45cqw',
              padding: '0.85cqw 1.9cqw',
              gap: '0.8cqw',
              color: theme.fg,
              border: `1px solid ${theme.dark ? 'rgba(255,255,255,0.32)' : 'rgba(20,24,21,0.24)'}`,
            }}
          >
            View <span aria-hidden="true">→</span>
          </span>
        </div>
        <FlowFigure entry={entry} />
      </div>
    </div>
  );
}

/* ── FIG. 0N 업무 흐름 도식 ─────────────────────────────────── */

/** 도식 좌표계 — 그리드 한 칸 30, 세 단계는 위에서 아래로 */
const FLOW_W = 300;
const FLOW_H = 180;
const FLOW_GRID = 30;
const FLOW_X = 22;
const FLOW_Y = [30, 90, 150] as const;
/** 칩이 시작하는 x (좌표계 기준) */
const CHIP_X = 46;

/**
 * 오른쪽 도식 상자: 은은한 그리드 위에 세 노드가 위에서 아래로 이어지고, 노드마다 키워드 칩이 붙는다.
 * 마지막(결과) 노드·번호만 포인트색. 선·노드는 SVG(좌표계 300×180, 너비에 맞춰 같은 비율로 커짐),
 * 칩 글자는 선명하게 HTML 로 같은 비율 좌표에 얹는다.
 */
function FlowFigure({ entry }: { entry: FolderEntry }) {
  const { doc, theme, no } = entry;
  const steps = (doc.flow.length > 0 ? doc.flow : doc.tags).slice(0, 3);
  if (steps.length === 0) return null;
  const last = steps.length - 1;
  const ys = FLOW_Y.slice(0, steps.length);
  return (
    <div
      className="flex shrink-0 flex-col"
      style={{ width: '40cqw', padding: '1.8cqw', borderRadius: '1.6cqw', border: `1px solid ${theme.line}`, background: theme.panel }}
    >
      <p className="font-mono-meta flex items-center justify-between whitespace-nowrap" style={{ fontSize: '1.02cqw', letterSpacing: '0.08em' }}>
        <span style={{ color: theme.accent, fontWeight: 600 }}>FIG. {padNo(no)}</span>
        <span style={{ color: theme.muted }}>WORKFLOW</span>
      </p>
      <div className="relative w-full" style={{ marginTop: '1.4cqw', aspectRatio: `${FLOW_W} / ${FLOW_H}` }}>
        <svg aria-hidden="true" viewBox={`0 0 ${FLOW_W} ${FLOW_H}`} className="absolute inset-0 block h-full w-full" style={{ overflow: 'visible' }}>
          {/* 은은한 그리드 */}
          <g stroke={theme.line} strokeWidth="1" shapeRendering="crispEdges" opacity="0.75">
            {Array.from({ length: FLOW_W / FLOW_GRID + 1 }, (_, k) => (
              <line key={`v${k}`} x1={k * FLOW_GRID + 0.5} x2={k * FLOW_GRID + 0.5} y1="0" y2={FLOW_H} />
            ))}
            {Array.from({ length: FLOW_H / FLOW_GRID + 1 }, (_, k) => (
              <line key={`h${k}`} x1="0" x2={FLOW_W} y1={k * FLOW_GRID + 0.5} y2={k * FLOW_GRID + 0.5} />
            ))}
          </g>
          {/* 노드를 잇는 세로 흐름선 + 진행 방향 화살촉 */}
          <g stroke={theme.muted} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {ys.slice(1).map((y, k) => {
              const from = ys[k] + 10;
              const to = y - 11;
              return (
                <g key={y}>
                  <line x1={FLOW_X} y1={from} x2={FLOW_X} y2={to} />
                  <path d={`M${FLOW_X - 4} ${to - 5} L${FLOW_X} ${to} L${FLOW_X + 4} ${to - 5}`} />
                </g>
              );
            })}
            {/* 노드 → 칩 연결 눈금 */}
            {ys.map((y) => (
              <line key={`t${y}`} x1={FLOW_X + 10} y1={y} x2={CHIP_X - 4} y2={y} strokeDasharray="2 3" opacity="0.7" />
            ))}
          </g>
          {ys.map((y, k) =>
            k === last ? (
              <g key={`n${y}`}>
                <circle cx={FLOW_X} cy={y} r="11" fill={theme.accent} opacity="0.16" />
                <circle cx={FLOW_X} cy={y} r="6.5" fill={theme.accent} />
              </g>
            ) : (
              <g key={`n${y}`}>
                <circle cx={FLOW_X} cy={y} r="6.5" fill={theme.bg} stroke={theme.muted} strokeWidth="1.4" />
                <circle cx={FLOW_X} cy={y} r="2.2" fill={theme.muted} />
              </g>
            ),
          )}
        </svg>
        <ol className="absolute inset-0">
          {steps.map((step, k) => (
            <li
              key={step}
              className="absolute flex max-w-full items-center whitespace-nowrap rounded-full"
              style={{
                left: `${(CHIP_X / FLOW_W) * 100}%`,
                right: 0,
                top: `${(ys[k] / FLOW_H) * 100}%`,
                transform: 'translateY(-50%)',
                width: 'fit-content',
                gap: '0.8cqw',
                padding: '0.7cqw 1.3cqw',
                fontSize: '1.36cqw',
                fontWeight: 600,
                lineHeight: 1.2,
                background: theme.bg,
                border: `1px solid ${k === last ? theme.accent : theme.line}`,
              }}
            >
              <span className="font-mono-meta shrink-0" style={{ fontSize: '0.86em', color: k === last ? theme.accent : theme.muted }}>
                {padNo(k + 1)}
              </span>
              <span className="min-w-0 truncate">{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** 01 프로젝트 폴더: 시연 영상이 실제로 열리면 영상 앞면, 아니면 에디토리얼 앞면 */
export const ProjectCardFace = memo(function ProjectCardFace({ entry, playing }: { entry: FolderEntry; playing: boolean }) {
  const { doc } = entry;
  const [videoReady, failVideo] = useMediaReady(doc.video, 'video');
  if (!videoReady || !doc.video) return <EditorialFace entry={entry} />;
  return (
    <MediaFace entry={entry}>
      <VideoSlot fill src={doc.video} poster={doc.poster} playing={playing} label={doc.name} onFail={failVideo} />
    </MediaFace>
  );
});

/** 02 경력 · 교육 폴더: 기관·현장 이미지가 실제로 열리면 이미지 앞면, 아니면 에디토리얼 앞면 */
export const CareerCardFace = memo(function CareerCardFace({ entry }: { entry: FolderEntry }) {
  const { doc } = entry;
  const [imageReady, failImage] = useMediaReady(doc.image, 'image');
  if (!imageReady || !doc.image) return <EditorialFace entry={entry} />;
  return (
    <MediaFace entry={entry}>
      <img
        className="absolute inset-0 h-full w-full object-cover"
        src={assetUrl(doc.image)}
        alt=""
        draggable={false}
        decoding="async"
        onError={failImage}
      />
    </MediaFace>
  );
});
