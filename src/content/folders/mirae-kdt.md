---
id: mirae-kdt
category: career
order: 1
name: 미래융합교육원
title: 미래융합교육원 — 건양대학교병원 바이오메디컬 인공지능 과정 수료
time: 2026.06 – 2026.12
tag: 바이오 AI 교육
metric: 의료 시계열·LLM/RAG · FITIF 구현
summary: 건양대학교병원 협력 바이오메디컬 AI 과정에서 CGM-EMR 15분 타임 버킷 파이프라인과 PatchTST·RAG를 실습하고, Git/API 협업 규격으로 웹 서비스를 구현
tags: [Python, R, PostgreSQL, FastAPI, PatchTST, Milvus/RAG]
image: images/mirae-kdt.jpg
flow:
  - CGM·EMR 비정형 데이터
  - 15분 타임 버킷 · PostgreSQL
  - PatchTST · Milvus RAG
highlights:
  - 건양대학교병원 협력 바이오메디컬 AI 과정 수료
  - CGM–EMR 15분 타임 버킷 동기화·보간 & PostgreSQL 구축
  - FastAPI · PatchTST · Milvus RAG 기반 의사결정지원 구현
  - 노션 API/DB 규격 사전 문서화 · Git 브랜치 룰 협업
related: [fitif, yuzenzaro, laidd-bio, woori-bio]
---

# 핵심 요약

## 교육 개요
2026.01 분자진단 실무에서 퇴직한 직후, 2026.02 – 2026.05 한국제약바이오협회 **LAIDD(AI 신약개발·생물정보학) 온라인 과정**으로 Python·R·BLAST 기초를 다졌습니다. 이어서 바이오 도메인 지식을 실제 동작하는 의료 소프트웨어로 구현하기 위해 **건양대학교병원 협력 미래융합교육원 바이오메디컬 인공지능 과정**(2026.06 – 2026.12)을 수료했습니다.

## 주요 성과
- 이종 의료 데이터(**연속혈당측정(CGM) 고주파 수치 + 비정형 EMR 기록**)를 **15분 단위 타임 버킷**으로 동기화하고 임상 보간 규칙 작성
- `FastAPI` + `PostgreSQL` + `PatchTST` + `RAG`를 결합한 당뇨·신장 관리 의사결정지원 프로토타입(**FITIF**) 구현
- 팀 협업 초기의 충돌을 줄이기 위해 **노션에 API·DB 컬럼 규격을 미리 문서화하고 Git 브랜치 규칙**을 정함

# 교육 과정·실습

## 1. 의료 시계열 데이터 엔지니어링
수 분 단위로 쌓이는 CGM 데이터와 불규칙한 식사·복약·혈액검사(EMR) 기록을 합칠 때 생기는 결측·왜곡을 줄이기 위해, **15분 타임 버킷(Time Bucket)**과 임상 유효 범위 내 **선형 보간·Forward Fill** 기준을 설계해 `PostgreSQL` 스키마를 구축했습니다.

## 2. AI 모델링 · 백엔드 · RAG 연동
사전 통계 검증(R·Python), 시계열 딥러닝(`PatchTST`)·XAI(`SHAP`) 모델링과 `FastAPI` 백엔드, **Milvus 벡터 DB 기반 RAG 지식 검색 시스템 연동**을 실습했습니다.

## 3. 규격 중심 팀 협업 (AX 프로세스)
프론트–백엔드 간 컬럼명·데이터 형식 불일치와 브랜치 충돌을 막기 위해 구현 전 API 입출력 규격과 DB 컬럼 기준을 표로 선행 합의하고, 개인 브랜치 검수 후 병합하는 워크플로우를 적용했습니다.

# 검증 성과

## Wet-lab 경험을 Dry-lab 작업으로 옮기기
실험실 데이터의 오차·결측 특성을 반영한 전처리 기준을 코드로 옮겼고, 교육 기간 중 **유전자로(24-SNP 3D 뷰어)**와 **FITIF(당뇨·신장 CDSS)** 두 웹 서비스를 직접 설계·구현했습니다.

# 링크
