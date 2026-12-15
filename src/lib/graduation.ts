/** 미래융합교육원 수료일 — 한국 시간(KST) 2026-12-21 00:00:00 */
const GRADUATION_AT = Date.parse('2026-12-21T00:00:00+09:00');

/**
 * 브라우저 접속 시점이 수료일 이후면 본문의 "수료 예정" 표기를 "수료"로 바꾼다.
 * 원본 마크다운은 예정 상태로 두고, 화면에 그리기 전(마크다운을 읽을 때) 적용한다.
 * 문구가 정확히 일치해야 하므로 mirae-kdt.md 의 표기를 고치면 여기도 함께 고친다.
 */
export function applyGraduation(raw: string, now: number = Date.now()): string {
  if (now < GRADUATION_AT) return raw;
  return raw
    .replaceAll('수료 예정 (2026.12.21)', '수료')
    .replaceAll('이수하고 있으며, **2026.12.21 수료 예정**입니다', '수료했습니다');
}
