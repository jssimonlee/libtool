# 도서관 툴 (libtool)

도서관 업무용 웹 도구를 한 창 안에서 탭으로 여는 정적 웹앱입니다. 로그인, 서버, 데이터베이스가 없고 외부 라이브러리도 쓰지 않습니다.

## 도구 목록

| 도구 | 설명 | 분류 | 바로 열기 | 소스 |
| --- | --- | --- | --- | --- |
| [서가 라벨](https://jssimonlee.github.io/3621/) | 폼텍 3621 라벨용지용 서가 라벨 인쇄 | 장서 관리 | `#label-3621` | |
| [책 소장 확인(수서용)](https://hsbook.pages.dev/) | 구입 전 ISBN으로 화성시 도서관 소장 여부 확인 | 수서 | `#hsbook` | |
| [강좌 검색](https://jssimonlee.github.io/libLect/) | 강좌명·대상·장소·무료 여부로 강좌 검색 | 강좌 | `#liblect` | [libLect](https://github.com/jssimonlee/libLect) |
| [규정 검색](https://jssimonlee.github.io/libLect/#rules) | 공식 이용안내와 운영규정에서 근거 검색 | 규정 | `#liblect-rules` | [libLect](https://github.com/jssimonlee/libLect) |
| [출근관리부](https://jssimonlee.github.io/timesheet) | 출근관리부 자동 생성 | 근무 관리 | `#timesheet` | |
| [근무일 계산](https://jssimonlee.github.io/workday) | 2개월 근무일 계산 | 근무 관리 | `#workday` | [workday](https://github.com/jssimonlee/workday) |
| [등록번호 비교](https://comp.jssimonlee.workers.dev/) | 등록번호 목록 두 개 비교 | 장서 관리 | `#reg-compare` | |

앱 주소 뒤에 `#workday`처럼 붙이면 그 도구가 바로 열립니다.

설치형 프로그램은 전체 도구 아래에 따로 구분해 보여주며, 누르면 설명서·다운로드 글로 바로 갑니다.

| 설치형 프로그램 | 설명 | 분류 | 설명서·다운로드 |
| --- | --- | --- | --- |
| 작은도서관 자동 복귀 | 여러 작은도서관 반납 도서 자동 복귀 스크립트 | 설치형 | [카페 글](https://cafe.naver.com/libtool/10) |
| 무선 서가 스캐너 | 휴대전화로 등록번호 바코드 스캔하는 안드로이드 앱 | 설치형 | [카페 글](https://cafe.naver.com/libtool/16) |
| 미니프린터 메모 프린트 | 80mm 영수증 프린터로 메모·띠지 인쇄 | 설치형 | [카페 글](https://cafe.naver.com/libtool/4) |

## 사용법

- 카드나 왼쪽 목록에서 도구를 누르면 탭으로 열립니다. 이미 열린 도구는 그 탭으로 이동합니다.
- 탭을 오가도 입력한 내용은 유지됩니다. 탭을 닫거나, 도구를 새로고침하거나, 브라우저 페이지를 새로고침하면 사라질 수 있습니다.
- `Ctrl+K`(Mac은 `Cmd+K`)로 검색칸으로 이동하고 `Enter`로 첫 결과를 엽니다. 도구 화면 안을 클릭한 상태에서는 키 입력이 그 도구로 가므로 단축키가 동작하지 않습니다.
- 탭에 포커스가 있을 때 좌우 화살표로 이동하고 `Delete`로 닫습니다.
- 인쇄는 도구 안의 인쇄 버튼을 쓰세요.
- 화면이 비어 있으면 "새 탭에서 열기"를 누르세요.

즐겨찾기, 최근 사용, 화면 설정은 사용 중인 브라우저의 localStorage에만 저장됩니다.

## 도구 추가 방법

`tools.js`의 배열에 항목을 하나 추가합니다. 다른 파일은 고치지 않아도 됩니다.

```js
{
  id: 'my-tool',                       // 주소의 #my-tool. 영문 소문자·숫자·하이픈, 중복 금지, 'home' 사용 불가
  name: '새 도구',
  description: '한 줄 설명입니다.',
  url: 'https://example.com/',
  category: '분류',
  source: 'https://github.com/...'     // 없으면 이 줄을 생략
}
```

항목 사이의 쉼표를 확인하세요. `node --check tools.js`로 문법을 검사할 수 있습니다. `id`를 바꾸면 그 도구의 기존 바로가기 주소와 즐겨찾기가 끊깁니다.

대상 사이트가 `X-Frame-Options`나 `Content-Security-Policy: frame-ancestors`로 끼워 넣기를 막으면 앱 안에서는 보이지 않고 "새 탭에서 열기"로만 쓸 수 있습니다.

## GitHub Pages 배포 방법

1. GitHub 저장소의 `main` 브랜치 루트에 이 폴더의 파일을 올립니다. `.nojekyll`도 포함합니다.
2. 저장소의 **Settings > Pages**로 이동합니다.
3. **Source**는 `Deploy from a branch`, **Branch**는 `main`과 `/ (root)`를 고르고 저장합니다.
4. 잠시 뒤 `https://<사용자명>.github.io/<저장소명>/`에서 열립니다.

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 뼈대 |
| `style.css` | 디자인, 다크 모드, 반응형 |
| `app.js` | 탭, iframe, 검색, 즐겨찾기 등 동작 |
| `tools.js` | 도구 목록 데이터 |
| `.nojekyll` | GitHub Pages의 Jekyll 처리 끄기 |
