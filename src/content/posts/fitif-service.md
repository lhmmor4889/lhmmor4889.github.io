---
id: fitif-service
title: 식약처 DUR · KDIGO 맞춤 한식 엔진과 B2C 화면 E2E 연동
date: 2026-12-02
category: FITIF
genre: health
tags: [FastAPI, PostgreSQL, React, DUR, 맞춤식단]
links: [fitif-problem, fitif-safety-gate, yuzenzaro-3d]
metric: 5개 핵심 화면 E2E 완료
summary: 공공 식품 DB 이상치 정제와 통합 건강 API 구축으로 약물 주의·잔여 영양 허용량·맞춤 한식 3세트 추천을 실시간 연동
---

## 예측에서 끝나지 않는 행동 유도형 B2C 설계
사용자가 위험 수치만 보고 막막해하지 않도록, **신장 부담 점검 -> 식약처 DUR 용량 주의 -> 일일 잔여 안전 허용량 -> 맞춤 한식 3세트 -> KDIGO 2D 단계 변화표**까지 한 흐름으로 묶었습니다.

## 서비스 정합성 트러블슈팅
- **식품 DB 이상치 정제:** 공공 식품영양성분 DB의 극단치 때문에 비현실적인 식단이 조합되던 문제를 이상치 필터링 로직으로 차단했습니다.
- **다중 화면 실시간 동기화:** `내 정보`에서 수정한 복용약과 영양제가 식단·DUR 화면에 즉시 반영되지 않던 문제를 PostgreSQL 통합 건강 API로 해결해 원클릭 건강 수첩 저장까지 E2E 검증을 마쳤습니다.
