// 민트 도트 캐릭터와 육각형
window.Pixel = (() => {
  const SKIN = ['#ffd9b8', '#f0bd93', '#d09a6c', '#9a6b45'];
  const HAIR = ['#20242b', '#6b4226', '#d9a441', '#c9ced6', '#e2574c', '#2f8f7a'];
  const STYLES = ['짧은머리', '바가지', '삐죽', '민머리', '머리띠', '긴머리'];
  const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  function defaults(p, i) {
    const h = hash(p.name);
    return { skin: h % 3, hair: (h >> 3) % 2, style: (h >> 6) % 6, kit: p.pos[0] === 'GK' ? '#ffcf4d' : '#3ecfae', num: i + 1 };
  }
  // 16 x 20 도트
  function draw(cv, c) {
    cv.width = 16; cv.height = 20;
    const g = cv.getContext('2d');
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const ink = '#12332c', skin = SKIN[c.skin], hair = HAIR[c.hair];
    r(4, 1, 8, 9, ink); r(3, 3, 10, 5, ink);              // 머리 테두리
    r(5, 2, 6, 7, skin); r(4, 3, 8, 5, skin);
    const s = +c.style;
    if (s === 0) { r(5, 2, 6, 2, hair); r(4, 3, 1, 2, hair); r(11, 3, 1, 2, hair); }
    if (s === 1) { r(5, 2, 6, 3, hair); r(4, 3, 8, 2, hair); }
    if (s === 2) { r(5, 2, 6, 2, hair); r(5, 0, 1, 2, hair); r(7, 0, 2, 2, hair); r(10, 0, 1, 2, hair); }
    if (s === 4) { r(5, 2, 6, 2, hair); r(4, 4, 8, 1, '#ff6b81'); }
    if (s === 5) { r(5, 2, 6, 2, hair); r(4, 3, 1, 7, hair); r(11, 3, 1, 7, hair); }
    r(6, 5, 1, 2, ink); r(9, 5, 1, 2, ink); r(7, 8, 2, 1, '#c4605a');
    r(3, 10, 10, 6, ink); r(4, 10, 8, 5, c.kit);           // 유니폼
    r(2, 10, 2, 4, c.kit); r(12, 10, 2, 4, c.kit); r(2, 14, 2, 1, skin); r(12, 14, 2, 1, skin);
    r(6, 10, 4, 1, '#fff'); r(7, 12, 2, 2, '#fff');
    r(4, 15, 8, 2, ink);                                    // 바지
    r(5, 17, 2, 2, skin); r(9, 17, 2, 2, skin);
    r(4, 19, 3, 1, ink); r(9, 19, 3, 1, ink);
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
  return { SKIN, HAIR, STYLES, defaults, draw, hexagon };
})();
