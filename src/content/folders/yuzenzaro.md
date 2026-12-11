---
id: yuzenzaro
category: project
order: 2
name: 유전자로
title: 유전자로 — 정방향 유전학 기반 3D 유전체 탐색 & 로컬 LLM 코파일럿
time: 2026.09 – 2026.10
tag: 유전체
metric: 24 SNPs 원문 검증 · 3D 성좌 궤도
summary: MBTI·생활 특성·가족력(표현형)에서 출발해 관련 유전 변이를 46개 염색체 3D 궤도와 로컬 LLM(Geno Copilot)으로 역추리하는 인터랙티브 게놈 웹앱
tags: [React, Three.js, FastAPI, PostgreSQL, Ollama, RAG]
highlights:
  - 24개 SNP의 rs_id·PubMed ID·GRCh38 좌표를 1차 문헌과 대조
  - 46개(23쌍) 염색체 3D 궤도 (React · Three.js)
  - Ollama 로컬 LLM 추론 연동 (Geno Copilot)
  - FastAPI · PostgreSQL 정규화 유전체 DB (gene_master)
video: videos/yuzenzaro.mp4
links:
  - GitHub 저장소 | https://github.com/lhmmor4888/Yujeonjaro
related: [fitif, mirae-kdt]
---

# 핵심 요약

## 정방향 유전학 UX
기존 DTC 유전자 검사는 유전자 서열을 먼저 보고 통계적 확률만 알려 주는 **역방향** 방식이라 일반 사용자가 관심을 이어 가기 어렵습니다. 반대로 눈에 보이는 성격(**MBTI**), 생활 특성, 가족력이라는 **표현형**에서 출발해 관련 유전 마커를 짚어 가는 **정방향 유전학** 흐름으로 설계하고, 필요하면 전문 검사·상담으로 이어지게 했습니다.

## 핵심 기능
- **46개 염색체 3D 시각화:** 46개(23쌍) 염색체 궤도 위에 핵심 신경계 마커와 유전자 간 연결을 실시간으로 그리고, 두 사람의 궤도를 나란히 비교하는 모드도 제공합니다.
- **로컬 LLM 추론 연동 (Geno Copilot):** 대화 속 가족력·생활 단서로 관련 유전자 후보(`CNR1`, `TCF7L2`, `OXTR` 등)를 추려 카테고리별 아카이브에 쌓습니다.

# 아키텍처·데이터

## 24개 핵심 SNP 원문 대조 DB (`gene_master`)
외부 상용 API에 의존하지 않도록 `PostgreSQL` 정규화 DB에 **24개 핵심 SNP**의 `rs_id`, 한국인 참조 유전체 빈도, `PubMed ID`, `GRCh38` 좌표를 담고 `FastAPI`로 서빙합니다.

## 로컬 LLM 추론 연동 (Ollama)
민감한 유전체 데이터가 외부로 나가지 않도록 로컬 LLM(Ollama)을 썼고, DTC 결과가 통계적 확률이라는 점을 고려해 단일 유전자로 단정하거나 근거 없이 답하지 않도록 응답 범위를 제한했습니다.

## 46개 염색체 3D 시각화
`React` + `Three.js`로 염색체 궤도와 카테고리 아카이브를 브라우저에서 렌더링합니다.

# 검증 성과

## 24개 SNP 원문 대조
DB에 담은 24개 SNP의 `rs_id`, `PubMed ID`, `GRCh38` 좌표를 1차 문헌과 공공 DB(NCBI Variation Viewer 등)에서 하나씩 대조했습니다.

## 단정하지 않는 UX 흐름
단일 SNP만으로 성격·질환을 단정할 수 없다는 한계를 고려해, **표현형으로 관심을 연 뒤 후보를 좁히고 전문 검사로 연결하는 흐름**으로 설계했습니다.

# 링크
