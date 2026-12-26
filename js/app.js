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
  async function refresh() {
    const changed = await Sync.pull(S);
    if (changed) keep();
    const el = document.getElementById('syncState'); if (el) el.textContent = Sync.label();
    // 글을 쓰는 중이면 화면은 그대로 두고 다음에 그린다
    const typing = document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
    if (changed && !typing && !dragging && current !== 'tactics') { const y = scrollY; go(current); scrollTo(0, y); }
  }
  let current = 'coach';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let tt = 0;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2500); }

  // 점수 규칙 (2025-26 참여 포인트 제도)
  const RULES = [['경기 참가', 1.5], ['월회비 선납', 1], ['참가/불참 투표(기한 내)', .5], ['개인훈련 인증', .2], ['30분 전 도착', .5], ['신규 회원 추천·정착', 3], ['음료/물품 준비·운반', .5], ['사전 사유 전달 후 불참', .7], ['투표 후 무단 불참', -2], ['팀 분위기 저해', -2], ['월회비 미납', -1], ['지각', -.5]];
  const round = v => Math.round(v * 10) / 10;
  function players() {
    return [...BUPAM.players, ...S.extra].map((p, i) => {
      const logs = S.logs.filter(l => l.pid === p.id);
      return { ...p, pos: S.pos[p.id] ? S.pos[p.id].p.split(',').filter(x => POSNAME[x]) : p.pos, i, total: round(p.base + logs.reduce((a, l) => a + l.v, 0)), games: p.games + logs.filter(l => l.rule === '경기 참가').length };
    });
  }
  const charOf = p => ({ ...Pixel.defaults(p, p.i), ...S.chars[p.id] });
  const paint = root => root.querySelectorAll('canvas[data-pid]').forEach(cv => { const p = players().find(x => x.id === cv.dataset.pid); Pixel.draw(cv, charOf(p)); });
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

  // ---------- 수석코치 ----------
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
    <div id="advice"></div>`;
    const draw = () => {
      const a = Coach.advise(q);
      const list = x => `<ul>${x.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
      $('#advice').innerHTML = `
      <section class="card"><h2>수석코치 추천</h2><div class="big">${a.form}</div><p>${esc(a.why)}</p>
        <h3>⚔ 공격</h3>${list(a.att)}<h3>🛡 수비</h3>${list(a.def)}<h3>🌦 오늘 조건</h3>${list(a.extra)}
        <button class="btn wide" id="toLineup">⚽ 선발 라인업 짜러 가기</button><button class="btn alt" id="copyTxt">조언 글로 복사</button></section>
      <section class="card"><h2>👟 축구화</h2><div class="big">${a.shoe}</div><p>${esc(a.shoeWhy)}</p></section>`;
      $('#copyTxt').onclick = () => copy([`[부팜FC 수석코치] ${a.form} (상대 ${q.opp} · ${q.weather} · ${q.pitch})`,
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
  function lineupTab() {
    const all = players();
    const present = new Set((S.present || []).filter(id => all.some(p => p.id === id)));
    const byPos = GROUPS.map(([g, keys]) => [g, all.filter(p => keys.includes(p.pos[0]))]).concat([['자리 미정', all.filter(p => !POSNAME[p.pos[0]])]]).filter(x => x[1].length);
    let a, qs;
    view.innerHTML = `
    <div class="lineup">
      <section class="card" data-drop="out"><h2>선발 라인업</h2>
        <p class="muted">오늘 온 사람을 누르거나 '오늘 온 사람' 칸·운동장으로 끌어다 놓으세요 (휴대폰은 꾹 눌렀다 끌기). 다시 누르면 빠져요.</p>
        ${byPos.map(([g, list]) => `<h4>${g}</h4><div class="pool">${list.map(p => `<button class="chip" data-who="${p.id}">${esc(p.name)}</button>`).join('')}</div>`).join('')}
        <button class="btn alt" id="all">전부 왔어요</button><button class="btn alt" id="none">다 비우기</button></section>
      <div>
        <section class="card" data-drop="in"><h2>오늘 온 사람 <span class="tag" id="cnt"></span></h2><div class="chips" id="here"></div></section>
        <section class="card" data-drop="in">
          <label>포메이션<select id="form"></select></label>
          <div class="qtabs">${[0, 1, 2, 3].map(n => `<button class="chip" data-q4="${n}">${n + 1}쿼터</button>`).join('')}</div>
          <canvas class="pitch" id="board"></canvas>
          <p class="muted">덜 뛴 사람 먼저, 같으면 참여 점수 순. 이름 옆 숫자는 뛰는 쿼터 수, * 는 원래 자리가 아닌 선수.</p>
          <button class="btn" id="sendImg">선발 그림 4장 보내기</button><button class="btn alt" id="copyTxt">글로 복사</button></section>
      </div>
    </div>`;
    const formName = () => Coach.FORMS[S.form] ? S.form : Coach.advise(q).form;
    const draw = () => {
      a = { form: formName() }; qs = Coach.quarters(a.form, all.filter(p => present.has(p.id)));
      const times = {}; qs.forEach(x => x.line.forEach(s => s.p && (times[s.p.id] = (times[s.p.id] || 0) + 1)));
      $('#cnt').textContent = present.size + '명';
      $('#here').innerHTML = all.filter(p => present.has(p.id)).map(p => `<button class="chip" data-who="${p.id}" aria-pressed="true">${esc(p.name)} <b>${times[p.id] || 0}</b></button>`).join('') || '<span class="muted">아직 없어요. 이름을 골라 주세요.</span>';
      view.querySelectorAll('.pool [data-who]').forEach(b => b.setAttribute('aria-pressed', present.has(b.dataset.who)));
      view.querySelectorAll('[data-q4]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q4 === quarter));
      $('#form').innerHTML = `<option value="">코치 추천 (${Coach.advise(q).form})</option>` + Object.keys(Coach.FORMS).map(f => `<option value="${f}"${S.form === f ? ' selected' : ''}>${f}</option>`).join('');
      drawLineup($('#board'), a, qs[quarter], quarter + 1);
    };
    const set = (id, on) => { on ? present.add(id) : present.delete(id); S.present = [...present]; keep(); draw(); };
    view.onchange = e => { if (e.target.id === 'form') { S.form = e.target.value; keep(); draw(); } };
    view.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.who) { if (b.dataset.who !== draggedId || Date.now() - draggedAt > 400) set(b.dataset.who, !present.has(b.dataset.who)); }
      else if (b.dataset.q4) { quarter = +b.dataset.q4; draw(); }
      else if (b.id === 'all' || b.id === 'none') { present.clear(); if (b.id === 'all') all.forEach(p => present.add(p.id)); S.present = [...present]; keep(); draw(); }
      else if (b.id === 'copyTxt') copy([`[부팜FC 선발] ${a.form}`, ...qs.map((x, n) => `${n + 1}쿼터: ` + x.line.map(s => `${s.pos} ${s.p ? s.p.name : '-'}${s.off ? '*' : ''}`).join(' / ') + (x.rest.length ? `\n  쉼: ${x.rest.map(p => p.name).join(', ')}` : ''))].join('\n'));
      else if (b.id === 'sendImg') {
        if (!present.size) return toast('오늘 온 사람을 먼저 골라 주세요');
        shareAll(qs.map((x, n) => { const cv = document.createElement('canvas'); drawLineup(cv, a, x, n + 1); return png(cv, `bupamfc_${n + 1}Q.png`); }), `부팜FC ${a.form} 1~4쿼터 선발`);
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
    draw();
  }
  function drawLineup(cv, a, quarter, no) {
    const { line, rest } = quarter;
    cv.width = 600; cv.height = 890;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#2f9e76' : '#2a916c'; g.fillRect(0, i * 80, 600, 80); }
    g.strokeStyle = '#e8fff8'; g.lineWidth = 3;
    g.strokeRect(10, 50, 580, 740); g.beginPath(); g.moveTo(10, 420); g.lineTo(590, 420); g.stroke(); g.beginPath(); g.arc(300, 420, 70, 0, 7); g.stroke();
    g.strokeRect(150, 50, 300, 110); g.strokeRect(150, 680, 300, 110);
    g.fillStyle = '#12332c'; g.fillRect(0, 0, 600, 40);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5ff0cc'; g.font = 'bold 22px Galmuri11, sans-serif';
    g.fillText(`부팜 FC  ${no}쿼터  ·  ${a.form}  ·  ${q.weather}`, 300, 21);
    for (const s of line) {
      const x = s.x * 6, y = 40 + s.y * 7.5;
      if (s.p) { const d = document.createElement('canvas'); Pixel.draw(d, charOf(s.p)); g.drawImage(d, x - 32, y - 56, 64, 80); }
      g.fillStyle = '#12332c'; g.fillRect(x - 46, y + 26, 92, 24);
      g.fillStyle = '#fff'; g.font = '15px Galmuri11, sans-serif'; g.fillText(`${s.pos} ${s.p ? s.p.name : '빈자리'}${s.off ? '*' : ''}`, x, y + 39);
    }
    // 아래 칸: 쉬는 사람
    g.fillStyle = '#12332c'; g.fillRect(0, 800, 600, 90);
    g.fillStyle = '#fff'; g.font = '15px Galmuri11, sans-serif';
    const rows = ['']; (rest.length ? '쉼: ' + rest.map(p => p.name).join(', ') : '쉬는 사람 없음').split(' ').forEach(w => {
      const t = (rows[rows.length - 1] + ' ' + w).trim();
      g.measureText(t).width > 570 ? rows.push(w) : rows[rows.length - 1] = t;
    });
    rows.slice(0, 4).forEach((t, i) => g.fillText(i === 3 && rows.length > 4 ? t + ' …' : t, 300, 816 + i * 20));
  }

  // ---------- 전술 GIF ----------
  function tactics() {
    let cur = Tactics.LIST[0];
    view.innerHTML = `<section class="card"><h2>전술 GIF</h2>
      <div class="chips">${Tactics.LIST.map(t => `<button class="chip" data-t="${t.id}">${t.title}</button>`).join('')}</div>
      <p class="muted" id="from"></p><div id="stage"></div>
      <button class="btn wide" id="gif">GIF로 만들어 카톡에 보내기</button>
      <p class="muted">민트 = 우리, 빨강 = 상대. 휴대폰은 공유창에서 카카오톡을 고르고, PC는 파일이 내려받아져요.</p></section>`;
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
  let sel = null;
  const AXES = ['스피드', '슈팅', '패스', '드리블', '수비'];
  // 주 자리(pos 첫 번째)로 묶는다
  const GROUPS = [['골키퍼', ['GK']], ['수비', ['CB', 'LB', 'RB']], ['미드필더', ['DM', 'CM', 'AM']], ['공격', ['LW', 'ST', 'RW']]];
  const POSNAME = { GK: '골키퍼', CB: '센터백', LB: '왼쪽 풀백', RB: '오른쪽 풀백', DM: '수비형 미드', CM: '중앙 미드', AM: '공격형 미드', LW: '왼쪽 윙', ST: '스트라이커', RW: '오른쪽 윙' };
  function squadBoard(all) {
    const card = x => `<button class="pcard" data-p="${x.id}" aria-pressed="${x.id === sel}"><canvas class="dot" data-pid="${x.id}"></canvas><div>${esc(x.name)}</div><small>${x.pos.slice(1).join('·') ? '+' + x.pos.slice(1).join('·') : '&nbsp;'}</small></button>`;
    const block = (title, list) => list.length ? `<h4>${title} <span class="muted">${list.length}</span></h4><div class="grid">${list.map(card).join('')}</div>` : '';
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
    const btn = k => k ? `<button class="chip" data-pos="${k}" aria-pressed="${p.pos.includes(k)}">${p.pos[0] === k ? '★ ' : ''}${POSNAME[k]}</button>` : '<span></span>';
    dlg.innerHTML = `<h2>${esc(p.name)} 가능 포지션</h2>
      <p class="muted">할 수 있는 자리를 모두 누르세요. 다시 누르면 빠져요. ★ 이 주 자리예요.</p>
      <div class="posgrid">${PITCHPOS.flat().map(btn).join('')}</div>
      ${p.pos.length > 1 ? `<label>주 자리<select id="mainpos">${p.pos.map(k => `<option value="${k}">${POSNAME[k]}</option>`).join('')}</select></label>` : ''}
      <button class="btn wide" data-close>다 골랐어요</button><button class="btn alt wide" data-card>선수 카드 보기</button>`;
    const put = list => { S.pos[id] = { p: list.join(',') }; save(); squad(); posBox(id); };
    dlg.onchange = e => { if (e.target.id === 'mainpos') put([e.target.value, ...p.pos.filter(k => k !== e.target.value)]); };
    dlg.onclick = e => {
      const b = e.target.closest('button'); if (!b) { if (e.target === dlg) dlg.close(); return; }
      if (b.dataset.pos) put(p.pos.includes(b.dataset.pos) ? p.pos.filter(k => k !== b.dataset.pos) : [...p.pos, b.dataset.pos]);
      else { dlg.close(); if (b.hasAttribute('data-card')) showPlayer(); }
    };
    if (!dlg.open) dlg.showModal();
  }
  const showPlayer = () => document.getElementById('player').scrollIntoView();
  function squad() {
    const all = players(), max = Math.max(1, ...all.map(p => p.total));
    const p = all.find(x => x.id === sel) || all.find(x => x.name === '박재주') || all[0];
    sel = p.id;
    const c = charOf(p), st = S.stats[p.id] || {};
    const vals = () => [...AXES.map(a => (S.stats[p.id] || {})[a] ?? null), Math.max(0, Math.round(p.total / max * 99))];
    view.innerHTML = `
    <section class="card"><h2>스쿼드 ${all.length}명</h2>
      <p class="muted">주 자리별로 묶었어요. +표시는 같이 볼 수 있는 자리. 선수를 누르면 가능 포지션을 고르는 창이 떠요.</p>
      ${squadBoard(all)}</section>
    <section class="card" id="player"><h2>${esc(p.name)} <span class="muted">${esc(p.role)}</span></h2>
      <div class="two"><div style="text-align:center"><canvas class="dot" id="me" style="width:128px;height:160px"></canvas><div>No.${esc(c.num)} · ${p.pos.join('·') || '자리 미정'}</div><div class="muted">${esc(p.foot)}</div></div>
      <div>
        <label>머리 모양<select data-c="style">${Pixel.STYLES.map((s, i) => `<option value="${i}"${i == c.style ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        <label>머리 색<select data-c="hair">${['검정', '갈색', '금발', '은발', '빨강', '민트'].map((s, i) => `<option value="${i}"${i == c.hair ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        <label>피부<select data-c="skin">${['밝게', '보통', '그을림', '진하게'].map((s, i) => `<option value="${i}"${i == c.skin ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
        <div class="two"><label>유니폼<input type="color" data-c="kit" value="${esc(c.kit)}"></label><label>등번호<input data-c="num" inputmode="numeric" maxlength="3" value="${esc(c.num)}"></label></div>
      </div></div>
      <button class="btn wide" id="editpos">가능 포지션 고르기</button>
      <canvas class="hex" id="hex"></canvas>
      <p class="muted">'참여'는 누적 점수로 자동 계산. 나머지는 아직 평가 전이면 비어 있어요. 아래에서 직접 매겨 주세요.</p>
      ${AXES.map(a => `<label>${a} <b id="v-${a}">${st[a] ?? '평가 전'}</b><input type="range" min="1" max="99" value="${st[a] ?? 50}" data-s="${a}"></label>`).join('')}
      <button class="btn" id="card">내 선수 카드 보내기</button>
    </section>
    <section class="card"><h2>선수 추가</h2>
      <label>새 선수 이름<input id="nn" maxlength="12"></label>
      <label>자리<select id="np">${options(['ST', 'LW', 'RW', 'AM', 'CM', 'DM', 'CB', 'LB', 'RB', 'GK'])}</select></label>
      <button class="btn" id="add">선수 추가</button>
    </section>`;
    Pixel.draw($('#me'), c); Pixel.hexagon($('#hex'), [...AXES, '참여'], vals()); paint(view);
    view.onchange = e => {
      const k = e.target.dataset.c; if (!k) return;
      S.chars[p.id] = { ...S.chars[p.id], [k]: e.target.value }; save(); squad();
    };
    view.oninput = e => {
      const a = e.target.dataset.s; if (!a) return;
      S.stats[p.id] = { ...S.stats[p.id], [a]: +e.target.value }; save();
      $('#v-' + a).textContent = e.target.value; Pixel.hexagon($('#hex'), [...AXES, '참여'], vals());
    };
    view.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.p) { sel = b.dataset.p; const y = scrollY; squad(); scrollTo(0, y); posBox(sel); }
      else if (b.id === 'editpos') posBox(p.id);
      else if (b.id === 'add') {
        const name = $('#nn').value.trim(); if (!name) return toast('이름을 적어 주세요');
        const id = 'x' + Date.now(); S.extra.push({ id, name, role: '', foot: '', pos: [$('#np').value], base: 0, games: 0 }); save(); sel = id; squad(); showPlayer();
      } else if (b.id === 'card') {
        const cv = document.createElement('canvas'); cv.width = 400; cv.height = 560;
        const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
        g.fillStyle = '#12332c'; g.fillRect(0, 0, 400, 560); g.fillStyle = '#d9f7ee'; g.fillRect(8, 8, 384, 544);
        g.drawImage($('#me'), 136, 50, 128, 160); g.drawImage($('#hex'), 50, 240, 300, 300);
        g.fillStyle = '#12332c'; g.textAlign = 'center'; g.font = 'bold 26px Galmuri11, sans-serif';
        g.fillText(`${p.name}  No.${c.num}`, 200, 40); g.font = '16px Galmuri11, sans-serif';
        g.fillText(`부팜 FC · ${p.pos.join('·')} · ${p.total}점`, 200, 232);
        cv.toBlob(x => share(x, 'bupamfc_card.png', `부팜FC ${p.name}`));
      }
    };
  }

  // ---------- 기록 ----------
  const OURS = ['4-2-3-1', '4-2-3-1 (파브레가스식)', '4-1-2-1-2', '4-3-3', '4-3-3 지역방어', '4-4-2', '3-5-2', '3-4-3', '5-3-2', '기타'];
  const THEIRS = ['모름', '4-4-2', '4-3-3', '4-2-3-1', '4-1-2-1-2', '3-5-2', '3-4-3', '5-3-2', '기타'];
  function records() {
    const ms = [...S.matches].sort((a, b) => b.date.localeCompare(a.date));
    const n = r => ms.filter(m => Math.sign(m.us - m.them) === r).length;
    const goals = {};
    ms.forEach(m => m.scorers.split(/[,\s]+/).filter(Boolean).forEach(s => goals[s] = (goals[s] || 0) + 1));
    view.innerHTML = `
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
    </section>`;
    view.oninput = null;
    view.onchange = e => {
      if (e.target.id !== 'pick' || !e.target.value) return;
      const f = $('#ms'); f.value = [f.value.trim().replace(/,$/, ''), e.target.value].filter(Boolean).join(', ');
      $('#mu').value = Math.max(+$('#mu').value || 0, f.value.split(',').filter(x => x.trim()).length);
      e.target.value = '';
    };
    view.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'save') {
        const opp = $('#mo').value.trim(); if (!opp || !$('#md').value) return toast('날짜와 상대를 적어 주세요');
        S.matches.push({ id: Date.now(), date: $('#md').value, opp, us: +$('#mu').value || 0, them: +$('#mt').value || 0, scorers: $('#ms').value.trim(), memo: $('#mm').value.trim(), tac: $('#mtac').value, oform: $('#mof').value, oppNote: $('#mon').value.trim() });
        save(); records(); toast('저장했어요');
      } else if (b.dataset.del && confirm('이 경기 기록을 지울까요?')) { S.matches = S.matches.filter(m => m.id != b.dataset.del); save(); records(); }
    };
  }

  // ---------- 참여도 ----------
  let rule = 0;
  const picked = new Set();
  function points() {
    const all = players().sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ko'));
    const max = Math.max(1, all[0].total);
    view.innerHTML = `
    <section class="card"><h2>누적 참여 순위</h2>
      <p class="muted">시작값은 2025-10~11월 30일 명단 점수. 그 뒤는 아래에서 쌓아요.</p>
      ${all.filter(p => p.total !== 0).map((p, i) => `<div class="row"><b>${i + 1}</b><canvas class="dot" data-pid="${p.id}" style="width:24px;height:30px"></canvas><div class="grow">${esc(p.name)} <span class="muted">경기 ${p.games}회</span><div class="bar"><i style="width:${Math.max(0, p.total) / max * 100}%"></i></div></div><b>${p.total}</b></div>`).join('')}
      <button class="btn" id="copyRank">카톡용 순위 복사</button></section>
    <section class="card"><h2>점수 쌓기</h2>
      <label>항목<select id="rule">${RULES.map((r, i) => `<option value="${i}"${i === rule ? ' selected' : ''}>${r[0]} (${r[1] > 0 ? '+' : ''}${r[1]})</option>`).join('')}</select></label>
      <label>날짜<input type="date" id="day" value="${new Date().toLocaleDateString('sv')}"></label>
      <label>해당하는 사람</label><div class="chips">${players().map(p => `<button class="chip" data-pick="${p.id}" aria-pressed="${picked.has(p.id)}">${esc(p.name)}</button>`).join('')}</div>
      <button class="btn wide" id="give">점수 쌓기</button>
      ${S.logs.length ? '<button class="btn alt" id="undo">마지막 입력 취소</button>' : ''}</section>
    ${Sync.on() ? `<section class="card"><h2>팀 저장소</h2><p id="syncState">${Sync.label()}</p>
      ${Sync.code() ? '<button class="btn alt" id="leave">이 기기 연결 끊기</button>'
        : '<label>팀 코드 (총무에게 받은 것)<input id="code" autocomplete="off" maxlength="40"></label><button class="btn wide" id="join">연결하기</button>'}</section>` : ''}
    <section class="card"><h2>백업 · 옮기기</h2>
      <p class="muted">${Sync.code() ? '팀 저장소와 연결돼 있어요. 백업을 불러오면 지금 기록에 더해져요.' : '입력한 내용(점수·기록·캐릭터·능력치)은 지금 이 기기에만 저장돼요. 다른 기기로 옮기려면 백업 파일을 쓰세요.'}</p>
      <button class="btn" id="exp">백업 파일 저장</button><label>백업 불러오기<input type="file" id="imp" accept="application/json"></label></section>`;
    paint(view);
    view.oninput = null;
    view.onchange = async e => {
      if (e.target.id === 'rule') rule = +e.target.value;
      if (e.target.id !== 'imp' || !e.target.files[0]) return;
      try {
        const d = JSON.parse(await e.target.files[0].text());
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
        save(); points(); toast('불러왔어요');
      } catch (err) { toast('부팜FC 백업 파일이 아니에요'); }
    };
    view.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'join') {
        const c = $('#code').value.trim();
        if (c.length < 6 || /[.#$\[\]\/]/.test(c)) return toast('팀 코드를 확인해 주세요');
        b.disabled = true;
        const ok = await Sync.connect(S, c);
        if (ok) keep();
        toast(ok ? '연결했어요' : Sync.label() === '팀 코드가 맞지 않아요' || !Sync.code() ? '연결하지 못했어요. 코드와 인터넷을 확인해 주세요' : Sync.label());
        points(); return;
      }
      if (b.id === 'leave') { if (confirm('이 기기의 연결을 끊을까요? 팀 기록은 그대로 남아요.')) { Sync.disconnect(); S.names = {}; keep(); points(); } return; }
      if (b.dataset.pick) { picked.has(b.dataset.pick) ? picked.delete(b.dataset.pick) : picked.add(b.dataset.pick); b.setAttribute('aria-pressed', picked.has(b.dataset.pick)); }
      else if (b.id === 'give') {
        if (!picked.size) return toast('사람을 먼저 골라 주세요');
        const batch = Date.now(), [name, v] = RULES[rule];
        picked.forEach(pid => S.logs.push({ id: batch + '_' + pid, batch, pid, rule: name, v, day: $('#day').value }));
        toast(`${picked.size}명 · ${name} 반영`); picked.clear(); save(); points();
      } else if (b.id === 'undo') { const last = Math.max(...S.logs.map(l => l.batch)), hit = S.logs.filter(l => l.batch === last); if (!confirm(`마지막 입력(${hit[0].rule} ${hit.length}명)을 취소할까요?`)) return; S.logs = S.logs.filter(l => l.batch !== last); save(); points(); toast('취소했어요'); }
      else if (b.id === 'copyRank') copy('[부팜FC 참여도 TOP10]\n' + all.slice(0, 10).map((p, i) => `${i + 1}. ${p.name} ${p.total}점`).join('\n'));
      else if (b.id === 'exp') share(new Blob([JSON.stringify(S)], { type: 'application/json' }), 'bupamfc_backup.json', '부팜FC 백업');
    };
  }

  const TABS = { coach, lineup: lineupTab, tactics, squad, records, points };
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
