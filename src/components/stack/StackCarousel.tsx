import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Pause, Play } from 'lucide-react';
import { padNo, type CategoryKey, type StackEntry } from '../../lib/projects';
import { CategoryRail } from '../CategoryRail';
import { FolderCard } from './FolderCard';
import { folderMetrics, TAB_LABEL_EM, type FolderMetrics } from './folder';

/* ── 튜닝 상수 ─────────────────────────────────────────────── */

const PERSPECTIVE = 1200;
/**
 * 슬롯 s = p - i (p: 스크롤 위치, i: 카드 절대 순번 — 폴더는 entryIndex(i) 로 찾는다).
 * s=0 이 지금 보는 카드, 양수는 위에 쌓인 더미 = 앞으로 볼 다음 폴더(가까울수록 최신), 음수는 아래로 빠진 지난 폴더.
 * 표지 바로 뒤에 가장 최근 작업이 보이도록, 다음 폴더로 갈 때 p 가 줄어든다 — 자동 스크롤·아래로 드래그·휠 올림(↑ 키)이면
 * 맨 앞 카드가 아래로 빠지고 더미의 다음 카드가 앞으로 내려온다. 휠·키 방향은 일반 페이지와 같다(휠을 내리면 카드가 위로).
 */
const SLOT_MIN = -3;
const SLOT_MAX = 11;
/** 더미 끝(화면 위 밖) 몇 칸에 걸쳐 서서히 사라짐 */
const FADE_FAR = 1.5;
/** 펼침(호버)을 허용하는 가까운 쪽 한계 — 아래로 거의 다 빠진 카드는 펼치지 않는다 */
const HOVER_MIN = -1.5;

/* 첫 진입 줌 인트로: 긴 기둥(줌아웃) → 줌인 → 표지 카드가 앞에서 펼쳐짐 */
const OVERVIEW_SLOT_MIN = -6;
const OVERVIEW_SLOT_MAX = 15;
/** 줌아웃 상태로 보여 주는 시간 */
const INTRO_HOLD_MS = 650;
/** 줌인 시간 */
const ZOOM_MS = 1900;
/** 줌인하는 동안 표지 카드가 기둥 중간에서 맨 앞까지 다가오는 칸 수 */
const INTRO_TRAVEL = 2;
/** 줌 진행률이 이 값을 넘으면 표지 카드를 펼치기 시작 */
const UNFOLD_AT = 0.85;
/** 줌인 후 표지 카드를 펼쳐 두는 시간 — 이후 접히고 자동 스크롤 시작 */
const COVER_PIN_MS = 7000;

/** 자동 스크롤 속도 (카드/초) — 아주 천천히 */
const AUTO_SPEED = 0.1;
/** 휠·키·드래그로 넘긴 뒤 자동 스크롤이 다시 흐르기까지 기다리는 시간 — 손으로 넘기는 동안 자동 흐름이 끼어들지 않게 */
const AUTO_RESUME_MS = 1800;
/**
 * 휠 한 칸(마우스)마다, 트랙패드는 이만큼(px) 굴릴 때마다 목표를 카드 한 장씩 옮긴다.
 * 실제 위치는 아래 관성 스크롤이 따라가므로 출발·정지가 부드럽고 항상 카드 자리에 멈춘다.
 */
const WHEEL_STEP_PX = 120;
/** 한 번에 이 값(px) 이상 오는 입력은 마우스 휠 한 칸으로 보고 바로 한 장 넘긴다 */
const WHEEL_NOTCH_PX = 50;
/** 이 시간 동안 휠이 없으면 새 제스처로 본다 — 첫 입력은 바로 한 장 넘긴다 */
const WHEEL_IDLE_MS = 220;
/** 자동 흐름 등으로 카드 자리에서 조금 벗어나 있어도 이만큼(카드)은 무시하고 한 장씩 넘긴다 */
const STEP_SNAP = 0.25;

/* 관성 스크롤: 천천히 출발 → 계속 굴리면 점점 빨라짐 → 손을 떼면 미끄러지듯 느려져 카드 자리에 사뿐히 멈춤 */
/** 출발 속도 (카드/초) — 휠을 굴리면 바로 이 속도로 천천히 움직이기 시작 */
const START_SPEED = 0.22;
/** 가속도 (카드/초²) — 계속 굴리면 약 1초에 걸쳐 최고 속도까지 점점 빨라진다 */
const ACCEL = 2;
/** 감속도 (카드/초²) — 남은 거리에 맞춰 이 비율로 느려진다 */
const DECEL = 4;
/** 착지 부드러움 (카드) — 클수록 마지막에 더 천천히 내려앉는다 */
const LAND_SOFT = 0.04;
/** 최고 속도 (카드/초) */
const MAX_SPEED = 2.2;
/** 좌측 레일로 카테고리를 옮길 때의 최고 속도 (카드/초)·가속도 (카드/초²) — 여러 장을 건너가도 너무 오래 걸리지 않게 */
const SEEK_MAX_SPEED = 4.5;
const SEEK_ACCEL = 6;
/** 드래그를 놓을 때 남은 속도로 더 미끄러질 시간 (초) — 이만큼 간 자리에서 가장 가까운 카드로 */
const FLING_TIME = 0.35;
/** 목표가 현재 위치보다 최대 몇 장 앞설 수 있는지 (빠르게 연달아 굴려도 쌓이지 않게) */
const MAX_LEAD = 2;
/** 목표와 위치 차이가 이보다 작으면 멈춘 것으로 보고 커서 아래 카드를 펼친다 (카드 단위) */
const SETTLE_EPS = 0.06;
/** 스크롤 중에는 커서를 실제로 움직여(px, 최근 ms 안) 카드에 올려야 펼친다 — 가만히 둔 커서 밑을 지나가는 카드는 그대로 흘려보냄 */
const HOVER_INTENT_PX = 8;
const HOVER_INTENT_MS = 160;
/** 펼친 카드를 앞으로 당겨 확대하는 정도 (카드 너비 대비 Z 이동) */
const HOVER_ZOOM = 0.09;
/** 펼침·확대·밀어냄 애니메이션 속도 (클수록 빠름) */
const UNFOLD_RATE = 12;
/** 위 더미에서 화면 위로 잘린 카드를 펼칠 때 스택을 내려 줄 수 있는 한도 (무대 높이 비율) */
const MAX_DROP_RATIO = 0.2;
/** 다가오던 카드가 더미 간격으로 바뀌는 구간의 부드러움 (슬롯) */
const KNEE_SOFT = 0.16;
/** 휠 직후 호버를 막는 시간 — 움직이는 카드가 커서 아래를 지나갈 때 펼쳐지지 않게 */
const WHEEL_HOVER_BLOCK_MS = 220;
const DRAG_THRESHOLD = 6;
/**
 * 위 더미 한 칸 간격 (카드 너비 비율). 앞 카드의 탭 아래로 뒤 카드의 제목 첫 줄이 다 보이는 최소값 —
 * 줄이면 탭이 제목 아랫부분을 가린다 (예전 0.075 에서 제목이 62~83% 만 보였다).
 */
const PILE_GAP = 0.092;
const PILE_GAP_MOBILE = 0.12;
/** 펼친 카드와 그 아래로 밀려난 카드 사이 여백 */
const REVEAL_GAP = 22;
/**
 * 폴더를 펼치면 위아래가 벌어진다.
 * 아래쪽 폴더들은 펼친 카드가 다 보이도록(최소 카드 높이의 이 비율만큼은) 아래로 밀려난다.
 */
const SPREAD_DOWN_MIN = 0.12;
/**
 * 위쪽 폴더들: 바로 위 폴더는 아랫변까지 다 드러나고 펼친 폴더 윗변과의 사이에 흰 배경이
 * (탭 높이의 이 배수만큼) 보이도록 위로 비켜난다.
 */
const SPREAD_GAP = 1.1;
/**
 * 그 위 폴더들은 처음엔 살짝만 겹치다가 위로 갈수록 원래 더미 간격으로 촘촘해진다 —
 * d번째 위 폴더가 드러나는 높이 = 더미 간격 + (카드 높이 − 더미 간격) × SPREAD_FAN^(d−1)
 */
const SPREAD_FAN = 0.45;
/** 위로 비켜나는 계산을 하는 폴더 수 (그 위는 같은 만큼 함께 이동) */
const SPREAD_DEPTH = 8;
/** 펼친 카드가 화면 아래에서 확보할 여백 */
const BOTTOM_MARGIN = 28;
/** 스택 전체 들어올림 · 앞 카드 밀어냄의 상한 (무대 높이 비율) */
const MAX_LIFT_RATIO = 0.45;
const MAX_PUSH_RATIO = 1.1;
const HOVER_RELEASE_MS = 70;
const LIFT_RELEASE_MS = 320;
/** View 커서 화살표 (끝점이 (2,2)) — 실제 마우스 포인터 모양 */
const ARROW_PATH = 'M2 2 L2 22.6 L7.1 17.7 L10.5 25.6 L14.2 24.1 L10.8 16.3 L17.8 16.3 Z';

/* ── 기하 ──────────────────────────────────────────────────── */

/** 카메라 상태마다 달라지는 슬롯 배치 값 — 줌아웃 ↔ 기본 배치를 매 프레임 보간한다 */
interface Layout {
  /** s=0 슬롯 카드 윗변의 화면 y */
  frontTop: number;
  /** 아래에서 다가오는 카드(s<0)의 한 칸 간격 (px) */
  gapIn: number;
  /** 위 더미에 쌓인 카드(s>1)의 한 칸 간격 (px) — 위로 갈수록 벌어지지 않고 이 값을 유지 */
  gapPile: number;
  /** 다가오는 간격 → 더미 간격으로 바뀌는 지점(슬롯)과 그 구간의 부드러움 */
  knee: number;
  soft: number;
  /** 슬롯당 Z 깊이 (px): 위로 쌓인 카드(멀어짐) · 아래에서 오는 카드(가까워짐) */
  depth: number;
  depthIn: number;
  /** 카드 크기 배율 */
  cardScale: number;
  /** 이 슬롯에서 완전히 사라짐 (먼 쪽) */
  farEnd: number;
  /** 먼 쪽에서 사라지는 데 걸리는 칸 수 */
  farFade: number;
  /** 이 슬롯 아래로는 숨김 (가까운 쪽, 1칸에 걸쳐 페이드) */
  nearEnd: number;
}

const LAYOUT_KEYS = [
  'frontTop',
  'gapIn',
  'gapPile',
  'knee',
  'soft',
  'depth',
  'depthIn',
  'cardScale',
  'farEnd',
  'farFade',
  'nearEnd',
] as const;

function mixLayout(a: Layout, b: Layout, t: number): Layout {
  const out = {} as Layout;
  for (const k of LAYOUT_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

interface Geometry {
  width: number;
  height: number;
  cardW: number;
  cardH: number;
  /** perspective-origin 의 y (px) */
  originY: number;
  /** 기본 스택 기울기 (rotateX, deg) */
  tilt: number;
  /** 드래그 시 카드 1장에 해당하는 화면 px */
  dragPx: number;
  /** 펼친 카드를 앞으로 당기는 Z 거리 (px) — 확대 효과 */
  hoverZ: number;
  /** 서류 폴더 치수 (탭 높이 등) */
  folder: FolderMetrics;
  normal: Layout;
  overview: Layout;
  /** 상세 패널이 열렸을 때 스택을 옮길 x (px) · 줄일 배율 — 패널 왼쪽 빈자리 가운데에 카드가 잘리지 않게 */
  recedeX: number;
  recedeScale: number;
}

/* ── 상세 패널이 열렸을 때 물러난 스택 ──────────────────────── */

/** 상세 패널 너비 — DetailPanel 의 `sm:w-[clamp(680px,58vw,1560px)]` 와 같은 식 (한쪽을 바꾸면 함께 바꾼다) */
function panelWidth(width: number) {
  return clamp(width * 0.58, 680, 1560);
}
/**
 * 물러난 스택에서 가장 넓게 보이는 폭 ÷ 카드 너비 — 펼친 폴더 아래로 지나간 카드(카메라에 가까워 원근으로 커지고
 * 기울어 아랫변이 더 넓다) 기준. 1920×1080 에서 이 카드가 카드 너비의 약 1.24배로 보인다.
 */
const RECEDE_SPAN = 1.26;
/** 물러난 스택 좌우 여백 (px) — 화면 왼쪽 끝 · 패널 경계와 카드 사이 */
const RECEDE_MARGIN = 32;
/** 너무 작아지지 않게 하는 하한 — 좁은 화면(패널이 화면 대부분)에서는 어차피 거의 가려진다 */
const RECEDE_MIN_SCALE = 0.45;

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function softplus(x: number) {
  return x > 30 ? x : Math.log1p(Math.exp(x));
}

/**
 * 슬롯 0 에서 s 까지 카드 윗변이 올라간 높이 (px).
 * 아래에서 다가오는 카드(s<0)는 한 칸에 gapIn 씩 크게 움직이고, 맨 앞(s=0)을 지나 위로 올라가면
 * knee 부근에서 급히 느려져 gapPile 간격으로 촘촘히 쌓인다 — 위로 갈수록 간격이 벌어지지 않는 더미.
 * 두 기울기를 softplus 로 이어서 카드가 어느 자리를 지나도 속도가 끊기지 않는다.
 */
function slotRise(L: Layout, s: number) {
  const d = L.gapIn - L.gapPile;
  if (d <= 0) return L.gapPile * s;
  return L.gapPile * s - d * L.soft * (softplus((L.knee - s) / L.soft) - softplus(L.knee / L.soft));
}

/** 슬롯 s(연속값)에 놓인 카드 윗변의 화면 y */
function slotTop(L: Layout, s: number) {
  return L.frontTop - slotRise(L, s);
}

/** 바로 위(s=1) 카드가 gapPrev 만큼 드러나도록 knee 를 찾는다 (s=1 높이는 knee 에 대해 단조 증가 → 이분법) */
function solveKnee(gapIn: number, gapPile: number, gapPrev: number, soft: number) {
  const d = gapIn - gapPile;
  if (d <= 0) return 0;
  const want = clamp((gapPrev - gapPile) / (d * soft), 1e-3, 1 / soft - 1e-3);
  let lo = -4;
  let hi = 4;
  for (let k = 0; k < 40; k += 1) {
    const mid = (lo + hi) / 2;
    if (softplus(mid / soft) - softplus((mid - 1) / soft) < want) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function computeGeometry(width: number, height: number): Geometry {
  const mobile = width < 640;
  // 펼친 카드가 화면 높이의 절반 남짓 — 위 더미 · 직전 카드 · 지금 카드 · 다음 카드가 한 화면에 들어온다
  const cardW = mobile
    ? Math.min(width * 0.88, 460)
    : clamp(Math.min(width * 0.52, height * 0.86), 360, 1280);
  const cardH = cardW * 0.62;
  const folder = folderMetrics(cardW, cardH);

  // 위 더미: 한 장마다 탭(번호·날짜)과 제목 첫 줄이 **온전히** 보일 만큼 — 앞 카드의 탭이 뒤 카드 제목을 가리지 않게
  // (탭 높이 4% + 제목 위 여백 2.2cqw + 제목 한 줄 4.4cqw 가 원근·기울기로 줄어든 값보다 넓게). 위로 쌓여도 이 간격 그대로
  const gapPile = Math.max(folder.tabH + 8, cardW * (mobile ? PILE_GAP_MOBILE : PILE_GAP));
  // 바로 위(직전) 카드: 제목과 핵심 수치까지 보이게
  const gapPrev = cardH * (mobile ? 0.5 : 0.34);
  // 아래에서 다가오는 카드: 기울어 접힌 지금 카드 바로 밑에 다음 폴더의 탭이 붙는 간격 —
  // 평소엔 촘촘히 붙어 있다가 지금 카드를 펼치면 그만큼 아래로 벌어진다
  const gapIn = cardH * 0.82 + folder.tabH;
  const base: Layout = {
    frontTop: 0,
    gapIn,
    gapPile,
    knee: solveKnee(gapIn, gapPile, gapPrev, KNEE_SOFT),
    soft: KNEE_SOFT,
    depth: cardW * (mobile ? 0.2 : 0.13),
    depthIn: cardW * (mobile ? 0.22 : 0.32),
    cardScale: 1,
    farEnd: SLOT_MAX,
    farFade: FADE_FAR,
    nearEnd: SLOT_MIN,
  };
  // 다음 카드가 화면 아래에 탭 이상 보이도록 지금 카드의 높이를 정한다 (너무 내려가지 않게 상한)
  const peek = Math.max(folder.tabH * 1.8, height * 0.065);
  const frontTop = clamp(
    height - peek + slotRise(base, -1),
    gapPrev + gapPile,
    height * (mobile ? 0.42 : 0.4),
  );
  // 더미가 화면 위로 빠져나가는 슬롯 — 그 너머 카드는 서서히 지운다
  const pileOut = 1 + Math.max(0, frontTop - gapPrev) / gapPile;
  const normal: Layout = { ...base, frontTop, farEnd: clamp(pileOut + FADE_FAR, 4, SLOT_MAX) };

  // 줌아웃 개요: 작은 카드가 화면 위(가장 먼 슬롯)부터 아래(가장 가까운 슬롯)까지 고른 간격으로 채우는 긴 기둥
  const ovCardW = mobile ? width * 0.46 : Math.min(width * 0.2, height * 0.3);
  const ovTop = height * 0.02;
  const ovBottom = height * 0.86;
  const ovGap = (ovBottom - ovTop) / (OVERVIEW_SLOT_MAX - (OVERVIEW_SLOT_MIN + 1));
  const overview: Layout = {
    ...base,
    frontTop: ovTop + ovGap * OVERVIEW_SLOT_MAX,
    gapIn: ovGap,
    gapPile: ovGap,
    depth: 70,
    depthIn: 70 * 0.85,
    cardScale: Math.min(1, ovCardW / cardW),
    farEnd: OVERVIEW_SLOT_MAX + 0.5,
    farFade: 1.5,
    nearEnd: OVERVIEW_SLOT_MIN,
  };

  return {
    width,
    height,
    cardW,
    cardH,
    originY: height * 0.3,
    tilt: -18,
    dragPx: (gapPrev + gapIn) / 2,
    hoverZ: cardW * HOVER_ZOOM,
    folder,
    normal,
    overview,
    // 패널 왼쪽 빈자리(width − 패널)의 가운데로: 무대 가운데(width/2)에서 패널 너비의 절반만큼 왼쪽
    recedeX: -panelWidth(width) / 2,
    recedeScale: clamp(
      (width - panelWidth(width) - RECEDE_MARGIN * 2) / (cardW * RECEDE_SPAN),
      RECEDE_MIN_SCALE,
      1,
    ),
  };
}

function slotZ(L: Layout, s: number) {
  const z = s >= 0 ? -s * L.depth : -s * L.depthIn;
  // 카메라(perspective) 뒤로 넘어가지 않게
  return Math.min(z, PERSPECTIVE * 0.55);
}

/**
 * 펼친 정도(flat 0~1)만큼 앞으로 당긴 Z — 펼친 카드가 살짝 확대돼 보인다.
 * 아래에서 다가오던(카메라에 가까운) 카드는 펼칠 때 맨 앞 자리(s=0) 깊이로 물려서,
 * 가까운 원근에 확대까지 겹쳐 과하게 커지지 않고 맨 앞 카드를 펼쳤을 때와 같은 크기가 되게 한다.
 */
function cardZ(L: Layout, s: number, flat: number, hoverZ: number) {
  const z = slotZ(L, s);
  const settled = z > 0 ? z * (1 - flat) : z;
  return Math.min(settled + flat * hoverZ, PERSPECTIVE * 0.6);
}

function scaleAt(z: number) {
  return PERSPECTIVE / (PERSPECTIVE - z);
}

/**
 * 슬롯 s 카드(윗변 화면 y = top, 펼친 정도 flat)의 아랫변이 화면에 놓이는 y — render 와 같은 원근 계산.
 * ratio: 윗변을 화면에서 1px 옮길 때 아랫변이 옮겨지는 px (기울어 깊이가 달라 1 이 아니다)
 */
function projectedBottom(g: Geometry, L: Layout, s: number, top: number, flat: number) {
  const z = cardZ(L, s, flat, g.hoverZ);
  const y = g.originY + (top - g.originY) / scaleAt(z);
  const rot = (g.tilt * (1 - flat) * Math.PI) / 180;
  const h = g.cardH * L.cardScale;
  const zb = Math.min(z + h * Math.sin(rot), PERSPECTIVE * 0.9);
  const sb = scaleAt(zb);
  return { bottom: g.originY + (y + h * Math.cos(rot) - g.originY) * sb, ratio: sb / scaleAt(z) };
}

function opacityAt(L: Layout, s: number) {
  if (s > L.farEnd - L.farFade) return clamp((L.farEnd - s) / L.farFade, 0, 1);
  if (s < L.nearEnd + 1) return clamp(s - L.nearEnd, 0, 1);
  return 1;
}

/** 프레임 독립 지수 보간 계수 */
function ease(rate: number, dt: number) {
  return 1 - Math.exp(-rate * dt);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function mod(i: number, n: number) {
  return ((i % n) + n) % n;
}

/**
 * 절대 순번 i 카드의 entries 인덱스. entries 는 표지 → 최신 → … → 가장 오래된 폴더 순이고,
 * 다음 폴더를 i 가 줄어드는 쪽(위 더미)에 두어 표지 뒤로 최신 폴더부터 차례로 쌓이게 한다.
 */
function entryIndex(i: number, n: number) {
  return mod(-i, n);
}

/**
 * entries[idx] 가 놓인 절대 순번(무한 루프라 n 칸마다 반복) 중 위치 from 에서 가장 가까운 자리.
 * 진행 방향(p 감소)을 먼저 보고, 반 바퀴 넘게 돌아야 하면 반대쪽 자리로.
 */
function nearestAbs(from: number, idx: number, n: number) {
  const here = Math.round(from);
  let k = here - mod(here + idx, n);
  if (from - k > n / 2) k += n;
  return k;
}

/* ── 컴포넌트 ──────────────────────────────────────────────── */

interface StackCarouselProps {
  entries: StackEntry[];
  /** 상세 드로어가 열려 있으면 true — 스크롤·호버·자동 스크롤 정지 */
  paused: boolean;
  /** 상세 패널에 열린 항목 id — 바뀌면 그 폴더를 포커스 자리로 옮겨(seek) 펼쳐 둔다. 닫히면 null */
  focusId: string | null;
  onOpen: (entry: StackEntry) => void;
}

interface DragState {
  id: number;
  startY: number;
  startTarget: number;
  active: boolean;
  samples: { t: number; y: number }[];
}

/**
 * intro: 첫 진입 표지 · rail: 좌측 레일로 꺼내 놓은 폴더 (둘 다 커서가 떠나도 접히지 않는다)
 * panel: 상세 패널에 열린 폴더 (패널이 열려 있는 동안 펼쳐 둔다 — 닫히면 pointer 로 바뀐다)
 */
type HoverSource = 'pointer' | 'focus' | 'intro' | 'rail' | 'panel';

interface Sim {
  /** 현재 스크롤 위치 (카드 단위, 연속값) */
  p: number;
  /** 가려는 위치 — 휠·키보드로는 항상 정수(카드 자리) */
  target: number;
  /** 현재 스크롤 속도 (카드/초) */
  velocity: number;
  /** 트랙패드 휠 누적량(px)과 마지막 휠 시각 */
  wheelAcc: number;
  wheelAt: number;
  /** 이 시각까지 자동 스크롤을 멈춤 (손으로 넘기는 중) */
  autoHoldUntil: number;
  /** 좌측 레일로 폴더를 꺼내 놓은 상태 — 휠·드래그·키 입력이나 자동 스크롤 버튼을 누를 때까지 자동 스크롤 정지 */
  parked: boolean;
  /** 좌측 레일·상세 패널로 이동 중인 목적지 (절대 인덱스) — 도착하면 그 폴더를 펼친다 */
  seek: number | null;
  /** 목적지에 도착해 펼칠 때의 출처 (레일 rail · 상세 패널 panel) */
  seekHover: HoverSource;
  /** 커서·포커스가 올라간 카드 (절대 인덱스) */
  hovered: number | null;
  hoverSource: HoverSource;
  /** 실제로 펼쳐진 카드 — hovered 중 안전한 슬롯 범위에 있는 것만 */
  active: number | null;
  hoverNullSince: number;
  hoverBlockUntil: number;
  rehoverPending: boolean;
  /** 줌 인트로 진행률 (0 줌아웃 → 1 기본) — 프레임 수가 아니라 실제 경과 시간 기준 */
  zoom: number;
  zoomEased: number;
  zoomStart: number;
  zoomDone: boolean;
  introEnd: number;
  lift: number;
  liftTarget: number;
  /** 커서 위치(무대 기준 x·y, 화면 기준 cx·cy)와 실제로 움직인 시각·거리(마지막 휠 이후) */
  pointer: { x: number; y: number; cx: number; cy: number; inside: boolean; mouse: boolean; movedAt: number; travel: number };
  /** View 커서가 나타난 정도 (0~1) */
  cursor: { scale: number };
  drag: DragState | null;
  anim: Map<number, { flat: number; push: number }>;
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 목표를 p 가 커지는 쪽(dir=1, 지난 폴더)·작아지는 쪽(dir=-1, 다음 폴더)의 카드 자리로 한 장 옮긴다.
 * 자동 흐름 등으로 카드 사이에 있으면 STEP_SNAP 만큼의 어긋남은 무시하고 진행 방향의 다음 카드로 —
 * 그래야 자동 스크롤 중에도 반대쪽으로 한 칸씩 확실히 되돌아간다. 현재 위치보다 MAX_LEAD 장 넘게 앞서지 않게.
 */
function stepTarget(s: Sim, dir: number) {
  const from = dir > 0 ? Math.floor(s.target + STEP_SNAP) : Math.ceil(s.target - STEP_SNAP);
  const anchor = Math.round(s.p);
  s.target = clamp(from + dir, anchor - MAX_LEAD, anchor + MAX_LEAD);
}

/** 남은 거리 e(카드)에서 DECEL 로 멈출 수 있는 속도 — 끝으로 갈수록 감속도 0 에 가까워져 사뿐히 멈춘다 */
function brakeSpeed(e: number) {
  return Math.sqrt(2 * DECEL * (e + LAND_SOFT)) - Math.sqrt(2 * DECEL * LAND_SOFT);
}

/**
 * 관성 스크롤 한 프레임.
 * 천천히 출발(START_SPEED) → 계속 굴리면 ACCEL 로 점점 빨라져 최고 속도까지 → 남은 거리에 맞춰 미끄러지듯 감속 → 카드 자리에 착지.
 * 반대 방향 입력엔 관성을 이기며 서서히 멈췄다가 돌아선다.
 */
function glide(s: Sim, dt: number, maxSpeed: number, accel: number) {
  const n = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / n;
  for (let j = 0; j < n; j += 1) {
    const e = s.target - s.p;
    if (Math.abs(e) < 5e-4 && Math.abs(s.velocity) < 0.03) {
      s.p = s.target;
      s.velocity = 0;
      return;
    }
    // 목표를 막 지나치는 순간(e=0)엔 지나쳐 온 반대쪽을 향한다
    const dir = e !== 0 ? Math.sign(e) : -Math.sign(s.velocity);
    const want = Math.min(maxSpeed, brakeSpeed(Math.abs(e)));
    let v = s.velocity;
    if (v * dir < 0) {
      v += dir * DECEL * 1.5 * h;
    } else if (Math.abs(v) < want) {
      v = dir * Math.min(want, Math.max(Math.abs(v) + accel * h, START_SPEED));
    } else {
      v = dir * Math.max(want, Math.abs(v) - DECEL * 2 * h);
    }
    s.p += v * h;
    s.velocity = v;
  }
}

export function StackCarousel({ entries, paused, focusId, onOpen }: StackCarouselProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const cardEls = useRef(new Map<number, HTMLDivElement>());
  const renderRef = useRef<(() => void) | null>(null);
  const leaveTimer = useRef(0);
  const suppressClick = useRef(false);

  const [initial] = useState(() => {
    const reduce = prefersReducedMotion();
    // 줌인 동안 표지 카드가 기둥 중간(위쪽 슬롯)에서 맨 앞으로 내려온다
    return { reduce, p: reduce ? 0 : INTRO_TRAVEL };
  });

  const [geom, setGeom] = useState<Geometry | null>(null);
  const geomRef = useRef<Geometry | null>(null);
  const [base, setBase] = useState(() => Math.floor(initial.p));
  const baseRef = useRef(Math.floor(initial.p));
  /** 줌 인트로 동안은 긴 기둥을 채우도록 더 넓은 슬롯 범위를 렌더 */
  const [introRange, setIntroRange] = useState(!initial.reduce);
  const [autoOn, setAutoOn] = useState(!initial.reduce);
  /** 좌측 레일로 꺼내 놓아 자동 스크롤이 일시정지된 상태 (버튼 라벨용) */
  const [parked, setParked] = useState(false);
  /** 포커스 자리를 지나는 폴더의 카테고리 — 좌측 레일 활성 상태 */
  const [railActive, setRailActive] = useState<CategoryKey>('all');
  /** 시연 영상을 재생할 폴더 (절대 인덱스) — 펼친 폴더, 없으면 맨 앞 폴더 */
  const [playAbs, setPlayAbs] = useState<number | null>(null);
  const railRef = useRef<CategoryKey>('all');
  const playRef = useRef<number | null>(null);

  const entriesRef = useRef(entries);
  const pausedRef = useRef(paused);
  const autoRef = useRef(autoOn);
  const onOpenRef = useRef(onOpen);
  useLayoutEffect(() => {
    entriesRef.current = entries;
    pausedRef.current = paused;
    autoRef.current = autoOn;
    onOpenRef.current = onOpen;
  });

  const sim = useRef<Sim>({
    p: initial.p,
    target: initial.p,
    velocity: 0,
    wheelAcc: 0,
    wheelAt: 0,
    autoHoldUntil: 0,
    parked: false,
    seek: null,
    seekHover: 'rail',
    // 첫 진입: 맨 앞(i=0)의 표지 카드를 펼친 상태로 시작
    hovered: entries[0]?.kind === 'cover' ? 0 : null,
    hoverSource: 'intro',
    active: null,
    hoverNullSince: 0,
    hoverBlockUntil: 0,
    rehoverPending: false,
    zoom: initial.reduce ? 1 : 0,
    zoomEased: initial.reduce ? 1 : 0,
    zoomStart: 0,
    zoomDone: initial.reduce,
    introEnd: 0,
    lift: 0,
    liftTarget: 0,
    pointer: { x: -9999, y: -9999, cx: -9999, cy: -9999, inside: false, mouse: false, movedAt: 0, travel: 0 },
    cursor: { scale: 0 },
    drag: null,
    anim: new Map(),
  });

  /* 무대 크기 측정 */
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const apply = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      const prev = geomRef.current;
      if (prev && prev.width === w && prev.height === h) return;
      const g = computeGeometry(w, h);
      geomRef.current = g;
      setGeom(g);
    };
    const rect = el.getBoundingClientRect();
    apply(rect.width, rect.height);
    const ro = new ResizeObserver(([entry]) => apply(entry.contentRect.width, entry.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* 드로어가 열렸다 닫히면 고정해 둔 펼침 상태 해제 (첫 마운트의 표지 인트로는 유지) */
  const wasPaused = useRef(paused);
  useEffect(() => {
    if (wasPaused.current && !paused) sim.current.hovered = null;
    wasPaused.current = paused;
  }, [paused]);

  /* 애니메이션 루프 */
  useEffect(() => {
    const s = sim.current;
    const reduce = prefersReducedMotion();
    let raf = 0;
    let last = performance.now();

    /** 휠이 멈춘 뒤, 움직이지 않은 커서 아래 카드를 다시 펼친다 */
    const rehover = () => {
      s.rehoverPending = false;
      if (!s.pointer.inside || !s.pointer.mouse || s.drag || pausedRef.current) return;
      const el = document.elementFromPoint(s.pointer.cx, s.pointer.cy)?.closest<HTMLElement>('[data-slot]');
      if (!el) return;
      s.hovered = Number(el.dataset.slot);
      s.hoverSource = 'pointer';
    };

    const step = (dt: number, now: number) => {
      const g = geomRef.current;
      if (!g || entriesRef.current.length === 0) return;

      /* 줌 인트로 */
      if (!s.zoomDone) {
        // 프레임이 밀려도(저사양·백그라운드) 실제 시간대로 진행되게 경과 시간으로 계산
        if (s.zoomStart === 0) s.zoomStart = now;
        // 사용자가 조작하면 finishIntro() 가 이 분기를 건너뛰도록 즉시 끝낸다 (중간 배율에서 멈추지 않게)
        const z = clamp((now - s.zoomStart - INTRO_HOLD_MS) / ZOOM_MS, 0, 1);
        s.zoom = Math.max(s.zoom, z);
        if (s.zoom >= 1) {
          s.zoom = 1;
          s.zoomDone = true;
          s.introEnd = now + COVER_PIN_MS;
          setIntroRange(false);
        }
        s.zoomEased = easeInOutCubic(s.zoom);
        // 줌인하는 동안 표지 카드가 기둥 중간에서 맨 앞으로 다가온다
        s.target = INTRO_TRAVEL * (1 - s.zoomEased);
      } else if (s.introEnd === 0) {
        s.introEnd = now + COVER_PIN_MS;
      }
      const L = mixLayout(g.overview, g.normal, s.zoomEased);

      if (s.hoverSource === 'intro' && s.hovered !== null && s.zoomDone && now > s.introEnd && !pausedRef.current) {
        s.hovered = null;
      }
      if (s.hovered !== null && !cardEls.current.has(s.hovered)) s.hovered = null;

      const dragging = s.drag?.active ?? false;

      /* 펼칠 카드: 줌이 거의 끝났고, 화면 안에서 온전히 보이는 슬롯에 있을 때만 */
      s.active = null;
      if (s.hovered !== null && !dragging && s.zoomEased >= UNFOLD_AT) {
        const sh = s.p - s.hovered;
        if (sh >= HOVER_MIN && sh <= L.farEnd - L.farFade) s.active = s.hovered;
      }
      const engaged = s.active !== null || dragging || pausedRef.current || !s.zoomDone;

      if (autoRef.current && !engaged && !s.parked && !document.hidden && now >= s.autoHoldUntil) {
        // 자동 스크롤: 손으로 넘긴 직후(AUTO_RESUME_MS)엔 끼어들지 않고, 그 뒤 천천히 다음(더 이전 시기) 폴더로 흐른다
        s.target -= AUTO_SPEED * dt;
      } else if (
        (!autoRef.current || s.parked) &&
        !engaged &&
        s.seek === null &&
        s.zoomDone &&
        Math.abs(s.target - Math.round(s.target)) > 1e-3
      ) {
        // 자동 스크롤이 꺼져 있으면 가장 가까운 카드 자리에 멈춘다
        s.target = Math.round(s.target);
      }
      // 레일 이동 중엔 목적지까지 여러 장을 건너가야 하므로 앞섬 제한을 풀어 둔다
      if (s.seek === null) s.target = clamp(s.target, s.p - MAX_LEAD - 1, s.p + MAX_LEAD + 1);
      if (dragging) {
        s.p += (s.target - s.p) * (reduce ? 1 : ease(26, dt));
      } else if (reduce) {
        s.p = s.target;
        s.velocity = 0;
      } else if (!s.zoomDone) {
        const dp = (s.target - s.p) * ease(9, dt);
        s.p += dp;
        // 줌이 끝나 관성 스크롤로 넘어갈 때 속도가 끊기지 않게
        s.velocity = dt > 0 ? clamp(dp / dt, -MAX_SPEED, MAX_SPEED) : 0;
      } else {
        if (s.seek !== null) glide(s, dt, SEEK_MAX_SPEED, SEEK_ACCEL);
        else glide(s, dt, MAX_SPEED, ACCEL);
      }

      /* 레일·상세 패널로 이동한 폴더가 포커스 자리에 안착하면 꺼내(펼쳐) 놓는다 */
      if (s.seek !== null && s.zoomDone && Math.abs(s.target - s.p) < 0.01 && Math.abs(s.velocity) < 0.05) {
        const k = s.seek;
        s.seek = null;
        if (cardEls.current.has(k)) {
          s.hovered = k;
          s.hoverSource = s.seekHover;
        }
      }

      /* 좌측 레일 · 영상 재생 대상 동기화 — 포커스 자리(s=0)에 가장 가까운 폴더 기준, 바뀔 때만 React 로 알린다 */
      const list = entriesRef.current;
      const focusAbs = Math.round(s.seek ?? s.p);
      const cat = list[entryIndex(focusAbs, list.length)].category;
      if (cat !== railRef.current) {
        railRef.current = cat;
        setRailActive(cat);
      }
      const play = reduce || !s.zoomDone ? null : s.seek !== null ? null : (s.active ?? Math.round(s.p));
      if (play !== playRef.current) {
        playRef.current = play;
        setPlayAbs(play);
      }

      const nextBase = Math.floor(s.p);
      if (nextBase !== baseRef.current) {
        baseRef.current = nextBase;
        setBase(nextBase);
      }

      // 휠로 넘긴 뒤 멈추면 가만히 둔 커서 아래 카드를 펼친다 — 자동 스크롤 중엔 커서 밑으로 계속 흘려보낸다
      if (autoRef.current) s.rehoverPending = false;
      else if (
        s.rehoverPending &&
        now > s.hoverBlockUntil &&
        Math.abs(s.target - s.p) < SETTLE_EPS &&
        Math.abs(s.velocity) < 0.15
      ) {
        rehover();
      }

      /*
       * 펼친 카드 기준으로 위아래가 벌어진다:
       * 아래(앞)쪽 카드는 펼친 카드가 다 보이게 밀어내고(push), 위(뒤)쪽 카드는 위로 비켜난다(spreadUp).
       * 여기에 스택 전체 들어올림(lift, 음수면 내림)을 더한다.
       */
      let push = 0;
      /** d번째 위 폴더(d=1 이 바로 위)를 위로 비켜낼 거리 — upShift[d-1] */
      const upShift: number[] = [];
      if (s.active !== null) {
        const sh = s.p - s.active;
        const topH = slotTop(L, sh);
        // 다 펼쳐져 앞으로 당겨진(확대된) 크기 기준
        const activeScale = L.cardScale * scaleAt(cardZ(L, sh, 1, g.hoverZ));
        const bottomH = topH + g.cardH * activeScale;
        // 바로 앞 폴더의 탭(윗변 위로 튀어나옴)까지 펼친 카드 아래로 비켜나게 — 자리가 넉넉해도 눈에 띄게 조금은 벌린다
        const frontTab = g.folder.tabH * L.cardScale * scaleAt(slotZ(L, sh - 1));
        const reveal = bottomH + REVEAL_GAP + frontTab - slotTop(L, sh - 1);
        push = clamp(Math.max(reveal, g.cardH * L.cardScale * SPREAD_DOWN_MIN), 0, g.height * MAX_PUSH_RATIO);

        const need = bottomH - (g.height - BOTTOM_MARGIN);
        let lift = Math.max(s.liftTarget, need, 0);
        const byPointer = s.hoverSource === 'pointer' && s.pointer.inside;
        if (byPointer) {
          // 들어올려도 커서가 카드 밖으로 빠지지 않게 (호버 떨림 방지)
          lift = Math.min(lift, bottomH - s.pointer.y - 24);
        }
        // 펼친 폴더의 탭이 화면 위로 잘리지 않게 — 위 더미 끝의 카드를 펼치면 스택을 조금 내려 준다
        lift = Math.min(lift, topH - g.folder.tabH * activeScale - 12, g.height * MAX_LIFT_RATIO);
        // 내릴 때도 커서는 카드 윗변 아래에 남게
        if (lift < 0 && byPointer) lift = Math.max(lift, topH + 8 - s.pointer.y);
        s.liftTarget = Math.max(-g.height * MAX_DROP_RATIO, lift);
        s.hoverNullSince = 0;

        // 위쪽 폴더: 바로 위 폴더는 아랫변이 펼친 폴더 윗변보다 gap 만큼 위에 오게(사이로 흰 배경),
        // 그 위로는 드러나는 높이를 점점 줄여 원래 더미처럼 촘촘히 — 어느 폴더도 원래보다 더 가려지지 않게.
        // 기울어진 폴더는 화면에서 윗변을 옮긴 만큼 아랫변이 옮겨지지 않으므로, 들어올린(lift) 뒤의 실제 화면 위치로 계산한다.
        const lt = s.liftTarget;
        const gap = g.folder.tabH * activeScale * SPREAD_GAP;
        const activeTop = topH - lt;
        let prevTop = activeTop;
        let prevShift = 0;
        for (let d = 1; d <= SPREAD_DEPTH; d += 1) {
          const sd = sh + d;
          const top0 = slotTop(L, sd) - lt;
          const { bottom, ratio } = projectedBottom(g, L, sd, top0, 0);
          let shift: number;
          if (d === 1) {
            shift = (bottom - (activeTop - gap)) / ratio;
          } else {
            const natural = slotTop(L, sd - 1) - lt - top0;
            const full = bottom - top0;
            const expose = natural + Math.max(0, full - natural) * SPREAD_FAN ** (d - 1);
            shift = top0 - (prevTop - expose);
          }
          shift = Math.min(Math.max(shift, prevShift, 0), g.height * MAX_PUSH_RATIO);
          upShift.push(shift);
          prevShift = shift;
          prevTop = top0 - shift;
        }
      } else {
        if (s.hoverNullSince === 0) s.hoverNullSince = now;
        if (now - s.hoverNullSince > LIFT_RELEASE_MS) s.liftTarget = 0;
      }

      // 올리자마자 바로 펼쳐지고 확대되게 빠르게
      const k = reduce ? 1 : ease(UNFOLD_RATE, dt);
      s.lift += (s.liftTarget - s.lift) * k;

      for (const i of cardEls.current.keys()) {
        let a = s.anim.get(i);
        if (!a) {
          a = { flat: 0, push: 0 };
          s.anim.set(i, a);
        }
        const flatTarget = i === s.active ? 1 : 0;
        // 아래쪽 폴더는 아래로, 위쪽 폴더는 위로 — 펼친 폴더를 중심으로 벌어진다
        const pushTarget =
          s.active === null
            ? 0
            : i > s.active
              ? push
              : i < s.active
                ? -(upShift[Math.min(s.active - i, SPREAD_DEPTH) - 1] ?? 0)
                : 0;
        a.flat += (flatTarget - a.flat) * k;
        a.push += (pushTarget - a.push) * k;
      }
      for (const i of s.anim.keys()) {
        if (!cardEls.current.has(i)) s.anim.delete(i);
      }

      /* View 커서 */
      const showCursor =
        s.active !== null &&
        s.hoverSource === 'pointer' &&
        s.pointer.mouse &&
        s.pointer.inside &&
        !pausedRef.current;
      // 나타날 땐 톡 튀어나오고, 사라질 땐 기본 커서와 겹치지 않게 빨리
      s.cursor.scale += ((showCursor ? 1 : 0) - s.cursor.scale) * (reduce ? 1 : ease(showCursor ? 16 : 30, dt));
    };

    const render = () => {
      const g = geomRef.current;
      if (!g) return;
      const L = mixLayout(g.overview, g.normal, s.zoomEased);
      for (const [i, el] of cardEls.current) {
        const sl = s.p - i;
        const a = s.anim.get(i) ?? { flat: 0, push: 0 };
        const z = cardZ(L, sl, a.flat, g.hoverZ);
        const top = slotTop(L, sl) + a.push - s.lift;
        // 화면 y(top) 가 나오도록 원근을 역산한 3D y
        const y = g.originY + (top - g.originY) / scaleAt(z);
        const rot = g.tilt * (1 - a.flat);
        const opacity = opacityAt(L, sl);
        el.style.transform =
          `translate3d(0px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${rot.toFixed(3)}deg)` +
          (L.cardScale < 0.9999 ? ` scale(${L.cardScale.toFixed(4)})` : '');
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(1000 - Math.round(sl * 10));
        el.style.visibility = opacity < 0.005 ? 'hidden' : 'visible';
        const active = i === s.active ? '1' : '0';
        if (el.dataset.active !== active) el.dataset.active = active;
      }
      const cursor = cursorRef.current;
      if (cursor) {
        // 실제 마우스 커서를 대신하므로 지연 없이 커서 끝점에 딱 붙인다
        const k = s.cursor.scale;
        cursor.style.transform = `translate3d(${s.pointer.cx.toFixed(1)}px, ${s.pointer.cy.toFixed(1)}px, 0) scale(${(0.55 + 0.45 * k).toFixed(3)})`;
        cursor.style.opacity = Math.min(1, k * 2.2).toFixed(3);
        cursor.style.visibility = k < 0.01 ? 'hidden' : 'visible';
      }
    };

    renderRef.current = render;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt, now);
      render();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      renderRef.current = null;
    };
  }, []);

  /* 새로 마운트된 카드도 첫 페인트 전에 제자리에 놓기 */
  useLayoutEffect(() => {
    renderRef.current?.();
  });

  /* 포인터 추적 (커서·들어올림 계산용) */
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const s = sim.current;
      const stage = stageRef.current;
      // 커서가 실제로 움직였는지 — 스크롤 중 '올리자마자 멈춤'은 손으로 움직였을 때만
      const dx = e.clientX - s.pointer.cx;
      const dy = e.clientY - s.pointer.cy;
      if (dx !== 0 || dy !== 0) {
        s.pointer.movedAt = performance.now();
        s.pointer.travel += Math.hypot(dx, dy);
      }
      s.pointer.mouse = e.pointerType === 'mouse' || e.pointerType === 'pen';
      s.pointer.cx = e.clientX;
      s.pointer.cy = e.clientY;
      if (!stage) return;
      const r = stage.getBoundingClientRect();
      s.pointer.x = e.clientX - r.left;
      s.pointer.y = e.clientY - r.top;
      s.pointer.inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    };
    const onLeaveWindow = () => {
      sim.current.pointer.inside = false;
    };
    // 캡처 단계: 카드의 포인터 핸들러보다 먼저 위치·움직임을 갱신
    window.addEventListener('pointermove', onMove, { capture: true, passive: true });
    document.documentElement.addEventListener('pointerleave', onLeaveWindow);
    return () => {
      window.removeEventListener('pointermove', onMove, { capture: true });
      document.documentElement.removeEventListener('pointerleave', onLeaveWindow);
    };
  }, []);

  /* 휠: 페이지 스크롤을 막아야 하므로 non-passive 네이티브 리스너 — 레일·하단 버튼 위에서 굴려도 스택이 움직이게 바깥 래퍼에 */
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (pausedRef.current || e.deltaY === 0) return;
      const s = sim.current;
      const now = performance.now();
      // 움직이는 동안은 펼침을 접고, 멈춘 뒤 커서 아래 카드를 다시 펼친다
      if (s.hoverSource !== 'focus') s.hovered = null;
      s.hoverBlockUntil = now + WHEEL_HOVER_BLOCK_MS;
      s.rehoverPending = true;
      // 휠을 굴리는 손의 미세한 흔들림은 '카드에 올림'으로 치지 않는다
      s.pointer.travel = 0;
      // 손으로 넘기는 동안 자동 스크롤이 끼어들지 않게 (자동 스크롤 중에도 위로 확실히 올라가게)
      s.autoHoldUntil = now + AUTO_RESUME_MS;
      releaseRail();
      if (!s.zoomDone) {
        // 인트로 중 첫 휠: 줌을 즉시 끝내(정상 크기로 스냅) 표지 카드에서 멈춘다
        finishIntro();
        s.wheelAcc = 0;
        s.wheelAt = now;
        return;
      }
      // 일반 페이지처럼: 휠을 내리면(트랙패드는 손가락을 위로 쓸면) 카드가 위로 올라가고(p 증가),
      // 휠을 올리면(손가락을 아래로 쓸면) 카드가 아래로 내려오며 더미의 다음 폴더가 앞으로 온다 (p 감소).
      // 새 제스처의 첫 입력과 마우스 휠 한 칸은 바로 한 장, 트랙패드의 잘게 나뉜 입력은 모아서 한 장.
      const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? WHEEL_STEP_PX : 1;
      const dy = e.deltaY * unit;
      const dir = Math.sign(dy);
      const fresh = now - s.wheelAt > WHEEL_IDLE_MS || dir !== Math.sign(s.wheelAcc);
      s.wheelAt = now;
      if (!fresh) s.wheelAcc += dy;
      if (fresh || Math.abs(dy) >= WHEEL_NOTCH_PX || Math.abs(s.wheelAcc) >= WHEEL_STEP_PX) {
        stepTarget(s, dir);
        // 방향만 기억해 두고 누적량은 비운다
        s.wheelAcc = dir * 1e-3;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // releaseRail 은 ref·setState 만 쓰므로 첫 렌더의 것으로 충분하다
  }, []);

  /* ── 줌 인트로 즉시 종료 ── */

  /**
   * 인트로 줌인 도중 사용자가 조작(누름·드래그·휠·키·레일·카드 열기)하면, 남은 줌을 보간하지 않고
   * 바로 최종 상태(기본 배치 · 카드 배율 1 · 표지가 맨 앞 정상 Z/Y 자리)로 스냅한다.
   * 남은 줌을 짧게 이어 가면 그 사이 레이어가 작은 배율로 굳어(will-change) 스택이 작게·흐리게 남고,
   * 움직이는 카드 위의 클릭이 엇나가므로 한 프레임에 끝낸다. 이미 끝났으면 아무것도 하지 않는다.
   */
  function finishIntro() {
    const s = sim.current;
    if (s.zoomDone) return;
    const now = performance.now();
    s.zoom = 1;
    s.zoomEased = 1;
    s.zoomDone = true;
    s.introEnd = now + COVER_PIN_MS;
    s.p = 0;
    s.target = 0;
    s.velocity = 0;
    baseRef.current = 0;
    setBase(0);
    setIntroRange(false);
    renderRef.current?.();
  }

  /* ── 좌측 레일 ── */

  /** 레일로 꺼내 놓은 상태를 풀고(자동 스크롤 재개 가능) 진행 중인 레일 이동을 멈춘다 — 휠·드래그·키 입력 시 */
  function releaseRail() {
    const s = sim.current;
    if (s.seek !== null) {
      s.seek = null;
      s.target = Math.round(s.p);
    }
    if (s.hoverSource === 'rail') s.hovered = null;
    if (s.parked) {
      s.parked = false;
      setParked(false);
    }
  }

  /** 카테고리의 첫 폴더를 포커스 자리로 옮겨 꺼내 놓고, 자동 스크롤을 일시정지한다 */
  const selectCategory = (key: CategoryKey, byPointer: boolean) => {
    if (byPointer) stageRef.current?.focus({ preventScroll: true });
    const list = entriesRef.current;
    const n = list.length;
    const idx = list.findIndex((e) => e.category === key);
    if (idx < 0 || pausedRef.current) return;
    finishIntro();
    const s = sim.current;
    // 무한 루프 스택이라 같은 폴더가 여러 자리에 있다 — 지금 위치에서 가장 가까운 자리로
    const k = nearestAbs(s.p, idx, n);
    s.target = k;
    s.seek = k;
    s.seekHover = 'rail';
    if (s.hoverSource !== 'focus') s.hovered = null;
    s.parked = true;
    setParked(true);
  };

  /* ── 상세 패널 동기화 ── */

  /** 카드를 눌러 연 절대 인덱스 — 그 카드를 그대로 포커스 자리로 옮긴다 */
  const clickedAbs = useRef<number | null>(null);

  /**
   * 상세 패널에 열린 폴더(focusId)를 포커스 자리로 옮겨 펼쳐 둔다 — 왼쪽 스택과 오른쪽 패널의 폴더가 늘 같게.
   * 카드를 눌러 열 때(뒤 더미의 카드여도), 패널의 CONNECTED FOLDERS·ABOUT 서랍에서 다른 폴더로 옮길 때 모두.
   */
  useEffect(() => {
    const s = sim.current;
    const clicked = clickedAbs.current;
    clickedAbs.current = null;
    if (focusId === null) {
      // 닫힘: 진행 중이던 이동은 가까운 카드 자리에서 멈추고, 펼친 폴더는 커서가 떠나면 접히는 보통 상태로
      if (s.seek !== null && s.seekHover === 'panel') {
        s.seek = null;
        s.target = Math.round(s.p);
      }
      if (s.hoverSource === 'panel') s.hoverSource = 'pointer';
      s.autoHoldUntil = performance.now() + AUTO_RESUME_MS;
      return;
    }
    const list = entriesRef.current;
    const n = list.length;
    const idx = list.findIndex((e) => e.id === focusId);
    if (idx < 0) return;
    finishIntro();
    const k = clicked !== null && entryIndex(clicked, n) === idx ? clicked : nearestAbs(s.seek ?? s.p, idx, n);
    s.target = k;
    s.seek = k;
    s.seekHover = 'panel';
    // 이동하는 동안은 접어 두고, 도착하면 펼친다 (이미 포커스 자리면 바로 펼쳐진다)
    if (s.hovered !== k) s.hovered = null;
  }, [focusId]);

  /* ── 상호작용 핸들러 ── */

  const hover = (i: number, source: HoverSource) => {
    const s = sim.current;
    if (pausedRef.current || s.drag?.active) return;
    if (source === 'pointer') {
      if (!s.zoomDone) return;
      const now = performance.now();
      const moving = Math.abs(s.velocity) > 0.04 || Math.abs(s.target - s.p) > 0.02;
      if (moving) {
        // 스크롤 중: 가만히 둔 커서 밑을 카드가 지나갈 땐 그대로 흘려보내고,
        // 커서를 실제로 움직여 폴더에 올렸을 때만 받아들인다
        const intent = now - s.pointer.movedAt < HOVER_INTENT_MS && s.pointer.travel >= HOVER_INTENT_PX;
        if (now < s.hoverBlockUntil || !intent) {
          s.rehoverPending = true;
          return;
        }
        // 올리자마자 스크롤을 그 자리에서 멈춘다 — 이어서 폴더가 바로 펼쳐지며 확대
        s.target = s.p;
        s.velocity = 0;
      }
    }
    window.clearTimeout(leaveTimer.current);
    s.hovered = i;
    s.hoverSource = source;
  };

  const unhover = (i: number) => {
    if (pausedRef.current) return;
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => {
      const s = sim.current;
      if (s.hovered === i && s.hoverSource !== 'intro' && s.hoverSource !== 'rail') s.hovered = null;
    }, HOVER_RELEASE_MS);
  };

  const openCard = (i: number) => {
    const list = entriesRef.current;
    if (list.length === 0) return;
    const s = sim.current;
    window.clearTimeout(leaveTimer.current);
    // 인트로 도중에 열면 줌을 즉시 끝내고(정상 크기), 누른 카드를 포커스 자리로 옮겨 연다 (focusId 동기화)
    finishIntro();
    s.hovered = i;
    s.hoverSource = 'pointer';
    // 같은 폴더가 여러 자리에 있으니 누른 바로 그 카드를 포커스 자리로 옮기게 기억해 둔다 (아래 focusId 동기화)
    clickedAbs.current = i;
    onOpenRef.current(list[entryIndex(i, list.length)]);
  };

  /** 인트로 도중 눌린 카드 (절대 인덱스) — 스냅으로 카드가 자리를 옮겨 클릭이 엇나가도 뗄 때 이 카드를 연다 */
  const introPress = useRef<number | null>(null);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || pausedRef.current) return;
    const s = sim.current;
    suppressClick.current = false;
    introPress.current = null;
    if (!s.zoomDone) {
      const card = (e.target as HTMLElement).closest<HTMLElement>('[data-slot]');
      if (card) introPress.current = Number(card.dataset.slot);
      finishIntro();
    }
    s.drag = {
      id: e.pointerId,
      startY: e.clientY,
      startTarget: s.target,
      active: false,
      samples: [{ t: e.timeStamp, y: e.clientY }],
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    const d = s.drag;
    const g = geomRef.current;
    if (!d || d.id !== e.pointerId || !g) return;
    if (!d.active) {
      if (Math.abs(e.clientY - d.startY) < DRAG_THRESHOLD) return;
      d.active = true;
      d.startY = e.clientY;
      // 미끄러지던 스택은 손가락을 댄 자리에서 멈춘다
      d.startTarget = s.p;
      s.velocity = 0;
      s.autoHoldUntil = performance.now() + AUTO_RESUME_MS;
      releaseRail();
      suppressClick.current = true;
      introPress.current = null;
      finishIntro();
      s.hovered = null;
      stageRef.current?.setPointerCapture(e.pointerId);
    }
    // 카드는 손가락을 따라간다 — 끌어내리면 더미의 다음 폴더가 앞으로 내려오고(p 감소), 끌어올리면 지난 폴더로
    s.target = d.startTarget - (e.clientY - d.startY) / g.dragPx;
    d.samples.push({ t: e.timeStamp, y: e.clientY });
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > 90) d.samples.shift();
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    const d = s.drag;
    const g = geomRef.current;
    if (!d || d.id !== e.pointerId) return;
    if (d.active && g) {
      let v = 0;
      const first = d.samples[0];
      const lastSample = d.samples[d.samples.length - 1];
      const dt = (lastSample.t - first.t) / 1000;
      // 손을 멈췄다 뗀 경우는 튕기지 않는다
      if (d.samples.length >= 2 && dt > 0 && e.timeStamp - lastSample.t < 90) {
        v = -(lastSample.y - first.y) / dt / g.dragPx;
      }
      // 튕긴 세기만큼 더 간 자리에서 가장 가까운 카드에 멈춘다 (최고 속도는 관성 스크롤이 제한)
      s.target = Math.round(s.target + clamp(v * FLING_TIME, -MAX_LEAD, MAX_LEAD));
      s.velocity = clamp(v, -MAX_SPEED, MAX_SPEED);
      s.autoHoldUntil = performance.now() + AUTO_RESUME_MS;
    }
    if (stageRef.current?.hasPointerCapture(e.pointerId)) stageRef.current.releasePointerCapture(e.pointerId);
    s.drag = null;
    // 인트로 도중 카드를 눌렀다 뗐으면(끌지 않고) 그 카드를 연다 — 뒤따르는 click 은 다른 카드에 떨어질 수 있어 막는다
    const pressed = introPress.current;
    introPress.current = null;
    if (pressed !== null && !d.active && e.type === 'pointerup') {
      suppressClick.current = true;
      openCard(pressed);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const s = sim.current;
    // 휠과 같은 방향: ↓·PageDown = 카드가 위로(p 증가), ↑·PageUp = 카드가 아래로 내려오며 더미의 다음 폴더가 앞으로(p 감소)
    const step = e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' ? -1 : 0;
    if (step === 0) return;
    e.preventDefault();
    if (s.hoverSource === 'intro') s.hovered = null;
    s.autoHoldUntil = performance.now() + AUTO_RESUME_MS;
    releaseRail();
    // 인트로 중이면 즉시 끝내고 표지에서 멈추고, 아니면 한 장씩
    if (!s.zoomDone) finishIntro();
    else stepTarget(s, step);
  };

  /* ── 렌더 ── */

  const n = entries.length;
  const slots: number[] = [];
  if (geom && n > 0) {
    const lo = introRange ? OVERVIEW_SLOT_MIN : SLOT_MIN;
    const hi = introRange ? OVERVIEW_SLOT_MAX : SLOT_MAX;
    // 슬롯 s = p - i 가 [lo, hi] 에 드는 카드 — 위 더미(먼 쪽)부터
    for (let i = base - hi; i <= base - lo; i += 1) slots.push(i);
  }

  return (
    // 상세 패널이 열리면 스택 전체가 패널 왼쪽 빈자리 가운데로 물러나며 줄어든다 (index.css .stack-recede)
    <div
      ref={rootRef}
      className="stack-recede absolute inset-0"
      data-receded={paused ? '1' : undefined}
      inert={paused}
      style={
        geom
          ? ({ '--recede-x': `${geom.recedeX.toFixed(1)}px`, '--recede-scale': geom.recedeScale.toFixed(4) } as CSSProperties)
          : undefined
      }
    >
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="프로젝트 3D 스택 — 휠·드래그·방향키로 탐색"
        tabIndex={0}
        data-ready={introRange ? undefined : '1'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        className={`stack-stage absolute inset-0 cursor-grab touch-none select-none outline-none active:cursor-grabbing ${initial.reduce ? '' : 'stage-intro'}`}
        style={{
          perspective: `${PERSPECTIVE}px`,
          perspectiveOrigin: `50% ${geom ? geom.originY : 0}px`,
        }}
      >
        {geom &&
          slots.map((i) => {
            const entry = entries[entryIndex(i, n)];
            const label =
              entry.kind === 'cover'
                ? '00 표지 — 소개·자격·연락처 보기'
                : `No.${padNo(entry.no)} ${entry.doc.title} — 상세 보기`;
            return (
              <div
                key={i}
                ref={(el) => {
                  if (el) cardEls.current.set(i, el);
                  else cardEls.current.delete(i);
                }}
                data-slot={i}
                role="button"
                tabIndex={0}
                aria-label={label}
                className="stack-card absolute left-1/2 top-0"
                style={{
                  width: geom.cardW,
                  height: geom.cardH,
                  marginLeft: -geom.cardW / 2,
                  borderRadius: geom.folder.radius,
                  opacity: 0,
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') hover(i, 'pointer');
                }}
                onPointerMove={(e) => {
                  // 휠로 멈춘 뒤 같은 카드 위에서 커서만 움직여도 다시 펼쳐지게
                  if (e.pointerType !== 'touch' && sim.current.hovered !== i) hover(i, 'pointer');
                }}
                onPointerLeave={() => unhover(i)}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible')) hover(i, 'focus');
                }}
                onBlur={() => unhover(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (!suppressClick.current) openCard(i);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openCard(i);
                  }
                }}
              >
                {/* 영상은 스택에서만 재생한다 — 한 번에 한 장: 평소엔 포커스 자리(펼친) 폴더, 상세 패널이 열려 있으면
                    패널에 열린 폴더가 포커스 자리에 도착한 뒤 그 한 장만. 나머지는 pause() */}
                <FolderCard
                  entry={entry}
                  metrics={geom.folder}
                  labelEm={TAB_LABEL_EM}
                  playing={i === playAbs && (!paused || entry.id === focusId)}
                />
              </div>
            );
          })}

        {n === 0 && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-[var(--muted)]">
            표시할 프로젝트가 없습니다.
          </p>
        )}
      </div>

      <CategoryRail active={railActive} onSelect={selectCategory} hidden={paused} />

      {/* 하단 컨트롤 */}
      <div className="stack-controls pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between">
        <button
          type="button"
          aria-pressed={autoOn && !parked}
          aria-label={`자동 스크롤 ${!autoOn ? '꺼짐' : parked ? '일시정지' : '켜짐'}`}
          onClick={() => {
            if (parked) {
              // 레일로 일시정지된 상태에선 버튼이 '다시 흐르기'
              releaseRail();
              setAutoOn(true);
            } else {
              setAutoOn((v) => !v);
            }
          }}
          className="auto-button pointer-events-auto"
        >
          <span className="auto-button-icon">
            {autoOn && !parked ? <Pause strokeWidth={2.6} /> : <Play strokeWidth={2.6} />}
          </span>
          <span className="max-sm:hidden">Auto-scroll</span>
          <span className="auto-button-state font-mono-meta max-sm:hidden">{!autoOn ? 'OFF' : parked ? 'PAUSED' : 'ON'}</span>
        </button>
        <p className="ui-hint font-mono-meta hidden md:block">WHEEL · DRAG · HOVER</p>
      </div>

      {/* View 커서 — 펼친 폴더 위에서 실제 마우스 커서를 대신하는 입체 화살표 + View 라벨 */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="view-cursor"
        style={{ transform: 'translate3d(-9999px, -9999px, 0) scale(0.55)', opacity: 0, visibility: 'hidden' }}
      >
        <svg className="view-cursor-arrow" width="24" height="30" viewBox="0 0 24 30" fill="none">
          <defs>
            <linearGradient id="view-cursor-body" x1="0.15" y1="0" x2="0.85" y2="1">
              {/* 딥 포레스트 차콜 계열 — View 라벨·표지와 같은 톤 */}
              <stop offset="0" stopColor="#4B5A4F" />
              <stop offset="0.45" stopColor="#1D2620" />
              <stop offset="1" stopColor="#0A0E0B" />
            </linearGradient>
            <linearGradient id="view-cursor-gloss" x1="0" y1="0" x2="0.55" y2="0.7">
              <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.42" />
              <stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* 흰 테두리 → 짙어지는 몸통 → 윗면 광택 → 왼쪽 모서리 하이라이트 */}
          <path d={ARROW_PATH} stroke="#FFFFFF" strokeWidth="3.2" strokeLinejoin="round" />
          <path
            d={ARROW_PATH}
            fill="url(#view-cursor-body)"
            stroke="#000000"
            strokeOpacity="0.55"
            strokeWidth="0.7"
            strokeLinejoin="round"
          />
          <path d={ARROW_PATH} fill="url(#view-cursor-gloss)" />
          <path d="M3.6 6 V19.4" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
        <span className="view-cursor-label">View</span>
      </div>
    </div>
  );
}
