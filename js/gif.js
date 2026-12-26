// 작은 GIF89a 인코더 (모든 프레임이 256색 하나를 같이 씀)
window.Gif = (() => {
  function lzw(px, out) {
    const CLEAR = 256, END = 257;
    let dict = new Map(), next = 258, size = 9, buf = 0, bits = 0;
    const block = [];
    const flush = () => { out.push(block.length, ...block); block.length = 0; };
    const emit = code => {
      buf |= code << bits; bits += size;
      while (bits >= 8) { block.push(buf & 255); buf >>>= 8; bits -= 8; if (block.length === 255) flush(); }
    };
    out.push(8); emit(CLEAR);
    let cur = px[0];
    for (let i = 1; i < px.length; i++) {
      const k = px[i], key = (cur << 8) | k, hit = dict.get(key);
      if (hit !== undefined) { cur = hit; continue; }
      emit(cur);
      if (next < 4096) { if (next === (1 << size) && size < 12) size++; dict.set(key, next++); }
      else { emit(CLEAR); dict = new Map(); next = 258; size = 9; }
      cur = k;
    }
    emit(cur); emit(END);
    if (bits) block.push(buf & 255);
    if (block.length) flush();
    out.push(0);
  }
  // frames: ImageData 배열, delays: 1/100초
  function encode(frames, delays) {
    const w = frames[0].width, h = frames[0].height, count = new Map();
    const key = (d, i) => ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
    const rgb = k => [(k >> 10) * 255 / 31 | 0, ((k >> 5) & 31) * 255 / 31 | 0, (k & 31) * 255 / 31 | 0];
    for (const f of frames) for (let i = 0; i < f.data.length; i += 4) { const k = key(f.data, i); count.set(k, (count.get(k) || 0) + 1); }
    const pal = [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 256).map(([k]) => rgb(k));
    const near = new Map();
    const index = k => {
      let v = near.get(k);
      if (v === undefined) {
        const c = rgb(k); let best = 1e9;
        pal.forEach((p, i) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < best) { best = d; v = i; } });
        near.set(k, v);
      }
      return v;
    };
    const out = [];
    const str = s => { for (const c of s) out.push(c.charCodeAt(0)); };
    const u16 = n => out.push(n & 255, n >> 8);
    str('GIF89a'); u16(w); u16(h); out.push(0xf7, 0, 0);
    for (let i = 0; i < 256; i++) out.push(...(pal[i] || [0, 0, 0]));
    out.push(0x21, 0xff, 11); str('NETSCAPE2.0'); out.push(3, 1, 0, 0, 0);
    frames.forEach((f, n) => {
      out.push(0x21, 0xf9, 4, 4); u16(delays[n]); out.push(0, 0);
      out.push(0x2c); u16(0); u16(0); u16(w); u16(h); out.push(0);
      const px = new Uint8Array(w * h);
      for (let i = 0; i < px.length; i++) px[i] = index(key(f.data, i * 4));
      lzw(px, out);
    });
    out.push(0x3b);
    return new Blob([new Uint8Array(out)], { type: 'image/gif' });
  }
  return { encode };
})();
