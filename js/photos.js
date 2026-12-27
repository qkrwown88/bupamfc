// 우리들의 추억: 사진은 이 기기(IndexedDB)에 두고, 팀 코드가 연결돼 있으면 팀 저장소 photos/ 에도 올려요.
// 원본만 저장하고, 도트 모양은 볼 때마다 만들어요 (언제든 원본으로 되돌릴 수 있게).
window.Photos = (() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const OK = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/;
  let db = null, memory = new Map(), box = null, ui = null, draft = [], draftDot = true, busy = null, again = false;

  // ---------- 기기 저장 ----------
  const opened = new Promise(done => {
    try {
      const r = indexedDB.open('bupamfc-photos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
      r.onsuccess = () => { db = r.result; done(); };
      r.onerror = () => done();
    } catch (e) { done(); }
  });
  const run = async (mode, fn) => {
    await opened;
    return new Promise((ok, fail) => {
      const t = db.transaction('photos', mode), r = fn(t.objectStore('photos'));
      t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => fail(t.error);
    });
  };
  const all = async () => { await opened; return db ? run('readonly', s => s.getAll()) : [...memory.values()]; };
  const get = async id => { await opened; return db ? run('readonly', s => s.get(id)) : memory.get(id); };
  const put = async x => { await opened; return db ? run('readwrite', s => s.put(x)) : memory.set(x.id, x); };
  const drop = async id => { await opened; return db ? run('readwrite', s => s.delete(id)) : memory.delete(id); };

  // ---------- 그림 ----------
  const load = src => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });
  function fit(img, max) {
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return cv;
  }
  // 도트 변환: 작게 줄이고, 색을 몇 단계로 묶은 뒤, 칸이 보이게 다시 키운다
  function pixelate(img) {
    const small = fit(img, 160), g = small.getContext('2d');
    const d = g.getImageData(0, 0, small.width, small.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const gray = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11;
      for (let c = 0; c < 3; c++) p[i + c] = Math.round(Math.min(255, Math.max(0, gray + (p[i + c] - gray) * 1.25)) / 36) * 36;
    }
    g.putImageData(d, 0, 0);
    const big = document.createElement('canvas'), k = 5;
    big.width = small.width * k; big.height = small.height * k;
    const b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(small, 0, 0, big.width, big.height);
    return big;
  }
  // 저장소 용량을 아끼려고 긴 쪽 1000px 로 줄인다. 이때 사진 속 위치 정보도 빠진다
  async function shrink(file) {
    const u = URL.createObjectURL(file);
    try { return fit(await load(u), 1000).toDataURL('image/jpeg', .78); } finally { URL.revokeObjectURL(u); }
  }

  // ---------- 화면 ----------
  async function show(cv, src, dot) {
    const img = await load(src), out = dot ? pixelate(img) : fit(img, 1000);
    cv.width = out.width; cv.height = out.height; cv.getContext('2d').drawImage(out, 0, 0);
  }
  async function gallery() {
    const list = box && box.querySelector('#gallery'); if (!list) return;
    const items = (await all()).filter(x => !x.del).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    box.querySelector('#pcount').textContent = items.length + '장';
    list.innerHTML = items.map(x => `<figure data-id="${esc(x.id)}"><canvas class="photo"></canvas>
      <figcaption><b>${esc(x.date)}</b> ${esc(x.cap)}</figcaption>
      <button class="chip" data-act="dot">${x.dot ? '원본 보기' : '도트 보기'}</button><button class="chip" data-act="send">보내기</button><button class="chip" data-act="del">지우기</button></figure>`).join('') || '<p class="muted">아직 없어요. 첫 사진을 남겨 보세요.</p>';
    for (const x of items) {
      const cv = list.querySelector(`figure[data-id="${CSS.escape(x.id)}"] canvas`);
      if (cv) await show(cv, x.src, x.dot).catch(() => {});
    }
  }
  async function preview() {
    const area = box.querySelector('#draft');
    area.innerHTML = draft.length ? `<canvas class="photo"></canvas><p class="muted">${draft.length}장 골랐어요${draft.length > 1 ? ' (첫 장 미리보기)' : ''}</p>
      <div class="chips"><button class="chip" data-look="1" aria-pressed="${draftDot}">👾 도트 모양</button><button class="chip" data-look="0" aria-pressed="${!draftDot}">📷 원본</button></div>
      <button class="btn wide" id="keepPhoto">추억에 남기기</button>` : '';
    if (draft.length) await show(area.querySelector('canvas'), draft[0], draftDot);
  }
  function mount(el, helpers) {
    box = el; ui = helpers; draft = [];
    const team = Sync.code();
    el.innerHTML = `<h2>📸 우리들의 추억 <span class="tag" id="pcount"></span></h2>
      <p class="muted">${team ? '팀 코드를 연결한 휴대폰끼리 같이 봐요.' : '지금은 이 기기에만 저장돼요. 아래 팀 저장소에 코드를 넣으면 팀원과 같이 봐요.'}</p>
      <label>사진 고르기<input type="file" id="pfile" accept="image/*" multiple></label>
      <div class="two"><label>날짜<input type="date" id="pdate" value="${new Date().toLocaleDateString('sv')}"></label><label>한 줄<input id="pcap" maxlength="40" placeholder="예) 첫 승리!"></label></div>
      <div id="draft"></div><div id="gallery"></div>`;
    el.querySelector('#pfile').onchange = async e => {
      const files = [...e.target.files].slice(0, 10);
      draft = [];
      for (const f of files) { try { draft.push(await shrink(f)); } catch (err) { ui.toast('열 수 없는 사진이 있어요'); } }
      preview();
    };
    el.addEventListener('click', click);
    gallery(); sync();
  }
  async function click(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.look) { draftDot = b.dataset.look === '1'; return preview(); }
    if (b.id === 'keepPhoto') {
      b.disabled = true;
      const date = box.querySelector('#pdate').value || new Date().toLocaleDateString('sv'), cap = box.querySelector('#pcap').value.trim();
      try {
        for (let i = 0; i < draft.length; i++) await put({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), date, cap, dot: draftDot, src: draft[i], up: 0, del: 0 });
      } catch (err) { b.disabled = false; return ui.toast('저장 공간이 모자라요'); }
      draft = []; box.querySelector('#pfile').value = ''; box.querySelector('#pcap').value = '';
      preview(); ui.toast('추억에 남겼어요'); await gallery(); sync(); return;
    }
    const fig = b.closest('figure'); if (!fig) return;
    const x = await get(fig.dataset.id); if (!x) return;
    if (b.dataset.act === 'dot') { x.dot = !x.dot; await put(x); b.textContent = x.dot ? '원본 보기' : '도트 보기'; show(fig.querySelector('canvas'), x.src, x.dot); }
    else if (b.dataset.act === 'send') ui.send(fig.querySelector('canvas'), `bupamfc_${x.date}.png`, `부팜FC ${x.date} ${x.cap}`);
    else if (b.dataset.act === 'del' && confirm(Sync.code() ? '이 사진을 지울까요? 팀원 화면에서도 없어져요.' : '이 사진을 지울까요?')) {
      if (x.up && Sync.code()) await put({ ...x, del: 1 }); else await drop(x.id);
      await gallery(); sync();
    }
  }

  // ---------- 팀 저장소 ----------
  async function exchange() {
    let changed = false;
    for (const x of await all()) {
      if (x.del) { await Sync.call('DELETE', 'photos/' + x.id); await drop(x.id); }
      else if (!x.up) {
        await Sync.call('PUT', 'photos/' + x.id, { date: x.date, cap: x.cap, dot: !!x.dot, src: x.src });
        const now = await get(x.id); if (now) await put({ ...now, up: 1 });
      }
    }
    // 번호만 먼저 받고, 없는 사진만 내려받는다 (데이터를 아끼려고)
    const ids = Object.keys(await Sync.call('GET', 'photos', undefined, '?shallow=true') || {});
    const mine = new Map((await all()).map(x => [x.id, x]));
    for (const id of ids) {
      if (mine.has(id)) continue;
      const v = await Sync.call('GET', 'photos/' + id);
      if (!v || typeof v.src !== 'string' || v.src.length > 1500000 || !OK.test(v.src)) continue;
      await put({ id, date: String(v.date || '').slice(0, 10), cap: String(v.cap || '').slice(0, 40), dot: !!v.dot, src: v.src, up: 1, del: 0 });
      changed = true;
    }
    for (const x of mine.values()) if (x.up && !x.del && !ids.includes(x.id)) { await drop(x.id); changed = true; }
    return changed;
  }
  function sync() {
    if (!Sync.on() || !Sync.code()) return Promise.resolve();
    if (busy) { again = true; return busy; }
    busy = (async () => {
      try { do { again = false; if (await exchange()) await gallery(); } while (again); }
      catch (e) { /* 인터넷이 돌아오면 다음번에 */ }
      finally { busy = null; }
    })();
    return busy;
  }
  return { mount, sync };
})();
