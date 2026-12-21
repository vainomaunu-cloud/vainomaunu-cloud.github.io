/* Kaikki tekstuurit piirretään koodilla: tapetti, kokolattiamatto, alakattolevyt, puu, ovi, kyltit ja seinäkirjoitukset. */
(function () {
  'use strict';
  const G = (window.G = window.G || {});

  // Pieni siemenellinen satunnaislukugeneraattori (mulberry32).
  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  G.makeRng = makeRng;

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return { c, x: c.getContext('2d') };
  }

  function grain(ctx, w, h, amt, r) {
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (r() - 0.5) * amt;
      d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.8;
    }
    ctx.putImageData(img, 0, 0);
  }

  // Pehmeä läiskä, joka piirretään myös reunojen yli toiselle puolelle, jotta tekstuuri toistuu saumatta.
  function blot(ctx, w, h, x, y, rad, rgb, a) {
    for (let ox = -w; ox <= w; ox += w) {
      for (let oy = -h; oy <= h; oy += h) {
        const cx = x + ox, cy = y + oy;
        if (cx + rad < 0 || cx - rad > w || cy + rad < 0 || cy - rad > h) continue;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, `rgba(${rgb},${a})`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }
    }
  }

  function toTex(c, clamp) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = G.maxAnisotropy || 4;
    return t;
  }

  // Tapetti: 256 x 512 px vastaa 1,45 m leveää ja koko seinän korkuista palaa (alareunassa likaa).
  function wallpaper() {
    const W = 256, H = 512, { c, x } = canvas(W, H), r = makeRng(11);
    x.fillStyle = '#bba552';
    x.fillRect(0, 0, W, H);
    const sw = W / 8;
    for (let i = 0; i < 8; i++) {
      const sx = i * sw;
      x.fillStyle = 'rgba(236,216,128,0.22)';
      x.fillRect(sx + sw * 0.18, 0, sw * 0.64, H);
      x.fillStyle = 'rgba(90,72,20,0.2)';
      x.fillRect(sx, 0, 1.5, H);
      x.fillStyle = 'rgba(120,98,34,0.22)';
      const cx = sx + sw / 2;
      for (let y = 8; y < H; y += 22) {
        x.beginPath();
        x.moveTo(cx, y); x.lineTo(cx + 4, y + 5); x.lineTo(cx, y + 10); x.lineTo(cx - 4, y + 5);
        x.closePath(); x.fill();
      }
    }
    grain(x, W, H, 16, r);
    for (let i = 0; i < 8; i++) blot(x, W, H, r() * W, r() * H * 0.9, 20 + r() * 60, '110,84,24', 0.1 + r() * 0.12);
    for (let i = 0; i < 7; i++) {
      const sx = r() * W, len = 40 + r() * 190, wd = 2 + r() * 5;
      const g = x.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, 'rgba(95,72,22,0.34)');
      g.addColorStop(1, 'rgba(95,72,22,0)');
      x.fillStyle = g;
      x.fillRect(sx, 0, wd, len);
    }
    let g = x.createLinearGradient(0, H, 0, H - 70);
    g.addColorStop(0, 'rgba(55,40,10,0.55)');
    g.addColorStop(1, 'rgba(55,40,10,0)');
    x.fillStyle = g;
    x.fillRect(0, H - 70, W, 70);
    g = x.createLinearGradient(0, 0, 0, 26);
    g.addColorStop(0, 'rgba(60,46,12,0.35)');
    g.addColorStop(1, 'rgba(60,46,12,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, 26);
    return toTex(c);
  }

  // Kostea, kulunut kokolattiamatto.
  function carpet() {
    const S = 256, { c, x } = canvas(S, S), r = makeRng(23);
    x.fillStyle = '#9c8a45';
    x.fillRect(0, 0, S, S);
    for (let i = 0; i < 260; i++) {
      blot(x, S, S, r() * S, r() * S, 6 + r() * 26, r() < 0.5 ? '176,156,82' : '112,96,40', 0.12 + r() * 0.15);
    }
    grain(x, S, S, 46, r);
    x.globalAlpha = 0.08;
    x.strokeStyle = '#3b3010';
    for (let i = 0; i < 900; i++) {
      const px = r() * S, py = r() * S;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + 2 + r() * 3, py + 1 + r() * 2); x.stroke();
    }
    x.globalAlpha = 1;
    for (let i = 0; i < 3; i++) blot(x, S, S, r() * S, r() * S, 25 + r() * 40, '70,58,20', 0.22);
    return toTex(c);
  }

  // Alakattolevyt: 2 x 2 levyä (1,2 m) per tekstuuri.
  function ceiling() {
    const S = 256, { c, x } = canvas(S, S), r = makeRng(37);
    x.fillStyle = '#c8bd8e';
    x.fillRect(0, 0, S, S);
    grain(x, S, S, 14, r);
    for (let i = 0; i < 1400; i++) {
      x.fillStyle = `rgba(90,80,50,${0.25 + r() * 0.35})`;
      x.fillRect(r() * S, r() * S, 1.4, 1.4);
    }
    x.fillStyle = '#776c48';
    for (const p of [0, 128]) { x.fillRect(p, 0, 3, S); x.fillRect(0, p, S, 3); }
    x.fillStyle = 'rgba(255,250,220,0.25)';
    for (const p of [3, 131]) { x.fillRect(p, 0, 1, S); x.fillRect(0, p, S, 1); }
    for (let i = 0; i < 2; i++) blot(x, S, S, r() * S, r() * S, 20 + r() * 35, '140,110,50', 0.25);
    return toTex(c);
  }

  // Loisteputkivalaisimen hajotinlevy.
  function panel() {
    const { c, x } = canvas(128, 64);
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 128, 64);
    x.strokeStyle = 'rgba(170,170,150,0.5)';
    x.lineWidth = 1;
    for (let i = 8; i < 128; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); }
    for (let i = 8; i < 64; i += 8) { x.beginPath(); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); }
    x.strokeStyle = '#666';
    x.lineWidth = 8;
    x.strokeRect(0, 0, 128, 64);
    return toTex(c, true);
  }

  function wood() {
    const S = 128, { c, x } = canvas(S, S), r = makeRng(51);
    x.fillStyle = '#7a5530';
    x.fillRect(0, 0, S, S);
    for (let i = 0; i < 40; i++) {
      x.strokeStyle = `rgba(${r() < 0.5 ? '60,38,18' : '150,110,66'},${0.25 + r() * 0.3})`;
      x.lineWidth = 1 + r() * 2;
      const y = r() * S;
      x.beginPath();
      x.moveTo(0, y);
      x.bezierCurveTo(S * 0.3, y + (r() - 0.5) * 8, S * 0.6, y + (r() - 0.5) * 8, S, y);
      x.stroke();
    }
    grain(x, S, S, 20, r);
    return toTex(c);
  }

  function door() {
    const { c, x } = canvas(128, 256), r = makeRng(77);
    x.fillStyle = '#5d6156';
    x.fillRect(0, 0, 128, 256);
    x.fillStyle = '#3c3f37';
    x.fillRect(0, 0, 128, 6); x.fillRect(0, 0, 6, 256); x.fillRect(122, 0, 6, 256);
    x.fillStyle = '#9a9c94';
    x.fillRect(14, 128, 100, 10);
    x.fillStyle = '#34362f';
    x.fillRect(14, 138, 100, 3);
    x.fillStyle = '#151713';
    x.fillRect(44, 36, 40, 62);
    x.strokeStyle = '#8a8a80';
    x.lineWidth = 3;
    x.strokeRect(44, 36, 40, 62);
    grain(x, 128, 256, 22, r);
    for (let i = 0; i < 6; i++) blot(x, 128, 256, r() * 128, r() * 256, 10 + r() * 30, '40,32,20', 0.3);
    return toTex(c, true);
  }

  function exitSign() {
    const { c, x } = canvas(256, 96);
    x.fillStyle = '#1a0504';
    x.fillRect(0, 0, 256, 96);
    x.strokeStyle = '#5a120e';
    x.lineWidth = 6;
    x.strokeRect(3, 3, 250, 90);
    x.font = 'bold 66px Arial, Helvetica, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#ff3b2e';
    x.fillText('EXIT', 128, 52);
    return toTex(c, true);
  }

  // Spraymaalattu nuoli. Osoittaa tekstuurin oikealle (+u).
  function arrowDecal(seed) {
    const { c, x } = canvas(256, 128), r = makeRng(seed);
    x.strokeStyle = 'rgb(122,24,14)';
    x.lineCap = 'round';
    x.lineJoin = 'round';
    for (let k = 0; k < 3; k++) {
      x.lineWidth = 13 - k * 3;
      x.globalAlpha = 0.45 + k * 0.2;
      x.beginPath();
      x.moveTo(24 + r() * 8, 64 + (r() - 0.5) * 10);
      x.lineTo(212, 63 + (r() - 0.5) * 6);
      x.moveTo(160 + r() * 8, 22 + r() * 8);
      x.lineTo(216, 63);
      x.lineTo(160 + r() * 8, 106 - r() * 8);
      x.stroke();
    }
    x.globalAlpha = 0.6;
    x.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const px = 40 + r() * 170;
      x.beginPath(); x.moveTo(px, 66); x.lineTo(px, 72 + r() * 46); x.stroke();
    }
    x.globalAlpha = 1;
    return toTex(c, true);
  }

  // Tussilla seinään kirjoitettu teksti (rivitetään tarvittaessa kahdelle riville).
  function textDecal(text, seed) {
    const W = 512, H = 160, { c, x } = canvas(W, H), r = makeRng(seed);
    const red = r() < 0.4;
    x.fillStyle = red ? 'rgba(118,20,12,0.9)' : 'rgba(34,26,12,0.88)';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    let size = 54;
    const font = (s) => `${s}px "Permanent Marker", "Comic Sans MS", cursive`;
    x.font = font(size);
    let lines = [text];
    if (x.measureText(text).width > W - 30) {
      const words = text.split(' '), half = Math.ceil(words.length / 2);
      lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')];
      size = 44;
      x.font = font(size);
      while (Math.max(...lines.map((l) => x.measureText(l).width)) > W - 24 && size > 24) { size -= 2; x.font = font(size); }
    }
    x.save();
    x.translate(W / 2, H / 2);
    x.rotate((r() - 0.5) * 0.08);
    lines.forEach((l, i) => x.fillText(l, 0, (i - (lines.length - 1) / 2) * size * 1.05));
    x.restore();
    return toTex(c, true);
  }

  G.WALL_TEXTS = [
    'NUOLET VIEVÄT ULOS',
    'SEURAA MUSIIKKIA',
    'ÄLÄ PYSÄHDY',
    'SE KUULEE ASKELEESI',
    'KUULIJA ON SOKEA',
    'HIIVI NIIN SE EI KUULE',
    'ÄLÄ KÄÄNNÄ SELKÄÄSI NUKELLE',
    'NUKKE LIIKKUU PIMEÄSSÄ',
    'KUN VALOT VÄLKKYVÄT SE ON LÄHELLÄ',
    'ÄLÄ TUIJOTA SITÄ',
    'MONTAKO TASOA VIELÄ?',
    'TÄÄLLÄ EI OLE LOPPUA',
    'SURINA EI LOPU KOSKAAN',
    'OLIN TÄÄLLÄ 1991',
    'SE HYMYILEE',
  ];

  G.makeTextures = function () {
    return {
      wall: wallpaper(),
      carpet: carpet(),
      ceiling: ceiling(),
      panel: panel(),
      wood: wood(),
      door: door(),
      exit: exitSign(),
      arrows: [arrowDecal(101), arrowDecal(202), arrowDecal(303)],
      texts: G.WALL_TEXTS.map((t, i) => textDecal(t, 500 + i * 17)),
    };
  };
})();
