/* SDVX INDEX 랜덤 선곡 — 사이트의 현재 필터 결과에서 무작위 선곡 */
(() => {
  const ID = 'sdvxr', VER = '5';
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
  try { n = Number(localStorage.getItem('sdvxr-n')) || 1; } catch (_) {}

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

  /* 나중에 추가된 채보(INF/GRV/HVN/VVD/XCD/NBL/ULT)의 추가일은 사이트 코드 안의 표에 있음.
     { "0269": { "nabla": { "date": "2026-12-17" } }, ... } */
  let chartDates = null;
  async function loadChartDates() {
    if (chartDates) return chartDates;
    chartDates = {};
    try {
      const src = [...document.querySelectorAll('script[src]')].map((x) => x.src).find((u) => /\/static\/js\/main\.[^/]+\.js/.test(u));
      const js = await (await fetch(src)).text();
      const m = js.match(/JSON\.parse\('(\{"\d{4}":\{"\w+":\{"date"[\s\S]*?)'\)/);
      if (m) chartDates = JSON.parse(m[1].replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, c) => (c.length === 5 ? String.fromCharCode(parseInt(c.slice(1), 16)) : c)));
    } catch (_) { /* 실패하면 곡 추가일로 대체 */ }
    return chartDates;
  }
  const chartDate = (s, d) => chartDates?.[s.songid]?.[d.type]?.date || s.date || '';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = (lv) => (Number.isInteger(+lv) ? String(lv) : (+lv).toFixed(1));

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
#${ID} .b{display:inline-block;padding:1px 7px;border-radius:5px;background:var(--c);color:#fff;font-weight:800;font-size:12px}
#${ID} .t{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px}
#${ID} .a{color:#9a9aaa;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${ID} .again{margin-top:10px;width:100%;padding:8px;border:1px solid #3a3a52;border-radius:8px;background:#20202b;color:#ddd;font:inherit;cursor:pointer}
@media (max-width:640px){#${ID} .list{right:18px;bottom:80px}}
</style>
<button class="fab" title="랜덤 선곡">🎲</button>
<div class="pop menu" hidden>
  <div class="hd">랜덤 선곡<button class="x" data-close="menu">✕</button></div>
  <div class="seg">${[1, 2, 3, 4, 5].map((k) => `<button data-n="${k}" class="${k === n ? 'on' : ''}">${k}</button>`).join('')}</div>
  <button class="go">선곡</button>
  <div class="info">사이트에서 건 필터 결과 안에서 뽑아요.</div>
</div>
<div class="pop list" hidden></div>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const menu = $('.menu'), list = $('.list');

  async function roll() {
    await loadChartDates();
    const charts = readFilteredCharts();
    if (charts === null) { showList('<div class="info">곡 목록 화면(메인)에서 눌러 주세요.</div>'); return; }
    if (!charts.length) { showList('<div class="info">현재 필터에 맞는 채보가 없어요.</div>'); return; }
    const pool = charts.slice(), picks = [];
    while (picks.length < n && pool.length) picks.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
    showList(picks.map(({ s, d }) => {
      const [ab, c, code] = TYPES[d.type] || [d.type.toUpperCase(), '#555', '0'];
      const img = (d.jacketArtPath || '').replace(/^https?:\/\/[^/]+\/+/, '/');
      return `<a class="item" style="--c:${c}" href="/s/${esc(s.songid)}/${code}/">
        <img src="${esc(img)}" alt="" onerror="this.style.visibility='hidden'">
        <div><div class="r"><span class="b">${ab} ${fmt(d.level)}</span><span class="dt">${esc(chartDate(s, d))}</span></div><div class="t">${esc(s.title)}</div><div class="a">${esc(s.artist)} · BPM ${esc(s.bpm)}</div></div></a>`;
    }).join('') + `<button class="again">다시 뽑기</button><div class="info">대상 채보 ${charts.length.toLocaleString()}개</div>`);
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
