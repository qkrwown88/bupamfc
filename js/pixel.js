// 도트 캐릭터 (우리 유니폼)와 마스코트
window.Pixel = (() => {
  const SKIN = ['#ffd9b8', '#f0bd93', '#d09a6c', '#9a6b45'];
  const HAIR = ['#20242b', '#6b4226', '#d9a441', '#c9ced6', '#e2574c', '#2f8f7a'];
  const STYLES = ['짧은머리', '바가지', '삐죽', '민머리', '머리띠', '긴머리'];
  const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  // 우리 유니폼: 노랑 바탕에 검정 호랑이 줄무늬, 검정 바지, 흰 양말. 키퍼는 하늘색
  const TEAM = '#f7b520', KEEPER = '#7ad0ff', STRIPE = '#1b1b1f';
  // 예전 기본색(민트·금색)으로 저장된 것은 새 유니폼 색으로 본다
  const kit = c => ({ '#3ecfae': TEAM, '#ffcf4d': KEEPER }[String(c).toLowerCase()] || c);
  function defaults(p, i) {
    const h = hash(p.name);
    return { skin: h % 3, hair: (h >> 3) % 2, style: (h >> 6) % 3, kit: p.pos[0] === 'GK' ? KEEPER : TEAM, num: i + 1 };
  }
  // 24 x 30 도트. 머리를 크게 그린 꼬마 캐릭터
  function draw(cv, c) {
    cv.width = 24; cv.height = 30;
    const g = cv.getContext('2d');
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const ink = '#12332c', skin = SKIN[c.skin], hair = HAIR[c.hair], shirt = kit(c.kit), s = +c.style;
    if (s === 5) r(4, 4, 16, 14, hair);                                   // 긴머리는 뒤로 넘어간 머리부터
    r(5, 1, 14, 15, ink); r(4, 3, 16, 11, ink);                           // 머리 테두리
    r(6, 2, 12, 13, skin); r(5, 4, 14, 9, skin);
    if (s !== 3) r(6, 2, 12, 3, hair);
    if (s === 0) { r(5, 4, 2, 3, hair); r(17, 4, 2, 3, hair); }
    if (s === 1) { r(5, 4, 14, 3, hair); }
    if (s === 2) { r(7, 0, 2, 2, hair); r(11, 0, 2, 2, hair); r(15, 0, 2, 2, hair); r(5, 4, 2, 2, hair); r(17, 4, 2, 2, hair); }
    if (s === 4) { r(5, 5, 14, 1, '#ff6b81'); }
    if (s === 5) { r(5, 4, 2, 10, hair); r(17, 4, 2, 10, hair); }
    r(8, 8, 2, 3, ink); r(14, 8, 2, 3, ink); r(8, 8, 1, 1, '#fff'); r(14, 8, 1, 1, '#fff');   // 큰 눈
    r(6, 11, 2, 1, '#ff9d9d'); r(16, 11, 2, 1, '#ff9d9d');                // 볼터치
    r(11, 12, 2, 1, '#c4605a');
    r(6, 16, 12, 10, ink); r(3, 16, 18, 6, ink);                          // 몸 테두리
    r(7, 16, 10, 6, shirt); r(4, 17, 3, 3, shirt); r(17, 17, 3, 3, shirt);
    for (let x = 7; x < 17; x++) for (let y = 16; y < 22; y++) if ((x + 2 * y) % 6 < 2) r(x, y, 1, 1, STRIPE);   // 호랑이 줄무늬
    r(5, 18, 1, 1, STRIPE); r(18, 18, 1, 1, STRIPE);
    r(10, 16, 4, 1, '#e8502a'); r(14, 18, 1, 1, '#fff');                  // 주황 깃, 가슴 마크
    r(4, 20, 3, 1, skin); r(17, 20, 3, 1, skin);
    r(7, 22, 10, 3, STRIPE);                                               // 검정 바지
    r(8, 25, 3, 1, skin); r(13, 25, 3, 1, skin);
    r(7, 26, 5, 4, ink); r(12, 26, 5, 4, ink);
    r(8, 26, 3, 2, '#fff'); r(13, 26, 3, 2, '#fff');                      // 흰 양말
    r(8, 28, 3, 1, '#4aa8ff'); r(13, 28, 3, 1, '#4aa8ff');                // 축구화
  }
  // 마스코트 아기 호랑이 (16 x 14)
  function tiger(cv) {
    cv.width = 16; cv.height = 14;
    const g = cv.getContext('2d');
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const ink = '#12332c', fur = '#f7a01c';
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
  return { SKIN, HAIR, STYLES, TEAM, kit, defaults, draw, tiger, hexagon };
})();
