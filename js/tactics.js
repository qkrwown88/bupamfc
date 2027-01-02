// 전술 장면: 우리(노랑) / 상대(빨강). 좌표는 0~100, y가 작을수록 상대 골.
window.Tactics = (() => {
  // 장면 = {t:설명, m:{선수:[x,y]}, b:선수|[x,y]} : 앞 장면에서 바뀐 것만 적는다
  const LIST = [
    { id:'amc', title:'AM 땅볼 스루패스', from:'우리 팀 개인전술 메모',
      us:{AM:[50,45],RW:[82,38],LW:[18,38],ST:[48,24],DM:[50,60]}, them:{a:[34,20],b:[62,20],c:[84,30],d:[50,38]}, ball:'DM',
      steps:[{t:'DM이 볼배급자 AM에게 먼저',b:'AM',m:{DM:[46,56]}},{t:'RW는 직선으로 뒷공간 침투',m:{RW:[84,18],ST:[46,20],c:[82,24]}},{t:'사이드로 땅볼 스루패스',b:'RW',m:{RW:[86,11],c:[84,18]}},{t:'강하게 땅볼 크로스',b:'ST',m:{ST:[48,12],a:[42,15],b:[58,15],LW:[34,14]}},{t:'슈팅!',b:[50,1]}] },
    { id:'target', title:'ST 받고 리턴 → 슈팅', from:'우리 팀 개인전술 메모',
      us:{AM:[46,48],CM:[64,52],ST:[50,26],LW:[18,32],RW:[82,32]}, them:{a:[42,21],b:[60,21],d:[50,40]}, ball:'AM',
      steps:[{t:'ST는 버티고 서서 발밑으로 받기',b:'ST',m:{a:[47,23],AM:[44,38]}},{t:'2선이 올라오면 리턴',b:'AM',m:{AM:[44,30],CM:[62,36],d:[47,36]}},{t:'지체 없이 슈팅',b:[44,1],m:{ST:[56,16]}}] },
    { id:'cutback', title:'윙어 직선 침투 → 컷백', from:'우리 팀 개인전술 메모',
      us:{RW:[86,44],LW:[20,34],ST:[50,30],AM:[56,46],CM:[36,50]}, them:{a:[40,20],b:[60,20],c:[80,32]}, ball:'AM',
      steps:[{t:'윙어는 라인을 노려보다가',m:{RW:[88,34]}},{t:'뒷공간으로 직선 질주',b:'RW',m:{RW:[88,9],c:[82,18],ST:[50,14],LW:[36,14]}},{t:'수비가 골문으로 쏠리면',m:{a:[46,9],b:[58,9],AM:[60,24],CM:[42,28]}},{t:'2선에게 컷백',b:'AM'},{t:'논스톱 슈팅',b:[46,1]}] },
    { id:'build', title:'파브레가스식 4-2-3-1 빌드업', from:'쿼터 선발 뽑기의 4-2-3-1',
      us:{GK:[50,93],LB:[14,73],LCB:[36,81],RCB:[64,81],RB:[86,73],DM:[40,64],CM:[62,57],AM:[50,40],LW:[16,34],RW:[84,34],ST:[50,20]}, them:{a:[42,70],b:[58,71],d:[50,52],e:[22,48],f:[78,48]}, ball:'GK',
      steps:[{t:'센터백 벌리고 골키퍼부터 짧게',b:'LCB',m:{LCB:[28,83],RCB:[72,83],LB:[9,62],RB:[91,62]}},{t:'DM이 내려와 삼각형 만들기',b:'DM',m:{DM:[46,73],a:[32,76],b:[58,68]}},{t:'압박 뒤 빈 곳의 CM에게',b:'CM',m:{CM:[64,56]}},{t:'AM에게 찔러 넣기',b:'AM',m:{AM:[44,38],RW:[88,24],LW:[12,24]}},{t:'측면으로 전개',b:'RW',m:{RW:[86,16],ST:[52,15]}}] },
    { id:'block', title:'4-3-3 지역방어 → 역습', from:'선수별 커버 범위의 지역방어 지침',
      us:{GK:[50,93],LB:[16,77],LCB:[38,80],RCB:[62,80],RB:[84,77],LCM:[26,64],DM:[50,66],RCM:[74,64],AM:[50,49],LW:[20,48],RW:[80,48]}, them:{a:[50,30],b:[30,40],c:[72,40],d:[50,57],e:[88,56],f:[12,56]}, ball:'a',
      steps:[{t:'하프라인 아래에서 자리 지키기',b:'c',m:{c:[76,52]}},{t:'측면에 가면 1명 압박 + 1명 커버',b:'e',m:{e:[88,64],RB:[83,68],RCM:[76,61],DM:[60,68],LCM:[36,66]}},{t:'뺏는다!',b:'RB'},{t:'첫 패스는 앞으로',b:'AM',m:{AM:[52,47]}},{t:'양쪽이 뒷공간으로',b:'RW',m:{RW:[80,18],LW:[22,18]}}] },
    { id:'tri', title:'센터백 2 + DM 삼각 수비', from:'우리 팀 개인전술 메모',
      us:{LCB:[36,78],RCB:[64,78],DM:[50,65],LB:[12,52],RB:[88,52],CM:[55,45]}, them:{a:[42,58],b:[78,54],c:[24,56]}, ball:'b',
      steps:[{t:'박스 앞에는 DM 한 명이 남기',m:{DM:[54,68]}},{t:'공 쪽으로 삼각형째 이동',b:'a',m:{a:[58,66],DM:[54,71],RCB:[68,79],LCB:[46,80]}},{t:'DM이 붙고 센터백은 커버',m:{DM:[57,69]}},{t:'뺏으면 짧게',b:'DM'},{t:'볼배급자에게 연결',b:'CM',m:{LB:[10,40],RB:[90,40]}}] },
  ];

  function states(t) {
    let pos = { ...t.us, ...t.them }, ball = t.ball, text = '시작 위치';
    const out = [{ pos, ball, text }];
    for (const s of t.steps) { pos = { ...pos, ...(s.m || {}) }; ball = s.b ?? ball; text = s.t; out.push({ pos, ball, text }); }
    return out;
  }
  const W = 400, H = 600;
  const mini = document.createElement('canvas'), looks = {};
  const seed = key => [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
  function lookOf(key, mine) {
    const h = seed(key);
    return looks[key + mine] || (looks[key + mine] = { skin: h % 3, hair: mine ? [0, 0, 1][h % 3] : 0, style: mine ? [0, 9, 2, 6, 10, 1][h % 6] : [0, 3, 1][h % 3], face: h % 16, beard: 0,
      kit: mine ? (key === 'GK' ? Pixel.KEEPER : Pixel.TEAM) : '#e5484d', plain: !mine });
  }
  function render(g, t, A, B, k) {
    const e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    const X = x => 10 + x * 3.8, Y = y => 50 + y * 5;
    const mix = (a, b) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
    const at = (s, ref) => Array.isArray(ref) ? ref : [s.pos[ref][0] + 3.5, s.pos[ref][1] + 1.5];
    g.fillStyle = '#1b1b1f'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#2f9e76' : '#2a916c'; g.fillRect(10, 50 + i * 50, 380, 50); }
    g.strokeStyle = '#e8fff8'; g.lineWidth = 2;
    g.strokeRect(11, 51, 378, 498); g.beginPath(); g.moveTo(10, 300); g.lineTo(390, 300); g.stroke();
    g.beginPath(); g.arc(200, 300, 48, 0, 7); g.stroke();
    g.strokeRect(96, 51, 208, 80); g.strokeRect(96, 469, 208, 80); g.strokeRect(166, 44, 68, 7); g.strokeRect(166, 549, 68, 7);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const key in A.pos) {
      const [x, y] = mix(A.pos[key], B.pos[key]), mine = key in t.us;
      const px = Math.round(X(x)), py = Math.round(Y(y));
      if (mine && (A.pos[key][0] !== B.pos[key][0] || A.pos[key][1] !== B.pos[key][1])) {
        g.setLineDash([5, 4]); g.strokeStyle = '#ffcf4d'; g.beginPath(); g.moveTo(X(A.pos[key][0]), Y(A.pos[key][1])); g.lineTo(px, py); g.stroke(); g.setLineDash([]);
      }
      // 미니 선수: 우리는 호랑이 유니폼, 상대는 빨강. 움직이는 동안은 달린다
      const moving = A.pos[key][0] !== B.pos[key][0] || A.pos[key][1] !== B.pos[key][1];
      Pixel.draw(mini, lookOf(key, mine), { act: moving ? 'run' : 'idle', f: (Math.floor(k * 12) + seed(key)) % 12 });
      g.imageSmoothingEnabled = false; g.drawImage(mini, px - 14, py - 22, 28, 35);
      if (mine) { g.font = '11px Galmuri11, sans-serif'; g.fillStyle = '#1b1b1f'; g.fillRect(px - 14, py + 13, 28, 13); g.fillStyle = '#f7b520'; g.fillText(key, px, py + 20); }
    }
    const [bx, by] = mix(at(A, A.ball), at(B, B.ball)), qx = Math.round(X(bx)), qy = Math.round(Y(by));
    g.fillStyle = '#1b1b1f'; g.fillRect(qx - 6, qy - 6, 12, 12); g.fillStyle = '#fff'; g.fillRect(qx - 4, qy - 4, 8, 8); g.fillStyle = '#1b1b1f'; g.fillRect(qx - 1, qy - 1, 3, 3);
    g.fillStyle = '#f7b520'; g.font = 'bold 18px Galmuri11, sans-serif'; g.fillText(t.title, 200, 22);
    g.fillStyle = '#fff'; g.font = '15px Galmuri11, sans-serif'; g.fillText(B.text, 200, 572);
    g.fillStyle = '#ffe08a'; g.font = '11px Galmuri11, sans-serif'; g.fillText('부팜 FC', 200, 591);
  }
  // [장면A, 장면B, 진행률, 머무는 시간(1/100초)]
  function timeline(t) {
    const s = states(t), f = [[s[0], s[0], 1, 90]];
    for (let i = 1; i < s.length; i++) { for (let n = 1; n <= 10; n++) f.push([s[i - 1], s[i], n / 10, 7]); f.push([s[i], s[i], 1, 110]); }
    f[f.length - 1][3] = 220;
    return f;
  }
  function makeGif(t) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const f = timeline(t);
    return Gif.encode(f.map(([a, b, k]) => { render(g, t, a, b, k); return g.getImageData(0, 0, W, H); }), f.map(x => x[3]));
  }
  function play(cv, t) {
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), f = timeline(t);
    let i = 0;
    (function tick() {
      if (i && !cv.isConnected) return;
      const [a, b, k, d] = f[i % f.length]; render(g, t, a, b, k); i++;
      setTimeout(tick, d * 10);
    })();
  }
  return { LIST, play, makeGif };
})();
