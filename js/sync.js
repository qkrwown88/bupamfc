// 팀 저장소 맞추기. 항목 하나씩 올리고 지워서, 여러 명이 써도 서로 덮어쓰지 않아요.
// 팀 코드는 각자 기기에만 저장돼요. 코드가 틀리면 저장소가 읽기·쓰기를 모두 거절해요.
window.Sync = (() => {
  const CODE = 'bupamfc-code', QUEUE = 'bupamfc-queue', SHADOW = 'bupamfc-shadow';
  const KINDS = ['logs', 'matches', 'extra', 'chars', 'stats', 'names', 'pos'];
  const MAPS = ['chars', 'stats', 'names', 'pos'];
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  let status = '', busy = null;

  const on = () => !!window.BUPAM_DB;
  const code = () => read(CODE, '');
  const url = (path, query = '') => `${window.BUPAM_DB}/teams/${encodeURIComponent(code())}${path ? '/' + path.split('/').map(encodeURIComponent).join('/') : ''}.json${query}`;

  // 남이 올린 값은 모양을 확인하고 받아요 (화면에 그대로 들어가므로)
  const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
  const text = (v, n = 80) => String(v ?? '').slice(0, n);
  const clean = {
    logs: (v, k) => ({ id: k, batch: num(v.batch), pid: text(v.pid, 40), rule: text(v.rule, 40), v: num(v.v), day: text(v.day, 10) }),
    matches: (v, k) => ({ id: num(k), date: text(v.date, 10), opp: text(v.opp, 20), us: num(v.us), them: num(v.them), scorers: text(v.scorers, 200), memo: text(v.memo, 300), tac: text(v.tac, 30), oform: text(v.oform, 12), oppNote: text(v.oppNote, 300) }),
    extra: (v, k) => ({ id: k, name: text(v.name, 12), role: '', foot: '', pos: [].concat(v.pos || []).filter(p => /^(ST|LW|RW|AM|CM|DM|CB|LB|RB|GK)$/.test(p)), base: 0, games: 0 }),
    chars: v => { const o = {}; ['style', 'hair', 'skin', 'face'].forEach(f => { if (v[f] != null) o[f] = Math.min(f === 'hair' ? 5 : 15, Math.max(0, num(v[f]) | 0)); });
      if (o.style > 11) o.style = 11;
      if (o.skin > 3) o.skin = 3; if (/^#[0-9a-f]{6}$/i.test(v.kit)) o.kit = v.kit; if (v.num != null) o.num = text(v.num, 3); return o; },
    pos: v => ({ p: text(v.p, 40) }),
    names: v => ({ n: text(v.n, 12) }),
    stats: v => Object.fromEntries(Object.entries(v).slice(0, 8).map(([a, n]) => [text(a, 10), Math.min(99, Math.max(1, num(n, 50)))])),
  };

  // 키 순서가 달라도 같은 내용이면 같다고 본다 (Firebase 는 키를 가나다순으로 돌려준다)
  const stable = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
  // S <-> { "종류/키": 값 }
  function flat(S) {
    const out = {};
    for (const k of KINDS) {
      if (Array.isArray(S[k])) S[k].forEach(x => out[`${k}/${x.id}`] = x);
      else Object.entries(S[k] || {}).forEach(([id, v]) => out[`${k}/${id}`] = v);
    }
    return out;
  }
  function fill(S, map) {
    for (const k of KINDS) S[k] = MAPS.includes(k) ? {} : [];
    for (const [path, v] of Object.entries(map)) {
      const i = path.indexOf('/'), k = path.slice(0, i), id = path.slice(i + 1);
      if (!clean[k] || !v || typeof v !== 'object') continue;
      const item = clean[k](v, id);
      Array.isArray(S[k]) ? S[k].push(item) : S[k][id] = item;
    }
  }

  async function call(method, path, body, query) {
    const r = await fetch(url(path, query), { method, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
    if (r.status === 401 || r.status === 403) throw Object.assign(new Error('denied'), { denied: true });
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  }
  async function remote() {
    // 사진(photos/)까지 30초마다 받지 않도록 종류별로만 받는다
    const data = await Promise.all(KINDS.map(k => call('GET', k))), map = {};
    KINDS.forEach((k, i) => Object.entries(data[i] || {}).forEach(([id, v]) => map[`${k}/${id}`] = v));
    return map;
  }
  async function flush() {
    for (let q = read(QUEUE, []); q.length; q = read(QUEUE, [])) {
      const op = q[0];
      await call(op.value === null ? 'DELETE' : 'PUT', op.path, op.value === null ? undefined : op.value);
      write(QUEUE, read(QUEUE, []).slice(1));
    }
  }

  // 고친 뒤에 부른다: 달라진 항목만 올릴 목록에 담는다
  function push(S) {
    if (!on() || !code()) return;
    const now = flat(S), before = read(SHADOW, {}), q = read(QUEUE, []);
    for (const p in now) if (JSON.stringify(now[p]) !== JSON.stringify(before[p])) q.push({ path: p, value: now[p] });
    for (const p in before) if (!(p in now)) q.push({ path: p, value: null });
    write(SHADOW, now); write(QUEUE, q);
  }
  // 올리고 → 받아 온다. 바뀐 게 있으면 true
  function pull(S) {
    if (!on() || !code()) return Promise.resolve(false);
    if (busy) return busy;
    busy = (async () => {
      try {
        await flush();
        const map = await remote();
        if (read(QUEUE, []).length) return false;   // 받는 사이에 또 고쳤으면 다음번에
        const before = stable(flat(S));
        fill(S, map); write(SHADOW, flat(S));
        const changed = before !== stable(flat(S));
        status = 'ok';
        return changed;
      } catch (e) { status = e.denied ? 'denied' : 'offline'; return false; }
      finally { busy = null; }
    })();
    return busy;
  }
  // 처음 연결: 저장소에 없는 내 기록만 올리고, 겹치면 저장소 것을 따른다
  async function connect(S, c) {
    const prev = code();
    write(CODE, c);
    try {
      const theirs = await remote(), mine = flat(S);
      write(QUEUE, Object.keys(mine).filter(p => !(p in theirs)).map(p => ({ path: p, value: mine[p] })));
      fill(S, { ...mine, ...theirs }); write(SHADOW, flat(S));
      await flush();
      status = 'ok';
      return true;
    } catch (e) {
      write(CODE, prev); if (!prev) localStorage.removeItem(QUEUE);
      status = e.denied ? 'denied' : 'offline';
      return false;
    }
  }
  const disconnect = () => [CODE, QUEUE, SHADOW].forEach(k => localStorage.removeItem(k));
  const label = () => !code() ? '연결 안 됨 · 이 기기에만 저장' : status === 'denied' ? '팀 코드가 맞지 않아요'
    : status === 'offline' ? '인터넷 연결을 기다리는 중 (올릴 것 ' + read(QUEUE, []).length + '개)' : '팀 저장소와 연결됨';
  return { on, code, push, pull, connect, disconnect, label, flat, call };
})();
