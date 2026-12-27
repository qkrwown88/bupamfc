// 관리자 모드와 발표된 라인업.
// 관리자 번호가 맞아야 저장소가 받아 줘요 (쓸 때마다 s/<관리자 번호> 칸에 지금 시각을 찍음. s 는 아무도 못 읽음).
// 라인업은 '발표'를 눌러야 저장소에 올라가요. 그 전에는 관리자 휴대폰에만 있어요.
window.Admin = (() => {
  const KEY = 'bupamfc-admin';
  const key = () => { try { return JSON.parse(localStorage.getItem(KEY)) || ''; } catch (e) { return ''; } };
  // 번호가 맞는지는 저장소가 판단한다 (지금 올라가 있는 내용을 그대로 다시 써 본다)
  async function login(k) {
    const r = await Line.send(k, null);
    if (r === 'ok') localStorage.setItem(KEY, JSON.stringify(k));
    return r;
  }
  const logout = () => localStorage.removeItem(KEY);
  return { key, login, logout };
})();

window.Line = (() => {
  const CACHE = 'bupamfc-line';
  const url = tail => `${window.BUPAM_DB}/line${tail}.json`;
  let L = {};
  try { L = clean(JSON.parse(localStorage.getItem(CACHE))); } catch (e) {}

  // 남이 올린 값은 모양을 확인하고 받아요
  function clean(v) {
    if (!v || typeof v !== 'object' || !/^\d{4}-\d\d-\d\d$/.test(v.date)) return {};
    if (v.st === 'hold') return { st: 'hold', date: v.date };
    if (v.st !== 'open' || !window.Coach || !Coach.FORMS[v.form] || !Array.isArray(v.q) || v.q.length !== 4) return {};
    const id = x => String(x ?? '').slice(0, 40), rows = a => Array.isArray(a) ? a : [];
    return { st: 'open', date: v.date, form: v.form, weather: String(v.weather ?? '').slice(0, 10),
      q: v.q.map(r => rows(r).slice(0, 11).map(s => [id(rows(s)[0]), rows(s)[1] ? 1 : 0])),
      rest: [0, 1, 2, 3].map(n => rows(rows(v.rest)[n]).slice(0, 60).map(id)) };
  }
  const text = async () => { const r = await fetch(url('/d'), { cache: 'no-store' }); if (!r.ok) throw 0; const v = await r.json(); return typeof v === 'string' ? v : '{}'; };
  const get = () => L;
  async function pull() {
    if (!window.BUPAM_DB) return false;
    try {
      let v = {}; try { v = JSON.parse(await text()); } catch (e) { if (e === 0) return false; }
      const next = clean(v), changed = JSON.stringify(next) !== JSON.stringify(L);
      L = next; localStorage.setItem(CACHE, JSON.stringify(L));
      return changed;
    } catch (e) { return false; }
  }
  // d 가 null 이면 지금 내용을 그대로 다시 쓴다 (번호 확인용)
  async function send(k, d) {
    if (!window.BUPAM_DB || !k) return 'denied';
    try {
      const body = d === null ? await text() : JSON.stringify(d);
      const r = await fetch(url(''), { method: 'PUT', body: JSON.stringify({ d: body, s: { [k]: { '.sv': 'timestamp' } } }) });
      if (!r.ok) return r.status === 401 || r.status === 403 ? 'denied' : 'offline';
      if (d !== null) { L = clean(d); localStorage.setItem(CACHE, JSON.stringify(L)); }
      return 'ok';
    } catch (e) { return 'offline'; }
  }
  const put = d => send(Admin.key(), d);
  return { get, pull, put, send };
})();
