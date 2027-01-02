// 내 프로필: 로그인 번호(10자리)가 맞는 본인만 고칠 수 있어요. 보는 것은 누구나.
// 저장소 prof/<선수 id>/d = 프로필. 쓸 때마다 s/<내 번호> 칸에 지금 시각을 찍어야 저장소가 받아 줘요 (s 는 아무도 못 읽음).
window.Prof = (() => {
  const ME = 'bupamfc-me', CACHE = 'bupamfc-prof';
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let P = read(CACHE, {}), last = 0, line = Promise.resolve();
  const on = () => !!window.BUPAM_DB;
  const url = (pid, tail = '') => `${window.BUPAM_DB}/prof/${encodeURIComponent(pid)}${tail}.json`;

  // 남이 올린 값은 모양을 확인하고 받아요
  const int = (v, max) => Math.min(max, Math.max(0, Number.isFinite(+v) ? +v | 0 : 0));
  function clean(v) {
    if (!v || typeof v !== 'object') return null;
    const d = {};
    if (typeof v.pos === 'string') d.pos = v.pos.split(',').filter(x => /^(ST|LW|RW|AM|CM|DM|CB|LB|RB|GK)$/.test(x)).slice(0, 10).join(',');
    if (v.style != null) d.style = int(v.style, 11);
    if (v.face != null) d.face = int(v.face, 15);
    if (v.beard != null) d.beard = int(v.beard, 3);
    if (window.Pixel && Pixel.ACTS.includes(v.act)) d.act = v.act;
    if (v.hair != null) d.hair = int(v.hair, 5);
    if (v.skin != null) d.skin = int(v.skin, 3);
    if (/^#[0-9a-f]{6}$/i.test(v.kit)) d.kit = v.kit;
    if (v.num != null) d.num = String(v.num).slice(0, 3);
    if (['', '오른발', '왼발', '양발'].includes(v.foot)) d.foot = v.foot;
    if (v.say != null) d.say = String(v.say).slice(0, 40);
    d.rest = v.rest === true;
    return d;
  }

  const me = () => read(ME, null);
  const get = pid => P[pid] || null;
  // 1분에 한 번만 받아 온다. 바뀐 게 있으면 true
  async function pull(ids, force) {
    if (!on() || (!force && Date.now() - last < 60000)) return false;
    last = Date.now();
    const before = JSON.stringify(P), next = { ...P };
    await Promise.all(ids.map(async pid => {
      try {
        const r = await fetch(url(pid, '/d'), { cache: 'no-store' });
        if (!r.ok) return;
        const d = clean(await r.json());
        if (d) next[pid] = d; else delete next[pid];
      } catch (e) {}
    }));
    P = next; write(CACHE, P);
    return before !== JSON.stringify(P);
  }
  async function send(pid, k, d) {
    try {
      const r = await fetch(url(pid), { method: 'PUT', body: JSON.stringify({ d, s: { [k]: { '.sv': 'timestamp' } } }) });
      return r.ok ? 'ok' : r.status === 401 || r.status === 403 ? 'denied' : 'offline';
    } catch (e) { return 'offline'; }
  }
  // 번호가 맞는지는 저장소가 판단한다 (맞으면 지금 프로필이 그대로 저장됨)
  async function login(pid, k, d) {
    if (!on()) return 'offline';
    const r = await send(pid, k, clean(d));
    if (r === 'ok') { write(ME, { id: pid, k }); P[pid] = clean(d); write(CACHE, P); }
    return r;
  }
  const logout = () => { localStorage.removeItem(ME); T = null; };
  // 비상연락망: 로그인한 사람만 받아 온다 (내 번호 이름의 칸에만 들어 있음). 기기에 저장하지 않는다
  let T = null;
  async function tel() {
    const k = (me() || {}).k || (window.Admin && Admin.key());
    if (!on() || !k) return null;
    if (T) return T;
    try {
      const r = await fetch(`${window.BUPAM_DB}/tel/${encodeURIComponent(k)}/d.json`, { cache: 'no-store' });
      if (!r.ok) return null;
      const v = JSON.parse(await r.json()), out = {};
      for (const [id, n] of Object.entries(v || {})) if (/^[0-9-]{9,13}$/.test(n)) out[id] = n;
      return T = out;
    } catch (e) { return null; }
  }
  // 화면에는 바로 반영하고, 저장소에는 순서대로 올린다
  function save(d) {
    const m = me(); if (!m) return Promise.resolve('denied');
    P[m.id] = clean(d); write(CACHE, P); last = Date.now();
    return line = line.then(() => send(m.id, m.k, P[m.id]));
  }
  return { on, me, get, pull, login, logout, save, tel };
})();
