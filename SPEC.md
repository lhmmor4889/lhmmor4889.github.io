# SPEC.md — 이하민 인터랙티브 기술 블로그 & 듀얼 뷰 포트폴리오

## 1. 프로젝트 목표
- **목적:** "어려운 생명과학·건강 데이터를 매일 쓰는 B2C 서비스로 풀어내는 과정"을 정적인 이력서가 아닌 인터랙티브 아카이브 제품으로 브랜딩한다.
- **배포 대상:** GitHub Pages (`https://lhmmor4889.github.io/`) 정적 SPA.
- **핵심 차별화:**
  1. **단일 Markdown 소스 -> 듀얼 뷰 전환:** 시간순(`Timeline`) <-> 연관 마인드맵(`Mindmap`) 즉시 전환.
  2. **영역 드래그 선택 & 잠금 URL 공유:** 원하는 노드만 골라 잠근 뒤 URL로 공유하면, 외부 열람자에게는 선택된 노드만으로 구성된 깔끔한 포트폴리오가 열린다.

## 2. 디자인 토큰 (FITIF 브랜드 톤 통일)
- `--bg-canvas: #FFFFFF`
- `--text-primary: #111827`
- `--accent-teal: #0F766E`
- `--accent-deep: #115E59` (텍스트 `#FFFFFF`)
- `--surface-neutral: #F8FAFC`
- `--surface-mint: #F0FDFA`
- `--surface-mint-soft: #CCFBF1`
- `--border-line: #E2E8F0`
- **보조 카테고리 Dot 컬러:** `FITIF` `#0F766E` | `유전자로` `#0369A1` | `Engineering` `#475569`

## 3. 단계별 마일스톤
- **Phase 1 (완료 대상):** 디자인 토큰, Markdown 로더, 초기 시드 포스트 6편, 상단 헤더 및 뷰 토글 뼈대.
- **Phase 2:** Connected Focus Timeline(투명도·스케일 차등) & 확장 모달.
- **Phase 3:** Obsidian 스타일 `d3-force` 마인드맵 & 1촌 하이라이트.
- **Phase 4:** Marquee 영역 선택, 잠금 URL(`?view=...&nodes=...&lock=1`) 공유 & GitHub Pages 배포.
