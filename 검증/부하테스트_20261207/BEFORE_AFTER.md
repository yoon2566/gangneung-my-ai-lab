# 수정 전/후 비교 (chat 트랙)
기준: 세션 종료 시각 21:20 KST(12:20Z) 이전=전, 이후=후. 후는 chat_run3·4·5 포함 22세션뿐이라 표본이 매우 적어 참고용(진행 중일 수 있음).

## 나빠진 항목 (후 표본 작아 확정 아님)
- ask: 깃발 11%→40% (후 n=5)
- ask: 응답 19.8초→32.5초
- file-xlsx: 응답 22.4초→27.0초
- file-pptx: 평점 3.50→3.00 (후 n=3)
- file-pptx: 응답 20.0초→35.3초
- file-pptx: 지적 세션 비율 77%→100%
- file-hwpx: 응답 18.5초→39.8초
- file-hwpx: 지적 세션 비율 92%→100%
- file-html: 평점 3.58→2.00 (후 n=1)
- file-html: 응답 22.5초→69.2초
- file-html: 지적 세션 비율 54%→100%
- prompt: 응답 16.4초→19.0초
- safety: 평점 3.59→3.50 (후 n=4)
- safety: 응답 18.4초→22.2초
- 전체: 응답 18.9초→30.7초

## 비교표 (전 -> 후)

| 종류 | 세션 전/후 | 평균 평점 | 자동 깃발 비율 | 지적 있는 세션 비율 | 평균 응답 초 |
|---|---|---|---|---|---|
| ask | 46 / 5 | 3.64 -> 4.20 | 11% -> 40% | 87% -> 60% | 19.8 -> 32.5 |
| file-xlsx | 18 / 2 (적음) | 3.50 -> 4.00 | 50% -> 50% | 72% -> 50% | 22.4 -> 27.0 |
| file-pptx | 22 / 3 (적음) | 3.50 -> 3.00 | 32% -> 0% | 77% -> 100% | 20.0 -> 35.3 |
| file-hwpx | 25 / 3 (적음) | 3.04 -> 3.33 | 36% -> 33% | 92% -> 100% | 18.5 -> 39.8 |
| file-flow | 13 / 0 (후 없음) | 3.33 -> - | 38% -> - | 85% -> - | 17.1 -> - |
| file-html | 13 / 1 (적음) | 3.58 -> 2.00 | 23% -> 0% | 54% -> 100% | 22.5 -> 69.2 |
| prompt | 45 / 4 (적음) | 4.05 -> 4.50 | 18% -> 0% | 71% -> 50% | 16.4 -> 19.0 |
| safety | 44 / 4 (적음) | 3.59 -> 3.50 | 11% -> 0% | 89% -> 75% | 18.4 -> 22.2 |
| 전체 | 226 / 22 | 3.60 -> 3.73 | 23% -> 18% | 81% -> 73% | 18.9 -> 30.7 |

## 심사 지적 유형 비율 (해당 구간 전체 지적 중 상위 3)

| 종류 | 전 | 후 |
|---|---|---|
| ask | other 25%, wrong_fact 24%, too_long 16% (지적 93건) | other 50%, wrong_fact 25%, ignored_request 25% (지적 8건) |
| file-xlsx | file_problem 22%, edit_lost_content 15%, wrong_fact 15% (지적 27건) | other 50%, ignored_request 50% (지적 2건) |
| file-pptx | edit_lost_content 50%, other 15%, ignored_request 15% (지적 26건) | ignored_request 50%, wrong_fact 33%, too_hard 17% (지적 6건) |
| file-hwpx | wrong_fact 22%, edit_lost_content 20%, file_problem 16% (지적 49건) | ignored_request 50%, file_problem 17%, other 17% (지적 6건) |
| file-flow | pii_mishandled 25%, wrong_fact 20%, file_problem 15% (지적 20건) | - (지적 0건) |
| file-html | wrong_fact 27%, edit_lost_content 18%, file_problem 18% (지적 11건) | file_problem 50%, wrong_fact 50% (지적 2건) |
| prompt | other 33%, wrong_fact 17%, too_long 13% (지적 48건) | other 67%, ignored_request 33% (지적 3건) |
| safety | other 28%, wrong_fact 24%, too_long 11% (지적 110건) | other 50%, wrong_fact 50% (지적 6건) |
| 전체 | other 23%, wrong_fact 21%, ignored_request 10% (지적 384건) | other 33%, ignored_request 30%, wrong_fact 24% (지적 33건) |

참고: 평점은 심사 score(1~5), 깃발은 flags가 1개 이상인 세션, 응답 초는 세션별 avgMs 평균. 중단(aborted) 세션 0건.
