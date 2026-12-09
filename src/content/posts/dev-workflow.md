---
id: dev-workflow
title: AI 협업 개발과 도메인 교차검증 — SPEC 기반 빌드 워크플로우
date: 2026-12-08
category: Engineering
genre: health
tags: [SPEC명세, AI협업, 데이터검증, 아키텍처]
links: [fitif-stats, fitif-safety-gate, yuzenzaro-3d]
metric: 원문·코드 전수 교차검증
summary: 생명과학 도메인 검증 습관을 소프트웨어 개발에 이식해, Markdown 설계 명세와 교차검증으로 AI 코딩의 품질을 통제하는 방식
---

## "딸깍"이 아닌 검증 기반 빌더 워크플로우
AI 코딩 도구는 구현 속도를 획기적으로 높여주지만, 의료·바이오 도메인에서는 통계 수치나 임상 룰의 작은 환각도 치명적입니다. 그래서 다음 3단계를 작업 원칙으로 삼고 있습니다.

1. **설계 명세 선행 (`SPEC.md`):** 코드 생성 전에 데이터 스키마, 예외 처리 기준, 검증 지표를 Markdown 문서로 고정합니다.
2. **단계별 검증 (Phase Gate):** 한 번에 전체 앱을 생성하지 않고 데이터 파서 -> 모델/통계 -> UI 인터랙션 순으로 끊어 빌드와 실측 수치를 확인합니다.
3. **1차 원문·코드 대조:** 산출된 p-value, AUROC, SNP 좌표(`rs_id`, PubMed), DUR 기준은 반드시 원문과 실행 로그로 직접 교차검증한 뒤 반영합니다.
