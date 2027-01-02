// 화면 6개. 고친 내용은 이 기기(localStorage)에 저장, '백업'으로 옮긴다.
(() => {
  const $ = s => document.querySelector(s);
  const view = $('#view');
  const KEY = 'bupamfc-v1';
  const blank = () => ({ chars: {}, stats: {}, logs: [], matches: [], extra: [], names: {}, pos: {}, present: null });
  let S = blank();
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('저장 공간이 막혀 있어요'); } };
  let pushTimer = 0;
  // 고치면 기기에 저장하고, 잠깐 뒤 팀 저장소에도 올린다
  const save = () => { keep(); Sync.push(S); clearTimeout(pushTimer); pushTimer = setTimeout(refresh, 800); };
  let pulled = false;
  async function refresh() {
    // 셋을 한꺼번에 받는다 (프로필 29건을 기다리느라 라인업이 늦게 뜨지 않게)
    const first = !pulled; pulled = true;
    const got = await Promise.all([Sync.pull(S), Prof.pull(BUPAM.players.map(p => p.id), first), Line.pull(), Att.pull()]);
    if (got[0]) keep();
    const changed = got.some(Boolean);
    const el = document.getElementById('syncState'); if (el) el.textContent = Sync.label();
    // 글을 쓰는 중이면 화면은 그대로 두고 다음에 그린다
    const typing = document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
    if (current === 'records') Photos.sync();
    if (current === 'lineup' || current === 'admin') Sched.sync();
    const picking = !!document.querySelector('#draft canvas');
    if (changed && !typing && !picking && !dragging && current !== 'tactics' && current !== 'admin') { const y = scrollY; go(current); scrollTo(0, y); }
  }
  let current = 'coach';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let tt = 0;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2500); }

  function players() {
    // 본인이 고친 프로필(Prof)이 먼저, 없으면 예전에 팀이 고친 값, 그것도 없으면 처음 명단
    return [...BUPAM.players, ...S.extra].map((p, i) => {
      const d = Prof.get(p.id) || {}, own = d.pos ?? (S.pos[p.id] ? S.pos[p.id].p : null);
      const base = own != null ? own.split(',').filter(x => POSNAME[x]) : p.pos, like = p.like || [];
      return { ...p, like, pos: [...base, ...like.filter(k => !base.includes(k))], foot: d.foot ?? p.foot, say: d.say || '', rest: !!d.rest, i };
    });
  }
  const LOOK = ['style', 'hair', 'skin', 'face', 'beard', 'act', 'kit', 'num'];
  const charOf = p => { const d = Prof.get(p.id) || {}; const c = { ...Pixel.defaults(p, p.i), ...S.chars[p.id], ...Object.fromEntries(LOOK.filter(k => d[k] != null).map(k => [k, d[k]])) }; c.kit = Pixel.kit(c.kit); return c; };
  // 내 프로필은 로그인한 본인만. 앱에서 새로 추가한 선수는 번호가 없어서 예전처럼 팀이 같이 고친다
  const mine = p => { const m = Prof.me(); return !!m && m.id === p.id; };
  const canEdit = p => mine(p) || S.extra.some(x => x.id === p.id);
  const profOf = p => { const c = charOf(p); return { pos: p.pos.join(','), style: +c.style, hair: +c.hair, skin: +c.skin, face: +c.face, beard: +c.beard || 0, act: c.act, kit: c.kit, num: String(c.num), foot: p.foot || '', say: p.say || '', rest: !!p.rest }; };
  function setProf(p, patch) {
    if (!mine(p)) {
      if (patch.pos != null) S.pos[p.id] = { p: patch.pos };
      const look = Object.fromEntries(LOOK.filter(k => patch[k] != null).map(k => [k, patch[k]]));
      if (Object.keys(look).length) S.chars[p.id] = { ...S.chars[p.id], ...look };
      return save();
    }
    Prof.save({ ...profOf(p), ...patch }).then(r => {
      if (r === 'denied') { Prof.logout(); toast('로그인 번호가 바뀌었어요. 다시 로그인해 주세요'); if (current === 'squad') squad(); }
      else if (r !== 'ok') toast('인터넷이 안 돼서 저장하지 못했어요');
    });
  }
  // 선수 그림은 늘 움직인다 (12장이 한 바퀴). 화면에 보이는 것만 다시 그린다
  let F = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint(root, seen) {
    const all = players();
    root.querySelectorAll('canvas[data-pid]').forEach(cv => {
      if (seen) { const b = cv.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight || !b.width) return; }
      const p = all.find(x => x.id === cv.dataset.pid); if (!p) return;
      const c = charOf(p); Pixel.draw(cv, c, { act: c.act, f: F });
    });
  }
  if (!still) setInterval(() => { if (document.hidden) return; F = (F + 1) % 12; paint(document, true); }, 140);
  const options = (list, cur) => list.map(v => `<option${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join('');

  async function shareAll(files, text) {
    if (navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.share({ files, text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    files.forEach((f, i) => setTimeout(() => { const l = document.createElement('a'); l.href = URL.createObjectURL(f); l.download = f.name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 5000); }, i * 400));
    toast(`그림 ${files.length}장을 내려받았어요. 카톡에 올려 주세요`);
  }
  // 공유창은 '방금 누른' 동작에서만 열려서, 기다림 없이 바로 파일로 바꾼다
  const png = (cv, name) => new File([Uint8Array.from(atob(cv.toDataURL('image/png').split(',')[1]), c => c.charCodeAt(0))], name, { type: 'image/png' });
  async function share(blob, name, text) {
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('파일로 저장했어요. 카톡방에 첨부해 주세요');
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('복사했어요. 카톡에 붙여넣기 하세요'); }
    catch (e) { prompt('아래 글을 복사하세요', text); }
  }

  // ---------- 수석코치 박감독 ----------
  const q = { opp: '모름', traits: [], weather: '맑음', pitch: '인조잔디(보통)', score: '경기 전·동점' };
  function coach() {
    view.innerHTML = `
    <section class="card"><h2>상대와 오늘 조건</h2>
      <div class="two">
        <label>상대 포메이션<select data-q="opp">${options(Coach.OPP, q.opp)}</select></label>
        <label>스코어<select data-q="score">${options(Object.keys(Coach.SCORE), q.score)}</select></label>
        <label>날씨<select data-q="weather">${options(Object.keys(Coach.WEATHER), q.weather)}</select></label>
        <label>잔디<select data-q="pitch">${options(Object.keys(Coach.PITCH), q.pitch)}</select></label>
      </div>
      <label>상대 특징 (여러 개)</label>
      <div class="chips">${Object.entries(Coach.TRAITS).map(([k, v]) => `<button class="chip" data-trait="${k}" aria-pressed="${q.traits.includes(k)}">${v[0]}</button>`).join('')}</div>
    </section>
    <div id="advice"></div>
    <figure class="cover"><img src="cover.jpg" alt="노랑 검정 호랑이 줄무늬 유니폼을 입은 블록 모양 선수들이 공을 몰고 달리는 그림" width="960" height="540"><figcaption><small>우리는 부팜 FC! · AI로 그린 연출 그림</small></figcaption></figure>`;
    const draw = () => {
      const a = Coach.advise(q);
      const list = x => `<ul>${x.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
      $('#advice').innerHTML = `
      <section class="card"><h2>수석코치 박감독 추천</h2><div class="big">${a.form}</div><p>${esc(a.why)}</p>
        <h3>⚔ 공격</h3>${list(a.att)}<h3>🛡 수비</h3>${list(a.def)}<h3>🌦 오늘 조건</h3>${list(a.extra)}
        <button class="btn wide" id="toLineup">⚽ 라인업·일정 달력 보러 가기</button><button class="btn alt" id="copyTxt">조언 글로 복사</button></section>
      <section class="card"><h2>👟 축구화</h2><div class="big">${a.shoe}</div><p>${esc(a.shoeWhy)}</p></section>`;
      $('#copyTxt').onclick = () => copy([`[부팜FC 수석코치 박감독] ${a.form} (상대 ${q.opp} · ${q.weather} · ${q.pitch})`,
        '공격: ' + a.att.join(' / '), '수비: ' + a.def.join(' / '), '축구화: ' + a.shoe].join('\n'));
      $('#toLineup').onclick = () => { location.hash = 'lineup'; };
    };
    view.onchange = e => { if (e.target.dataset.q) { q[e.target.dataset.q] = e.target.value; draw(); } };
    view.onclick = e => {
      const b = e.target.closest('button'); if (!b || !b.dataset.trait) return;
      const i = q.traits.indexOf(b.dataset.trait); i < 0 ? q.traits.push(b.dataset.trait) : q.traits.splice(i, 1); b.setAttribute('aria-pressed', i < 0); draw();
    };
    draw();
  }

  // ---------- 선발 라인업 ----------
  let quarter = 0, dragging = false, draggedAt = 0, draggedId = '';
  // 끌기 중에는 화면이 밀리지 않게
  view.addEventListener('touchmove', e => { if (dragging) e.preventDefault(); }, { passive: false });
  view.addEventListener('contextmenu', e => { if (e.target.closest('[data-who]')) e.preventDefault(); });
  const dlabel = d => { const x = new Date(d + 'T00:00'); return `${x.getMonth() + 1}월 ${x.getDate()}일`; };
  const formsOf = qs => { const u = [...new Set(qs.map(x => x.form))]; return u.length === 1 ? u[0] : qs.map(x => x.form).join(' → '); };
  const lineText = (form, qs) => [`[부팜FC 선발] ${formsOf(qs)}`, ...qs.map((x, n) => `${n + 1}쿼터(${x.form}): ` + x.line.map(s => `${s.pos} ${s.p ? s.p.name : '-'}${s.off ? '*' : ''}`).join(' / ') + (x.rest.length ? `\n  쉼: ${x.rest.map(p => p.name).join(', ')}` : ''))].join('\n');
  const lineFiles = (a, qs) => qs.map((x, n) => { const cv = document.createElement('canvas'); drawLineup(cv, a, x, n + 1); return png(cv, `bupamfc_${n + 1}Q.png`); });
  // 선수들이 보는 화면: 발표된 라인업만 보여 준다
  function lineupTab() {
    const L = Line.get(), all = players(), by = id => all.find(p => p.id === id) || null;
    let a = null, qs = null;
    if (L.st === 'open') {
      a = { form: L.form, weather: L.weather };
      qs = L.q.map((row, n) => ({ form: L.fs[n], line: Coach.FORMS[L.fs[n]].map((s, i) => ({ pos: s[0], x: s[1], y: s[2], p: by((row[i] || [])[0]), off: !!(row[i] || [])[1] })), rest: L.rest[n].map(by).filter(Boolean) }));
    }
    view.innerHTML = (qs ? `<section class="card"><h2>📢 발표된 라인업 <span class="tag">${dlabel(L.date)} 경기</span></h2>
        <div class="qtabs">${[0, 1, 2, 3].map(n => `<button class="chip" data-q4="${n}">${n + 1}쿼터</button>`).join('')}</div>
        <canvas class="pitch" id="board"></canvas>
        <p class="muted">* 는 원래 자리가 아닌 선수예요.</p>
        <button class="btn" id="sendImg">선발 그림 4장 보내기</button><button class="btn alt" id="copyTxt">글로 복사</button></section>`
      : L.st === 'hold' ? `<section class="card"><h2>선발 라인업</h2><div class="hold">🔒 라인업 발표 전이에요<small>${dlabel(L.date)} 경기 · 곧 발표돼요!</small></div></section>`
      : '<section class="card"><h2>선발 라인업</h2><p class="muted">아직 발표된 라인업이 없어요. 관리자가 발표하면 여기에 나와요.</p></section>')
      + '<section class="card" id="cal"></section>';
    const draw = () => {
      if (!qs) return;
      view.querySelectorAll('[data-q4]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q4 === quarter));
      drawLineup($('#board'), a, qs[quarter], quarter + 1);
    };
    view.onclick = e => {
      const b = e.target.closest('button'); if (!b || !qs) return;
      if (b.dataset.q4) { quarter = +b.dataset.q4; draw(); }
      else if (b.id === 'copyTxt') copy(lineText(a.form, qs));
      else if (b.id === 'sendImg') shareAll(lineFiles(a, qs), `부팜FC ${formsOf(qs)} 1~4쿼터 선발`);
    };
    draw(); boardPlay(() => qs && [a, qs[quarter], quarter + 1]);
    Sched.mount($('#cal'), { toast, copy }, false);
  }

  // ---------- 관리자 모드 ----------
  let triedMine = '';
  function adminDoor() {
    view.onchange = view.onpointerdown = null;
    // 선수로 로그인돼 있으면 그 번호로 한 번만 조용히 두드려 본다 (운영자 본인이면 바로 들어감)
    const m = Prof.me();
    if (m && triedMine !== m.k) { triedMine = m.k; Admin.login(m.k).then(r => { if (r === 'ok' && current === 'admin') adminTab(); }); }
    view.innerHTML = `<section class="card"><h2>🔧 관리자 모드</h2>
      <p class="muted">경기일 추가, 라인업 짜기·홀드·발표는 관리자만 해요.</p>
      <label>관리자 번호 10자리 (운영자는 자기 선수 번호도 돼요)<input id="admnum" inputmode="numeric" autocomplete="off" maxlength="14"></label>
      <button class="btn wide" id="admin">들어가기</button></section>`;
    view.onclick = async e => {
      const b = e.target.closest('#admin'); if (!b) return;
      const k = $('#admnum').value.replace(/\D/g, '');
      if (k.length !== 10) return toast('번호 10자리를 넣어 주세요');
      b.disabled = true;
      const r = await Admin.login(k);
      toast(r === 'ok' ? '관리자 모드로 들어왔어요' : r === 'denied' ? '번호가 맞지 않아요' : '인터넷을 확인해 주세요');
      if (current === 'admin') adminTab();
    };
  }
  async function adminAct(act, a, qs, present) {
    if (act === 'out') { Admin.logout(); return adminTab(); }
    const date = (Sched.next() || {}).date || new Date().toLocaleDateString('sv');
    let d;
    if (act === 'att') {
      if (!present.size) return toast('참석한 사람을 먼저 골라 주세요');
      if (date < Att.START) return toast('참석 기록은 2027년 1월 1일 경기부터 쌓여요');
      if (!confirm(`${dlabel(date)} 참석 ${present.size}명으로 기록할까요? 같은 날 기록이 있으면 이 명단으로 바뀌어요.`)) return;
      const r = await Att.put(date, [...present]);
      toast(r === 'ok' ? `${dlabel(date)} 참석 ${present.size}명을 기록했어요` : r === 'denied' ? '관리자 번호를 다시 확인해 주세요' : '인터넷이 안 돼서 못 했어요');
      if (r === 'denied') Admin.logout();
      if (current === 'admin') adminTab();
      return;
    }
    if (act === 'hold') d = { st: 'hold', date, at: Date.now() };
    else if (act === 'clear') { if (!confirm('올라가 있는 라인업(또는 홀드)을 내릴까요?')) return; d = {}; }
    else {
      if (!present.size) return toast('오늘 온 사람을 먼저 골라 주세요');
      if (!confirm(`${present.size}명으로 짠 1~4쿼터 라인업을 지금 발표할까요? 모두에게 보여요.`)) return;
      d = { st: 'open', date, form: qs[0].form, fs: qs.map(x => x.form), weather: q.weather, q: qs.map(x => x.line.map(s => [s.p ? s.p.id : '', s.off ? 1 : 0])), rest: qs.map(x => x.rest.map(p => p.id)), at: Date.now() };
    }
    const r = await Line.put(d);
    // 발표하면 그날 참석 기록도 같이 남긴다
    let att = '';
    if (r === 'ok' && act === 'open' && date >= Att.START) att = (await Att.put(date, [...present])) === 'ok' ? ' 참석 기록도 남겼어요' : ' (참석 기록은 못 남겼어요. 참석 기록 버튼을 눌러 주세요)';
    toast(r === 'ok' ? { hold: '홀드했어요. 선수들에게는 "발표 전"으로 보여요', open: '발표했어요!' + att, clear: '내렸어요' }[act] : r === 'denied' ? '관리자 번호를 다시 확인해 주세요' : '인터넷이 안 돼서 못 했어요');
    if (r === 'denied') Admin.logout();
    if (current === 'admin') adminTab();
  }
  function adminTab() {
    if (!Admin.key()) return adminDoor();
    const L = Line.get();
    const all = players().filter(p => !p.rest);
    const present = new Set((S.present || []).filter(id => all.some(p => p.id === id)));
    const byPos = GROUPS.map(([g, keys]) => [g, all.filter(p => keys.includes(p.pos[0]))]).concat([['자리 미정', all.filter(p => !POSNAME[p.pos[0]])]]).filter(x => x[1].length);
    let a, qs;
    view.innerHTML = `
    <section class="card"><h2>🔧 관리자 모드 <button class="chip" data-adm="out">나가기</button></h2>
      <p>선수들에게 보이는 것: <b>${L.st === 'open' ? `📢 발표된 라인업 (${dlabel(L.date)} 경기)` : L.st === 'hold' ? `🔒 발표 전 (${dlabel(L.date)} 경기)` : '아무것도 없음'}</b></p>
      <p class="muted">아래에서 온 사람을 골라 라인업을 짜세요. 짜는 동안은 이 휴대폰에만 있고, '라인업 발표'를 눌러야 선수들에게 보여요. '홀드'는 "발표 전이에요"라는 알림만 띄워요.</p>
      <button class="btn" data-adm="hold">🔒 홀드</button><button class="btn" data-adm="open">📢 라인업 발표</button><button class="btn alt" data-adm="clear">내리기</button>
      <p class="muted">참석 기록: 라인업을 발표하면 그날 온 사람이 자동으로 기록돼요. 발표 없이 기록만 하려면 아래에서 사람을 고르고 누르세요. 날짜는 달력의 다음 경기일(없으면 오늘)이에요.</p>
      <button class="btn alt" data-adm="att">✅ 참석 기록만 남기기</button> <span class="tag">${(Att.get()[(Sched.next() || {}).date || new Date().toLocaleDateString('sv')] || []).length}명 기록됨</span></section>
    <div class="lineup">
      <section class="card" data-drop="out"><h2>선발 라인업</h2>
        <p class="muted">참여 선수를 누르면 1~4쿼터에 자동으로 배정돼요. '오늘 온 사람' 칸·운동장으로 끌어다 놓으세요 (휴대폰은 꾹 눌렀다 끌기). 다시 누르면 빠져요.</p>
        ${byPos.map(([g, list]) => `<h4>${g}</h4><div class="pool">${list.map(p => `<button class="chip" data-who="${p.id}">${esc(p.name)}</button>`).join('')}</div>`).join('')}
        <button class="btn alt" id="all">전부 왔어요</button><button class="btn alt" id="none">다 비우기</button></section>
      <div>
        <section class="card" data-drop="in"><h2>오늘 온 사람 <span class="tag" id="cnt"></span></h2><div class="chips" id="here"></div></section>
        <section class="card" data-drop="in">
          <div class="qtabs">${[0, 1, 2, 3].map(n => `<button class="chip" data-q4="${n}">${n + 1}쿼터</button>`).join('')}</div>
          <label id="formsLabel">포메이션</label><div class="qtabs" id="forms"></div>
          <button class="chip" id="sameForm">이 포메이션을 1~4쿼터 모두에</button>
          <canvas class="pitch" id="board"></canvas>
          <p class="muted">온 사람을 누르면 1~4쿼터가 바로 자동 배정돼요. 덜 뛴 사람 먼저, 순서는 랜덤. 이름 옆 숫자는 뛰는 쿼터 수, * 는 원래 자리가 아닌 선수.</p>
          <button class="btn wide" id="dice">🎲 랜덤으로 다시 배정</button>
          <button class="btn" id="sendImg">선발 그림 4장 보내기</button><button class="btn alt" id="copyTxt">글로 복사</button></section>
      </div>
    </div>
    <section class="card" id="cal"></section>`;
    const formName = () => Coach.FORMS[S.form] ? S.form : Coach.advise(q).form;
    // 쿼터마다 따로 고른 포메이션. 안 고른 쿼터는 위의 기본 포메이션
    const fs = () => [0, 1, 2, 3].map(n => Coach.FORMS[(S.forms || [])[n]] ? S.forms[n] : formName());
    const draw = () => {
      a = { form: formName() }; qs = Coach.quarters(fs(), all.filter(p => present.has(p.id)), S.seed);
      const times = {}; qs.forEach(x => x.line.forEach(s => s.p && (times[s.p.id] = (times[s.p.id] || 0) + 1)));
      $('#cnt').textContent = present.size + '명';
      $('#here').innerHTML = all.filter(p => present.has(p.id)).map(p => `<button class="chip" data-who="${p.id}" aria-pressed="true">${esc(p.name)} <b>${times[p.id] || 0}</b></button>`).join('') || '<span class="muted">아직 없어요. 이름을 골라 주세요.</span>';
      view.querySelectorAll('.pool [data-who]').forEach(b => b.setAttribute('aria-pressed', present.has(b.dataset.who)));
      view.querySelectorAll('[data-q4]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q4 === quarter));
      const now = fs(), mine = Coach.FORMS[(S.forms || [])[quarter]];
      view.querySelectorAll('[data-q4]').forEach((b, n) => { b.innerHTML = `${n + 1}쿼터 <small>${now[n]}</small>`; });
      $('#formsLabel').innerHTML = `${quarter + 1}쿼터 포메이션 <span class="muted">(쿼터마다 따로 고를 수 있어요)</span>`;
      $('#forms').innerHTML = `<button class="chip" data-form="auto" aria-pressed="${!mine && !Coach.FORMS[S.form]}">코치 추천 (${Coach.advise(q).form})</button>` + Object.keys(Coach.FORMS).map(f => `<button class="chip" data-form="${f}" aria-pressed="${now[quarter] === f && !(f === Coach.advise(q).form && !mine && !Coach.FORMS[S.form])}">${f}</button>`).join('');
      drawLineup($('#board'), a, qs[quarter], quarter + 1);
    };
    const set = (id, on) => { on ? present.add(id) : present.delete(id); S.present = [...present]; keep(); draw(); };
    view.onchange = null;
    view.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.adm) adminAct(b.dataset.adm, a, qs, present);
      else if (b.dataset.who) { if (b.dataset.who !== draggedId || Date.now() - draggedAt > 400) set(b.dataset.who, !present.has(b.dataset.who)); }
      else if (b.dataset.q4) { quarter = +b.dataset.q4; draw(); }
      else if (b.dataset.form) { const fsel = b.dataset.form === 'auto' ? '' : b.dataset.form; S.forms = [0, 1, 2, 3].map(n => n === quarter ? fsel : (S.forms || [])[n] || ''); keep(); draw(); }
      else if (b.id === 'sameForm') { S.form = fs()[quarter] === Coach.advise(q).form && !Coach.FORMS[(S.forms || [])[quarter]] && !Coach.FORMS[S.form] ? '' : fs()[quarter]; S.forms = []; keep(); draw(); toast(`1~4쿼터 모두 ${fs()[0]}`); }
      else if (b.id === 'dice') { S.seed = String(Math.random()).slice(2, 10); keep(); draw(); toast('1~4쿼터를 다시 섞었어요'); }
      else if (b.id === 'all' || b.id === 'none') { present.clear(); if (b.id === 'all') all.forEach(p => present.add(p.id)); S.present = [...present]; keep(); draw(); }
      else if (b.id === 'copyTxt') copy(lineText(a.form, qs));
      else if (b.id === 'sendImg') {
        if (!present.size) return toast('오늘 온 사람을 먼저 골라 주세요');
        shareAll(qs.map((x, n) => { const cv = document.createElement('canvas'); drawLineup(cv, a, x, n + 1); return png(cv, `bupamfc_${n + 1}Q.png`); }), `부팜FC ${formsOf(qs)} 1~4쿼터 선발`);
      }
    };
    view.onpointerdown = e => {
      const chip = e.target.closest('[data-who]'); if (!chip || e.button) return;
      const touch = e.pointerType === 'touch', x0 = e.clientX, y0 = e.clientY;
      let ghost = null, moved = false;
      const place = (x, y) => { ghost.style.left = x + 'px'; ghost.style.top = y + 'px'; };
      const start = (x, y) => { dragging = true; ghost = chip.cloneNode(true); ghost.className = 'chip ghost'; document.body.append(ghost); place(x, y); if (navigator.vibrate) navigator.vibrate(15); };
      const hold = touch ? setTimeout(() => start(x0, y0), 250) : 0;
      const move = ev => {
        const far = Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8;
        if (!ghost) { if (far) touch ? end() : start(ev.clientX, ev.clientY); return; }
        moved = moved || far; place(ev.clientX, ev.clientY);
        if (ev.clientY < 70) scrollBy(0, -14); else if (ev.clientY > innerHeight - 120) scrollBy(0, 14);
      };
      const end = ev => {
        clearTimeout(hold); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
        if (!ghost) return;
        ghost.remove(); ghost = null; dragging = false;
        if (!moved || !ev || ev.type !== 'pointerup') return;
        draggedAt = Date.now(); draggedId = chip.dataset.who;
        const zone = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-drop]');
        if (zone) set(chip.dataset.who, zone.dataset.drop === 'in');
      };
      addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    };
    draw(); boardPlay(() => [a, qs[quarter], quarter + 1]);
    Sched.mount($('#cal'), { toast, copy }, true);
  }
  // 운동장 그림도 늘 움직인다. get 은 지금 보여 줄 [a, 쿼터, 번호] 를 돌려준다
  let boardTimer = 0;
  function boardPlay(get) {
    clearInterval(boardTimer);
    if (still) return;
    boardTimer = setInterval(() => {
      const cv = $('#board'); if (!cv) return clearInterval(boardTimer);
      const b = cv.getBoundingClientRect(), v = get();
      if (v && !document.hidden && !dragging && b.bottom > 0 && b.top < innerHeight) drawLineup(cv, ...v, F);
    }, 140);
  }
  const tmpCv = document.createElement('canvas');
  function drawLineup(cv, a, quarter, no, f) {
    const { line, rest } = quarter, PER = 10, rowsN = Math.max(1, Math.ceil(rest.length / PER)), H = 840 + rowsN * 92;
    f = f || 0;
    if (cv.width !== 600 || cv.height !== H) { cv.width = 600; cv.height = H; }
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#2f9e76' : '#2a916c'; g.fillRect(0, i * 80, 600, 80); }
    g.strokeStyle = '#e8fff8'; g.lineWidth = 3;
    g.strokeRect(10, 50, 580, 740); g.beginPath(); g.moveTo(10, 420); g.lineTo(590, 420); g.stroke(); g.beginPath(); g.arc(300, 420, 70, 0, 7); g.stroke();
    g.strokeRect(150, 50, 300, 110); g.strokeRect(150, 680, 300, 110);
    g.fillStyle = '#1b1b1f'; g.fillRect(0, 0, 600, 40);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f7b520'; g.font = 'bold 22px Galmuri11, sans-serif';
    g.fillText(`부팜 FC  ${no}쿼터  ·  ${quarter.form || a.form}  ·  ${a.weather || q.weather}`, 300, 21);
    line.forEach((s, i) => {
      const x = s.x * 6, y = 40 + s.y * 7.5;
      if (s.p) { const c = charOf(s.p); Pixel.draw(tmpCv, c, { act: c.act, f: (f + i * 5) % 12 }); g.drawImage(tmpCv, x - 36, y - 64, 72, 90); }
      g.fillStyle = '#1b1b1f'; g.fillRect(x - 46, y + 26, 92, 24);
      g.fillStyle = '#fff'; g.font = '15px Galmuri11, sans-serif'; g.fillText(`${s.pos} ${s.p ? s.p.name : '빈자리'}${s.off ? '*' : ''}`, x, y + 39);
    });
    // 아래 칸: 쉬는 사람은 벤치에 앉아 있다
    g.fillStyle = '#3a2f24'; g.fillRect(0, 800, 600, H - 800);
    g.fillStyle = '#1b1b1f'; g.fillRect(0, 800, 600, 30);
    g.fillStyle = '#f7b520'; g.font = 'bold 16px Galmuri11, sans-serif'; g.fillText(rest.length ? `🪑 벤치 · 쉬는 사람 ${rest.length}명` : '🪑 벤치 · 쉬는 사람 없음', 300, 816);
    for (let r = 0; r < rowsN; r++) {
      const row = rest.slice(r * PER, r * PER + PER), y = 838 + r * 92, W = Math.max(row.length, 3) * 58, x0 = 300 - row.length * 29;
      g.fillStyle = '#1b1b1f'; g.fillRect(300 - W / 2 - 2, y + 44, W + 4, 12);
      g.fillStyle = '#f7b520'; g.fillRect(300 - W / 2, y + 46, W, 8);
      g.fillStyle = '#1b1b1f'; g.fillRect(300 - W / 2 + 6, y + 56, 6, 12); g.fillRect(300 + W / 2 - 12, y + 56, 6, 12);
      row.forEach((p, i) => {
        const k = r * PER + i, x = x0 + i * 58;
        Pixel.draw(tmpCv, charOf(p), { act: k % 3 === 1 ? 'sitpant' : 'sit', f: (f + k * 5) % 12 }); g.drawImage(tmpCv, x + 5, y);
        g.fillStyle = '#fff'; g.font = '12px Galmuri11, sans-serif'; g.fillText(p.name, x + 29, y + 76);
      });
    }
  }

  // ---------- 경기계획 (예전 이름: 전술 GIF) ----------
  function tactics() {
    let cur = Tactics.LIST[0];
    view.innerHTML = `<section class="card"><h2>경기계획</h2>
      <div class="chips">${Tactics.LIST.map(t => `<button class="chip" data-t="${t.id}">${t.title}</button>`).join('')}</div>
      <p class="muted" id="from"></p><div id="stage"></div>
      <button class="btn wide" id="gif">GIF로 만들어 카톡에 보내기</button>
      <p class="muted">노랑 = 우리, 빨강 = 상대. 휴대폰은 공유창에서 카카오톡을 고르고, PC는 파일이 내려받아져요.</p></section>`;
    const show = () => {
      $('#stage').innerHTML = '<canvas class="pitch"></canvas>';
      Tactics.play($('#stage canvas'), cur);
      $('#from').textContent = '출처: ' + cur.from;
      view.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === cur.id));
    };
    view.onchange = null;
    view.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t) { cur = Tactics.LIST.find(t => t.id === b.dataset.t); show(); }
      else if (b.id === 'gif') {
        b.textContent = '만드는 중…'; b.disabled = true;
        setTimeout(async () => {
          const blob = Tactics.makeGif(cur);
          b.textContent = `보내기 (${(blob.size / 1e6).toFixed(1)}MB 준비됨)`; b.disabled = false;
          // 공유창은 '방금 누른' 동작에서만 열려서, 한 번 더 누르게 한다
          b.onclick = ev => { ev.stopPropagation(); share(blob, `bupamfc_${cur.id}.gif`, cur.title); };
          view.querySelectorAll('[data-t]').forEach(x => x.addEventListener('click', () => { b.onclick = null; b.textContent = 'GIF로 만들어 카톡에 보내기'; }, { once: true }));
        }, 60);
      }
    };
    show();
  }

  // ---------- 선수 ----------
  let sel = null, TEL = null;
  const telLine = id => TEL && TEL[id] ? `<a href="tel:${TEL[id]}">${TEL[id]}</a>` : '';
  // 주 자리(pos 첫 번째)로 묶는다
  const GROUPS = [['골키퍼', ['GK']], ['수비', ['CB', 'LB', 'RB']], ['미드필더', ['DM', 'CM', 'AM']], ['공격', ['LW', 'ST', 'RW']]];
  const POSNAME = { GK: '골키퍼', CB: '센터백', LB: '왼쪽 풀백', RB: '오른쪽 풀백', DM: '수비형 미드', CM: '중앙 미드', AM: '공격형 미드', LW: '왼쪽 윙', ST: '스트라이커', RW: '오른쪽 윙' };
  const pcard = x => `<button class="pcard" data-p="${x.id}" aria-pressed="${x.id === sel}"><canvas class="dot" data-pid="${x.id}"></canvas><div>${esc(x.name)}</div><small>${x.pos.slice(1).join('·') ? '+' + x.pos.slice(1).join('·') : '&nbsp;'}</small></button>`;
  function squadBoard(all) {
    const block = (title, list) => list.length ? `<h4>${title} <span class="muted">${list.length}</span></h4><div class="grid">${list.map(pcard).join('')}</div>` : '';
    return GROUPS.map(([g, keys]) => {
      const n = all.filter(x => keys.includes(x.pos[0])).length;
      return n ? `<h3>${g} ${n}명</h3>${keys.map(k => block(POSNAME[k], all.filter(x => x.pos[0] === k))).join('')}` : '';
    }).join('') + block('자리 미정', all.filter(x => !POSNAME[x.pos[0]]));
  }
  // 가능 포지션 고르는 창. 첫 번째가 주 자리
  const PITCHPOS = [['LW', 'ST', 'RW'], ['', 'AM', ''], ['', 'CM', ''], ['', 'DM', ''], ['LB', 'CB', 'RB'], ['', 'GK', '']];
  const dlg = document.body.appendChild(document.createElement('dialog'));
  dlg.id = 'posbox';
  function posBox(id) {
    const p = players().find(x => x.id === id);
    const btn = k => k ? `<button class="chip" data-pos="${k}" aria-pressed="${p.pos.includes(k)}">${p.pos[0] === k ? '★ ' : ''}${p.like.includes(k) ? '♥ ' : ''}${POSNAME[k]}</button>` : '<span></span>';
    dlg.innerHTML = `<h2>${esc(p.name)} 가능 포지션</h2>
      <p class="muted">할 수 있는 자리를 모두 누르세요. 다시 누르면 빠져요. ★ 이 주 자리예요.${p.like.length ? ' ♥ 는 명단에 적어 낸 선호 포지션이라 늘 들어 있어요.' : ''}</p>
      <div class="posgrid">${PITCHPOS.flat().map(btn).join('')}</div>
      ${p.pos.length > 1 ? `<label>주 자리<select id="mainpos">${p.pos.map(k => `<option value="${k}">${POSNAME[k]}</option>`).join('')}</select></label>` : ''}
      <button class="btn wide" data-close>다 골랐어요</button><button class="btn alt wide" data-card>선수 카드 보기</button>`;
    const put = list => { setProf(p, { pos: list.join(',') }); squad(); posBox(id); };
    dlg.onchange = e => { if (e.target.id === 'mainpos') put([e.target.value, ...p.pos.filter(k => k !== e.target.value)]); };
    dlg.onclick = e => {
      const b = e.target.closest('button'); if (!b) { if (e.target === dlg) dlg.close(); return; }
      if (b.dataset.pos) put(p.pos.includes(b.dataset.pos) ? p.pos.filter(k => k !== b.dataset.pos) : [...p.pos, b.dataset.pos]);
      else { dlg.close(); if (b.hasAttribute('data-card')) showPlayer(); }
    };
    if (!dlg.open) dlg.showModal();
  }
  // 라커룸: 선수들이 벤치에 앉아 숨을 쉰다. 자리는 매주 월요일에 바뀐다
  const weekOf = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.toLocaleDateString('sv'); };
  function locker(list) {
    const w = weekOf(), luck = p => [...w + p.id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
    // 운영진 넷은 전술판 앞에 서 있고, 나머지는 벤치에 앉는다
    const staff = ORG[Math.max(...Object.keys(ORG))].map(([role, name]) => ({ role, p: list.find(x => x.name === name) })).filter(s => s.p);
    const seat = list.filter(p => !staff.some(s => s.p === p)).sort((x, y) => luck(x) - luck(y)), per = 9, rows = [];
    for (let i = 0; i < seat.length; i += per) rows.push(seat.slice(i, i + per));
    const W = 600, FLOOR = 150, TOP = 392, RH = 92, H = TOP + rows.length * RH + 30;
    const look = seat.map(charOf), bossLook = staff.map(s => charOf(s.p)), tmp = document.createElement('canvas');
    const tig = document.createElement('canvas'); Pixel.tiger(tig);
    const ink = '#1b1b1f', YEL = '#f7b520', BLK = '#1b1b1f';
    const put = (g, c, act, f, x, y) => { Pixel.draw(tmp, c, { act, f: f % 12 }); g.drawImage(tmp, x, y); };
    const tiger = (g, x, y, w, h) => { g.fillStyle = YEL; g.fillRect(x, y, w, h); g.fillStyle = BLK; for (let i = -h; i < w; i += 12) { g.beginPath(); g.moveTo(x + Math.max(0, i), y + (i < 0 ? -i : 0)); g.lineTo(x + Math.min(w, i + h), y + Math.min(h, h - (i + h - Math.min(w, i + h)))); g.lineTo(x + Math.min(w, i + h + 5), y + Math.min(h, h - (i + h + 5 - Math.min(w, i + h + 5)))); g.lineTo(x + Math.max(0, i + 5), y + (i + 5 < 0 ? -i - 5 : 0)); g.fill(); } };
    function frame(g, n) {
      g.imageSmoothingEnabled = false; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, W, FLOOR);                 // 흰 벽
      tiger(g, 0, 0, W, 40); g.fillStyle = BLK; g.fillRect(0, 40, W, 4);    // 호랑이 무늬 띠
      g.font = 'italic bold 22px Galmuri11, sans-serif'; g.fillStyle = BLK; g.fillText('WE ARE BUPAM FC!', W / 2 + 2, 22); g.fillStyle = '#fff'; g.fillText('WE ARE BUPAM FC!', W / 2, 20);
      for (let i = 0; i < 10; i++) {                                        // 열린 옷장 + 걸린 유니폼
        const x = 6 + i * 59;
        g.fillStyle = '#d8d3c8'; g.fillRect(x, 48, 56, 84); g.fillStyle = '#fff'; g.fillRect(x + 3, 51, 50, 78);
        g.fillStyle = '#d8d3c8'; g.fillRect(x + 3, 58, 50, 2);              // 봉
        const kx = x + 12, ky = 62, gk = i === 4;
        g.fillStyle = gk ? '#7ad0ff' : YEL; g.fillRect(kx, ky, 32, 40); g.fillRect(kx - 6, ky + 2, 6, 14); g.fillRect(kx + 32, ky + 2, 6, 14);
        g.fillStyle = BLK; for (let s = 0; s < 5; s++) { g.fillRect(kx + 2 + s * 6, ky + 30 - s * 6, 8, 3); g.fillRect(kx + 14 + s * 4, ky + 36 - s * 7, 7, 3); }
        g.fillStyle = '#e8502a'; g.fillRect(kx + 11, ky, 10, 3);
        g.fillStyle = '#fff'; g.font = 'bold 13px Galmuri11, sans-serif'; g.fillText([1, 7, 9, 10, 21, 40, 17, 8, 11, 5][i], kx + 16, ky + 16);
        g.fillStyle = i % 2 ? BLK : YEL; g.fillRect(x, 132, 56, 12);        // 앉는 쿠션
        g.fillStyle = '#d8d3c8'; g.fillRect(x, 144, 56, 6);
      }
      g.fillStyle = '#e9e2d0'; g.fillRect(0, FLOOR, W, H - FLOOR);          // 반들반들한 바닥
      g.fillStyle = 'rgba(255,255,255,.55)'; [[80, 210], [300, 330], [520, 230], [140, 560], [460, 600]].forEach(([x, y]) => { if (y < H) g.fillRect(x, y, 26, 6); });
      for (let y = FLOOR, i = 0; y < H; y += 26, i++) { g.fillStyle = i % 2 ? BLK : YEL; g.fillRect(0, y + 2, 12, 22); g.fillRect(W - 12, y + 2, 12, 22); }   // 양옆 벤치
      // 바닥 한가운데 팀 마크
      const cx = W / 2, cy = 320, R = 58;
      g.save(); g.beginPath(); g.ellipse(cx, cy, R * 1.5, R * 0.8, 0, 0, 7); g.clip(); tiger(g, cx - R * 1.5, cy - R, R * 3, R * 2); g.restore();
      g.strokeStyle = BLK; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, cy, R * 1.5, R * 0.8, 0, 0, 7); g.stroke();
      g.fillStyle = BLK; g.fillRect(cx - 62, cy - 15, 124, 30); g.fillStyle = '#fff'; g.font = 'bold 20px Galmuri11, sans-serif'; g.fillText('부팜 FC', cx, cy + 1);
      // 전술판과 운영진
      g.fillStyle = ink; g.fillRect(cx - 52, 156, 104, 70); g.fillStyle = '#2f9e76'; g.fillRect(cx - 48, 160, 96, 62);
      g.strokeStyle = '#e8fff8'; g.lineWidth = 2; g.strokeRect(cx - 44, 164, 88, 54); g.beginPath(); g.moveTo(cx, 164); g.lineTo(cx, 218); g.stroke(); g.beginPath(); g.arc(cx, 191, 9, 0, 7); g.stroke();
      [[-30, 178], [-30, 204], [-14, 191], [12, 176], [12, 206], [30, 191]].forEach(([dx, dy], i) => { g.fillStyle = i < 3 ? YEL : '#ff6b6b'; g.fillRect(cx + dx - 3, dy - 3, 6, 6); });
      g.strokeStyle = '#fff'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(cx - 14, 191); g.lineTo(cx + 8 + (n % 6), 180); g.stroke(); g.setLineDash([]);
      g.fillStyle = ink; g.fillRect(cx - 40, 226, 4, 26); g.fillRect(cx + 36, 226, 4, 26);
      staff.forEach((s, i) => {
        const x = [cx - 176, cx - 116, cx + 68, cx + 128][i], y = 182;
        g.fillStyle = 'rgba(18,51,44,.2)'; g.fillRect(x + 8, y + 58, 32, 5);
        put(g, bossLook[i], ['idle', 'wave', 'click', 'jump'][i] || 'idle', n + i * 3, x, y);
        g.fillStyle = BLK; g.fillRect(x - 4, y + 64, 56, 28); g.fillStyle = YEL; g.font = 'bold 11px Galmuri11, sans-serif'; g.fillText(s.role, x + 24, y + 71);
        g.fillStyle = '#fff'; g.font = '12px Galmuri11, sans-serif'; g.fillText(s.p.name, x + 24, y + 84);
      });
      rows.forEach((row, r) => {
        const y = TOP + r * RH, gap = 62, x0 = (W - gap * row.length) / 2;
        g.fillStyle = '#b9b2a2'; g.fillRect(x0 - 2, y + 46, gap * row.length + 4, 14);
        row.forEach((p, i) => { g.fillStyle = (i + r) % 2 ? BLK : YEL; g.fillRect(x0 + i * gap + 1, y + 47, gap - 2, 9); });   // 노랑·검정 쿠션 벤치
        g.fillStyle = '#8d8779'; g.fillRect(x0 + 4, y + 60, 6, 12); g.fillRect(x0 + gap * row.length - 10, y + 60, 6, 12);
        row.forEach((p, i) => {
          const k = r * per + i, x = x0 + i * gap + 7;
          put(g, look[k], k % 3 === 0 ? 'sitpant' : 'sit', n + k * 5, x, y);   // 벤치에 앉아 숨 쉬기, 셋 중 하나는 헐떡이기
          g.fillStyle = ink; g.font = '12px Galmuri11, sans-serif'; g.fillText(p.name, x + 24, y + 70);
        });
      });
      g.drawImage(tig, W - 74, 262 + (n % 6 < 3 ? 0 : -3), 48, 42);
      g.fillStyle = '#fff'; g.fillRect(34, 286, 16, 16); g.fillStyle = ink; g.fillRect(38, 290, 4, 4); g.fillRect(44, 296, 4, 4);   // 공
    }
    return { W, H, frame };
  }
  function lockerPlay(cv, list) {
    const L = locker(list); cv.width = L.W; cv.height = L.H;
    const g = cv.getContext('2d'); let n = 0;
    (function tick() { if (n && !cv.isConnected) return; L.frame(g, n % 12); n++; setTimeout(tick, 130); })();
  }
  function lockerGif(list) {
    const L = locker(list), cv = document.createElement('canvas'); cv.width = L.W; cv.height = L.H;
    const g = cv.getContext('2d', { willReadFrequently: true });
    return Gif.encode([...Array(12).keys()].map(n => { L.frame(g, n); return g.getImageData(0, 0, L.W, L.H); }), Array(12).fill(13));
  }
  // 참석 도장판: 2027.1.1 부터 참석할 때마다 도장이 하나씩 쌓인다
  function stampCard(p) {
    const days = Att.of(p.id), total = Object.keys(Att.get()).length, slots = Math.max(10, Math.ceil((days.length + 1) / 5) * 5);
    const cell = i => days[i] ? `<div class="stamp on"><b>🐯</b>${+days[i].slice(5, 7)}/${+days[i].slice(8)}<small>${days[i].slice(2, 4)}년</small></div>` : `<div class="stamp">${i + 1}</div>`;
    return `<div class="stamps"><h3>📅 참석 기록 <span class="tag">2027.1.1부터 시작</span></h3>
      <p><span class="big">${days.length}번</span> 참석${total ? ` <span class="muted">· 기록된 경기 ${total}번 중 (${Math.round(days.length / total * 100)}%)</span>` : ''}</p>
      <div class="stampgrid">${[...Array(slots).keys()].map(cell).join('')}</div>
      <p class="muted">${days.length ? '최근: ' + days.slice(-1)[0] : '아직 도장이 없어요. 경기에 오면 관리자가 찍어 줘요.'}</p></div>`;
  }
  const showPlayer = () => document.getElementById('player').scrollIntoView();
  function squad() {
    const everyone = players(), all = everyone.filter(x => !x.rest), resting = everyone.filter(x => x.rest);
    const m = Prof.me(), meP = m && everyone.find(x => x.id === m.id);
    const p = everyone.find(x => x.id === sel) || meP || everyone[0];
    sel = p.id;
    const c = charOf(p), edit = canEdit(p), self = mine(p);
    const looks = `
        <label>머리 모양<select data-c="style">${Pixel.STYLES.map((s, i) => `<option value="${i}"${i == c.style ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        <label>표정<select data-c="face">${Pixel.FACES.map((s, i) => `<option value="${i}"${i == c.face ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        <label>수염<select data-c="beard">${Pixel.BEARDS.map((s, i) => `<option value="${i}"${i == (c.beard || 0) ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        <label>동작<select data-c="act">${Pixel.ACTS.map(a => `<option value="${a}"${a === c.act ? ' selected' : ''}>${Pixel.ACTNAME[a]}</option>`).join('')}</select></label>
        <label>머리 색<select data-c="hair">${['검정', '갈색', '금발', '은발', '빨강', '민트'].map((s, i) => `<option value="${i}"${i == c.hair ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        <label>피부<select data-c="skin">${['밝게', '보통', '그을림', '진하게'].map((s, i) => `<option value="${i}"${i == c.skin ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        <div class="two"><label>유니폼<input type="color" data-c="kit" value="${esc(c.kit)}"></label><label>등번호<input data-c="num" inputmode="numeric" maxlength="3" value="${esc(c.num)}"></label></div>`;
    const door = meP ? '<p class="muted">프로필은 본인만 바꿀 수 있어요.</p>'
      : `<label>${esc(p.name)} 본인이면 로그인 번호 10자리<input id="mynum" inputmode="numeric" autocomplete="off" maxlength="14"></label><button class="btn wide" id="login">로그인</button>`;
    view.innerHTML = `
    <section class="card"><h2>🚪 라커룸 <span class="tag">${weekOf()} 업데이트</span></h2><canvas class="pitch" id="team"></canvas>
      <p class="muted">전술판 앞에서 작전 회의 중이에요. 자리는 매주 월요일에 새로 바뀌어요.</p>
      <button class="btn" id="teamGif">움직이는 그림(GIF) 보내기</button><button class="btn alt" id="teamPic">그림 한 장 보내기</button></section>
    <section class="card"><h2>팀구성 ${all.length}명</h2>
      <p class="muted">${meP ? `<b>${esc(meP.name)}</b> 님으로 로그인했어요. 내 카드를 누르면 포지션을 고르고, 아래에서 프로필을 바꿔요. <button class="chip" id="logout">로그아웃</button>` : '내 카드를 누르고 로그인 번호 10자리를 넣으면, 내 포지션과 프로필을 직접 바꿀 수 있어요. 번호는 총무에게 받으세요.'}</p>
      ${squadBoard(all)}${resting.length ? `<h3>쉬는 중 ${resting.length}명</h3><div class="grid">${resting.map(pcard).join('')}</div>` : ''}</section>
    <section class="card" id="player"><h2>${esc(p.name)} <span class="muted">${esc(p.role)}</span>${self ? ' <span class="tag">나</span>' : ''}</h2>
      <div class="two"><div style="text-align:center"><canvas class="dot" id="me" data-pid="${p.id}" style="width:120px;height:150px"></canvas><div><span class="tag">${esc(c.tag || '')}</span></div><div>No.${esc(c.num)} · ${p.pos.join('·') || '자리 미정'}</div><div class="muted">${esc(p.foot)}${p.rest ? ' · 쉬는 중' : ''}</div>${p.like.length ? `<div class="muted">선호 ♥ ${p.like.join('·')}</div>` : ''}<div class="tel">${TEL ? (telLine(p.id) ? '📞 ' + telLine(p.id) : '<span class="muted">📞 연락처 없음</span>') : '<span class="muted">📞 연락처는 로그인하면 보여요</span>'}</div></div>
      <div>${p.say ? `<p>“${esc(p.say)}”</p>` : ''}${edit ? looks : door}</div></div>
      ${self ? `<div class="two"><label>주발<select data-f="foot">${['', '오른발', '왼발', '양발'].map(f => `<option value="${f}"${f === p.foot ? ' selected' : ''}>${f || '안 적음'}</option>`).join('')}</select></label>
        <label>한마디<input data-f="say" maxlength="40" value="${esc(p.say)}" placeholder="예) 왼발의 마법사"></label></div>
        <label>요즘 활동</label><div class="chips"><button class="chip" data-rest="0" aria-pressed="${!p.rest}">🏃 활동 중</button><button class="chip" data-rest="1" aria-pressed="${p.rest}">😴 쉬는 중</button></div>
        <p class="muted">쉬는 중으로 두면 라인업 명단에서 빠져요.</p>` : ''}
      ${stampCard(p)}
      ${edit ? '<button class="btn wide" id="editpos">가능 포지션 고르기</button>' : ''}
      <button class="btn" id="card">선수 카드 보내기</button>
    </section>
    ${TEL ? `<section class="card tel"><h2>📞 비상연락망 <span class="tag">로그인한 선수만 보여요</span></h2>${everyone.filter(x => TEL[x.id]).sort((a, b) => a.name.localeCompare(b.name, 'ko')).map(x => `<div class="row"><span class="grow">${esc(x.name)}</span>${telLine(x.id)}</div>`).join('')}<p class="muted">밖으로 퍼 나르지 말아 주세요.</p></section>` : ''}
    <section class="card"><h2>선수 추가</h2>
      <label>새 선수 이름<input id="nn" maxlength="12"></label>
      <label>자리<select id="np">${options(['ST', 'LW', 'RW', 'AM', 'CM', 'DM', 'CB', 'LB', 'RB', 'GK'])}</select></label>
      <button class="btn" id="add">선수 추가</button>
    </section>`;
    paint(view); lockerPlay($('#team'), all);
    if ((m || Admin.key()) && !TEL) Prof.tel().then(v => { if (v && !TEL) { TEL = v; if (current === 'squad' && !dlg.open) { const y = scrollY; squad(); scrollTo(0, y); } } });
    view.onchange = e => {
      const t = e.target, k = t.dataset.c;
      if (k) setProf(p, { [k]: ['style', 'hair', 'skin', 'face', 'beard'].includes(k) ? +t.value : t.value });
      else if (t.dataset.f) setProf(p, { [t.dataset.f]: t.value });
      else return;
      squad();
    };
    view.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.p) { sel = b.dataset.p; const y = scrollY; squad(); scrollTo(0, y); canEdit(players().find(x => x.id === sel)) ? posBox(sel) : showPlayer(); }
      else if (b.id === 'editpos') posBox(p.id);
      else if (b.id === 'teamPic') shareAll([png($('#team'), 'bupamfc_locker.png')], '부팜FC 라커룸');
      else if (b.id === 'teamGif') { b.textContent = '만드는 중…'; b.disabled = true; setTimeout(() => { const blob = lockerGif(all); b.textContent = `보내기 (${(blob.size / 1e6).toFixed(1)}MB 준비됨)`; b.disabled = false; b.id = 'teamGo'; b.onclick = ev => { ev.stopPropagation(); share(blob, 'bupamfc_locker.gif', '부팜FC 라커룸'); }; }, 60); }
      else if (b.dataset.rest) { setProf(p, { rest: b.dataset.rest === '1' }); squad(); }
      else if (b.id === 'logout') { Prof.logout(); TEL = null; squad(); toast('로그아웃했어요'); }
      else if (b.id === 'login') {
        const k = $('#mynum').value.replace(/\D/g, '');
        if (k.length !== 10) return toast('번호 10자리를 넣어 주세요');
        b.disabled = true;
        const r = await Prof.login(p.id, k, profOf(p));
        toast(r === 'ok' ? `${p.name} 님, 로그인했어요` : r === 'denied' ? '번호가 맞지 않아요' : '인터넷을 확인해 주세요');
        if (current === 'squad') { squad(); if (r === 'ok') showPlayer(); }
      } else if (b.id === 'add') {
        const name = $('#nn').value.trim(); if (!name) return toast('이름을 적어 주세요');
        const id = 'x' + Date.now(); S.extra.push({ id, name, role: '', foot: '', pos: [$('#np').value], base: 0, games: 0 }); save(); sel = id; squad(); showPlayer();
      } else if (b.id === 'card') {
        const cv = document.createElement('canvas'); cv.width = 400; cv.height = 280;
        const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
        g.fillStyle = '#1b1b1f'; g.fillRect(0, 0, 400, 280); g.fillStyle = '#fff1c9'; g.fillRect(8, 8, 384, 264);
        g.drawImage($('#me'), 140, 65, 120, 150);
        g.fillStyle = '#1b1b1f'; g.textAlign = 'center'; g.font = 'bold 26px Galmuri11, sans-serif';
        g.fillText(`${p.name}  No.${c.num}`, 200, 40); g.font = '16px Galmuri11, sans-serif';
        g.fillText(`부팜 FC · ${p.pos.join('·')}`, 200, 252);
        cv.toBlob(x => share(x, 'bupamfc_card.png', `부팜FC ${p.name}`));
      }
    };
  }

  // ---------- 기록 ----------
  const OURS = ['4-2-3-1', '4-2-3-1 (파브레가스식)', '4-1-2-1-2', '4-3-3', '4-3-3 지역방어', '4-4-2', '3-5-2', '3-4-3', '5-3-2', '기타'];
  const THEIRS = ['모름', '4-4-2', '4-3-3', '4-2-3-1', '4-1-2-1-2', '3-5-2', '3-4-3', '5-3-2', '기타'];
  // 조직도: 해마다 한 줄씩 더한다 (맨 앞이 회장)
  const ORG = { 2027: [['회장', '김명한'], ['단장', '전광준'], ['감독', '박재주'], ['총무', '김민석']] };
  let orgYear = Math.max(...Object.keys(ORG));
  function orgCard() {
    const all = players(), box = ([role, name]) => { const p = all.find(x => x.name === name); return `<div class="box"><b>${esc(role)}</b>${p ? `<canvas class="dot" data-pid="${p.id}"></canvas>` : ''}${esc(name)}</div>`; };
    const [top, ...rest] = ORG[orgYear];
    return `<section class="card"><h2>📋 ${orgYear}년 조직도</h2>
      ${Object.keys(ORG).length > 1 ? `<div class="chips">${Object.keys(ORG).sort().reverse().map(y => `<button class="chip" data-org="${y}" aria-pressed="${y == orgYear}">${y}년</button>`).join('')}</div>` : ''}
      <div class="org"><div class="top">${box(top)}</div><div class="line"></div><div class="rowx">${rest.map(box).join('')}</div></div></section>`;
  }
  function records() {
    const ms = [...S.matches].sort((a, b) => b.date.localeCompare(a.date));
    const n = r => ms.filter(m => Math.sign(m.us - m.them) === r).length;
    const goals = {};
    ms.forEach(m => m.scorers.split(/[,\s]+/).filter(Boolean).forEach(s => goals[s] = (goals[s] || 0) + 1));
    view.innerHTML = `
    <section class="card" id="memories"></section>
    ${orgCard()}
    <section class="card"><h2>지난 대회</h2><p><b>2025년 9월 약사 축구대회 (대전)</b><br>1승 2무 1패</p></section>
    <section class="card"><h2>경기 추가</h2>
      <div class="two"><label>날짜<input type="date" id="md" value="${new Date().toLocaleDateString('sv')}"></label><label>상대<input id="mo" maxlength="20"></label>
      <label>우리 골<input type="number" id="mu" min="0" value="0"></label><label>상대 골<input type="number" id="mt" min="0" value="0"></label></div>
      <label>득점자 (한 골에 한 번씩, 쉼표로)<input id="ms" placeholder="김강희, 김강희, 장진권"></label>
      <label>눌러서 득점자 넣기<select id="pick"><option value="">선수 고르기</option>${options(players().map(p => p.name).sort((a, b) => a.localeCompare(b, 'ko')))}</select></label>
      <div class="two"><label>우리 전술<select id="mtac"><option value="">안 적음</option>${options(OURS)}</select></label>
      <label>상대 포메이션<select id="mof">${options(THEIRS)}</select></label></div>
      <label>상대는 어땠나<textarea id="mon" rows="3" maxlength="300" placeholder="예) 왼쪽 윙이 빠름, 후반에 롱볼로 바꿈"></textarea></label>
      <label>우리 메모<textarea id="mm" rows="3" maxlength="300" placeholder="잘 된 것, 고칠 것"></textarea></label>
      <button class="btn wide" id="save">기록 저장</button></section>
    <section class="card"><h2>앱에 쌓은 기록 <span class="tag">${n(1)}승 ${n(0)}무 ${n(-1)}패</span></h2>
      ${ms.map(m => `<div class="row"><div class="grow"><b>${esc(m.date)} vs ${esc(m.opp)}</b>${[['득점', m.scorers], ['우리 전술', m.tac], ['상대', [m.oform === '모름' ? '' : m.oform, m.oppNote].filter(Boolean).join(' · ')], ['메모', m.memo]].filter(x => x[1]).map(([k, v]) => `<br><span class="muted">${k}: ${esc(v)}</span>`).join('')}</div><span class="big">${m.us}:${m.them}</span><button class="chip" data-del="${m.id}" aria-label="지우기">×</button></div>`).join('') || '<p class="muted">아직 없어요.</p>'}
      ${Object.keys(goals).length ? `<h3>득점 순위</h3>${Object.entries(goals).sort((a, b) => b[1] - a[1]).map(([k, v], i) => `<div class="row"><span class="grow">${i + 1}. ${esc(k)}</span>${v}골</div>`).join('')}` : ''}
    </section>
    ${teamCards()}`;
    paint(view);
    Photos.mount($('#memories'), { toast, send: (cv, name, text) => shareAll([png(cv, name)], text) });
    view.oninput = null;
    view.onchange = e => {
      if (e.target.id === 'imp' && e.target.files[0]) return importBackup(e.target.files[0]);
      if (e.target.id !== 'pick' || !e.target.value) return;
      const f = $('#ms'); f.value = [f.value.trim().replace(/,$/, ''), e.target.value].filter(Boolean).join(', ');
      $('#mu').value = Math.max(+$('#mu').value || 0, f.value.split(',').filter(x => x.trim()).length);
      e.target.value = '';
    };
    view.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (['join', 'leave', 'exp'].includes(b.id)) teamClick(b);
      else if (b.dataset.org) { orgYear = +b.dataset.org; records(); }
      else if (b.id === 'save') {
        const opp = $('#mo').value.trim(); if (!opp || !$('#md').value) return toast('날짜와 상대를 적어 주세요');
        S.matches.push({ id: Date.now(), date: $('#md').value, opp, us: +$('#mu').value || 0, them: +$('#mt').value || 0, scorers: $('#ms').value.trim(), memo: $('#mm').value.trim(), tac: $('#mtac').value, oform: $('#mof').value, oppNote: $('#mon').value.trim() });
        save(); records(); toast('저장했어요');
      } else if (b.dataset.del && confirm('이 경기 기록을 지울까요?')) { S.matches = S.matches.filter(m => m.id != b.dataset.del); save(); records(); }
    };
  }

  // ---------- 팀 저장소 · 백업 (기록 화면 아래) ----------
  const teamCards = () => `${Sync.on() ? `<section class="card"><h2>팀 저장소</h2><p id="syncState">${Sync.label()}</p>
      ${Sync.code() ? '<button class="btn alt" id="leave">이 기기 연결 끊기</button>'
        : '<label>팀 코드 (총무에게 받은 것)<input id="code" autocomplete="off" maxlength="40"></label><button class="btn wide" id="join">연결하기</button>'}</section>` : ''}
    <section class="card"><h2>백업 · 옮기기</h2>
      <p class="muted">${Sync.code() ? '팀 저장소와 연결돼 있어요. 백업을 불러오면 지금 기록에 더해져요.' : '입력한 내용(경기 기록·캐릭터·포지션)은 지금 이 기기에만 저장돼요. 다른 기기로 옮기려면 백업 파일을 쓰세요.'} 사진은 백업 파일에 안 들어가요.</p>
      <button class="btn" id="exp">백업 파일 저장</button><label>백업 불러오기<input type="file" id="imp" accept="application/json"></label></section>`;
  async function importBackup(file) {
    try {
      const d = JSON.parse(await file.text());
      if (!Array.isArray(d.logs) || !Array.isArray(d.matches) || !Array.isArray(d.extra)) throw 0;
      if (Sync.code()) {
        // 연결 중에는 지우지 않고 더하기만 한다
        if (!confirm('백업 파일 내용을 팀 기록에 더할까요?')) return;
        for (const k of ['logs', 'matches', 'extra']) { const have = new Set(S[k].map(x => x.id)); S[k].push(...d[k].filter(x => x.id && !have.has(x.id))); }
        S.chars = { ...d.chars, ...S.chars }; S.stats = { ...d.stats, ...S.stats }; S.pos = { ...d.pos, ...S.pos };
      } else {
        if (!confirm('지금 기기의 내용을 백업 파일 내용으로 바꿀까요?')) return;
        S = Object.assign(blank(), d);
      }
      save(); records(); toast('불러왔어요');
    } catch (err) { toast('부팜FC 백업 파일이 아니에요'); }
  }
  async function teamClick(b) {
    if (b.id === 'join') {
      const c = $('#code').value.trim();
      if (c.length < 6 || /[.#$\[\]\/]/.test(c)) return toast('팀 코드를 확인해 주세요');
      b.disabled = true;
      const ok = await Sync.connect(S, c);
      if (ok) keep();
      toast(ok ? '연결했어요' : Sync.label() === '팀 코드가 맞지 않아요' || !Sync.code() ? '연결하지 못했어요. 코드와 인터넷을 확인해 주세요' : Sync.label());
      if (current === 'records') records();
    } else if (b.id === 'leave') { if (confirm('이 기기의 연결을 끊을까요? 팀 기록은 그대로 남아요.')) { Sync.disconnect(); S.names = {}; keep(); records(); } }
    else if (b.id === 'exp') share(new Blob([JSON.stringify(S)], { type: 'application/json' }), 'bupamfc_backup.json', '부팜FC 백업');
  }

  const TABS = { coach, lineup: lineupTab, tactics, squad, records, admin: adminTab };
  function go(tab) {
    if (tab !== 'squad' && dlg.open) dlg.close();
    current = tab;
    view.onclick = view.onchange = view.oninput = view.onpointerdown = null;
    document.body.dataset.tab = tab;
    document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
    TABS[tab](); scrollTo(0, 0);
  }
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) location.hash = b.dataset.tab; };
  addEventListener('hashchange', () => go(TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'coach'));
  addEventListener('online', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if (!document.hidden) refresh(); }, 30000);
  // 도트 글꼴이 온 뒤에 그려야 캔버스 글씨도 도트체가 된다
  Promise.race([document.fonts.load('15px Galmuri11', '부'), new Promise(r => setTimeout(r, 1500))]).finally(() => { go(TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'coach'); refresh(); });
})();
