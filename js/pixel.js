// 도트 캐릭터 (우리 유니폼)와 마스코트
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
  // 처음 모습은 순서(i)로 정해서 29명이 모두 다르게 나온다 (머리 모양 9가지 x 표정 16가지)
  const START = [0, 6, 1, 9, 2, 10, 7, 11, 8];
  function defaults(p, i) {
    const h = hash(p.name);
    return { skin: h % 3, hair: [0, 0, 1, 0, 1][i % 5], style: START[i % 9], face: (i * 7 + 3) % 16, kit: p.pos[0] === 'GK' ? KEEPER : TEAM, num: i + 1 };
  }
  // 32 x 40 도트 (가로세로 비는 예전과 같은 4:5). 큰 머리·큰 눈, 머리카락과 옷에 밝은 색·어두운 색을 같이 쓴다.
  // SPLIT 번째 줄부터 바지·다리 (라커룸 그림이 이 줄에서 나눠 그림)
  const SW = 32, SH = 40, SPLIT = 29;
  const SKIN_D = ['#e6b08a', '#cf9a70', '#ad7a50', '#7a5232'];
  const HAIR_L = ['#4a505c', '#9c6a40', '#f6d27a', '#f3f5f8', '#ff8f84', '#66d0b6'];
  const HAIR_D = ['#0e1014', '#4a2c18', '#a87a24', '#9aa1ac', '#a83a32', '#1f6b5b'];
  function draw(cv, c) {
    cv.width = SW; cv.height = SH;
    const g = cv.getContext('2d');
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const ink = '#1b1b1f', skin = SKIN[c.skin] || SKIN[0], dark = SKIN_D[c.skin] || SKIN_D[0], shirt = kit(c.kit), s = +c.style;
    const hair = HAIR[c.hair] || HAIR[0], lite = HAIR_L[c.hair] || hair, deep = HAIR_D[c.hair] || hair;
    const face = +c.face || 0, e = (face >> 2) & 3, m = face & 3, bare = s === 3 || s === 8;
    // 뒤로 넘어가는 머리
    if (s === 5) { r(5, 7, 22, 15, ink); r(6, 8, 20, 13, deep); }
    if (s === 7) { r(4, 1, 24, 12, ink); r(5, 2, 22, 10, hair); }
    // 머리
    r(8, 4, 16, 16, ink); r(7, 6, 18, 12, ink); r(5, 10, 22, 5, ink);
    r(9, 5, 14, 14, skin); r(8, 7, 16, 10, skin);
    r(6, 11, 2, 3, skin); r(24, 11, 2, 3, dark);                          // 귀
    r(22, 8, 2, 9, dark); r(10, 18, 12, 1, dark); r(21, 17, 2, 1, dark);  // 얼굴 명암
    if (!bare) {
      r(9, 2, 14, 2, ink); r(7, 4, 18, 2, ink);
      r(10, 3, 12, 1, hair); r(8, 4, 16, 4, hair); r(7, 6, 18, 2, hair);
      r(11, 4, 6, 1, lite); r(10, 5, 3, 1, lite); r(20, 5, 4, 3, deep);
    } else r(11, 6, 4, 1, '#fff6');
    if (s === 0) { r(8, 8, 2, 2, hair); r(22, 8, 2, 2, deep); r(10, 8, 3, 1, hair); r(19, 8, 3, 1, hair); }
    if (s === 1) { r(8, 8, 16, 2, hair); r(8, 10, 1, 3, hair); r(23, 10, 1, 3, deep); r(10, 8, 5, 1, lite); r(19, 9, 5, 1, deep); }
    if (s === 2) {
      [7, 12, 17, 22].forEach((x, i) => { r(x, 1, 4, 3, ink); r(x + 1, 0, 2, 1, ink); r(x + 1, 1, 2, 3, i > 2 ? deep : hair); r(x + 1, 1, 1, 1, lite); });
      r(9, 8, 2, 2, hair); r(13, 8, 2, 1, hair); r(17, 8, 2, 2, hair); r(21, 8, 2, 1, deep);
    }
    if (s === 4) { r(8, 8, 2, 1, hair); r(7, 8, 18, 2, '#ff5a6e'); r(7, 9, 18, 1, '#c93a50'); r(24, 9, 3, 2, '#ff5a6e'); }
    if (s === 5) { r(7, 8, 2, 12, hair); r(23, 8, 2, 12, deep); r(10, 8, 6, 1, hair); r(7, 9, 1, 8, lite); }
    if (s === 6) { r(8, 8, 10, 1, hair); r(8, 9, 6, 1, hair); r(8, 10, 2, 1, hair); r(22, 8, 2, 3, deep); r(18, 4, 1, 4, deep); }
    if (s === 7) {
      [[6, 1], [11, 0], [16, 0], [21, 1]].forEach(([x, y]) => { r(x, y, 5, 3, ink); r(x + 1, y + 1, 3, 2, hair); r(x + 1, y + 1, 1, 1, lite); });
      r(9, 8, 2, 2, hair); r(13, 8, 2, 1, hair); r(17, 8, 2, 2, hair); r(21, 8, 2, 1, deep); r(6, 6, 2, 5, hair); r(24, 6, 2, 5, deep);
    }
    if (s === 8) { r(13, 0, 6, 9, ink); r(14, 1, 4, 7, hair); r(14, 1, 1, 5, lite); r(17, 2, 1, 6, deep); }
    if (s === 9) { r(9, 0, 14, 3, ink); r(10, 1, 12, 2, hair); r(11, 1, 5, 1, lite); r(10, 8, 11, 1, hair); r(15, 9, 6, 1, hair); r(7, 6, 2, 4, deep); r(23, 6, 2, 4, deep); }
    if (s === 10) { r(8, 8, 16, 2, hair); r(9, 10, 14, 1, hair); r(8, 10, 1, 4, hair); r(23, 10, 1, 4, deep); r(11, 8, 1, 3, lite); r(15, 8, 1, 3, lite); r(19, 8, 1, 3, deep); }
    if (s === 11) { r(9, 1, 14, 2, ink); r(10, 2, 12, 1, hair); r(12, 3, 9, 1, lite); r(15, 8, 2, 1, hair); r(8, 8, 1, 3, hair); r(23, 8, 1, 3, deep); r(21, 0, 3, 2, ink); r(22, 1, 1, 1, hair); }
    // 눈
    const big = x => { r(x, 11, 3, 1, ink); r(x, 12, 3, 3, '#4a2f1a'); r(x + 1, 12, 2, 3, ink); r(x, 12, 1, 1, '#fff'); r(x + 2, 14, 1, 1, '#8a5a34'); };
    const eye = x => {
      if (e === 0 || e === 3) big(x);
      if (e === 1) { r(x, 12, 3, 1, ink); r(x, 13, 1, 1, ink); r(x + 2, 13, 1, 1, ink); }   // 웃는 눈
      if (e === 2) { r(x, 12, 2, 2, ink); r(x, 12, 1, 1, '#fff'); r(x, 10, 3, 1, deep); }   // 콩알 + 눈썹
    };
    eye(11); if (e === 3) r(18, 13, 3, 1, ink); else eye(18);
    r(16, 14, 1, 1, dark);                                                 // 코
    r(9, 15, 2, 1, '#ff9d9d'); r(21, 15, 2, 1, '#ff9d9d');                 // 볼터치
    if (m === 0) r(15, 16, 2, 1, '#b5524a');                               // 얌전
    if (m === 1) { r(14, 16, 4, 1, ink); r(15, 17, 2, 1, '#e5606a'); }     // 활짝
    if (m === 2) { r(15, 16, 3, 1, ink); r(18, 15, 1, 1, ink); }           // 씨익
    if (m === 3) r(15, 16, 2, 2, '#8a2f2f');                               // 오!
    // 몸
    r(9, 20, 14, 10, ink); r(5, 20, 22, 9, ink);
    r(14, 19, 4, 1, dark);
    r(10, 20, 12, 9, shirt); r(6, 21, 4, 4, shirt); r(22, 21, 4, 4, shirt);
    for (let x = 10; x < 22; x++) for (let y = 20; y < 29; y++) if ((x + 2 * y) % 7 < 2) r(x, y, 1, 1, STRIPE);   // 호랑이 줄무늬
    r(7, 22, 2, 1, STRIPE); r(8, 24, 2, 1, STRIPE); r(23, 23, 2, 1, STRIPE); r(22, 21, 2, 1, STRIPE);
    r(10, 20, 3, 1, '#fff5'); r(6, 21, 2, 1, '#fff5');                     // 어깨에 빛
    r(20, 20, 2, 9, 'rgba(0,0,0,.2)'); r(25, 21, 1, 4, 'rgba(0,0,0,.2)'); r(10, 28, 12, 1, 'rgba(0,0,0,.15)');
    r(13, 20, 6, 1, '#e8502a'); r(15, 21, 2, 1, '#e8502a'); r(18, 23, 2, 2, '#fff');   // 주황 깃, 가슴 마크
    r(6, 25, 4, 3, skin); r(22, 25, 4, 3, skin); r(25, 25, 1, 3, dark); r(6, 27, 4, 1, dark);
    // 바지·다리
    r(9, 29, 14, 4, ink);
    r(10, 29, 12, 3, '#2b2b33'); r(11, 29, 4, 1, '#4a4a55'); r(10, 29, 1, 3, TEAM); r(21, 29, 1, 3, TEAM); r(15, 31, 2, 1, ink);
    [10, 17].forEach(x => {
      r(x, 32, 5, 8, ink);
      r(x + 1, 32, 3, 2, skin); r(x + 3, 32, 1, 2, dark);
      r(x + 1, 34, 3, 3, '#fff'); r(x + 3, 34, 1, 3, '#cfd3da'); r(x + 1, 34, 3, 1, TEAM);
      r(x + 1, 37, 3, 2, '#4aa8ff'); r(x + 1, 37, 2, 1, '#9fd2ff'); r(x, 38, 1, 1, '#4aa8ff');
    });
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
  return { SKIN, HAIR, STYLES, FACES, SW, SH, SPLIT, TEAM, kit, defaults, draw, tiger, hexagon };
})();
