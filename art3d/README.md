# 카드 그림 3D 장면

홈의 "오늘의 센터" 첫 카드와 센터소개의 "주요 추진 전략" 카드에 들어가는 그림입니다.
모든 장면은 `render.html` 하나에서 만들어집니다. 받침, 빛, 카메라 각도, 색표가 같아서 한 세트로 보입니다.

## 장면 (kind)

| kind | 쓰는 곳 | 내용 |
|---|---|---|
| `residency` | 홈 첫 카드: 입주모집 공지 | 2층 입주 건물, 앞마당 사람들 |
| `recruitment` | 홈 첫 카드: 그 밖의 모집 공지 | 발표 무대와 객석, 주황 빈 의자 하나 |
| `education` | 센터소개: 스타트업 창업교육 | 단면 교실, 칠판의 성장 그래프 |
| `ai` | 센터소개: 생성형 AI·바이브 코딩 | 큰 노트북 화면의 대화와 결과물, 시제품 블록 |
| `network` | 센터소개: 창업네트워크 강화 · 프로그램: 기업 교류·투자 연계 | 원탁에 모인 사람들, 위에 떠 있는 연결망 |
| `commercialization` | 프로그램: 선택형 사업화 지원 | 3D 프린터 작업대, 전시 부스의 완성 제품, 포장 상자와 성장 막대 |
| `mentoring` | 프로그램: 맞춤형 전문가 멘토링 | 마주 앉은 멘토와 기업 대표, 화이트보드 체크리스트, 말풍선 |

지원 프로그램 화면(`/programs`)과 홈 "지원 프로그램"은 `lib/support-programs.ts` 의 `art` 로 장면을 고릅니다
(입주 사무 공간 `residency`, 창업교육 `education`, 바이브 코딩·지식재산 `ai`, 사업화 `commercialization`, 교류·투자 `network`, 멘토링 `mentoring`).
관리자가 등록한 개별 프로그램은 분류·제목의 낱말로 장면을 자동으로 고릅니다(`programArt`).
| `city` | 홈 첫 화면 | 위 장면들을 줄여 모은 "창업 도시" (뒤: 졸업 거리 고층 빌딩) |

`city` 는 가로 1600px(장당 약 165KB)로 저장됩니다. 건물 이름표 위치는 `render.html` 의 `ANCHORS` 를 촬영할 때 계산해 `window.__hotspots` 로 보여 줍니다(이미지 기준 %).
도시 장면을 바꿔 다시 찍었다면, 이 값을 `app/components/site/CityMap.tsx` 의 `SPOTS` 에도 맞춰 넣어야 합니다.

## 장면마다 세 장 (mode)

| mode | 언제 보이나 |
|---|---|
| `day` | 밝은 화면 기본 |
| `lit` | 밝은 화면에서 카드에 마우스를 올렸을 때 (불·화면이 켜짐) |
| `night` | 어두운 화면 |

결과 파일: `public/art/{kind}-{mode}.webp` (가로 900px, 장당 약 40~55KB)

## 다시 찍는 법

1. 개발 서버를 켭니다: `npm run dev`
2. 브라우저에서 `http://localhost:3000/api/art3d?kind=residency&mode=day` 를 엽니다.
   (이 주소는 개발 서버에서만 열리고, 배포된 사이트에서는 404입니다.)
3. 화면 위에 "완료"가 뜨면 개발자 도구 콘솔에서 `await __save()` 를 실행합니다.
   `public/art/residency-day.webp` 로 저장됩니다.
4. kind와 mode를 바꿔 가며 필요한 장만 다시 찍습니다.

새 장면을 추가할 때는 `render.html` 의 `SCENES` 에 함수를 하나 더 만듭니다. 이어서 `app/api/art3d/route.ts` 의 이름 검사(`NAME`)와 `app/components/site/GeometryArt.tsx` 의 kind 목록에 추가합니다.
three.js는 CDN(jsdelivr, three@0.170.0)에서 불러오므로, 찍을 때 인터넷 연결이 필요합니다.
