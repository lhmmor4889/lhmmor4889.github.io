/**
 * 표지(00) 와 우측 상단 ABOUT & CONTACT 서랍에 들어가는 소개·학력·자격·기술 스택·워크플로우·수상·연락처.
 * 모든 항목은 사용자가 확인한 이력서 사실과 src/content/folders/*.md 에 적힌 사실만 옮겨 적는다. (수치·경력 창작 금지)
 * 연락처는 이메일만 공개한다 — 휴대폰 번호는 넣지 않는다.
 * 비어 있는 자리(이력서 PDF)는 확인된 내용으로 직접 채운다 — 비어 있으면 화면에서 숨긴다.
 */

/** 표지 FIG. 00 도식 아래 3단계 라벨 */
export interface CoverStep {
  no: string;
  label: string;
}

export interface EducationItem {
  name: string;
  detail: string;
  period: string;
}

export interface CredentialItem {
  name: string;
  detail: string;
  /** 취득·수료 연월 또는 교육 기간 — 모르면 비워 둔다 */
  date?: string;
}

export interface StackGroup {
  key: 'wet' | 'dry';
  title: string;
  caption: string;
  items: { name: string; detail: string }[];
  /** 근거가 되는 폴더 id */
  folderIds: string[];
}

export interface WorkflowStep {
  title: string;
  detail: string;
}

export interface AwardItem {
  /** 수상 연월 */
  date: string;
  name: string;
  /** 수상 내용 */
  detail: string;
}

export interface ContactItem {
  label: string;
  /** href 가 비어 있으면 화면에서 숨긴다 */
  value: string;
  href: string;
}

export const PROFILE = {
  brand: 'LEE / HM.',
  name: '이하민',
  slogan: '어려운 생명과학·건강 데이터를 실무와 일상에서 바로 쓰는 서비스로 풀어냅니다.',
  intro: [
    '바이오산업자원공학을 전공하고, BSL-2 분자진단실 구축·운영과 GMP 품질 현장을 거치며 표준 절차(SOP)와 검증 중심으로 일하는 방식을 익혔습니다.',
    '그 검증 습관을 데이터 엔지니어링과 AI 파이프라인으로 옮겨, 임상 코호트·연속혈당·유전체 변이처럼 다루기 어려운 데이터를 정제하고 모델링해 의사결정지원(CDSS)과 디지털 헬스케어 서비스로 구현합니다.',
  ],
  /** 표지 폴더 문구 (피그마 표지 시안 — 딥 포레스트 차콜 & 애시드 라임) */
  cover: {
    eyebrow: 'FROM SIGNAL TO SERVICE',
    /** 두 줄 — 1줄 흰색, 2줄 라임 */
    headline: ['복잡한 과학을,', '일상의 선택으로.'],
    /** 서브 카피 — 줄마다 끊어 쓴다 */
    sub: ['생명과학과 건강 데이터를 해석해', '누구나 일상에서 쓸 수 있는 서비스로 풀어냅니다.'],
    figure: { label: 'FIG. 00', caption: 'SIGNAL → SERVICE' },
    steps: [
      { no: '01', label: '관찰' },
      { no: '02', label: '해석' },
      { no: '03', label: '활용' },
    ] satisfies CoverStep[],
    field: 'LIFE SCIENCE × HEALTH DATA',
  },
  education: [
    { name: '세종대학교 바이오산업자원공학과', detail: '졸업', period: '2015.03 – 2021.02' },
  ] satisfies EducationItem[],
  credentials: [
    { name: '종자기사', detail: '국가기술자격 · 한국산업인력공단', date: '2022.06' },
    { name: 'LAIDD AI 신약개발·생물정보학 과정', detail: '한국제약바이오협회 · 온라인 교육 수료', date: '2026.02 – 2026.05' },
  ] satisfies CredentialItem[],
  stack: [
    {
      key: 'wet',
      title: 'Wet-lab',
      caption: '현장 실험·품질',
      items: [
        { name: 'BSL-2', detail: '분자진단실 구축·운영 · 생물안전 통제' },
        { name: 'qPCR / PCR', detail: '조류 AI·구제역 병성감정 · Bio-Rad CFX96' },
        { name: 'SOP · MSDS', detail: '분석 절차·시약 안전 문서 표준화' },
        { name: 'KAHIS', detail: '국가가축방역통합시스템 보고 연계' },
        { name: 'HPLC · GMP', detail: '품질실험 지원' },
        { name: 'MES · ERP · SAP', detail: '스마트팩토리 현장 피드백' },
      ],
      folderIds: ['woori-bio', 'hy-gmp'],
    },
    {
      key: 'dry',
      title: 'Dry-lab',
      caption: '데이터·모델·서비스',
      items: [
        { name: 'R · Python', detail: 'Kruskal-Wallis · LMM · VIF 사전 통계 검증' },
        { name: 'PyTorch', detail: 'PatchTST 시계열 예측 · SHAP 설명' },
        { name: 'FastAPI · PostgreSQL', detail: '통합 건강 API · 근거 DB' },
        { name: 'React · Three.js', detail: '서비스 화면 · 46개 염색체 3D 궤도' },
        { name: 'Ollama · RAG', detail: '로컬 LLM 연동 · 근거 검색과 출처 표시 · Milvus 실습' },
      ],
      folderIds: ['fitif', 'yuzenzaro', 'mirae-kdt', 'laidd-bio'],
    },
  ] satisfies StackGroup[],
  workflow: [
    {
      title: '설계 명세 선행 (SPEC.md)',
      detail: '코드 생성 전에 데이터 스키마, 예외 처리 기준, 검증 지표를 Markdown 문서로 고정합니다.',
    },
    {
      title: '단계별 검증 (Phase Gate)',
      detail: '한 번에 전체 앱을 생성하지 않고 데이터 파서 → 모델/통계 → UI 인터랙션 순으로 끊어 빌드와 실측 수치를 확인합니다.',
    },
    {
      title: '1차 원문·코드 대조',
      detail: '산출된 p-value, AUROC, SNP 좌표(rs_id, PubMed), DUR 기준을 원문과 실행 로그로 대조하고, 확인이 더 필요한 값은 본문에 따로 밝힙니다.',
    },
  ] satisfies WorkflowStep[],
  awards: [
    {
      date: '2018.10',
      name: '제6회 세종대학교 생명과학대학 학술제 특별상',
      detail: '녹조 기반 바이오디젤 2단계 공정 설계 (서류 심사 전체 1위)',
    },
    {
      date: '2015.10',
      name: '세종창의나눔봉사대회 최우수상',
      detail: '동대문 일대 스텐실 거리 미관 개선 6주 프로젝트',
    },
  ] satisfies AwardItem[],
  contacts: [
    // 이력서 PDF 를 public/ 에 넣고 value·href 를 채우면 링크가 열린다 (예: value: '이력서 PDF', href: 'resume.pdf')
    { label: '이력서', value: '', href: '' },
    // 공개 연락처는 이메일 하나뿐이다 (휴대폰 번호 비공개)
    { label: '이메일', value: 'lhm4888@naver.com', href: 'mailto:lhm4888@naver.com' },
    { label: 'GitHub', value: 'github.com/lhmmor4889', href: 'https://github.com/lhmmor4889' },
  ] satisfies ContactItem[],
};
