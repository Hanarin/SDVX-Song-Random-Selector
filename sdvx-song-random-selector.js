/* SDVX INDEX 랜덤 선곡 — 사이트의 현재 필터 결과에서 무작위 선곡 */
(() => {
  const ID = 'sdvxr', VER = '11';
  const old = document.getElementById(ID);
  if (old) { old.remove(); if (old.dataset.ver === VER) return; } // 다시 누르면 끄기
  if (!/sdvxindex\.com$/.test(location.hostname)) {
    if (confirm('sdvxindex.com에서 실행해야 합니다. 이동할까요?')) location.href = 'https://sdvxindex.com/';
    return;
  }

  const TYPES = {
    novice: ['NOV', '#914bc6', '1'], advanced: ['ADV', '#a8a307', '2'], exhaust: ['EXH', '#943434', '3'],
    infinite: ['INF', '#991551', '4i'], gravity: ['GRV', '#9e4200', '4g'], heavenly: ['HVN', '#007fa6', '4h'],
    vivid: ['VVD', '#c959ad', '4v'], exceed: ['XCD', '#365191', '4x'], nabla: ['NBL', '#5fae1e', '4n'],
    maximum: ['MXM', '#707070', '5'], ultimate: ['ULT', '#e4a300', '6'],
  };
  let n = 1;
  let noVar = false; // 변속곡 제외
  try { n = Number(localStorage.getItem('sdvxr-n')) || 1; noVar = localStorage.getItem('sdvxr-novar') === '1'; } catch (_) {}
  /* 변속곡: BPM 이 "130–199" 처럼 서로 다른 두 값의 범위로 적힌 곡 */
  const isVariable = (s) => new Set(String(s.bpm).match(/\d+(\.\d+)?/g) || []).size > 1;
  const noVarBox = () => `<label class="nv"><input type="checkbox" data-novar ${noVar ? 'checked' : ''}> 변속곡 제외</label>`;

  /* 사이트 React 상태에서 "현재 필터가 적용된 곡 목록"을 찾는다.
     목록 원소는 { type: 'song', song: { ..., difficulties: [조건에 맞는 채보만] } } 형태 */
  function readFilteredCharts() {
    const start = document.querySelector('.song-card') || document.querySelector('.home-count-bar');
    if (!start) return null;
    const key = Object.keys(start).find((k) => k.startsWith('__reactFiber'));
    const isList = (v) => Array.isArray(v) && v.length && v[0] && v[0].type === 'song' && v[0].song;
    for (let f = key && start[key], d = 0; f && d < 80; f = f.return, d++) {
      for (let h = f.memoizedState, i = 0; h && typeof h === 'object' && i < 200; h = h.next, i++) {
        const m = h.memoizedState;
        const list = isList(m) ? m : Array.isArray(m) && isList(m[0]) ? m[0] : null;
        if (list) return list.filter((e) => e.type === 'song').flatMap((e) => (e.song.difficulties || []).filter(Boolean).map((d) => ({ s: e.song, d })));
      }
    }
    return document.querySelector('.home-count-bar') ? [] : null;
  }

  const VERSIONS = { 1: 'Booth', 2: 'Infinite Infection', 3: 'Gravity Wars', 4: 'Heavenly Haven', 5: 'Vivid Wave', 6: 'Exceed Gear', 7: 'Nabla' };
  const RADAR = { notes: 'Notes', peak: 'Peak', tsumami: 'Tsumami', tricky: 'Tricky', handtrip: 'Handtrip', onehand: 'Onehand' };

  /* 이벤트 id → 이름 (사이트 코드 안의 이벤트 목록에서 읽음, 처음 한 번만) */
  let evNames = null;
  async function loadEventNames() {
    if (evNames) return evNames;
    evNames = {};
    try {
      const src = [...document.querySelectorAll('script[src]')].map((x) => x.src).find((u) => /\/static\/js\/main\.[^/]+\.js/.test(u));
      const js = await (await fetch(src)).text();
      for (const [, id, raw] of js.matchAll(/\{"id":"([^"]+)"(?:,"sharedLogo":"[^"]*")?,"label":"((?:[^"\\]|\\.)*)"/g)) {
        try { evNames[id] = JSON.parse('"' + raw.replace(/\\'/g, "'").replace(/\\\\/g, '\\') + '"'); } catch (_) { evNames[id] = raw; }
      }
    } catch (_) {}
    return evNames;
  }
  const evName = (id) => {
    if (evNames[id]) {
      const parent = Object.keys(evNames).filter((p) => p !== id && id.startsWith(p + '-')).sort((x, y) => y.length - x.length)[0];
      return parent ? `${evNames[parent]} · ${evNames[id]}` : evNames[id];
    }
    return id;
  };

  /* 사이트 React 컴포넌트 props 에서 현재 필터 상태 읽기 */
  function readFilterState() {
    const start = document.querySelector('.home-count-bar') || document.querySelector('.song-card');
    if (!start) return null;
    const key = Object.keys(start).find((k) => k.startsWith('__reactFiber'));
    const st = {};
    const take = (p) => { if (p && typeof p === 'object') for (const k of ['selectedFilters', 'radarFilterMode', 'extraFilters', 'boundaries', 'showOnlyFavorites', 'searchQuery']) if (k in p && !(k in st)) st[k] = p[k]; };
    for (let f = key && start[key], d = 0; f && d < 80; f = f.return, d++) {
      const p = f.memoizedProps; take(p);
      const ch = p && p.children; (Array.isArray(ch) ? ch : [ch]).forEach((c) => c && take(c.props));
    }
    return st;
  }
  function filterTags() {
    const st = readFilterState(); if (!st || !st.selectedFilters) return [];
    const f = st.selectedFilters, tags = [];
    if (st.searchQuery) tags.push(`검색: ${st.searchQuery}`);
    (f.level || []).forEach((v) => tags.push(`Lv ${v}`));
    (f.version || []).forEach((v) => tags.push(VERSIONS[v] || v));
    (f.difficulty || []).forEach((v) => tags.push((TYPES[v] || [v])[0]));
    const mode = st.radarFilterMode === '100-plus' ? ' 100+' : ' 최고';
    (f.radar || []).forEach((v) => tags.push((RADAR[v] || v) + mode));
    (f.event || []).forEach((v) => tags.push(evName(v)));
    for (const [k, label] of [['bpm', 'BPM'], ['chain', '체인']]) {
      const e = st.extraFilters?.[k], b = st.boundaries?.[k];
      if (e && b && (e.min !== b.min || e.max !== b.max)) tags.push(`${label} ${e.min}–${e.max}`);
    }
    if (st.showOnlyFavorites) tags.push('즐겨찾기만');
    return tags;
  }

  /* 그 채보에서 가장 높은 레이더 항목 (동점이면 모두) */
  const topRadar = (d) => {
    const r = d.radar || {}, max = Math.max(...Object.keys(RADAR).map((k) => r[k] || 0));
    return max > 0 ? Object.keys(RADAR).filter((k) => (r[k] || 0) === max) : [];
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = (lv) => (+lv >= 18 ? (+lv).toFixed(1) : String(+lv)); // 18~20은 소수 첫째 자리까지 (18 → 18.0), 17은 17 / 17.5 그대로

  const root = document.createElement('div');
  root.id = ID; root.dataset.ver = VER;
  root.innerHTML = `<style>
#${ID}{font:13px/1.4 system-ui,"Malgun Gothic",sans-serif;color:#eee}
#${ID} *{box-sizing:border-box}
#${ID} .fab{position:fixed;right:18px;bottom:18px;z-index:2147483000;width:52px;height:52px;border-radius:50%;border:0;background:#5b3fd6;color:#fff;font-size:24px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.45)}
#${ID} .pop{position:fixed;z-index:2147483000;background:#17171f;border:1px solid #34344a;border-radius:12px;box-shadow:0 10px 32px rgba(0,0,0,.55);padding:12px}
#${ID} .menu{right:18px;bottom:80px;width:230px}
#${ID} .list{right:258px;bottom:18px;width:min(380px,calc(100vw - 36px));max-height:min(520px,calc(100vh - 36px));overflow:auto}
#${ID} .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-weight:700}
#${ID} .x{background:none;border:0;color:#aaa;font-size:16px;cursor:pointer;padding:2px 6px}
#${ID} .seg{display:flex;border:1px solid #3a3a52;border-radius:8px;overflow:hidden;margin-bottom:10px}
#${ID} .seg button{flex:1;padding:8px 0;border:0;background:#20202b;color:#ddd;font:inherit;font-weight:700;cursor:pointer}
#${ID} .seg button.on{background:#5b3fd6;color:#fff}
#${ID} .go{width:100%;padding:10px;border:0;border-radius:8px;background:#5b3fd6;color:#fff;font:inherit;font-weight:700;font-size:15px;cursor:pointer}
#${ID} .info{color:#9a9aaa;font-size:11px;margin-top:8px}
#${ID} .item{display:flex;gap:10px;align-items:center;padding:7px;border-radius:9px;text-decoration:none;color:inherit;border-left:4px solid var(--c)}
#${ID} .item+.item{margin-top:6px}
#${ID} .item:hover{background:#22222e}
#${ID} .item img{width:54px;height:54px;border-radius:6px;object-fit:cover;flex:none;background:#000}
#${ID} .item div{min-width:0}
#${ID} .r{display:flex;align-items:center;gap:8px}
#${ID} .dt{color:#9a9aaa;font-size:11px}
#${ID} .tags{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-bottom:10px}
#${ID} .tags b{font-size:11px;color:#9a9aaa;margin-right:2px}
#${ID} .tags span{font-size:10.5px;padding:2px 7px;border-radius:999px;background:#2a2550;color:#cfc8ff;border:1px solid #3d3670}
#${ID} .tags .none{background:#22222e;color:#9a9aaa;border-color:#34344a}
#${ID} .g{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}
#${ID} .g span{font-size:10px;font-weight:800;letter-spacing:.03em;padding:0 6px;border-radius:4px;background:#1f2a3a;color:#8fd3ff;border:1px solid #2f4560}
#${ID} .b{display:inline-block;padding:1px 7px;border-radius:5px;background:var(--c);color:#fff;font-weight:800;font-size:12px}
#${ID} .t{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px}
#${ID} .a{color:#9a9aaa;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${ID} .nv{display:flex;align-items:center;gap:6px;margin:0 0 8px;font-size:12px;color:#ccc;cursor:pointer;user-select:none}
#${ID} .nv input{margin:0;accent-color:#5b3fd6;width:15px;height:15px}
#${ID} .list .nv{margin-top:10px}
#${ID} .again{margin-top:0;width:100%;padding:8px;border:1px solid #3a3a52;border-radius:8px;background:#20202b;color:#ddd;font:inherit;cursor:pointer}
@media (max-width:640px){#${ID} .list{right:18px;bottom:80px}}
</style>
<button class="fab" title="랜덤 선곡">🎲</button>
<div class="pop menu" hidden>
  <div class="hd">랜덤 선곡<button class="x" data-close="menu">✕</button></div>
  <div class="seg">${[1, 2, 3, 4, 5].map((k) => `<button data-n="${k}" class="${k === n ? 'on' : ''}">${k}</button>`).join('')}</div>
  ${noVarBox()}
  <button class="go">선곡</button>
  <div class="info">사이트에서 건 필터 결과 안에서 뽑아요.</div>
</div>
<div class="pop list" hidden></div>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const menu = $('.menu'), list = $('.list');

  async function roll() {
    await loadEventNames();
    const charts = readFilteredCharts();
    if (charts === null) { showList('<div class="info">곡 목록 화면(메인)에서 눌러 주세요.</div>'); return; }
    const tags = filterTags();
    if (noVar) tags.push('변속곡 제외');
    const tagHtml = `<div class="tags"><b>필터</b>${tags.length ? tags.map((t) => `<span>${esc(t)}</span>`).join('') : '<span class="none">없음 (전체)</span>'}</div>`;
    const target = noVar ? charts.filter(({ s }) => !isVariable(s)) : charts;
    const foot = `${noVarBox()}<button class="again">다시 뽑기</button><div class="info">대상 채보 ${target.length.toLocaleString()}개</div>`;
    if (!target.length) { showList(tagHtml + '<div class="info">현재 조건에 맞는 채보가 없어요.</div>' + foot); return; }
    const pool = target.slice(), picks = [];
    while (picks.length < n && pool.length) picks.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
    showList(tagHtml + picks.map(({ s, d }) => {
      const [ab, c, code] = TYPES[d.type] || [d.type.toUpperCase(), '#555', '0'];
      const img = (d.jacketArtPath || '').replace(/^https?:\/\/[^/]+\/+/, '/');
      return `<a class="item" style="--c:${c}" href="/s/${esc(s.songid)}/${code}/">
        <img src="${esc(img)}" alt="" onerror="this.style.visibility='hidden'">
        <div><div class="r"><span class="b">${ab} ${fmt(d.level)}</span><span class="dt">${esc(s.date || '')}</span></div><div class="t">${esc(s.title)}</div><div class="a">${esc(s.artist)} · BPM ${esc(s.bpm)}</div>${topRadar(d).length ? `<div class="g">${topRadar(d).map((k) => `<span>${k.toUpperCase()}</span>`).join('')}</div>` : ''}</div></a>`;
    }).join('') + foot);
  }
  function showList(html) {
    list.innerHTML = `<div class="hd">선곡 결과<button class="x" data-close="list">✕</button></div>${html}`;
    list.hidden = false;
  }

  root.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('.fab')) { menu.hidden = !menu.hidden; if (menu.hidden) list.hidden = true; return; }
    const nb = t.closest('[data-n]');
    if (nb) {
      n = +nb.dataset.n;
      root.querySelectorAll('[data-n]').forEach((b) => b.classList.toggle('on', b === nb));
      try { localStorage.setItem('sdvxr-n', n); } catch (_) {}
      return;
    }
    if (t.closest('.go') || t.closest('.again')) { roll(); return; }
    const nv = t.closest('[data-novar]');
    if (nv) {
      noVar = nv.checked;
      root.querySelectorAll('[data-novar]').forEach((x) => { x.checked = noVar; }); // 두 팝업의 체크박스 동기화
      try { localStorage.setItem('sdvxr-novar', noVar ? '1' : '0'); } catch (_) {}
      return;
    }
    const c = t.closest('[data-close]');
    if (c) { $('.' + c.dataset.close).hidden = true; if (c.dataset.close === 'menu') list.hidden = true; return; }
    const a = t.closest('a.item');
    if (a && !e.ctrlKey && !e.metaKey) { // 사이트 안에서 페이지 이동 (새로고침 없이)
      e.preventDefault();
      history.pushState({}, '', a.getAttribute('href'));
      dispatchEvent(new PopStateEvent('popstate', { state: {} }));
    }
  });
})();
