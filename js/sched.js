// 경기 달력: 보는 것은 누구나. 넣고 고치는 것은 관리자 모드에서만.
// 저장소 sched/d = 일정 목록(글자로 묶음). 쓸 때마다 s/<관리자 번호> 칸에 지금 시각을 찍어야 받아 줘요.
window.Sched = (() => {
  const CACHE = 'bupamfc-sched', WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const today = () => new Date().toLocaleDateString('sv');
  // 일정 종류. 경기만 라인업·참석 기록과 이어진다
  const KIND = { game: ['⚽', '경기'], train: ['🏃', '훈련'], party: ['🍻', '회식'], meet: ['📣', '모임·회의'], etc: ['📌', '기타'] };
  let list = [], box = null, ui = null, sel = today(), month = new Date(), form = null, admin = false;
  try { list = parse(localStorage.getItem(CACHE)); } catch (e) {}

  // 남이 올린 값은 모양을 확인하고 받아요
  function parse(text) {
    let a; try { a = JSON.parse(text); } catch (e) { return []; }
    const hm = v => /^\d\d:\d\d$/.test(v) ? v : '', t = (v, n) => String(v ?? '').slice(0, n);
    return (Array.isArray(a) ? a : []).filter(x => x && /^\d{4}-\d\d-\d\d$/.test(x.date)).slice(0, 200)
      .map(x => ({ id: t(x.id, 24), date: x.date, kind: KIND[x.kind] ? x.kind : 'game', title: t(x.title, 20), meet: hm(x.meet), from: hm(x.from), to: hm(x.to), opp: t(x.opp, 20), place: t(x.place, 30), memo: t(x.memo, 60) }));
  }
  const keep = () => { try { localStorage.setItem(CACHE, JSON.stringify(list)); } catch (e) {} };
  const url = tail => `${window.BUPAM_DB}/sched${tail}.json`;
  const cred = () => Admin.key() || null;
  async function pull() {
    if (!window.BUPAM_DB) return false;
    try {
      const r = await fetch(url('/d'), { cache: 'no-store' }); if (!r.ok) return false;
      const v = await r.json(), next = typeof v === 'string' ? parse(v) : [];
      const changed = JSON.stringify(next) !== JSON.stringify(list);
      list = next; keep();
      return changed;
    } catch (e) { return false; }
  }
  // 최신 목록을 받아서 한 건만 바꾸고 올린다 (둘이 동시에 넣어도 덜 덮어쓰게)
  async function change(fn) {
    const c = cred(); if (!c) return 'denied';
    await pull();
    const next = fn(list);
    try {
      const r = await fetch(url(''), { method: 'PUT', body: JSON.stringify({ d: JSON.stringify(next), s: { [c]: { '.sv': 'timestamp' } } }) });
      if (!r.ok) return r.status === 401 || r.status === 403 ? 'denied' : 'offline';
      list = next; keep();
      return 'ok';
    } catch (e) { return 'offline'; }
  }

  const label = d => { const x = new Date(d + 'T00:00'); return `${x.getMonth() + 1}월 ${x.getDate()}일 (${WEEK[x.getDay()]})`; };
  const order = (a, b) => a.date.localeCompare(b.date) || a.from.localeCompare(b.from);
  const dday = d => { const n = Math.round((new Date(d + 'T00:00') - new Date(today() + 'T00:00')) / 864e5); return n ? 'D-' + n : '오늘!'; };
  const time = e => e.from ? `${e.from}${e.to ? ' ~ ' + e.to : ''}` : '';
  const head = (e, html) => { const s = html ? esc : x => x; return e.kind === 'game' ? `⚽ ${time(e)}${e.opp ? (html ? ' · vs ' : ' vs ') + s(e.opp) : ''}` : `${KIND[e.kind][0]} ${s(e.title || KIND[e.kind][1])}${time(e) ? ' · ' + time(e) : ''}`; };
  const card = (e, edit) => `<div class="game" data-id="${esc(e.id)}">
      ${e.meet ? `<div class="meet">⏰ ${e.meet}까지 오세요!</div>` : ''}
      <div class="when${e.kind === 'game' ? '' : ' other'}">${head(e, true)}</div>
      ${e.place ? `<div class="where">📍 ${esc(e.place)}</div>` : ''}
      ${e.memo ? `<div class="where muted">${esc(e.memo)}</div>` : ''}
      <div class="where"><button class="chip" data-cal="copy">카톡용 글 복사</button>${edit ? '<button class="chip" data-cal="edit">고치기</button><button class="chip" data-cal="del">지우기</button>' : ''}</div></div>`;
  const text = e => [`[부팜FC ${KIND[e.kind][1]}] ${label(e.date)}`, e.meet && `⏰ ${e.meet}까지 오세요!`, head(e, false), e.place && `📍 ${e.place}`, e.memo].filter(Boolean).join('\n');

  function draw() {
    if (!box || !box.isConnected) return;
    const y = month.getFullYear(), m = month.getMonth(), blanks = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
    const on = new Map(); [...list].sort(order).forEach(e => { if (!on.has(e.date) || e.kind === 'game') on.set(e.date, KIND[e.kind][0]); });
    const now = today(), edit = admin && !!cred();
    const next = list.filter(e => e.date >= now).sort(order)[0];
    const mine = list.filter(e => e.date === sel).sort(order);
    const f = form && { meet: '', from: '', to: '', opp: '', title: '', place: '', memo: '', ...(list.find(e => e.id === form.id) || {}), ...(form.v || {}), kind: form.kind };
    const g = f && f.kind === 'game';
    box.innerHTML = `<h2>📅 ${admin ? '일정 추가 · 일정 달력' : '일정 달력'}</h2>
      ${next ? `<h3>다음 ${next.kind === 'game' ? '경기' : '일정'} · ${label(next.date)} <span class="tag">${dday(next.date)}</span></h3>${card(next, false)}` : '<p class="muted">잡힌 일정이 아직 없어요.</p>'}
      <div class="calnav"><button class="chip" data-cal="prev" aria-label="이전 달">◀</button><b>${y}년 ${m + 1}월</b><button class="chip" data-cal="next" aria-label="다음 달">▶</button></div>
      <div class="cal">${WEEK.map(w => `<b>${w}</b>`).join('')}${'<span></span>'.repeat(blanks)}${Array.from({ length: days }, (_, i) => {
        const k = `${y}-${pad(m + 1)}-${pad(i + 1)}`;
        return `<button class="day${on.has(k) ? ' on' : ''}${k === now ? ' now' : ''}" data-day="${k}" aria-pressed="${k === sel}">${i + 1}${on.has(k) ? `<i>${on.get(k)}</i>` : ''}</button>`;
      }).join('')}</div>
      <p class="muted">${admin ? '날짜를 누르고 아래 ＋ 버튼으로 일정을 넣어요. 경기 말고 훈련·회식·모임도 넣을 수 있어요.' : '노란 날이 일정 있는 날이에요. 날짜를 누르면 아래에 나와요.'}</p>
      <h3>${label(sel)}</h3>
      ${mine.map(e => card(e, edit)).join('') || '<p class="muted">이날은 일정이 없어요.</p>'}
      ${f ? `<label>어떤 일정인가요</label><div class="qtabs">${Object.entries(KIND).map(([k, v]) => `<button class="chip" data-kind="${k}" aria-pressed="${k === f.kind}">${v[0]} ${v[1]}</button>`).join('')}</div>
          <div class="two"><label>몇 시까지 오세요<input type="time" id="cmeet" value="${f.meet}"></label>${g ? `<label>상대 (누구랑)<input id="copp" maxlength="20" value="${esc(f.opp)}"></label>` : `<label>일정 이름<input id="ctitle" maxlength="20" value="${esc(f.title)}" placeholder="예) 신년회"></label>`}
          <label>${g ? '경기 시작' : '시작 (없어도 돼요)'}<input type="time" id="cfrom" value="${f.from}"></label><label>${g ? '경기 끝' : '끝'}<input type="time" id="cto" value="${f.to}"></label></div>
          <label>장소 (어디서)<input id="cplace" maxlength="30" value="${esc(f.place)}"></label>
          <label>한 줄 메모<input id="cmemo" maxlength="60" value="${esc(f.memo)}" placeholder="예) 흰색 유니폼, 주차는 2주차장"></label>
          <button class="btn wide" data-cal="save">이날 ${KIND[f.kind][1]} 저장</button><button class="btn alt" data-cal="cancel">취소</button>`
        : edit ? '<button class="btn wide" data-cal="add">＋ 이날 일정 넣기 (경기·훈련·회식·모임)</button>'
        : ''}`;
  }
  const said = r => ui.toast(r === 'ok' ? '저장했어요' : r === 'denied' ? '관리자 번호를 다시 확인해 주세요' : '인터넷이 안 돼서 저장하지 못했어요');
  async function click(e) {
    const day = e.target.closest('[data-day]');
    if (day) { sel = day.dataset.day; form = null; return draw(); }
    const read = () => { const o = {}; ['meet', 'from', 'to', 'opp', 'title', 'place', 'memo'].forEach(k => { const el = box.querySelector('#c' + k); if (el) o[k] = el.value.trim(); }); return o; };
    const kb = e.target.closest('[data-kind]');
    if (kb && form) { form.v = { ...(form.v || {}), ...read() }; form.kind = kb.dataset.kind; return draw(); }
    const b = e.target.closest('[data-cal]'); if (!b) return;
    const act = b.dataset.cal, game = b.closest('.game'), ev = game && list.find(x => x.id === game.dataset.id);
    if (act === 'prev' || act === 'next') { month = new Date(month.getFullYear(), month.getMonth() + (act === 'next' ? 1 : -1), 1); draw(); }
    else if (act === 'copy' && ev) ui.copy(text(ev));
    else if (act === 'add') { form = { id: '', kind: 'game' }; draw(); box.querySelector('#cmeet').focus(); }
    else if (act === 'cancel') { form = null; draw(); }
    else if (act === 'edit' && ev) { sel = ev.date; form = { id: ev.id, kind: ev.kind }; draw(); box.querySelector('#cmeet').scrollIntoView({ block: 'center' }); }
    else if (act === 'del' && ev && confirm(`${label(ev.date)} ${KIND[ev.kind][1]}${ev.kind === 'game' ? '를' : ' 일정을'} 지울까요?`)) { said(await change(l => l.filter(x => x.id !== ev.id))); draw(); }
    else if (act === 'save') {
      const v = read(), game = form.kind === 'game';
      if (game && !v.from) return ui.toast('경기 시작 시간을 넣어 주세요');
      if (!game && !v.title && form.kind === 'etc') return ui.toast('일정 이름을 넣어 주세요');
      const old = list.find(x => x.id === form.id) || {};
      const item = { id: form.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: sel, kind: form.kind, title: game ? '' : v.title || '', meet: v.meet, from: v.from, to: v.to, opp: game ? v.opp || '' : '', place: v.place, memo: v.memo };
      b.disabled = true;
      const r = await change(l => [...l.filter(x => x.id !== item.id), item]);
      if (r === 'ok') form = null;
      said(r); draw();
    }
  }
  // 글을 쓰는 중이면 화면을 건드리지 않는다
  const sync = () => pull().then(changed => { if (changed && !form) draw(); });
  // 라인업·참석 기록이 쓰는 "다음 경기". 회식 같은 일정은 세지 않는다
  const upcoming = () => list.filter(e => e.kind === 'game' && e.date >= today()).sort(order)[0] || null;
  function mount(el, helpers, canEdit) {
    box = el; ui = helpers; form = null; admin = !!canEdit;
    const next = list.filter(e => e.date >= today()).sort(order)[0];
    if (!list.some(e => e.date === sel) && next) sel = next.date;
    month = new Date(sel.slice(0, 7) + '-01T00:00');
    el.addEventListener('click', click);
    draw(); sync();
  }
  return { mount, sync, next: upcoming };
})();
