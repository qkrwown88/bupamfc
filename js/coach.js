// 수석코치: 널리 알려진 축구 전술 원칙을 규칙으로 옮긴 것 (특정 게임·서적 본문을 복사하지 않음)
window.Coach = (() => {
  // 자리: [포지션, x%, y%]  y가 작을수록 상대 골
  const FORMS = {
    '4-2-3-1': [['GK',50,93],['LB',14,73],['CB',36,79],['CB',64,79],['RB',86,73],['DM',37,61],['CM',63,58],['LW',17,33],['AM',50,39],['RW',83,33],['ST',50,17]],
    '4-3-3': [['GK',50,93],['LB',14,73],['CB',36,79],['CB',64,79],['RB',86,73],['DM',50,64],['CM',28,48],['CM',72,48],['LW',17,24],['ST',50,17],['RW',83,24]],
    '4-4-2': [['GK',50,93],['LB',14,73],['CB',36,79],['CB',64,79],['RB',86,73],['LW',13,48],['CM',37,53],['CM',63,53],['RW',87,48],['ST',36,20],['ST',64,20]],
    '4-1-2-1-2': [['GK',50,93],['LB',13,69],['CB',36,79],['CB',64,79],['RB',87,69],['DM',50,64],['CM',27,51],['CM',73,51],['AM',50,37],['ST',34,18],['ST',66,18]],
    '4-1-4-1': [['GK',50,93],['LB',14,73],['CB',36,79],['CB',64,79],['RB',86,73],['DM',50,63],['LW',13,42],['CM',37,46],['CM',63,46],['RW',87,42],['ST',50,17]],
    '3-5-2': [['GK',50,93],['CB',26,79],['CB',50,76],['CB',74,79],['LB',10,55],['DM',50,63],['CM',32,48],['CM',68,48],['RB',90,55],['ST',36,20],['ST',64,20]],
    '3-4-3': [['GK',50,93],['CB',26,79],['CB',50,76],['CB',74,79],['LB',10,55],['CM',37,56],['CM',63,56],['RB',90,55],['LW',17,26],['ST',50,17],['RW',83,26]],
    '5-3-2': [['GK',50,93],['LB',9,66],['CB',28,78],['CB',50,76],['CB',72,78],['RB',91,66],['CM',28,50],['DM',50,58],['CM',72,50],['ST',36,20],['ST',64,20]],
  };
  const OPP = ['모름','4-4-2','4-3-3','4-2-3-1','4-1-2-1-2','3-5-2','3-4-3','5-3-2'];
  const PICK = {
    '모름':['4-2-3-1','수비형 미드 2명이 받쳐 줘서 처음 보는 팀에게 가장 안전해요. 전반 10분 보고 바꿔요.'],
    '4-4-2':['4-3-3','상대 중앙 미드가 2명이라 우리 3명이 수적 우위예요.'],
    '4-3-3':['4-2-3-1','수비형 2명으로 상대 중앙을 막고, AM이 상대 수비형 미드를 괴롭혀요.'],
    '4-2-3-1':['4-3-3','상대 수비형 2명 옆 빈틈(측면과 중앙 사이)을 CM 2명이 파고들어요.'],
    '4-1-2-1-2':['4-4-2','상대 다이아몬드는 측면이 얇아요. 측면 2대1로 공략해요.'],
    '3-5-2':['4-3-3','양 윙이 상대 윙백 뒷공간을 노리고 스리백을 넓게 벌려요.'],
    '3-4-3':['4-2-3-1','중앙을 두텁게 하고, 상대 윙백이 올라간 빈 곳으로 역습해요.'],
    '5-3-2':['4-2-3-1','밀집 수비라 폭을 넓게 쓰고 2선 숫자를 늘려요.'],
  };
  // [이름, 수비 지시, 공격 지시]
  const TRAITS = {
    fastWing:['빠른 윙어', ['풀백은 반 발 뒤에서 시작, 발 넣지 말고 늦추기','같은 쪽 수비형 미드가 안쪽을 커버해 2대1 만들기'], []],
    targetMan:['장신·롱볼', ['센터백 1명은 경합, 1명은 뒤 커버','수비형 미드는 튕겨 나온 공 자리에서 대기'], ['상대 센터백이 크면 공중볼 말고 땅볼']],
    press:['강한 전방 압박', ['골킥은 넓게 벌려 받고, 막히면 망설이지 말고 앞으로 길게'], ['ST가 버티고 리턴 → 2선이 빈 곳에서 받기']],
    lowBlock:['내려앉는 수비', ['역습 대비로 센터백 2명 + DM 1명은 남기기'], ['좌우로 빠르게 돌리고 엔드라인 근처에서 컷백','중거리 슛으로 끌어내기']],
    highLine:['높은 수비라인', [], ['윙어는 직선으로 뒷공간 침투, 오프사이드 타이밍 맞추기','뺏으면 첫 패스는 앞으로']],
    playmaker:['플레이메이커 있음', ['DM이 그 선수를 전담, 등지고 받을 때 바로 붙기','패스 길부터 막고, 뚫리면 반칙보다 늦추기'], []],
    weakFB:['상대 풀백이 약함', [], ['윙어에게 1대1을 자주 만들어 주기 (반대편에서 빠른 전환)']],
    setPiece:['세트피스가 강함', ['박스 근처 반칙 금지','코너 마크는 경기 전에 이름으로 정하기'], []],
  };
  const WEATHER = { '맑음':[], '비':['백패스와 골키퍼 앞 바운드 조심 (공이 미끄러지며 빨라져요)','낮게 깔리는 슛 자주 — 골키퍼가 놓치기 쉬워요','방향 바꿀 때 보폭 짧게'],
    '눈':['드리블 줄이고 단순하게 처리','수비 뒷공간 공은 먼저 걷어내기'], '더움':['압박은 신호 때만, 라인 조금 내리기','쿼터마다 교체하고 물 마시기'], '바람':['맞바람이면 땅볼 위주, 뒷바람이면 중거리 슛','뜬공은 낙하지점을 한 발 여유 있게'] };
  const PITCH = {
    '인조잔디(보통)':{shoe:'AG (인조잔디 전용)', why:'짧고 많은 스터드가 압력을 나눠 줘요. 긴 FG 스터드는 발이 박혀 무릎·발목에 부담이 될 수 있어요.', wet:'비가 와도 SG(쇠뽕)로 바꾸지 말고 AG 그대로.', play:'공이 일정하게 굴러가니 땅볼 패스 위주'},
    '인조잔디(닳고 딱딱함)':{shoe:'TF (터프화) 또는 AG', why:'충전재가 적으면 긴 스터드는 미끄러지고 발바닥이 아파요.', wet:'미끄러우면 고무 돌기가 촘촘한 TF가 안정적.', play:'바운드가 높아요. 첫 터치를 눌러 두기'},
    '천연잔디(짧고 단단)':{shoe:'FG (천연잔디용)', why:'마른 천연잔디의 기본.', wet:'겉만 젖었으면 FG 그대로.', play:'공이 빨라요. 뒷공간 패스는 살살'},
    '천연잔디(길거나 무름)':{shoe:'FG, 많이 무르면 SG', why:'긴 잔디·무른 땅은 더 깊게 박혀야 안 미끄러져요.', wet:'진흙이면 SG(혼합형). 대회에서 금속 스터드가 되는지 먼저 확인.', play:'공이 죽어요. 패스는 세게, 거리는 짧게'},
    '맨땅':{shoe:'HG(맨땅용) 또는 TF', why:'낮고 튼튼한 스터드가 덜 닳고 발이 덜 아파요.', wet:'진창이면 스터드 사이 흙을 자주 털기.', play:'바운드가 불규칙해요. 뒤에 한 명은 꼭 커버'},
  };
  const SCORE = { '경기 전·동점':[], '우리가 앞섬':['라인 간격 좁히고 측면에서 시간 쓰기','풀백 둘이 같이 올라가지 않기'], '우리가 뒤짐':['풀백 한 명은 윙 높이까지','AM을 ST 가까이 붙여 투톱처럼','막판엔 코너·세트피스에 숫자 더 올리기'] };

  function advise(o) {
    const [form, why] = PICK[o.opp] || PICK['모름'];
    const def = [], att = [];
    o.traits.forEach(t => { def.push(...TRAITS[t][1]); att.push(...TRAITS[t][2]); });
    if (!att.length) att.push('AM 중심으로 측면 땅볼 스루패스, 또는 ST 발밑 → 리턴 슈팅', '윙어는 직선으로 뒷공간, 강한 땅볼 크로스나 컷백');
    if (!def.length) def.push('센터백 2명 + DM의 삼각형 유지', '압박은 상대 첫 터치가 길 때·측면으로 몰았을 때');
    const chase = o.score === '우리가 뒤짐' && o.traits.includes('lowBlock');
    const p = PITCH[o.pitch], wet = o.weather === '비' || o.weather === '눈';
    return { form: chase ? '4-1-2-1-2' : form, why: chase ? '뒤지고 있고 상대가 내려앉아서, 투톱 + AM으로 박스 안 숫자를 늘려요.' : why, att, def,
      extra: [...SCORE[o.score], ...WEATHER[o.weather], p.play], shoe: p.shoe, shoeWhy: p.why + (wet ? ' ' + p.wet : '') };
  }

  // 출석한 선수를 자리에 배치 (1순위 0점, 2순위 1점, 비슷한 자리 6점)
  const NEAR = { LB:['RB','CB','LW'], RB:['LB','CB','RW'], CB:['DM','LB','RB'], DM:['CM','CB'], CM:['DM','AM'], AM:['CM','ST','LW','RW'], LW:['RW','ST','AM','LB'], RW:['LW','ST','AM','RB'], ST:['LW','RW','AM'], GK:[] };
  function cost(p, slot) {
    const i = p.pos.indexOf(slot);
    if (i >= 0) return Math.min(i, 3);
    if (slot === 'GK') return 60;
    if (p.pos.includes('GK')) return 50;
    return p.pos.some(x => NEAR[slot].includes(x)) ? 6 : 20;
  }
  // 자리가 비슷하면 players 에 앞선 사람이 먼저
  function lineup(form, players) {
    const slots = FORMS[form], out = Array(slots.length).fill(null);
    const n = s => players.filter(p => p.pos.includes(s)).length;
    const order = slots.map((s, i) => i).sort((a, b) => n(slots[a][0]) - n(slots[b][0]));
    const used = new Set();
    for (const i of order) {
      const best = players.filter(p => !used.has(p.id)).sort((a, b) => cost(a, slots[i][0]) - cost(b, slots[i][0]))[0];
      if (best) { out[i] = best; used.add(best.id); }
    }
    // 둘씩 바꿔서 더 나아지면 교환
    for (let k = 0; k < 4; k++) for (let a = 0; a < slots.length; a++) for (let b = a + 1; b < slots.length; b++)
      if (out[a] && out[b] && cost(out[b], slots[a][0]) + cost(out[a], slots[b][0]) < cost(out[a], slots[a][0]) + cost(out[b], slots[b][0])) [out[a], out[b]] = [out[b], out[a]];
    return slots.map((s, i) => ({ pos: s[0], x: s[1], y: s[2], p: out[i], off: out[i] ? cost(out[i], s[0]) >= 6 : false }));
  }
  // 1~4쿼터: 적게 뛴 사람 먼저, 같으면 날마다 바뀌는 순서. 키퍼는 온 키퍼끼리 번갈아
  // form 은 한 가지(글자)이거나 쿼터마다 하나씩(4개 묶음)
  function quarters(forms, players, seed) {
    const fo = q => Array.isArray(forms) ? (FORMS[forms[q]] ? forms[q] : forms.find(f => FORMS[f])) : forms;
    // 늘 가나다 앞사람이 더 뛰지 않게, 날짜로 순서를 섞는다 (같은 날에는 누가 봐도 같은 순서)
    const day = new Date().toLocaleDateString('sv');
    const luck = p => [...day + (seed || '') + p.id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
    players = [...players].sort((a, b) => luck(a) - luck(b));
    const played = {}, keepers = players.filter(p => p.pos[0] === 'GK');
    const fair = (a, b) => (played[a.id] || 0) - (played[b.id] || 0);
    return [0, 1, 2, 3].map(q => {
      const form = fo(q);
      const gk = keepers.length ? keepers[q % keepers.length] : null;
      const need = gk ? 10 : 11, cand = players.filter(p => !keepers.includes(p)).sort(fair);
      // 덜 뛴 사람은 꼭 넣고, 같은 횟수로 뛴 사람끼리는 빈 자리와 어울리는 선수를 먼저 고른다
      let field = cand.slice(0, need);
      if (cand.length > need) {
        const cut = played[cand[need - 1].id] || 0, sure = cand.filter(p => (played[p.id] || 0) < cut), tied = cand.filter(p => (played[p.id] || 0) === cut);
        const slots = FORMS[form].map(s => s[0]).filter(s => s !== 'GK').slice(0, need);
        const n = s => cand.filter(p => p.pos.includes(s)).length, used = new Set();
        let room = need - sure.length, left = slots.length;
        field = [];
        for (const s of [...slots].sort((x, y) => n(x) - n(y))) {
          const mustSure = sure.filter(p => !used.has(p)), pool = left <= mustSure.length ? mustSure : mustSure.concat(room > 0 ? tied.filter(p => !used.has(p)) : []);
          const best = pool.sort((x, y) => cost(x, s) - cost(y, s))[0];
          if (!best) break;
          used.add(best); field.push(best); left--; if (tied.includes(best)) room--;
        }
      }
      // 사람이 모자라면 쉬는 키퍼도 필드에서 뛴다
      field.push(...keepers.filter(p => p !== gk).sort(fair).slice(0, need - field.length));
      const line = lineup(form, gk ? [gk, ...field] : field);
      const at = gk ? line.findIndex(s => s.p === gk) : 0;
      if (at > 0) [line[0].p, line[at].p, line[at].off] = [gk, line[0].p, true];
      if (gk) line[0].off = false;
      line.forEach(s => { if (s.p) played[s.p.id] = (played[s.p.id] || 0) + 1; });
      const on = new Set(line.map(s => s.p && s.p.id));
      return { form, line, rest: players.filter(p => !on.has(p.id)) };
    });
  }
  return { FORMS, OPP, TRAITS, WEATHER, PITCH, SCORE, advise, lineup, quarters };
})();
