/*
 * 도구 목록. 도구를 추가하거나 고칠 때는 이 파일만 수정하면 됩니다.
 *
 * id          주소 뒤 #에 쓰이는 고유 이름. 영문 소문자·숫자·하이픈만 사용하고 서로 겹치지 않게 합니다.
 *             ("home"은 첫 화면용이라 쓸 수 없습니다.)
 * name        화면에 보이는 도구 이름
 * description 한 줄 설명
 * url         도구 주소 (https://)
 * category    분류
 * color       분류 색 (#rrggbb). 같은 분류는 같은 색을 써서 아이콘 바탕이 통일됩니다.
 *             어두운 화면용 색은 자동으로 만들어집니다. 생략하면 기본 강조색을 씁니다.
 * icon        아이콘 이름: tag, book-search, calendar-chat, scale, table-clock, calendar-check, download, compare, scan, printer
 *             (그림은 app.js의 ICONS에 있습니다. 생략하면 이름 첫 글자를 보여줍니다.)
 * source      소스 저장소 주소 (없으면 줄을 생략)
 * manual      사용 설명서 주소 (없으면 줄을 생략, 아래 메뉴에 설명서 버튼이 생긴다)
 * external    true면 창 안에 넣지 않고 새 탭에서 연다 (사이트가 iframe 삽입을 막는 경우)
 * kind        'install'이면 설치형 프로그램으로 따로 구분하고, 누르면 url로 바로 간다
 */
window.LIBTOOL_TOOLS = [
  {
    id: 'label-3621',
    name: '서가 라벨',
    description: '폼텍 3621 라벨용지에 맞춰 서가 라벨을 인쇄합니다.',
    url: 'https://jssimonlee.github.io/3621/',
    category: '장서 관리',
    color: '#a85a32',
    icon: 'tag',
    manual: 'https://cafe.naver.com/libtool/15'
  },
  {
    id: 'reg-compare',
    name: '등록번호 비교',
    description: '등록번호 목록 두 개를 비교해 교집합·합집합·한쪽에만 있는 번호를 찾아 줍니다.',
    url: 'https://comp-embed.jssimonlee.workers.dev/',
    category: '장서 관리',
    color: '#a85a32',
    icon: 'compare',
    manual: 'https://cafe.naver.com/libtool/17'
  },
  {
    id: 'hsbook',
    name: '책 소장 확인(수서용)',
    description: '도서 구입 전 ISBN으로 화성시 도서관 소장 여부를 확인합니다.',
    url: 'https://hsbook-embed.jssimonlee.workers.dev/',
    category: '수서',
    color: '#3a6ea5',
    icon: 'book-search',
    manual: 'https://cafe.naver.com/libtool/14'
  },
  {
    id: 'liblect',
    name: '강좌 검색',
    description: '도서관별 강좌를 강좌명·대상·장소·무료 여부로 검색합니다.',
    url: 'https://jssimonlee.github.io/libLect/',
    category: '강좌',
    color: '#7a5aa0',
    icon: 'calendar-chat',
    manual: 'https://cafe.naver.com/libtool/13',
    source: 'https://github.com/jssimonlee/libLect'
  },
  {
    id: 'liblect-rules',
    name: '규정 검색',
    description: '공식 이용안내와 화성시 시립도서관 운영규정에서 근거를 바로 찾습니다.',
    url: 'https://jssimonlee.github.io/libLect/#rules',
    category: '규정',
    color: '#9a7b24',
    icon: 'scale',
    manual: 'https://cafe.naver.com/libtool/13',
    source: 'https://github.com/jssimonlee/libLect'
  },
  {
    id: 'timesheet',
    name: '출근관리부',
    description: '출근관리부를 자동으로 만듭니다.',
    url: 'https://jssimonlee.github.io/timesheet',
    category: '근무 관리',
    color: '#35795a',
    icon: 'table-clock',
    manual: 'https://cafe.naver.com/libtool/12'
  },
  {
    id: 'workday',
    name: '근무일 계산',
    description: '공무직의 2개월 근무일을 계산합니다.',
    url: 'https://jssimonlee.github.io/workday',
    category: '근무 관리',
    color: '#35795a',
    icon: 'calendar-check',
    manual: 'https://cafe.naver.com/libtool/11',
    source: 'https://github.com/jssimonlee/workday'
  },
  {
    id: 'small-lib-return',
    name: '작은도서관 자동 복귀',
    description: '여러 작은도서관의 반납 도서를 한 번에 자동 복귀 처리하는 설치형 스크립트입니다. 설명서 글에서 내려받아 씁니다.',
    url: 'https://cafe.naver.com/libtool/10',
    category: '설치형',
    color: '#3f6d8e',
    icon: 'download',
    kind: 'install'
  },
  {
    id: 'shelf-scanner',
    name: '무선 서가 스캐너',
    description: '휴대전화 카메라로 책 등의 등록번호 바코드를 연속 스캔하는 안드로이드 앱입니다. 설명서 글에서 내려받아 설치합니다.',
    url: 'https://cafe.naver.com/libtool/16',
    category: '설치형',
    color: '#3f6d8e',
    icon: 'scan',
    kind: 'install'
    },
  {
    id: 'mini-printer',
    name: '미니프린터 메모 프린트',
    description: 'USB로 연결된 80mm 영수증 프린터로 메모나 띠지를 인쇄하는 프로그램입니다. 설명서 글에서 내려받아 씁니다.',
    url: 'https://cafe.naver.com/libtool/4',
    category: '설치형',
    color: '#3f6d8e',
    icon: 'printer',
    kind: 'install'
  }
];
