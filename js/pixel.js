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
  // 24 x 30 도트. 옛 RPG 풍: 3등신쯤, 진한 테두리와 한쪽 명암. 22번째 줄부터 바지·다리 (라커룸 그림이 이 줄에서 나눠 그림)
  const SKIN_D = ['#e6b08a', '#cf9a70', '#ad7a50', '#7a5232'];
  const HAIR_L = ['#4a505c', '#94623c', '#f2c76a', '#eef1f5', '#ff8a80', '#5fc4ad'];
  function draw(cv, c) {
    cv.width = 24; cv.height = 30;
    const g = cv.getContext('2d');
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const ink = '#1b1b1f', skin = SKIN[c.skin], dark = SKIN_D[c.skin] || SKIN_D[0], hair = HAIR[c.hair], lite = HAIR_L[c.hair] || hair, shirt = kit(c.kit), s = +c.style;
    const face = +c.face || 0, e = (face >> 2) & 3, m = face & 3;
    if (s === 5) r(5, 3, 14, 11, hair);                                   // 긴머리는 어깨까지
    if (s === 7) r(5, 0, 14, 7, hair);                                    // 곱슬은 풍성하게
    r(7, 0, 10, 12, ink); r(6, 1, 12, 10, ink);                           // 머리 테두리
    r(8, 1, 8, 10, skin); r(7, 2, 10, 8, skin);
    r(16, 3, 1, 7, dark); r(8, 10, 8, 1, dark);                           // 얼굴 명암
    if (s !== 3 && s !== 8) { r(8, 1, 8, 2, hair); r(7, 2, 10, 2, hair); r(9, 2, 3, 1, lite); }
    if (s === 0) { r(7, 4, 1, 2, hair); r(16, 4, 1, 2, hair); }
    if (s === 1) { r(7, 4, 10, 1, hair); r(7, 5, 1, 2, hair); r(16, 5, 1, 2, hair); }
    if (s === 2) { r(8, 0, 2, 1, hair); r(11, 0, 2, 1, hair); r(14, 0, 2, 1, hair); r(7, 4, 1, 1, hair); r(16, 4, 1, 1, hair); }
    if (s === 4) { r(7, 4, 10, 1, '#ff6b81'); }
    if (s === 5) { r(7, 4, 1, 7, hair); r(16, 4, 1, 7, hair); }
    if (s === 6) { r(7, 4, 5, 1, hair); r(7, 5, 2, 1, hair); r(16, 4, 1, 2, hair); }                       // 가르마
    if (s === 7) { r(7, 4, 10, 1, hair); r(8, 5, 1, 1, hair); r(11, 5, 1, 1, hair); r(14, 5, 1, 1, hair); r(6, 2, 1, 4, lite); } // 곱슬
    if (s === 8) { r(11, 0, 2, 4, hair); r(11, 0, 1, 2, lite); }                                           // 모히칸
    if (s === 9) { r(8, 0, 8, 1, hair); r(9, 0, 3, 1, lite); }                                             // 투블럭
    if (s === 10) { r(7, 4, 10, 1, hair); r(8, 5, 8, 1, hair); r(7, 5, 1, 2, hair); r(16, 5, 1, 2, hair); } // 앞머리
    if (s === 11) { r(8, 0, 8, 1, hair); r(15, 0, 2, 1, lite); r(7, 4, 1, 2, hair); r(16, 4, 1, 2, hair); } // 올백
    const eye = x => {
      if (e === 0) { r(x, 6, 2, 2, ink); r(x, 6, 1, 1, '#fff'); }                       // 초롱
      if (e === 1) { r(x, 7, 2, 1, ink); }                                               // 웃는 눈
      if (e === 2) { r(x, 6, 1, 2, ink); r(x, 5, 2, 1, hair); }                          // 콩알 + 눈썹
    };
    if (e === 3) { r(9, 6, 2, 2, ink); r(9, 6, 1, 1, '#fff'); r(13, 7, 2, 1, ink); }     // 윙크
    else { eye(9); eye(13); }
    r(8, 8, 1, 1, '#ff9d9d'); r(15, 8, 1, 1, '#ff9d9d');                  // 볼터치
    if (m === 0) r(11, 9, 2, 1, '#c4605a');                               // 얌전
    if (m === 1) { r(10, 9, 4, 1, '#8a2f2f'); }                           // 활짝
    if (m === 2) { r(11, 9, 3, 1, ink); r(14, 8, 1, 1, ink); }            // 씨익
    if (m === 3) r(11, 8, 2, 2, '#8a2f2f');                               // 오!
    r(6, 12, 12, 11, ink); r(3, 12, 18, 9, ink);                          // 몸 테두리
    r(10, 11, 4, 1, dark);                                                // 목
    r(7, 12, 10, 10, shirt); r(4, 13, 3, 4, shirt); r(17, 13, 3, 4, shirt);
    for (let x = 7; x < 17; x++) for (let y = 12; y < 22; y++) if ((x + 2 * y) % 6 < 2) r(x, y, 1, 1, STRIPE);   // 호랑이 줄무늬
    r(5, 14, 1, 1, STRIPE); r(18, 15, 1, 1, STRIPE);
    r(16, 12, 1, 10, 'rgba(0,0,0,.2)'); r(19, 13, 1, 4, 'rgba(0,0,0,.2)');   // 옷 명암
    r(10, 12, 4, 1, '#e8502a'); r(14, 14, 1, 1, '#fff');                  // 주황 깃, 가슴 마크
    r(4, 17, 3, 3, skin); r(17, 17, 3, 3, skin); r(19, 17, 1, 3, dark);   // 팔
    r(7, 22, 10, 3, STRIPE); r(8, 22, 3, 1, '#3a3a42'); r(11, 24, 2, 1, ink);   // 검정 바지
    r(8, 25, 3, 1, skin); r(13, 25, 3, 1, skin);
    r(7, 26, 5, 4, ink); r(12, 26, 5, 4, ink);
    r(8, 26, 3, 2, '#fff'); r(13, 26, 3, 2, '#fff'); r(10, 26, 1, 2, '#cfd3da'); r(15, 26, 1, 2, '#cfd3da');   // 흰 양말
    r(8, 28, 3, 1, '#4aa8ff'); r(13, 28, 3, 1, '#4aa8ff');                // 축구화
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
  return { SKIN, HAIR, STYLES, FACES, TEAM, kit, defaults, draw, tiger, hexagon };
})();
