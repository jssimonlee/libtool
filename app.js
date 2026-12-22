(function () {
  'use strict';

  var LOAD_TIMEOUT_MS = 12000; // 이 시간 안에 로드가 끝나지 않으면 안내를 띄운다.
  var MAX_RECENT = 4;
  var APP_NAME = '도서관 툴';
  var HOME = 'home';

  var tools = window.LIBTOOL_TOOLS || [];
  var byId = new Map(tools.map(function (t) { return [t.id, t]; }));

  function $(id) { return document.getElementById(id); }
  var sidebar = $('app-sidebar');
  var backdrop = $('app-backdrop');
  var workspace = $('app-workspace');
  var search = $('app-search');
  var nav = $('app-nav');
  var tabbar = $('app-tabs');
  var panels = $('app-panels');
  var home = $('panel-home');
  var live = $('app-live');
  var menuToggle = $('menu-toggle');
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
  var openTabs = []; // { id, panel, frame, timer }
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

  function icon(path) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('d', path);
    svg.appendChild(p);
    return svg;
  }
  var ICON_STAR = 'M10 2.8l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.800 8.100l5-.7z';
  var ICON_CLOSE = 'M5.500 5.500l9 9M14.500 5.500l-9 9';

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
  function toolLink(tool, cls, key, children) {
    return el('a', {
      'class': cls,
      href: '#' + tool.id,
      'data-key': key + tool.id,
      'aria-current': active === tool.id ? 'page' : null,
      onclick: function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        chooseTool(tool.id);
      }
    }, children);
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

  function sourceLink(tool) {
    return tool.source ? el('a', {
      'class': 'source', href: tool.source, target: '_blank', rel: 'noopener',
      'aria-label': tool.name + ' 소스 보기 (새 탭)', text: '소스 보기'
    }) : null;
  }

  function renderNav() {
    var list = visibleTools();
    function group(title, items) {
      if (!items.length) return null;
      return el('section', {}, [
        el('h2', { text: title }),
        el('ul', {}, items.map(function (t) {
          var opened = Boolean(findTab(t.id));
          return el('li', { 'class': active === t.id ? 'is-active' : null }, [
            toolLink(t, 'nav-link', 'nav-', [
              el('span', { 'class': 'nav-name', text: t.name }),
              el('span', { 'class': 'nav-meta' }, [
                el('span', { text: t.category }),
                opened ? el('span', { 'class': 'opened', text: '열림' })
                  : t.external ? el('span', { 'class': 'opened', text: '새 탭' }) : null
              ])
            ]),
            sourceLink(t),
            favoriteButton(t, 'nav-star-')
          ]);
        }))
      ]);
    }
    redraw(nav, [
      group('즐겨찾기', list.filter(function (t) { return isFavorite(t.id); })),
      group('도구', list.filter(function (t) { return !isFavorite(t.id); })),
      list.length ? null : el('p', { 'class': 'empty', text: '검색 결과가 없습니다.' })
    ]);
  }

  function renderHome() {
    var list = visibleTools();
    var query = search.value.trim();
    var showRecent = !query && recent.length > 0;

    redraw(home, [
      el('h1', { text: APP_NAME }),
      el('p', { 'class': 'lead', text: '도구를 고르면 이 창 안에 탭으로 열립니다. 탭을 오가도 입력한 내용은 그대로 남습니다.' }),
      showRecent ? el('section', { 'class': 'recent' }, [
        el('div', { 'class': 'section-head' }, [
          el('h2', { text: '최근 사용' }),
          el('button', { type: 'button', 'class': 'text-btn', text: '기록 지우기', onclick: clearRecent })
        ]),
        el('ul', {}, recent.map(function (id) {
          return el('li', {}, [
            toolLink(byId.get(id), 'recent-link', 'recent-', [el('span', { text: byId.get(id).name })])
          ]);
        }))
      ]) : null,
      el('section', {}, [
        el('div', { 'class': 'section-head' }, [
          el('h2', { text: query ? '‘' + query + '’ 검색 결과 ' + list.length + '개' : '전체 도구' }),
          query ? el('button', { type: 'button', 'class': 'text-btn', text: '검색 지우기', onclick: function () { setQuery(''); } }) : null
        ]),
        list.length ? el('ul', { 'class': 'cards' }, list.map(function (t) {
          return el('li', { 'class': 'card' }, [
            el('div', { 'class': 'card-top' }, [
              el('span', { 'class': 'category', text: t.category + (t.external ? ' · 새 탭에서 열림' : '') }),
              favoriteButton(t, 'card-star-')
            ]),
            el('h3', {}, [toolLink(t, 'card-link', 'card-', [el('span', { text: t.name })])]),
            el('p', { text: t.description }),
            sourceLink(t)
          ]);
        })) : el('p', { 'class': 'empty', text: '이름, 설명, 분류에 맞는 도구가 없습니다.' })
      ])
    ]);
  }

  function renderTabs() {
    function tab(id, label) {
      var selected = active === id;
      return el('div', { 'class': 'tab' + (selected ? ' is-active' : ''), role: 'presentation' }, [
        el('button', {
          type: 'button', role: 'tab', id: 'tab-' + id, 'class': 'tab-btn',
          'data-key': 'tab-' + id, 'data-tab': id,
          'aria-selected': String(selected), 'aria-controls': 'panel-' + id,
          'aria-keyshortcuts': id === HOME ? null : 'Delete',
          tabindex: selected ? '0' : '-1', title: label, text: label,
          onclick: function () { activate(id, 'push'); }
        }),
        id === HOME ? null : el('button', {
          type: 'button', 'class': 'icon-btn tab-close', 'data-key': 'close-' + id,
          'aria-label': label + ' 탭 닫기', title: '탭 닫기',
          onclick: function () { closeTab(id); }
        }, [icon(ICON_CLOSE)])
      ]);
    }
    redraw(tabbar, [tab(HOME, '홈')].concat(openTabs.map(function (t) {
      return tab(t.id, byId.get(t.id).name);
    })));
    var current = tabbar.querySelector('.is-active');
    if (current) current.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function render() {
    renderNav();
    renderHome();
    renderTabs();
  }

  /* ---------- 도구 화면(iframe) ---------- */
  function createTab(tool) {
    var tab = { id: tool.id, frame: null, timer: 0 };
    var stage = el('div', { 'class': 'stage' });
    var loading = el('div', { 'class': 'loading' }, [
      el('span', { 'class': 'spinner', 'aria-hidden': 'true' }),
      el('span', { text: '도구를 불러오는 중입니다' })
    ]);
    var notice = el('div', { 'class': 'notice', role: 'alert', hidden: true });

    function newTabLink(cls) {
      return el('a', {
        'class': cls, href: tool.url, target: '_blank', rel: 'noopener',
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
      stage.appendChild(frame);
      tab.timer = setTimeout(function () {
        loading.hidden = true;
        notice.hidden = false;
        notice.replaceChildren(
          el('span', { text: '화면이 뜨지 않으면 새 탭에서 여세요.' }),
          newTabLink('btn btn-primary')
        );
      }, LOAD_TIMEOUT_MS);
    };

    tab.panel = el('section', {
      'class': 'tool-panel', id: 'panel-' + tool.id, role: 'tabpanel',
      'aria-labelledby': 'tab-' + tool.id
    }, [
      el('div', { 'class': 'toolbar' }, [
        el('p', { 'class': 'toolbar-text' }, [
          el('span', { text: tool.description }),
          tool.external ? null
            : el('span', { 'class': 'hint', text: '화면이 비어 있으면 새 탭에서 여세요.' })
        ]),
        sourceLink(tool),
        tool.external ? null : el('button', {
          type: 'button', 'class': 'btn', text: '새로고침',
          'aria-label': tool.name + ' 새로고침', title: '입력한 내용이 지워질 수 있습니다',
          onclick: function () { tab.reload(); }
        }),
        newTabLink('btn')
      ]),
      notice,
      stage
    ]);
    stage.appendChild(loading);
    if (tool.external) {
      loading.hidden = true;
      stage.appendChild(el('div', { 'class': 'external-box' }, [
        el('p', { text: '이 도구는 사이트 보안 설정 때문에 이 창 안에 넣을 수 없습니다.' }),
        el('p', { 'class': 'external-sub', text: '아래 버튼을 누르면 새 탭에서 열립니다.' }),
        newTabLink('btn btn-primary')
      ]));
    }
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
    if (!tool) id = HOME;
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
    focusTab(id);
  }

  function focusTab(id) {
    var btn = $('tab-' + id);
    if (btn) btn.focus({ preventScroll: true });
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
    focusTab(active);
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
      var first = visibleTools()[0];
      if (search.value.trim() && first) {
        e.preventDefault();
        chooseTool(first.id);
      }
    } else if (e.key === 'Escape' && search.value) {
      e.preventDefault();
      e.stopPropagation();
      setQuery('');
    }
  });

  /* ---------- 사이드바 ---------- */
  function drawerIsOpen() { return document.body.classList.contains('drawer-open'); }

  function syncMenu() {
    var shown = narrow.matches ? drawerIsOpen() : !document.body.classList.contains('sidebar-collapsed');
    menuToggle.setAttribute('aria-expanded', String(shown));
    backdrop.hidden = !(narrow.matches && drawerIsOpen());
    workspace.inert = narrow.matches && drawerIsOpen();
  }
  function setCollapsed(on) {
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

  menuToggle.addEventListener('click', function () {
    if (narrow.matches) {
      openDrawer();
      $('brand-link').focus();
    } else {
      setCollapsed(!document.body.classList.contains('sidebar-collapsed'));
    }
  });
  backdrop.addEventListener('click', function () {
    closeDrawer();
    menuToggle.focus();
  });
  narrow.addEventListener('change', closeDrawer);

  /* ---------- 테마 ---------- */
  function isDark() { return document.documentElement.dataset.theme === 'dark'; }
  function syncTheme() { themeToggle.textContent = isDark() ? '밝은 화면으로' : '어두운 화면으로'; }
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
      closeDrawer();
      menuToggle.focus();
    }
  });

  tabbar.addEventListener('keydown', function (e) {
    var id = e.target.getAttribute('data-tab');
    if (!id) return;
    var buttons = Array.from(tabbar.querySelectorAll('[role="tab"]'));
    var i = buttons.indexOf(e.target);
    var next = {
      ArrowRight: (i + 1) % buttons.length,
      ArrowLeft: (i - 1 + buttons.length) % buttons.length,
      Home: 0,
      End: buttons.length - 1
    }[e.key];
    if (next !== undefined) {
      e.preventDefault();
      buttons[next].focus();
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
