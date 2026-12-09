---
id: fitif-safety-gate
title: PatchTST 시계열 예측과 일시적 Dip 오경보 보정 (임상 안전 게이트)
date: 2026-11-18
category: FITIF
genre: health
tags: [PyTorch, PatchTST, SHAP, KDIGO, 트러블슈팅]
links: [fitif-stats, fitif-service, dev-workflow]
metric: AUROC 0.8049 · Dip 238건 보정
summary: 환자 단위 5-Fold 검증으로 PatchTST를 채택하고, 약물 초기 일시적 eGFR 하락(Dip) 238건을 임상 룰로 보정해 Brier 오차를 개선
---

## 환자 단위 5-Fold GroupKFold 공정 비교
동일 환자가 학습과 검증에 섞이는 데이터 누수를 차단하기 위해 환자 ID 기준 5-Fold GroupKFold를 적용했습니다. 5종 모델 비교 결과 **PatchTST가 AUROC 0.8049, F1 0.4750, MAE 5.977, R² 0.7558**로 전 지표 단독 1위를 기록했습니다.

> 특히 임상 개입이 시급한 **중등도~고위험군(G3~G5)에서 MAE 5.15~6.28**로 가장 높은 정밀도를 확인했습니다.

## 트러블슈팅: 과잉 경보 통제와 설명 가능성(SHAP)
- **문제:** 고위험군 미탐지를 막기 위해 민감도를 높이자 약물·혈압 조절 초기의 일시적 eGFR 하락(Dip)까지 위험 경보로 잡히는 이슈가 발생했습니다.
- **해결:** 임상 가이드라인 기반 **일시적 Dip 감쇠 룰(`×0.75`)**과 KDIGO 3단계 하드 가드(`Safe 56.6%` / `Caution 25.2%` / `Hold 18.2%`)를 후처리 게이트로 결합했습니다.
- **성과:** 일시적 하락 **238건 보정**, Brier Score `0.1692 -> 0.1656` 및 ECE `0.2171 -> 0.2118` 개선. Global SHAP 분석에서도 1위 변수(`종합 신장 대사부하 지수 1.588`)가 사전 통계 결과와 일치했습니다.
