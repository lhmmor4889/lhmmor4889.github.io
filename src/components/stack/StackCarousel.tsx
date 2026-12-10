import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { StackEntry } from '../../lib/projects';
import { CoverCardFace } from './CoverCard';
import { ProjectCardFace } from './ProjectCard';

/* ── 튜닝 상수 ─────────────────────────────────────────────── */

const PERSPECTIVE = 1200;
/** 렌더하는 슬롯 범위: 음수는 화면 아래로 빠져나가는 카드, 양수는 뒤로 멀어지는 카드 */
const SLOT_MIN = -3;
const SLOT_MAX = 12;
/** 가장 먼 몇 칸에 걸쳐 서서히 나타남 */
const FADE_FAR = 3.5;
/** 펼침(호버)을 허용하는 슬롯 범위 — 빠져나가는 카드·사라지는 카드는 펼치지 않는다 */
const HOVER_MIN = -1.5;
const HOVER_MAX = SLOT_MAX - FADE_FAR;
/** 자동 스크롤 속도 (카드/초) — 아주 천천히 */
const AUTO_SPEED = 0.1;
/** 휠 이동량 px 당 카드 수 환산 기준 */
const WHEEL_PX = 170;
/** 목표 위치가 현재 위치보다 최대 몇 장 앞설 수 있는지 (빠른 휠 누적 방지) */
const MAX_LEAD = 5;
/** 휠 직후 호버를 막는 시간 — 움직이는 카드가 커서 아래를 지나갈 때 펼쳐지지 않게 */
const WHEEL_HOVER_BLOCK_MS = 220;
const DRAG_THRESHOLD = 6;
/** 펼친 카드와 그 아래로 밀려난 카드 사이 여백 */
const REVEAL_GAP = 22;
/** 펼친 카드가 화면 아래에서 확보할 여백 */
const BOTTOM_MARGIN = 28;
/** 스택 전체 들어올림 · 앞 카드 밀어냄의 상한 (무대 높이 비율) */
const MAX_LIFT_RATIO = 0.45;
const MAX_PUSH_RATIO = 1.1;
const HOVER_RELEASE_MS = 70;
const LIFT_RELEASE_MS = 320;
/** 첫 진입 때 표지 카드를 펼쳐 두는 시간 */
const INTRO_MS = 5200;
const CURSOR_SIZE = 84;

/* ── 기하 ──────────────────────────────────────────────────── */

interface Geometry {
  width: number;
  height: number;
  cardW: number;
  cardH: number;
  /** perspective-origin 의 y (px) */
  originY: number;
  /** s=0 슬롯 카드 윗변의 화면 y */
  frontTop: number;
  /** 앞 슬롯 → 가장 먼 슬롯까지 윗변이 올라가는 총량 */
  span: number;
  /** 슬롯 간격 감쇠 (클수록 간격이 천천히 줄어듦) */
  decay: number;
  /** 슬롯당 Z 깊이 (px) */
  depth: number;
  /** 기본 스택 기울기 (rotateX, deg) */
  tilt: number;
  /** 드래그 시 카드 1장에 해당하는 화면 px */
  dragPx: number;
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function computeGeometry(width: number, height: number): Geometry {
  const mobile = width < 640;
  const cardW = mobile
    ? Math.min(width * 0.88, 460)
    : clamp(Math.min(width * 0.52, height * 1.0), 360, 1280);
  const cardH = cardW * 0.62;
  const frontTop = height * (mobile ? 0.56 : 0.6);
  const topLimit = height * 0.04;
  const span = frontTop - topLimit;
  const decay = 4.6;
  return {
    width,
    height,
    cardW,
    cardH,
    originY: height * 0.3,
    frontTop,
    span,
    decay,
    depth: cardW * (mobile ? 0.32 : 0.19),
    tilt: -26,
    dragPx: span * (1 - Math.exp(-1 / decay)),
  };
}

/** 슬롯 s(연속값)에 놓인 카드 윗변의 화면 y — 멀수록 간격이 기하급수적으로 좁아짐 */
function slotTop(g: Geometry, s: number) {
  return g.frontTop - g.span * (1 - Math.exp(-s / g.decay));
}

function slotZ(g: Geometry, s: number) {
  const z = s >= 0 ? -s * g.depth : -s * g.depth * 0.85;
  // 카메라(perspective) 뒤로 넘어가지 않게
  return Math.min(z, PERSPECTIVE * 0.55);
}

function scaleAt(z: number) {
  return PERSPECTIVE / (PERSPECTIVE - z);
}

function opacityAt(s: number) {
  if (s > SLOT_MAX - FADE_FAR) return clamp((SLOT_MAX - s) / FADE_FAR, 0, 1);
  if (s < SLOT_MIN + 1) return clamp(s - SLOT_MIN, 0, 1);
  return 1;
}

/** 프레임 독립 지수 보간 계수 */
function ease(rate: number, dt: number) {
  return 1 - Math.exp(-rate * dt);
}

function mod(i: number, n: number) {
  return ((i % n) + n) % n;
}

/* ── 컴포넌트 ──────────────────────────────────────────────── */

interface StackCarouselProps {
  entries: StackEntry[];
  /** 상세 드로어가 열려 있으면 true — 스크롤·호버·자동 스크롤 정지 */
  paused: boolean;
  onOpen: (entry: StackEntry) => void;
}

interface DragState {
  id: number;
  startY: number;
  startTarget: number;
  active: boolean;
  samples: { t: number; y: number }[];
}

type HoverSource = 'pointer' | 'focus' | 'intro';

interface Sim {
  p: number;
  target: number;
  velocity: number;
  /** 커서·포커스가 올라간 카드 (절대 인덱스) */
  hovered: number | null;
  hoverSource: HoverSource;
  /** 실제로 펼쳐진 카드 — hovered 중 안전한 슬롯 범위에 있는 것만 */
  active: number | null;
  hoverNullSince: number;
  hoverBlockUntil: number;
  rehoverPending: boolean;
  introEnd: number;
  lift: number;
  liftTarget: number;
  pointer: { x: number; y: number; cx: number; cy: number; inside: boolean; mouse: boolean };
  cursor: { x: number; y: number; scale: number };
  drag: DragState | null;
  anim: Map<number, { flat: number; push: number }>;
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function StackCarousel({ entries, paused, onOpen }: StackCarouselProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const cardEls = useRef(new Map<number, HTMLDivElement>());
  const renderRef = useRef<(() => void) | null>(null);
  const leaveTimer = useRef(0);
  const suppressClick = useRef(false);

  const [geom, setGeom] = useState<Geometry | null>(null);
  const geomRef = useRef<Geometry | null>(null);
  const [base, setBase] = useState(0);
  const baseRef = useRef(0);
  const [autoOn, setAutoOn] = useState(() => !prefersReducedMotion());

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
    p: 0,
    target: 0,
    velocity: 0,
    // 첫 진입: 맨 앞(i=0)의 표지 카드를 펼친 상태로 시작
    hovered: entries[0]?.kind === 'cover' ? 0 : null,
    hoverSource: 'intro',
    active: null,
    hoverNullSince: 0,
    hoverBlockUntil: 0,
    rehoverPending: false,
    introEnd: 0,
    lift: 0,
    liftTarget: 0,
    pointer: { x: -9999, y: -9999, cx: -9999, cy: -9999, inside: false, mouse: false },
    cursor: { x: -9999, y: -9999, scale: 0 },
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

      if (s.introEnd === 0) s.introEnd = now + INTRO_MS;
      if (s.hoverSource === 'intro' && s.hovered !== null && now > s.introEnd && !pausedRef.current) {
        s.hovered = null;
      }
      if (s.hovered !== null && !cardEls.current.has(s.hovered)) s.hovered = null;

      const dragging = s.drag?.active ?? false;

      /* 펼칠 카드: 화면 안의 안전한 슬롯에 있을 때만 */
      s.active = null;
      if (s.hovered !== null && !dragging) {
        const sh = s.hovered - s.p;
        if (sh >= HOVER_MIN && sh <= HOVER_MAX) s.active = s.hovered;
      }
      const engaged = s.active !== null || dragging || pausedRef.current;

      if (autoRef.current && !engaged && !document.hidden) s.target += AUTO_SPEED * dt;
      if (!dragging && s.velocity !== 0) {
        s.target += s.velocity * dt;
        s.velocity *= Math.exp(-dt * 4);
        if (Math.abs(s.velocity) < 0.02) s.velocity = 0;
      }
      s.target = clamp(s.target, s.p - MAX_LEAD, s.p + MAX_LEAD);
      s.p += (s.target - s.p) * (reduce ? 1 : ease(dragging ? 26 : 9, dt));

      const nextBase = Math.floor(s.p);
      if (nextBase !== baseRef.current) {
        baseRef.current = nextBase;
        setBase(nextBase);
      }

      if (s.rehoverPending && now > s.hoverBlockUntil && Math.abs(s.target - s.p) < 0.02) rehover();

      /* 펼친 카드 기준: 앞쪽 카드를 밀어낼 거리(push)와 전체 들어올림(lift) */
      let push = 0;
      if (s.active !== null) {
        const sh = s.active - s.p;
        const topH = slotTop(g, sh);
        const bottomH = topH + g.cardH * scaleAt(slotZ(g, sh));
        push = clamp(bottomH + REVEAL_GAP - slotTop(g, sh - 1), 0, g.height * MAX_PUSH_RATIO);

        const need = bottomH - (g.height - BOTTOM_MARGIN);
        let lift = Math.max(s.liftTarget, need);
        if (s.hoverSource === 'pointer' && s.pointer.inside) {
          // 들어올려도 커서가 카드 밖으로 빠지지 않게 (호버 떨림 방지)
          lift = Math.min(lift, bottomH - s.pointer.y - 24);
        }
        lift = Math.min(lift, topH - 16, g.height * MAX_LIFT_RATIO);
        s.liftTarget = Math.max(0, lift);
        s.hoverNullSince = 0;
      } else {
        if (s.hoverNullSince === 0) s.hoverNullSince = now;
        if (now - s.hoverNullSince > LIFT_RELEASE_MS) s.liftTarget = 0;
      }

      const k = reduce ? 1 : ease(7.5, dt);
      s.lift += (s.liftTarget - s.lift) * k;

      for (const i of cardEls.current.keys()) {
        let a = s.anim.get(i);
        if (!a) {
          a = { flat: 0, push: 0 };
          s.anim.set(i, a);
        }
        const flatTarget = i === s.active ? 1 : 0;
        const pushTarget = s.active !== null && i < s.active ? push : 0;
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
      if (s.cursor.scale < 0.02) {
        s.cursor.x = s.pointer.x;
        s.cursor.y = s.pointer.y;
      } else {
        const c = reduce ? 1 : ease(22, dt);
        s.cursor.x += (s.pointer.x - s.cursor.x) * c;
        s.cursor.y += (s.pointer.y - s.cursor.y) * c;
      }
      s.cursor.scale += ((showCursor ? 1 : 0) - s.cursor.scale) * (reduce ? 1 : ease(14, dt));
    };

    const render = () => {
      const g = geomRef.current;
      if (!g) return;
      for (const [i, el] of cardEls.current) {
        const sl = i - s.p;
        const a = s.anim.get(i) ?? { flat: 0, push: 0 };
        const z = slotZ(g, sl);
        const top = slotTop(g, sl) + a.push - s.lift;
        // 화면 y(top) 가 나오도록 원근을 역산한 3D y
        const y = g.originY + (top - g.originY) / scaleAt(z);
        const rot = g.tilt * (1 - a.flat);
        const opacity = opacityAt(sl);
        el.style.transform = `translate3d(0px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${rot.toFixed(3)}deg)`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(1000 - Math.round(sl * 10));
        el.style.visibility = opacity < 0.005 ? 'hidden' : 'visible';
        const active = i === s.active ? '1' : '0';
        if (el.dataset.active !== active) el.dataset.active = active;
      }
      const cursor = cursorRef.current;
      if (cursor) {
        const half = CURSOR_SIZE / 2;
        cursor.style.transform = `translate3d(${(s.cursor.x - half).toFixed(1)}px, ${(s.cursor.y - half).toFixed(1)}px, 0) scale(${s.cursor.scale.toFixed(3)})`;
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
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeaveWindow);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeaveWindow);
    };
  }, []);

  /* 휠: 페이지 스크롤을 막아야 하므로 non-passive 네이티브 리스너 */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (pausedRef.current) return;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? (geomRef.current?.height ?? 800) : 1;
      const delta = clamp((e.deltaY * unit) / WHEEL_PX, -1.5, 1.5);
      const s = sim.current;
      // 휠을 내리면 깊이 방향으로 전진 — 앞 카드가 아래로 빠지고 다음 카드가 다가온다
      s.target += delta;
      s.velocity = 0;
      // 움직이는 동안은 펼침을 접고, 멈춘 뒤 커서 아래 카드를 다시 펼친다
      if (s.hoverSource !== 'focus') s.hovered = null;
      s.hoverBlockUntil = performance.now() + WHEEL_HOVER_BLOCK_MS;
      s.rehoverPending = true;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  /* ── 상호작용 핸들러 ── */

  const hover = (i: number, source: HoverSource) => {
    const s = sim.current;
    if (pausedRef.current || s.drag?.active) return;
    if (source === 'pointer' && performance.now() < s.hoverBlockUntil) return;
    window.clearTimeout(leaveTimer.current);
    s.hovered = i;
    s.hoverSource = source;
  };

  const unhover = (i: number) => {
    if (pausedRef.current) return;
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => {
      const s = sim.current;
      if (s.hovered === i && s.hoverSource !== 'intro') s.hovered = null;
    }, HOVER_RELEASE_MS);
  };

  const openCard = (i: number) => {
    const list = entriesRef.current;
    if (list.length === 0) return;
    window.clearTimeout(leaveTimer.current);
    sim.current.hovered = i;
    sim.current.hoverSource = 'pointer';
    onOpenRef.current(list[mod(i, list.length)]);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || pausedRef.current) return;
    const s = sim.current;
    suppressClick.current = false;
    s.velocity = 0;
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
      d.startTarget = s.target;
      suppressClick.current = true;
      s.hovered = null;
      stageRef.current?.setPointerCapture(e.pointerId);
    }
    s.target = d.startTarget + (e.clientY - d.startY) / g.dragPx;
    d.samples.push({ t: e.timeStamp, y: e.clientY });
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > 90) d.samples.shift();
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    const d = s.drag;
    const g = geomRef.current;
    if (!d || d.id !== e.pointerId) return;
    if (d.active && g && d.samples.length >= 2) {
      const first = d.samples[0];
      const lastSample = d.samples[d.samples.length - 1];
      const dt = (lastSample.t - first.t) / 1000;
      if (dt > 0) s.velocity = clamp((lastSample.y - first.y) / dt / g.dragPx, -9, 9);
    }
    if (stageRef.current?.hasPointerCapture(e.pointerId)) stageRef.current.releasePointerCapture(e.pointerId);
    s.drag = null;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const s = sim.current;
    const step = e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' ? -1 : 0;
    if (step === 0) return;
    e.preventDefault();
    if (s.hoverSource === 'intro') s.hovered = null;
    s.target += step;
  };

  /* ── 렌더 ── */

  const n = entries.length;
  const slots: number[] = [];
  if (geom && n > 0) {
    for (let i = base + SLOT_MIN; i <= base + SLOT_MAX; i += 1) slots.push(i);
  }

  return (
    <div className="absolute inset-0" inert={paused}>
      <div
        ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="프로젝트 3D 스택 — 휠·드래그·방향키로 탐색"
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
        className="absolute inset-0 cursor-grab touch-none select-none overflow-hidden outline-none active:cursor-grabbing"
        style={{
          perspective: `${PERSPECTIVE}px`,
          perspectiveOrigin: `50% ${geom ? geom.originY : 0}px`,
        }}
      >
        {geom &&
          slots.map((i) => {
            const entry = entries[mod(i, n)];
            const label =
              entry.kind === 'cover'
                ? '00 표지 — 소개·역량·연락처 보기'
                : `No.${entry.no} ${entry.post.title} — 상세 보기`;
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
                className="stack-card absolute left-1/2 top-0 overflow-hidden rounded-[14px]"
                style={{
                  width: geom.cardW,
                  height: geom.cardH,
                  marginLeft: -geom.cardW / 2,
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
                {entry.kind === 'cover' ? <CoverCardFace /> : <ProjectCardFace entry={entry} />}
              </div>
            );
          })}

        {n === 0 && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-[var(--muted)]">
            표시할 프로젝트가 없습니다.
          </p>
        )}
      </div>

      {/* 하단 컨트롤 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-5 pb-5 sm:px-8 sm:pb-7">
        <button
          type="button"
          aria-pressed={autoOn}
          onClick={() => setAutoOn((v) => !v)}
          className="pointer-events-auto flex items-center gap-2 rounded-full border border-[var(--line)] bg-white/85 py-2 pl-3 pr-4 text-[12px] font-semibold text-[var(--ink)] shadow-[0_6px_20px_-12px_rgba(17,18,20,0.35)] backdrop-blur transition-colors hover:bg-white"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--ink)] text-white">
            {autoOn ? <Pause size={11} strokeWidth={2.6} /> : <Play size={11} strokeWidth={2.6} />}
          </span>
          Auto-scroll
          <span className="font-mono-meta text-[11px] font-medium text-[var(--muted)]">{autoOn ? 'ON' : 'OFF'}</span>
        </button>
        <p className="font-mono-meta hidden text-[11px] tracking-[0.12em] text-[var(--muted)] sm:block">
          WHEEL · DRAG · HOVER
        </p>
      </div>

      {/* 코발트 View 커서 */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-30 flex items-center justify-center rounded-full bg-[var(--cobalt)] text-[15px] font-semibold tracking-[-0.01em] text-white shadow-[0_14px_34px_-10px_rgba(37,73,232,0.7)]"
        style={{
          width: CURSOR_SIZE,
          height: CURSOR_SIZE,
          transform: 'translate3d(-9999px, -9999px, 0) scale(0)',
        }}
      >
        View
      </div>
    </div>
  );
}
