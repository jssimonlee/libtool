(function () {
  'use strict';

  var LOAD_TIMEOUT_MS = 12000; // 이 시간 안에 로드가 끝나지 않으면 안내를 띄운다.
  var MAX_RECENT = 4;
  var APP_NAME = '도서관 툴';
  var HOME = 'home';

  var tools = window.LIBTOOL_TOOLS || [];
  var byId = new Map(tools.map(function (t) { return [t.id, t]; }));

  function $(id) { return document.getElementById(id); }
  var backdrop = $('app-backdrop');
  var workspace = $('app-workspace');
  var search = $('app-search');
  var nav = $('app-nav');
  var tablist = $('app-tabs');
  var current = $('app-current');
  var panels = $('app-panels');
  var home = $('panel-home');
  var live = $('app-live');
  var menuToggle = $('menu-toggle');
  var menuFab = $('menu-fab');
  var themeToggle = $('theme-toggle');
  var narrow = window.matchMedia('(max-width: 800px)');

  /* ---------- 저장소 ----------
   * github.io의 다른 도구와 같은 출처를 쓰므로 키에 접두어를 붙인다.
   * 저장소가 막힌 환경에서는 저장만 안 되고 나머지는 동작한다. */
  function load(key, fallback) {
    try {
      var raw = localStorage.getItem('libtool:' + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('libtool:' + key, JSON.stringify(value)); } catch (e) { /* 무시 */ }
  }
  function loadIds(key) {
    var ids = load(key, []);
    return Array.isArray(ids) ? ids.filter(function (id) { return byId.has(id); }) : [];
  }

  /* ---------- 상태 ---------- */
  var favorites = loadIds('favorites');
  var recent = loadIds('recent');
  var openTabs = []; // { id, panel, frame, timer, reload }
  var active = HOME;

  /* ---------- DOM 도우미 ---------- */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'text') node.textContent = v;
      else if (k === 'onclick') node.addEventListener('click', v);
      else node.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  // 모든 아이콘은 24x24 칸에 선으로 그린다.
  var ICONS = {
    // 도구 아이콘 (tools.js의 icon 값)
    'tag': 'M3.500 4.500v7.200a2 2 0 0 0 .6 1.400l7.400 7.400a2 2 0 0 0 2.800 0l6.200-6.200a2 2 0 0 0 0-2.800l-7.400-7.400a2 2 0 0 0-1.400-.6H4.500a1 1 0 0 0-1 1zM8 8h.01',
    'book-search': 'M12 6.500C10 5 7 4.500 3 4.500v13c4 0 7 .5 9 2M12 6.500C14 5 17 4.500 21 4.500V10M12 6.500v13M17 12.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.200 17.700l2.300 2.300',
    'calendar-chat': 'M20 10V6.500A1.500 1.500 0 0 0 18.500 5h-13A1.500 1.500 0 0 0 4 6.500v12A1.500 1.500 0 0 0 5.500 20H9M4 9.500h16M8 3v4M16 3v4M13 13h7a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-3.500L14 21v-2h-1a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z',
    'table-clock': 'M20 10V5.500A1.500 1.500 0 0 0 18.500 4h-14A1.500 1.500 0 0 0 3 5.500v12A1.500 1.500 0 0 0 4.500 19H10M3 9h17M3 14h7.500M9 9v10M17 12.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM17 14.800V17l1.600 1',
    'calendar-check': 'M5.500 5h13A1.500 1.500 0 0 1 20 6.500v12a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500v-12A1.500 1.500 0 0 1 5.500 5zM4 9.500h16M8 3v4M16 3v4M8.800 14.600l2.200 2.200 4.200-4.200',
    'scale': 'M12 3.500v17M8 20.500h8M12 6H5m7 0h7M5 6l-2.500 6a3.500 3.500 0 0 0 5 0L5 6zM19 6l-2.500 6a3.500 3.500 0 0 0 5 0L19 6z',
    'download': 'M12 4v10.500M7 10.500l5 5 5-5M4.500 19.500h15',
    'compare': 'M8 4.500H5.500A1.500 1.500 0 0 0 4 6v12a1.500 1.500 0 0 0 1.500 1.500H8M16 4.500h2.500A1.500 1.500 0 0 1 20 6v12a1.500 1.500 0 0 1-1.500 1.500H16M8 9h3M8 13h3M13 9h3M13 13h3',
    'printer': 'M7 8V4.500h10V8M7 17.500H5.500A1.500 1.500 0 0 1 4 16v-5.500A1.500 1.500 0 0 1 5.500 9h13A1.500 1.500 0 0 1 20 10.500V16a1.500 1.500 0 0 1-1.500 1.500H17M7 14h10v6.500H7z',
    'scan': 'M4 8V5.500A1.500 1.500 0 0 1 5.500 4H8M16 4h2.500A1.500 1.500 0 0 1 20 5.500V8M20 16v2.500a1.500 1.500 0 0 1-1.500 1.500H16M8 20H5.500A1.500 1.500 0 0 1 4 18.500V16M4 12h16'
  };
  var ICON_HOME = 'M4 11l8-7 8 7M6 9.500V20h4.500v-5.500h3V20H18V9.500';
  var ICON_STAR = 'M12 3.400l2.600 5.500 6 .8-4.400 4.200 1.100 6-5.300-2.900-5.300 2.900 1.100-6-4.400-4.200 6-.8z';
  var ICON_CLOSE = 'M6.500 6.500l11 11M17.500 6.500l-11 11';
  var ICON_RELOAD = 'M19.500 12a7.500 7.500 0 1 1-2.200-5.300L19.500 9M19.500 4.500V9H15';
  var ICON_NEW_TAB = 'M14 4h6v6M20 4l-9 9M18 13.500V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4.500';
  var ICON_CODE = 'M8.500 7l-5 5 5 5M15.500 7l5 5-5 5';
  var ICON_BOOK = 'M12 6.500C10 5 7 4.500 3.500 4.500v14c3.500 0 6.500.500 8.500 2M12 6.500c2-1.500 5-2 8.500-2v14c-3.500 0-6.500.500-8.500 2M12 6.500v14';
  var ICON_MOON = 'M20 14.500A8.500 8.500 0 1 1 9.500 4 7 7 0 0 0 20 14.500z';
  var ICON_SUN = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400';

  function icon(path) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('d', path);
    svg.appendChild(p);
    return svg;
  }

  // 도구 고유 색을 CSS 변수로 넘긴다. 밝은/어두운 화면별 색은 style.css의 .tinted가 만든다.
  function tint(tool) { return tool.color ? '--tool: ' + tool.color : null; }

  // 색 바탕의 도구 아이콘. 그림이 없는 도구는 이름 첫 글자를 보여준다.
  function toolIcon(tool) {
    var path = Object.prototype.hasOwnProperty.call(ICONS, tool.icon) ? ICONS[tool.icon] : null;
    return el('span', {
      'class': 'tool-icon tinted', style: tint(tool), 'aria-hidden': 'true',
      text: path ? null : Array.from(tool.name)[0]
    }, [path ? icon(path) : null]);
  }

  // 다시 그려도 키보드 포커스가 사라지지 않도록 data-key로 되찾는다.
  function redraw(container, nodes) {
    var focused = document.activeElement;
    var key = container.contains(focused) ? focused.getAttribute('data-key') : null;
    container.replaceChildren.apply(container, nodes.filter(Boolean));
    if (key) {
      var next = container.querySelector('[data-key="' + key + '"]');
      if (next) next.focus({ preventScroll: true });
    }
  }

  /* ---------- 목록 ---------- */
  function isFavorite(id) { return favorites.indexOf(id) !== -1; }
  function findTab(id) { return openTabs.find(function (t) { return t.id === id; }); }

  function normalize(s) { return s.normalize('NFC').toLowerCase(); }

  // 검색어에 맞는 도구. 즐겨찾기가 앞에 온다.
  function visibleTools() {
    var words = normalize(search.value).split(/\s+/).filter(Boolean);
    var matched = tools.filter(function (t) {
      var text = normalize([t.name, t.description, t.category].join(' '));
      var packed = text.replace(/\s+/g, '');
      return words.every(function (w) { return text.includes(w) || packed.includes(w); });
    });
    return matched.filter(function (t) { return isFavorite(t.id); })
      .concat(matched.filter(function (t) { return !isFavorite(t.id); }));
  }

  // 일반 클릭은 앱 안의 탭으로, Ctrl/Cmd/가운데 클릭은 브라우저 기본 동작으로 둔다.
  function toolLink(tool, attrs, key, children) {
    return el('a', Object.assign({
      href: '#' + tool.id,
      'data-key': key + tool.id,
      'aria-current': active === tool.id ? 'page' : null,
      onclick: function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        chooseTool(tool.id);
      }
    }, attrs), children);
  }

  // 설치형 프로그램은 탭으로 열지 않고 설명서·다운로드 글로 바로 간다.
  function isInstall(tool) { return tool.kind === 'install'; }
  function installLink(tool, attrs, key, children) {
    return el('a', Object.assign({
      href: tool.url, target: '_blank', rel: 'noopener',
      'data-key': key + tool.id,
      onclick: function () { closeDrawer(); }
    }, attrs), children);
  }

  function favoriteButton(tool, key) {
    var on = isFavorite(tool.id);
    return el('button', {
      type: 'button',
      'class': 'icon-btn star',
      'data-key': key + tool.id,
      'aria-pressed': String(on),
      'aria-label': tool.name + ' 즐겨찾기',
      title: on ? '즐겨찾기 해제' : '즐겨찾기 추가',
      onclick: function () { toggleFavorite(tool.id); }
    }, [icon(ICON_STAR)]);
  }

  function renderNav() {
    var list = visibleTools();
    var web = list.filter(function (t) { return !isInstall(t); });
    var install = list.filter(isInstall);
    var query = search.value.trim();
    function navItem(t) {
      var cls = [active === t.id ? 'is-active' : '', findTab(t.id) ? 'is-open' : ''].join(' ').trim();
      var children = [
        toolIcon(t),
        el('span', { 'class': 'label', text: t.name }),
        !isInstall(t) && t.external
          ? el('span', { 'class': 'label badge', text: '새 탭' }) : null
      ];
      return el('li', { 'class': cls || null }, [
        isInstall(t)
          ? installLink(t, {
              'class': 'nav-link',
              title: t.name + ' · 설치형 프로그램 (설명서·다운로드 글로 이동)',
              'aria-label': t.name + ' 설치형 프로그램, 설명서 글로 이동 (새 탭)'
            }, 'nav-', children)
          : toolLink(t, {
              'class': 'nav-link',
              title: t.name + ' · ' + t.category,
              'aria-label': t.name + (t.external ? ' (새 탭에서 열림)' : '')
            }, 'nav-', children),
        favoriteButton(t, 'nav-star-')
      ]);
    }
    redraw(nav, [
      el('h2', { 'class': 'side-title', text: query ? '검색 결과 ' + web.length + '개' : '전체 도구' }),
      web.length ? el('ul', {}, web.map(navItem))
        : el('p', { 'class': 'empty', text: '검색 결과가 없습니다.' }),
      install.length ? el('h2', { 'class': 'side-title install-title', text: '설치형 프로그램' }) : null,
      install.length ? el('ul', {}, install.map(navItem)) : null
    ]);
  }

  function card(t) {
    return el('li', { 'class': 'card tinted', style: tint(t) }, [
      el('div', { 'class': 'card-head' }, [
        toolIcon(t),
        el('div', { 'class': 'chips' }, [
          el('span', { 'class': 'chip', text: t.category }),
          isInstall(t) ? null : (t.external ? el('span', { 'class': 'chip chip-line' }, [
            icon(ICON_NEW_TAB), el('span', { text: '새 탭에서 열림' })
          ]) : null)
        ]),
        favoriteButton(t, 'card-star-')
      ]),
      el('div', { 'class': 'card-body' }, [
        el('div', { 'class': 'card-title' }, [
          el('h3', {}, [isInstall(t)
            ? installLink(t, { 'class': 'card-link' }, 'card-', [el('span', { text: t.name })])
            : toolLink(t, { 'class': 'card-link' }, 'card-', [el('span', { text: t.name })])]),
          el('span', { 'class': 'card-go', 'aria-hidden': 'true' }, [
            el('span', { 'class': 'arrow', text: '→' })
          ])
        ]),
        el('p', { text: t.description })
      ])
    ]);
  }

  function renderHome() {
    var list = visibleTools();
    var web = list.filter(function (t) { return !isInstall(t); });
    var install = list.filter(isInstall);
    var query = search.value.trim();
    var showRecent = !query && recent.length > 0;

    redraw(home, [
      el('header', { 'class': 'hero' }, [
        el('h1', { text: APP_NAME }),
        el('p', { 'class': 'lead', text: '도서관 업무에 쓰는 도구 ' + tools.length + '개를 한곳에 모았습니다. 도구를 오가도 입력한 내용은 그대로 남습니다.' })
      ]),
      showRecent ? el('section', { 'class': 'recent' }, [
        el('div', { 'class': 'section-head' }, [
          el('h2', { text: '최근 사용' }),
          el('button', { type: 'button', 'class': 'text-btn', text: '기록 지우기', onclick: clearRecent })
        ]),
        el('ul', {}, recent.filter(function (id) { return !isInstall(byId.get(id)); }).map(function (id) {
          var t = byId.get(id);
          return el('li', {}, [
            toolLink(t, { 'class': 'recent-link' }, 'recent-', [toolIcon(t), el('span', { text: t.name })])
          ]);
        }))
      ]) : null,
      el('section', {}, [
        el('div', { 'class': 'section-head' }, [
          el('h2', { text: query ? '‘' + query + '’ 검색 결과 ' + web.length + '개' : '전체 도구' }),
          query ? el('button', { type: 'button', 'class': 'text-btn', text: '검색 지우기', onclick: function () { setQuery(''); } }) : null
        ]),
        web.length ? el('ul', { 'class': 'cards' }, web.map(card))
          : el('p', { 'class': 'empty', text: '이름, 설명, 분류에 맞는 도구가 없습니다.' })
      ]),
      install.length ? el('section', { 'class': 'install-section' }, [
        el('div', { 'class': 'section-head install-head' }, [
          el('h2', {}, [
            el('span', { text: '설치형 프로그램' }),
            el('span', { 'class': 'section-note', text: ' (내려받아 설치해서 쓰는 프로그램입니다)' })
          ])
        ]),
        el('ul', { 'class': 'cards' }, install.map(card))
      ]) : null
    ]);
  }

  function renderTabs() {
    function tab(id, label, mark) {
      var selected = active === id;
      return el('div', { 'class': 'tab' + (selected ? ' is-active' : ''), role: 'presentation' }, [
        el('button', {
          type: 'button', role: 'tab', id: 'tab-' + id, 'class': 'tab-btn',
          'data-key': 'tab-' + id, 'data-tab': id,
          'aria-selected': String(selected), 'aria-controls': 'panel-' + id,
          'aria-keyshortcuts': id === HOME ? null : 'Delete',
          'aria-label': label,
          tabindex: selected ? '0' : '-1', title: label,
          onclick: function () {
            closeDrawer();
            activate(id, 'push');
            focusActive();
          }
        }, [mark, el('span', { 'class': 'label', text: label })]),
        id === HOME ? null : el('button', {
          type: 'button', 'class': 'icon-btn tab-close', 'data-key': 'close-' + id,
          'aria-label': label + ' 탭 닫기', title: '탭 닫기',
          onclick: function () { closeTab(id); }
        }, [icon(ICON_CLOSE)])
      ]);
    }
    var count = document.getElementById('open-count');
    if (count) count.textContent = String(openTabs.length);
    var scroll = tablist.scrollTop;
    redraw(tablist, [
      tab(HOME, '홈', el('span', { 'class': 'tool-icon home-icon', 'aria-hidden': 'true' }, [icon(ICON_HOME)]))
    ].concat(openTabs.map(function (t) {
      var tool = byId.get(t.id);
      return tab(t.id, tool.name, toolIcon(tool));
    })));
    tablist.scrollTop = scroll;
    showInTablist(tablist.querySelector('.is-active'));
  }

  // scrollIntoView는 화면 밖 서랍까지 끌어올 수 있어 목록만 직접 스크롤한다.
  function showInTablist(row) {
    if (!row) return;
    var top = row.offsetTop;
    var bottom = top + row.offsetHeight;
    if (top < tablist.scrollTop) tablist.scrollTop = top;
    else if (bottom > tablist.scrollTop + tablist.clientHeight) tablist.scrollTop = bottom - tablist.clientHeight;
  }

  // 지금 보고 있는 도구의 동작 버튼 (새로고침, 설명서, 새 탭에서 열기)
  function renderCurrent() {
    var tab = findTab(active);
    var tool = byId.get(active);
    current.hidden = !tab;
    if (!tab) {
      current.replaceChildren();
      current.className = 'current-tool';
      current.removeAttribute('style');
      return;
    }
    current.className = 'current-tool tinted';
    if (tint(tool)) current.setAttribute('style', tint(tool));
    function link(key, href, text, label, title, path) {
      return el('a', {
        'class': 'side-btn', 'data-key': key, href: href, target: '_blank', rel: 'noopener',
        'aria-label': tool.name + ' ' + label, title: title
      }, [icon(path), el('span', { 'class': 'label', text: text })]);
    }
    redraw(current, [
      el('h2', { 'class': 'side-title', text: '현재 도구' }),
      el('div', { 'class': 'actions' }, [
        tool.external ? null : el('button', {
          type: 'button', 'class': 'side-btn', 'data-key': 'current-reload',
          'aria-label': tool.name + ' 새로고침', title: '새로고침 (입력한 내용이 지워질 수 있습니다)',
          onclick: function () {
            closeDrawer();
            tab.reload();
            if (narrow.matches) focusActive();
          }
        }, [icon(ICON_RELOAD), el('span', { 'class': 'label', text: '새로고침' })]),
        tool.manual ? link('current-manual', tool.manual, '설명서', '사용 설명서 (새 탭)',
          '사용 설명서 보기 (새 탭)', ICON_BOOK) : null,
        link('current-open', tool.url, '새 탭에서 열기', '새 탭에서 열기',
          tool.external ? '새 탭에서 열기' : '새 탭에서 열기 (화면이 비어 있을 때도 누르세요)', ICON_NEW_TAB)
      ])
    ]);
  }

  function render() {
    renderNav();
    renderHome();
    renderTabs();
    renderCurrent();
  }

  /* ---------- 도구 화면(iframe) ---------- */
  function createTab(tool) {
    var tab = { id: tool.id, frame: null, timer: 0 };
    // 불러오는 중 표시와 안내는 화면 위에 겹쳐 띄워 도구 높이를 줄이지 않는다.
    var loading = el('div', { 'class': 'toast loading', hidden: true }, [
      el('span', { 'class': 'spinner', 'aria-hidden': 'true' }),
      el('span', { text: '도구를 불러오는 중입니다' })
    ]);
    var notice = el('div', { 'class': 'toast notice', role: 'alert', hidden: true });

    function openLink() {
      return el('a', {
        'class': 'btn btn-primary', href: tool.url, target: '_blank', rel: 'noopener',
        'aria-label': tool.name + ' 새 탭에서 열기', text: '새 탭에서 열기'
      });
    }

    function finish() {
      clearTimeout(tab.timer);
      loading.hidden = true;
      notice.hidden = true;
    }

    // 새로고침은 iframe을 새로 만든다. 다른 출처의 화면은 reload()를 부를 수 없다.
    tab.reload = function () {
      if (tool.external) return; // 창 안에 넣을 수 없는 도구는 안내 화면만 보여준다.
      clearTimeout(tab.timer);
      if (tab.frame) tab.frame.remove();
      notice.hidden = true;
      notice.replaceChildren();
      loading.hidden = false;
      var frame = el('iframe', {
        title: tool.name,
        allow: 'fullscreen; clipboard-read; clipboard-write',
        allowfullscreen: true
      });
      frame.addEventListener('load', function () {
        if (tab.frame === frame) finish();
      });
      tab.frame = frame;
      frame.src = tool.url;
      tab.panel.appendChild(frame);
      tab.timer = setTimeout(function () {
        loading.hidden = true;
        notice.hidden = false;
        notice.replaceChildren(
          el('span', { text: '화면이 뜨지 않으면 새 탭에서 여세요.' }),
          openLink(),
          el('button', {
            type: 'button', 'class': 'icon-btn', 'aria-label': '안내 닫기', title: '안내 닫기',
            onclick: function () {
              notice.hidden = true;
              tab.panel.focus({ preventScroll: true });
            }
          }, [icon(ICON_CLOSE)])
        );
      }, LOAD_TIMEOUT_MS);
    };

    tab.panel = el('section', {
      'class': 'tool-panel', id: 'panel-' + tool.id, role: 'tabpanel',
      'aria-labelledby': 'tab-' + tool.id, tabindex: '-1'
    }, tool.external ? [
      el('div', { 'class': 'external-box' }, [
        toolIcon(tool),
        el('h2', { text: tool.name }),
        el('p', { text: '이 도구는 사이트 보안 설정 때문에 이 창 안에 넣을 수 없습니다.' }),
        el('p', { 'class': 'external-sub', text: '아래 버튼을 누르면 새 탭에서 열립니다.' }),
        openLink()
      ])
    ] : [loading, notice]);
    panels.appendChild(tab.panel);
    openTabs.push(tab);
    tab.reload();
  }

  /* ---------- 이동 ---------- */
  function syncHash(id, mode) {
    var hash = id === HOME ? '' : '#' + id;
    if (mode === 'none' || location.hash === hash) return;
    var url = hash || location.pathname + location.search;
    try {
      history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', url);
    } catch (e) {
      location.hash = hash; // 파일로 직접 열었을 때를 위한 대비
    }
  }

  // mode: 'push' 방문 기록 추가 / 'replace' 현재 기록 교체 / 'none' 주소는 그대로
  function activate(id, mode) {
    var tool = byId.get(id);
    if (!tool || isInstall(tool)) { tool = null; id = HOME; }
    if (tool && !findTab(id)) createTab(tool);
    var changed = active !== id;
    active = id;

    // display:none 대신 visibility로 숨겨 도구의 크기·스크롤·입력 상태를 유지한다.
    home.classList.toggle('is-hidden', id !== HOME);
    openTabs.forEach(function (t) { t.panel.classList.toggle('is-hidden', t.id !== id); });

    if (tool) {
      recent = [id].concat(recent.filter(function (r) { return r !== id; })).slice(0, MAX_RECENT);
      save('recent', recent);
    }
    document.title = tool ? tool.name + ' - ' + APP_NAME : APP_NAME;
    syncHash(id, mode);
    render();
    if (changed) live.textContent = (tool ? tool.name : '홈') + ' 화면';
  }

  // 목록·카드에서 도구를 고른 경우: 검색과 메뉴를 정리하고 탭으로 이동한다.
  function chooseTool(id) {
    search.value = '';
    closeDrawer();
    activate(id, 'push');
    focusActive();
  }

  // 좁은 화면에서 서랍이 닫혀 있으면 탭이 보이지 않으므로 화면 쪽으로 포커스를 보낸다.
  function focusActive() {
    var target = narrow.matches && !drawerIsOpen() ? $('panel-' + active) : $('tab-' + active);
    if (target) target.focus({ preventScroll: true });
  }

  function closeTab(id) {
    var index = openTabs.findIndex(function (t) { return t.id === id; });
    if (index === -1) return;
    var tab = openTabs[index];
    clearTimeout(tab.timer);
    tab.panel.remove();
    openTabs.splice(index, 1);
    if (active === id) {
      var next = openTabs[index] || openTabs[index - 1];
      activate(next ? next.id : HOME, 'replace');
    } else {
      render();
    }
    focusActive();
  }

  function fromHash() {
    var id = location.hash.slice(1);
    activate(id, byId.has(id) ? 'none' : 'replace');
  }

  /* ---------- 즐겨찾기·최근 ---------- */
  function toggleFavorite(id) {
    favorites = isFavorite(id)
      ? favorites.filter(function (f) { return f !== id; })
      : favorites.concat(id);
    save('favorites', favorites);
    renderNav();
    renderHome();
  }

  function clearRecent() {
    recent = [];
    save('recent', recent);
    renderHome();
    home.focus({ preventScroll: true });
  }

  /* ---------- 검색 ---------- */
  function setQuery(value) {
    search.value = value;
    renderNav();
    renderHome();
  }

  function focusSearch() {
    if (narrow.matches) openDrawer();
    else setCollapsed(false);
    search.focus();
    search.select();
  }

  search.addEventListener('input', function () {
    renderNav();
    renderHome();
  });
  search.addEventListener('keydown', function (e) {
    if (e.isComposing) return; // 한글 조합 중의 Enter는 글자 확정용
    if (e.key === 'Enter') {
      var found = visibleTools();
      var first = found.filter(function (t) { return !isInstall(t); })[0];
      if (search.value.trim() && !first && found[0]) {
        e.preventDefault();
        window.open(found[0].url, '_blank', 'noopener');
      } else if (search.value.trim() && first) {
        e.preventDefault();
        chooseTool(first.id);
      }
    } else if (e.key === 'Escape' && search.value) {
      e.preventDefault();
      e.stopPropagation();
      setQuery('');
    }
  });
  $('rail-search').addEventListener('click', focusSearch);

  /* ---------- 사이드바 ----------
   * 넓은 화면: 펼침 <-> 아이콘만 남는 레일. 좁은 화면: 서랍. */
  function drawerIsOpen() { return document.body.classList.contains('drawer-open'); }
  function isCollapsed() { return document.body.classList.contains('sidebar-collapsed'); }

  function syncMenu() {
    var drawer = narrow.matches && drawerIsOpen();
    var label = narrow.matches ? '메뉴 닫기' : isCollapsed() ? '메뉴 펼치기' : '메뉴 접기';
    menuToggle.setAttribute('aria-label', label);
    menuToggle.title = label;
    menuToggle.setAttribute('aria-expanded', String(narrow.matches ? drawer : !isCollapsed()));
    menuFab.setAttribute('aria-expanded', String(drawer));
    backdrop.hidden = !drawer;
    workspace.inert = drawer;
  }
  function setCollapsed(on) {
    // 접힌 메뉴에서는 검색어가 보이지 않으므로 목록이 걸러진 채 남지 않게 지운다.
    if (on && search.value) setQuery('');
    document.body.classList.toggle('sidebar-collapsed', on);
    save('collapsed', on);
    syncMenu();
  }
  function openDrawer() {
    document.body.classList.add('drawer-open');
    syncMenu();
  }
  function closeDrawer() {
    document.body.classList.remove('drawer-open');
    syncMenu();
  }
  function dismissDrawer() {
    closeDrawer();
    menuFab.focus();
  }

  menuToggle.addEventListener('click', function () {
    if (narrow.matches) dismissDrawer();
    else setCollapsed(!isCollapsed());
  });
  menuFab.addEventListener('click', function () {
    openDrawer();
    focusActive();
  });
  backdrop.addEventListener('click', dismissDrawer);
  narrow.addEventListener('change', closeDrawer);

  /* ---------- 테마 ---------- */
  function isDark() { return document.documentElement.dataset.theme === 'dark'; }
  function syncTheme() {
    var label = isDark() ? '밝은 화면으로' : '어두운 화면으로';
    themeToggle.replaceChildren(
      icon(isDark() ? ICON_SUN : ICON_MOON),
      el('span', { 'class': 'label', text: label })
    );
    themeToggle.setAttribute('aria-label', label);
    themeToggle.title = label;
  }
  themeToggle.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('libtool:theme', next); } catch (e) { /* 무시 */ }
    syncTheme();
  });

  /* ---------- 키보드 ---------- */
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyK') {
      e.preventDefault();
      focusSearch();
    } else if (e.key === 'Escape' && drawerIsOpen()) {
      dismissDrawer();
    }
  });

  tablist.addEventListener('keydown', function (e) {
    var id = e.target.getAttribute('data-tab');
    if (!id) return;
    var buttons = Array.from(tablist.querySelectorAll('[role="tab"]'));
    var i = buttons.indexOf(e.target);
    var next = {
      ArrowDown: (i + 1) % buttons.length,
      ArrowUp: (i - 1 + buttons.length) % buttons.length,
      Home: 0,
      End: buttons.length - 1
    }[e.key];
    if (next !== undefined) {
      e.preventDefault();
      buttons[next].focus({ preventScroll: true });
      showInTablist(buttons[next].parentNode);
    } else if (e.key === 'Delete' && id !== HOME) {
      e.preventDefault();
      closeTab(id);
    }
  });

  $('brand-link').addEventListener('click', function (e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    closeDrawer();
    activate(HOME, 'push');
    focusActive();
  });

  window.addEventListener('hashchange', fromHash);

  // 다른 창에서 바꾼 즐겨찾기·최근 기록을 맞춘다.
  window.addEventListener('storage', function (e) {
    if (e.key !== null && e.key.indexOf('libtool:') !== 0) return;
    favorites = loadIds('favorites');
    recent = loadIds('recent');
    renderNav();
    renderHome();
  });

  /* ---------- 시작 ---------- */
  if (/Mac|iPhone|iPad/.test(navigator.platform)) $('search-key').textContent = '⌘ K';
  document.body.classList.toggle('sidebar-collapsed', load('collapsed', false) === true);
  syncMenu();
  syncTheme();
  fromHash();
})();
