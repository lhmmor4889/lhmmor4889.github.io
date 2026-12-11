/**
 * 서류 폴더 카드의 치수와 실루엣.
 * 모두 카드 너비(px) 하나에서 계산하므로, 원근으로 카드가 커지고 작아져도 비율은 그대로다.
 * 모든 폴더의 탭은 같은 자리(왼쪽 위)·같은 크기라서 스택에서 일정한 리듬으로 겹친다.
 */

export interface FolderMetrics {
  /** 본체 너비·높이 (카드 박스) */
  w: number;
  h: number;
  /** 탭 글자 크기 */
  font: number;
  /** 탭이 본체 윗변 위로 튀어나온 높이 */
  tabH: number;
  /** 탭 오른쪽 어깨(완만한 경사)의 가로 폭 */
  shoulder: number;
  /** 모서리 반경 (본체·탭 공통) */
  radius: number;
}

export function folderMetrics(w: number, h: number): FolderMetrics {
  // 탭 글씨는 원근으로 작아지는 뒤쪽 카드에서도 날짜가 읽히도록 크게(너비의 1.9%) 잡고,
  // 탭 높이는 예전 그대로(너비의 4%) 두어 뒤 카드의 제목을 더 가리지 않게 한다.
  const font = Math.max(10, w * 0.019);
  const tabH = Math.max(font * 2.1, w * 0.04);
  return {
    w,
    h,
    font,
    tabH,
    shoulder: tabH * 1.15,
    radius: Math.max(9, w * 0.018),
  };
}

/**
 * 탭 라벨 칸의 너비 (탭 글자 크기 em) — 모든 폴더가 같은 값이라 탭 크기가 일정하다.
 * 가장 긴 조합(NO. xx + '2024.04 – 2026.01' + '바이오 AI 교육' 칩)이 넘치지 않는 값. 괄호 보충은 탭에서 뗀다(entryTabTime).
 */
export const TAB_LABEL_EM = 23.2;

export interface FolderTab {
  /** 라벨 칸 왼쪽 x — 본체 글 시작선(4.2cqw)과 맞춤 */
  labelX: number;
  labelW: number;
  /** 탭 윗변이 끝나고 어깨가 시작되는 x */
  flatEnd: number;
  /** 어깨가 본체 윗변에 닿는 x (탭 전체 너비) */
  end: number;
}

export function folderTab(m: FolderMetrics, labelEm: number): FolderTab {
  const labelX = Math.max(m.radius + m.font * 0.2, m.w * 0.042);
  const labelW = labelEm * m.font;
  const flatEnd = Math.min(labelX + labelW + m.font * 0.7, m.w * 0.8);
  return { labelX, labelW, flatEnd, end: flatEnd + m.shoulder };
}

/**
 * 탭과 본체가 끊김 없이 한 장으로 이어진 폴더 실루엣.
 * 좌표계: y=0 이 본체 윗변, 탭은 위쪽(음수 y)으로 튀어나온다.
 * 왼쪽 변은 탭 꼭대기까지 곧게 올라가고, 오른쪽 어깨는 위에서 수평으로 출발해
 * 본체 윗변에 수평으로 닿는 곡선이라 둥근 윗모서리와 오목한 밑모서리가 한 번에 만들어진다.
 */
export function folderPath(m: FolderMetrics, tab: FolderTab): string {
  const { w, h, radius: r, tabH: t } = m;
  const { flatEnd: x1, end: x2 } = tab;
  const d = x2 - x1;
  const n = (v: number) => (Math.round(v * 100) / 100).toString();
  return [
    `M0 ${n(h - r)}`,
    `L0 ${n(-t + r)}`,
    `A${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(-t)}`,
    `L${n(x1)} ${n(-t)}`,
    `C${n(x1 + d * 0.5)} ${n(-t)} ${n(x1 + d * 0.5)} 0 ${n(x2)} 0`,
    `L${n(w - r)} 0`,
    `A${n(r)} ${n(r)} 0 0 1 ${n(w)} ${n(r)}`,
    `L${n(w)} ${n(h - r)}`,
    `A${n(r)} ${n(r)} 0 0 1 ${n(w - r)} ${n(h)}`,
    `L${n(r)} ${n(h)}`,
    `A${n(r)} ${n(r)} 0 0 1 0 ${n(h - r)}`,
    'Z',
  ].join(' ');
}
