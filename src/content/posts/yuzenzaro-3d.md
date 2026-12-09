---
id: yuzenzaro-3d
title: 유전자로 — 24개 SNP 원문 팩트체크와 3D DNA 역유전체 웹앱
date: 2026-10-28
category: 유전자로
genre: bioinfo
tags: [React, Three.js, FastAPI, SNP검증, B2C웹앱]
links: [dev-workflow, fitif-service]
metric: 24 SNPs 원문 검증
summary: 접근성이 낮은 유전체 변이 정보를 성격·표현형 질문에서 출발해 3D DNA 이중나선과 근거 기반 RAG로 탐색하는 개인 프로젝트
---

## 기획 의도: 전문 바이오 데이터의 접근성 장벽 해소
유전체(DTC) 정보는 전문 용어가 많아 일반 사용자가 쉽게 다가가기 어렵습니다. 반대로 친숙한 성격·생활 특성에서 출발해 관련 유전 변이를 거꾸로 탐색하는 **역유전체 UX**를 설계했습니다.

## AI 환각을 차단한 원문 전수 팩트체크
- 초기 탐색에는 AI를 활용하되, 최종 DB(`gene_master`)에 탑재한 **24개 SNP의 `rs_id`, PubMed ID, GRCh38 게놈 좌표**는 1차 문헌과 공공 DB에서 전수 대조 검증했습니다.
- **3D 인터랙션:** `React` + `Three.js`로 선택한 변이 위치를 3D DNA 이중나선 위에서 회전·클릭 탐색할 수 있게 구현했습니다.
- **근거 범위 제한 RAG:** `FastAPI` + `PostgreSQL` + 로컬 LLM을 연결해 검증된 논문 근거 안에서만 쉬운 설명을 제공하도록 설계했습니다.
