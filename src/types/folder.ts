/** 스택 폴더의 카테고리 — 좌측 레일의 01 프로젝트 · 02 경력 · 교육 */
export type FolderCategory = 'project' | 'career';

export interface FolderLink {
  label: string;
  /** https://… 또는 public 기준 경로 (예: assets/docs/a.pdf) */
  href: string;
  /** (선택) 라벨 아래 한 줄 설명 */
  description?: string;
}

/** 상세 패널의 인덱스 탭 하나 — 마크다운 본문의 `# 제목` 단위 */
export interface FolderTab {
  label: string;
  /** 마크다운 */
  content: string;
}

/**
 * 폴더 한 장 = 프로젝트 하나 또는 경력 하나.
 * 원본은 src/content/folders/*.md (frontmatter + `# 탭 제목` 으로 나눈 본문).
 */
export interface FolderDoc {
  id: string;
  category: FolderCategory;
  /** 카테고리 안 순서는 time 기준 최신순으로 자동 정렬된다. order 는 시기가 완전히 같을 때만 쓰는 보조 순서 (작을수록 앞) */
  order: number;
  /** 짧은 이름 (FITIF, 우리생명과학 …) */
  name: string;
  title: string;
  /** 폴더 탭의 시기 표기 (기간·연월·근무 기간). 없으면 — */
  time?: string;
  /** 폴더 탭 칩 라벨 */
  tag: string;
  metric?: string;
  summary: string;
  tags: string[];
  /** 주요 성과 (3~4줄). 앞면에는 첫 줄만 큰 지표 아래 한 줄 설명으로 쓴다 — 나머지는 원문 보관용 */
  highlights: string[];
  /** 에디토리얼 앞면 오른쪽 FIG. 도식의 3단계 업무 흐름 (앞 3개만). 없으면 기술 태그 앞 3개로 그린다 */
  flow: string[];
  /** 프로젝트 시연 영상 경로 (public 기준, 예: videos/fitif.mp4) — 실제로 열릴 때만 영상 앞면, 아니면 에디토리얼 앞면 */
  video?: string;
  poster?: string;
  /** 경력 · 교육 폴더 앞면의 기관·현장 이미지 (public 기준, 예: images/woori-bio.jpg).
      실제로 열릴 때만 이미지 앞면, 아니면 에디토리얼 앞면. */
  image?: string;
  links: FolderLink[];
  /** 함께 볼 다른 폴더 id */
  related: string[];
  tabs: FolderTab[];
  /** 내용을 아직 채우지 않은 폴더 */
  draft: boolean;
}
