// 블록 인형 캐릭터 (우리 유니폼, 움직임)와 마스코트
window.Pixel = (() => {
  const SKIN = ['#ffd9b8', '#f0bd93', '#d09a6c', '#9a6b45'];
  const HAIR = ['#20242b', '#6b4226', '#d9a441', '#c9ced6', '#e2574c', '#2f8f7a'];
  const STYLES = ['짧은머리', '바가지', '삐죽', '민머리', '머리띠', '긴머리', '가르마', '곱슬', '모히칸', '투블럭', '앞머리', '올백'];
  const FACES = ['초롱', '웃는 눈', '콩알', '윙크'].flatMap(e => ['얌전', '활짝', '씨익', '오!'].map(m => `${e} · ${m}`));
  const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  // 우리 유니폼: 노랑 바탕에 검정 호랑이 줄무늬, 검정 바지, 흰 양말. 키퍼는 하늘색
  const TEAM = '#f7b520', KEEPER = '#7ad0ff', STRIPE = '#1b1b1f';
  // 예전 기본색(민트·금색)으로 저장된 것은 새 유니폼 색으로 본다
  const kit = c => ({ '#3ecfae': TEAM, '#ffcf4d': KEEPER }[String(c).toLowerCase()] || c);
  // 포지션마다 어울리는 개성. 유명 선수의 머리 모양·수염·세리머니 같은 특징만 따 왔다 (얼굴을 닮게 그리지 않고, 이름도 쓰지 않는다)
  // style: 머리 모양, hair: 머리 색, beard: 0 없음 1 까칠 2 덥수룩 3 콧수염, act: 동작
  const MOTIF = {
    GK: [{ style: 0, hair: 0, beard: 2, act: 'idle', tag: '철벽 수문장' }, { style: 0, hair: 2, beard: 0, act: 'jump', tag: '스위퍼 키퍼' }],
    CB: [{ style: 7, hair: 1, beard: 0, act: 'pant', tag: '투혼의 주장' }, { style: 3, hair: 0, beard: 1, act: 'idle', tag: '통곡의 벽' }, { style: 8, hair: 0, beard: 2, act: 'wave', tag: '싸움닭 수비수' }, { style: 9, hair: 0, beard: 0, act: 'run', tag: '괴물 수비수' }],
    FB: [{ style: 7, hair: 0, beard: 0, act: 'juggle', tag: '삼바 풀백' }, { style: 0, hair: 0, beard: 0, act: 'run', tag: '초롱초롱 풀백' }, { style: 2, hair: 2, beard: 0, act: 'run', tag: '총알 풀백' }, { style: 4, hair: 1, beard: 1, act: 'pant', tag: '오버래핑 장인' }],
    DM: [{ style: 5, hair: 1, beard: 2, act: 'idle', tag: '마에스트로' }, { style: 3, hair: 0, beard: 0, act: 'juggle', tag: '우아한 마법사' }, { style: 9, hair: 0, beard: 0, act: 'run', tag: '두 개의 심장' }, { style: 4, hair: 2, beard: 0, act: 'pant', tag: '진공청소기' }, { style: 1, hair: 0, beard: 3, act: 'wave', tag: '중원의 사령관' }],
    AM: [{ style: 6, hair: 0, beard: 0, act: 'juggle', tag: '판타지스타' }, { style: 10, hair: 1, beard: 1, act: 'wave', tag: '킬패스 장인' }],
    WG: [{ style: 9, hair: 0, beard: 0, act: 'click', tag: '찰칵 윙어' }, { style: 5, hair: 0, beard: 0, act: 'juggle', tag: '웃는 마법사' }, { style: 2, hair: 2, beard: 0, act: 'run', tag: '번개 윙어' }, { style: 8, hair: 0, beard: 0, act: 'jump', tag: '화려한 드리블러' }, { style: 11, hair: 1, beard: 1, act: 'run', tag: '측면의 지배자' }],
    ST: [{ style: 6, hair: 0, beard: 0, act: 'jump', tag: '점프 세리머니 골잡이' }, { style: 0, hair: 1, beard: 2, act: 'juggle', tag: '작은 거인' }, { style: 11, hair: 0, beard: 3, act: 'idle', tag: '사자왕' }, { style: 10, hair: 0, beard: 0, act: 'click', tag: '황제 골잡이' }],
  };
  const GROUP = { GK: 'GK', CB: 'CB', LB: 'FB', RB: 'FB', DM: 'DM', CM: 'DM', AM: 'AM', LW: 'WG', RW: 'WG', ST: 'ST' };
  const ACTS = ['idle', 'pant', 'run', 'jump', 'wave', 'juggle', 'click'];
  const ACTNAME = { idle: '숨 고르기', pant: '헐떡이기', run: '달리기', jump: '점프 세리머니', wave: '손 흔들기', juggle: '리프팅', click: '찰칵 세리머니' };
  const BEARDS = ['없음', '까칠한 수염', '덥수룩한 수염', '콧수염'];
  function defaults(p, i) {
    const h = hash(p.name), list = MOTIF[GROUP[p.pos[0]]] || MOTIF.DM, m = list[(i + (h >> 4)) % list.length];
    return { skin: h % 3, hair: m.hair, style: m.style, beard: m.beard, act: m.act, tag: m.tag, face: (i * 7 + 3) % 16, kit: p.pos[0] === 'GK' ? KEEPER : TEAM, num: i + 1 };
  }
  // 48 x 60 (가로세로 비는 예전과 같은 4:5). 네모 블록 인형: 큰 네모 머리, 네모 몸, 네모 팔다리. SPLIT 번째 줄부터 다리
  const SW = 48, SH = 60, SPLIT = 43;
  const SKIN_D = ['#e6b08a', '#cf9a70', '#ad7a50', '#7a5232'];
  const HAIR_L = ['#4a505c', '#9c6a40', '#f6d27a', '#f3f5f8', '#ff8f84', '#66d0b6'];
  const HAIR_D = ['#0e1014', '#4a2c18', '#a87a24', '#9aa1ac', '#a83a32', '#1f6b5b'];
  // 동작마다 몸이 어떻게 움직이는지. f 는 0~11 (12장이 한 바퀴)
  function pose(act, f) {
    const s = Math.sin(2 * Math.PI * f / 12), s2 = Math.sin(4 * Math.PI * f / 12), k = f % 6;
    const P = { J: 0, B: 0, aL: 0, aR: 0, upL: 0, upR: 0, lL: 0, lR: 0, open: 0, sweat: 0, puff: 0, ball: -1, sit: 0, flash: 0, hx: 0 };
    const calm = () => { P.B = s > 0.3 ? -1 : 0; };
    const pant = () => { P.B = s2 > 0.3 ? -2 : s2 > -0.3 ? -1 : 0; P.open = 1; P.sweat = 1; P.puff = s2 < -0.3; };
    if (act === 'idle') calm();
    if (act === 'pant') pant();
    if (act === 'run') { P.lL = [0, 4, 6, 2, 0, 0][k]; P.lR = [2, 0, 0, 0, 4, 6][k]; P.aL = [3, 0, -4, -4, 0, 3][k]; P.aR = [-4, 0, 3, 3, 0, -4][k]; P.B = k % 3 === 1 ? -1 : 0; }
    if (act === 'jump') { P.J = [0, -3, -6, -8, -8, -6, -3, 0, 0, 0, 0, 0][f]; if (P.J < -2) { P.upL = P.upR = 1; P.lL = P.lR = 2; P.open = 1; } }
    if (act === 'wave') { calm(); P.upR = 1; P.hx = [0, 1, 2, 1, 0, -1][k]; P.open = 1; }
    if (act === 'juggle') { P.ball = [0, 5, 8, 9, 8, 5][k]; P.lR = [5, 2, 0, 0, 0, 2][k]; P.B = k === 0 ? -1 : 0; }
    if (act === 'click') { calm(); P.upL = P.upR = 2; P.flash = f < 2; }
    if (act === 'sit') { calm(); P.sit = 1; }
    if (act === 'sitpant') { pant(); P.sit = 1; }
    return P;
  }
  // opt: { act: 동작, f: 0~11 }. 없으면 가만히 선 모습
  function draw(cv, c, opt) {
    cv.width = SW; cv.height = SH;
    const g = cv.getContext('2d'), f = (opt && opt.f) || 0, P = pose(opt && opt.act, f);
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const ink = '#1b1b1f', o = (x, y, w, h, col) => { r(x - 1, y - 1, w + 2, h + 2, ink); r(x, y, w, h, col); };
    const skin = SKIN[c.skin] || SKIN[0], dark = SKIN_D[c.skin] || SKIN_D[0], shirt = kit(c.kit), s = +c.style, beard = +c.beard || 0;
    const hair = HAIR[c.hair] || HAIR[0], lite = HAIR_L[c.hair] || hair, deep = HAIR_D[c.hair] || hair;
    const face = +c.face || 0, e = (face >> 2) & 3, m = face & 3, gk = shirt === KEEPER;
    const stripe = c.plain ? 'rgba(0,0,0,.12)' : STRIPE;
    const J = P.J, by = J + P.B, hy = 5 + by;
    r(14 - J / 2, 58, 20 + J, 2, 'rgba(0,0,0,.22)');                        // 그림자
    // 다리
    [[15, P.lL], [25, P.lR]].forEach(([x, lift], n) => {
      const top = SPLIT + J, H = P.sit ? 9 : 14 - lift;
      o(x, top, 8, H, skin);
      r(x, top, 8, Math.min(5, H), '#2b2b33'); r(n ? x + 7 : x, top, 1, Math.min(5, H), TEAM);
      r(x, top + H - 6, 8, 4, '#fff'); r(x, top + H - 6, 8, 1, TEAM); r(x + 6, top + H - 5, 2, 3, '#cfd3da');
      r(x, top + H - 2, 8, 2, '#4aa8ff'); r(x, top + H - 2, 3, 1, '#9fd2ff');
    });
    // 몸
    const th = 16 - P.B;
    o(15, 27 + by, 18, th, shirt);
    for (let y = 0; y < th; y++) for (let x = 0; x < 18; x++) if ((x + y + (y >> 2) * 2) % 7 < 2) r(15 + x, 27 + by + y, 1, 1, stripe);   // 호랑이 줄무늬
    r(20, 27 + by, 8, 2, '#e8502a'); r(28, 31 + by, 3, 3, '#fff'); r(30, 27 + by, 3, th, 'rgba(0,0,0,.18)');
    // 팔
    const glove = (x, y) => { if (gk) { o(x - 1, y - 1, 8, 5, '#fff'); r(x - 1, y + 1, 8, 1, '#3ecf6e'); } else r(x, y, 6, 3, skin); };
    [[8, P.aL, P.upL, 0], [34, P.aR, P.upR, P.hx]].forEach(([x, a, up, hx], n) => {
      const y0 = 27 + by;
      if (up === 1) { o(x + hx, y0 - 12, 6, 14, skin); r(x + hx, y0 - 5, 6, 7, shirt); r(x + hx + 1, y0 - 3, 3, 1, stripe); glove(x + hx, y0 - 12); }
      else if (up === 2) { o(x, y0, 6, 6, shirt); r(x + 1, y0 + 2, 3, 1, stripe); o(n ? 32 : 10, hy + 7, 6, 6, skin); }
      else {
        const len = a < 0 ? 16 + a : 16, y = y0 + (a > 0 ? 1 : 0);
        o(x, y, 6, len, skin); r(x, y, 6, Math.min(7, len), shirt); r(x + 1, y + 2, 3, 1, stripe); r(x + 2, y + 5, 3, 1, stripe);
        if (n) r(x + 4, y, 2, len, 'rgba(0,0,0,.18)');
        glove(x, y + len - 3);
      }
    });
    // 머리
    if (s === 5) { o(10, hy + 2, 3, 22, hair); o(35, hy + 2, 3, 22, deep); }
    if (s === 7) { o(9, hy + 2, 4, 11, hair); o(35, hy + 2, 4, 11, deep); }
    o(13, hy, 22, 22, skin);
    r(32, hy, 3, 22, dark); r(13, hy + 20, 19, 2, dark);
    // 얼굴
    const brow = () => { r(17, hy + 7, 5, 1, deep); r(26, hy + 7, 5, 1, deep); };
    const big = x => { r(x, hy + 9, 5, 4, '#fff'); r(x === 17 ? x + 2 : x, hy + 9, 3, 4, '#3a2a1a'); r(x === 17 ? x + 2 : x, hy + 9, 1, 1, '#fff'); };
    const eye = x => {
      if (e === 0 || e === 3) big(x);
      if (e === 1) { r(x, hy + 10, 5, 1, ink); r(x, hy + 11, 1, 1, ink); r(x + 4, hy + 11, 1, 1, ink); }
      if (e === 2) { r(x + 1, hy + 9, 3, 3, ink); r(x + 1, hy + 9, 1, 1, '#fff'); r(x, hy + 6, 5, 2, deep); }
    };
    eye(17); if (e === 3) r(26, hy + 11, 5, 1, ink); else eye(26);
    if (e !== 2) brow();
    r(23, hy + 13, 2, 2, dark);
    if (beard === 1) r(13, hy + 15, 22, 7, 'rgba(40,30,25,.3)');
    if (beard === 2) { r(13, hy + 13, 3, 9, hair); r(32, hy + 13, 3, 9, deep); r(13, hy + 18, 22, 4, hair); r(19, hy + 15, 10, 1, hair); r(19, hy + 16, 2, 2, hair); r(27, hy + 16, 2, 2, hair); }
    if (beard === 3) { r(19, hy + 15, 10, 2, hair); r(18, hy + 16, 2, 2, hair); r(28, hy + 16, 2, 2, hair); }
    if (!beard) { r(14, hy + 14, 3, 2, 'rgba(255,120,120,.55)'); r(30, hy + 14, 3, 2, 'rgba(255,120,120,.55)'); }
    if (P.open || m === 3) { r(21, hy + 16, 6, 4, '#6b1f1f'); r(22, hy + 19, 4, 1, '#e5606a'); }
    else if (m === 1) { r(20, hy + 16, 8, 3, '#6b1f1f'); r(21, hy + 16, 6, 1, '#fff'); }
    else if (m === 2) { r(21, hy + 17, 6, 1, ink); r(27, hy + 16, 1, 1, ink); }
    else r(21, hy + 17, 6, 1, '#9b4038');
    // 머리카락
    const cap = () => { o(13, hy - 1, 22, 6, hair); r(15, hy, 8, 1, lite); r(32, hy - 1, 3, 6, deep); };
    if (s === 0) { cap(); r(13, hy + 5, 2, 4, hair); r(33, hy + 5, 2, 4, deep); }
    if (s === 1) { cap(); r(13, hy + 5, 22, 2, hair); r(13, hy + 7, 2, 3, hair); r(33, hy + 5, 2, 5, deep); r(15, hy + 5, 6, 1, lite); }
    if (s === 2) { cap(); o(15, hy - 4, 4, 3, hair); o(22, hy - 5, 4, 4, hair); o(29, hy - 4, 4, 3, deep); r(22, hy - 5, 1, 3, lite); }
    if (s === 3) r(17, hy + 1, 5, 1, 'rgba(255,255,255,.6)');
    if (s === 4) { cap(); r(13, hy + 5, 22, 2, '#ff5a6e'); r(32, hy + 5, 3, 2, '#c93a50'); o(35, hy + 5, 3, 4, '#ff5a6e'); }
    if (s === 5) { cap(); r(13, hy + 5, 9, 1, hair); r(13, hy + 6, 4, 1, hair); }
    if (s === 6) { cap(); r(13, hy + 5, 12, 1, hair); r(13, hy + 6, 7, 1, hair); r(13, hy + 7, 3, 1, hair); r(26, hy - 1, 1, 5, deep); r(33, hy + 5, 2, 3, deep); }
    if (s === 7) { o(10, hy - 5, 28, 11, hair); r(34, hy - 5, 4, 11, deep); for (let i = 0; i < 6; i++) r(12 + i * 4, hy - 3 + (i % 2) * 3, 2, 1, lite); r(13, hy + 6, 3, 1, hair); r(20, hy + 6, 3, 1, hair); r(28, hy + 6, 3, 1, hair); }
    if (s === 8) { o(21, hy - 6, 6, 11, hair); r(21, hy - 6, 2, 7, lite); r(25, hy - 6, 2, 11, deep); }
    if (s === 9) { o(13, hy - 3, 22, 8, hair); r(15, hy - 2, 9, 1, lite); r(32, hy - 3, 3, 8, deep); r(13, hy + 5, 2, 5, 'rgba(0,0,0,.25)'); r(33, hy + 5, 2, 5, 'rgba(0,0,0,.3)'); }
    if (s === 10) { cap(); r(13, hy + 5, 22, 1, hair); r(14, hy + 6, 3, 2, hair); r(19, hy + 6, 3, 1, hair); r(24, hy + 6, 3, 2, hair); r(29, hy + 6, 3, 1, deep); }
    if (s === 11) { cap(); o(22, hy - 6, 6, 5, hair); r(22, hy - 6, 2, 3, lite); r(23, hy + 5, 2, 1, hair); r(13, hy + 5, 2, 3, hair); r(33, hy + 5, 2, 3, deep); }
    // 땀·입김·공·찰칵
    if (P.sweat) r(38, hy + 5 + (f * 2) % 10, 2, 3, '#4aa8ff');
    if (P.puff) { r(29, hy + 17, 3, 2, '#fff'); r(33, hy + 15, 3, 3, '#fff'); }
    if (P.ball >= 0) { const y = 50 - P.ball * 3; o(37, y, 7, 7, '#fff'); r(39, y + 2, 3, 3, ink); r(37, y, 2, 2, ink); }
    if (P.flash) { r(0, hy + 4, 48, 2, 'rgba(255,255,255,.9)'); r(22, hy - 4, 2, 18, 'rgba(255,255,255,.9)'); }
  }
  // 마스코트 아기 호랑이 (16 x 14)
  function tiger(cv) {
    cv.width = 16; cv.height = 14;
    const g = cv.getContext('2d');
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const ink = '#1b1b1f', fur = '#f7a01c';
    r(1, 0, 5, 5, ink); r(10, 0, 5, 5, ink); r(2, 1, 3, 3, fur); r(11, 1, 3, 3, fur); r(3, 2, 1, 1, '#ff9d9d'); r(12, 2, 1, 1, '#ff9d9d');
    r(2, 2, 12, 12, ink); r(1, 4, 14, 8, ink);
    r(3, 3, 10, 10, fur); r(2, 5, 12, 6, fur);
    r(7, 3, 2, 3, STRIPE); r(2, 6, 2, 1, STRIPE); r(12, 6, 2, 1, STRIPE); r(2, 8, 2, 1, STRIPE); r(12, 8, 2, 1, STRIPE);
    r(5, 6, 2, 2, ink); r(9, 6, 2, 2, ink); r(5, 6, 1, 1, '#fff'); r(9, 6, 1, 1, '#fff');
    r(5, 9, 6, 3, '#fff'); r(7, 9, 2, 1, '#ff7b8a'); r(7, 10, 2, 1, ink);
    r(3, 9, 2, 1, '#ff9d9d'); r(11, 9, 2, 1, '#ff9d9d');
  }
  function hexagon(cv, labels, vals) {
    const S = 300; cv.width = cv.height = S;
    const g = cv.getContext('2d'), c = S / 2, R = 100;
    const pt = (i, k) => [c + Math.cos(-Math.PI / 2 + i * Math.PI / 3) * R * k, c + Math.sin(-Math.PI / 2 + i * Math.PI / 3) * R * k];
    const poly = ks => { g.beginPath(); ks.forEach((k, i) => g[i ? 'lineTo' : 'moveTo'](...pt(i, k))); g.closePath(); };
    g.strokeStyle = '#9fdccd'; g.lineWidth = 1;
    [.25, .5, .75, 1].forEach(k => { poly(Array(6).fill(k)); g.stroke(); });
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(c, c); g.lineTo(...pt(i, 1)); g.stroke(); }
    poly(vals.map(v => (v ?? 0) / 99)); g.fillStyle = 'rgba(62,207,174,.55)'; g.fill(); g.strokeStyle = '#12332c'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#12332c'; g.font = '14px Galmuri11, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    labels.forEach((l, i) => { const [x, y] = pt(i, 1.28); g.fillText(l, x, y - 8); g.fillText(vals[i] == null ? '-' : vals[i], x, y + 9); });
  }
  return { SKIN, HAIR, STYLES, FACES, ACTS, ACTNAME, BEARDS, SW, SH, SPLIT, TEAM, KEEPER, kit, defaults, draw, tiger, hexagon };
})();
