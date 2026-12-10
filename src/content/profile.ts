import type { PostGenre } from '../types/node';

/**
 * 표지 카드(00 · COVER) 드로어에 들어가는 소개·역량·자격·연락처.
 * 모든 항목은 src/content/posts/*.md 에 적힌 사실만 옮겨 적는다. (수치·경력 창작 금지)
 */

export interface Competency {
  genre: PostGenre;
  title: string;
  points: string[];
  /** 근거가 되는 프로젝트 글 id */
  projectIds: string[];
}

export interface ExperienceItem {
  org: string;
  period: string;
  detail: string;
}

export interface CredentialItem {
  name: string;
  detail: string;
}

export interface ContactItem {
  label: string;
  value: string;
  href: string;
}

export const PROFILE = {
  brand: 'LEE / HM.',
  name: '이하민',
  slogan: '어려운 생명과학·건강 데이터를 매일 쓰는 B2C 서비스로 풀어냅니다.',
  intro: [
    '생명과학·바이오산업자원학을 전공하고, BSL-2 분자진단실 구축·운영과 GMP 품질 현장을 거치며 표준 절차(SOP)와 검증 중심으로 일하는 방식을 익혔습니다.',
    '그 검증 습관을 소프트웨어 개발에 옮겨, 임상 코호트·유전체 변이처럼 접근하기 어려운 데이터를 일반 사용자가 매일 쓰는 B2C 서비스로 설계하고 구현합니다.',
  ],
  competencies: [
    {
      genre: 'diagnosis',
      title: '분자진단',
      points: [
        'BSL-2 실험실 구축 및 SOP·GMP 기준 문서 작성·정비',
        '조류 AI·구제역 qPCR/PCR 분자진단과 KAHIS 보고 연계',
        '농림축산검역본부 정도관리·숙련도 평가 만점',
      ],
      projectIds: ['bio-qpcr-kahis'],
    },
    {
      genre: 'bioinfo',
      title: '유전체',
      points: [
        '24개 SNP의 rs_id·PubMed ID·GRCh38 좌표 원문 전수 대조 검증',
        'React·Three.js 3D DNA 이중나선 기반 역유전체 탐색 UX',
        '검증된 논문 근거 범위 안에서만 설명하는 RAG (FastAPI·PostgreSQL·로컬 LLM)',
      ],
      projectIds: ['yuzenzaro-3d'],
    },
    {
      genre: 'health',
      title: '헬스케어 데이터',
      points: [
        '국내외 3대 오픈 코호트 23,349행 통합 정제',
        'R·Python 사전 통계 검증 (Kruskal-Wallis · LMM · VIF)',
        'PatchTST 예측(AUROC 0.8049)과 KDIGO·식약처 DUR 기반 안전 게이트',
      ],
      projectIds: ['fitif-problem', 'fitif-stats', 'fitif-safety-gate', 'fitif-service'],
    },
  ] satisfies Competency[],
  experience: [
    {
      org: '우리생명과학',
      period: '1년 10개월',
      detail: 'BSL-2 분자진단실 구축 · 가축전염병 qPCR/PCR 진단 · KAHIS 보고',
    },
    {
      org: '한국야쿠르트',
      period: 'GMP 인턴 · 4개월',
      detail: 'GMP 생산·품질 현장 · MES/ERP/SAP 현장 피드백',
    },
    {
      org: '프레시코',
      period: '스마트팩토리 현장',
      detail: '현장 작업 흐름과 MES/ERP/SAP 간 괴리 파악 · 개선 피드백',
    },
  ] satisfies ExperienceItem[],
  credentials: [
    { name: '종자기사', detail: '국가기술자격' },
    { name: 'KGCP', detail: '의약품 임상시험 관리기준 교육 수료' },
    { name: '생명윤리(IRB)', detail: '교육 수료' },
  ] satisfies CredentialItem[],
  contacts: [
    { label: 'GitHub', value: 'github.com/lhmmor4889', href: 'https://github.com/lhmmor4889' },
    { label: 'Portfolio', value: 'lhmmor4889.github.io', href: 'https://lhmmor4889.github.io/' },
  ] satisfies ContactItem[],
};
