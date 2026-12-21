/* VHS-kameran ilme: kuva piirretään ensin pieneen puskuriin, sitten nauhan läpi:
   värivuoto, sumea vaakaterävyys, rae, juovat, nykivä seurantavyö, alareunan kohina, hehku ja kellertävä sävy.
   Kun olento on lähellä (uDistort), kuva repeilee. */
(function () {
  'use strict';
  const G = (window.G = window.G || {});

  const VERT = /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `;

  const FRAG = /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform float uTime, uDistort, uStatic, uFade, uWhite, uExposure;
    varying vec2 vUv;

    float h21(vec2 p) { p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
    vec3 grade(vec3 c) {
      c *= uExposure;
      c = c / (1.0 + c * 0.5) * 1.18;
      return pow(max(c, 0.0), vec3(1.0 / 2.2));
    }
    vec3 samp(vec2 uv) { return grade(texture2D(tDiffuse, clamp(uv, vec2(0.001), vec2(0.999))).rgb); }
    float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

    void main() {
      vec2 uv = vUv;
      float t = uTime, d = uDistort;
      float row = floor(uv.y * 240.0);

      // nauhan värinä riveittäin
      uv.x += (h21(vec2(row, floor(t * 30.0))) - 0.5) * (0.0012 + d * 0.016) + sin(uv.y * 9.0 + t * 1.7) * 0.0006;
      // hitaasti vierivä seurantavyö
      float band = fract(-t * 0.035);
      float inBand = smoothstep(0.045, 0.0, abs(uv.y - band));
      uv.x += inBand * (h21(vec2(row, t)) - 0.5) * (0.006 + d * 0.04);
      // alareunan päänvaihtokohina
      float hs = smoothstep(0.035, 0.0, vUv.y);
      uv.x += hs * (0.02 + 0.03 * h21(vec2(row, floor(t * 40.0))));
      // repeily, kun olento on lähellä
      float blk = floor(uv.y * 24.0), bt = floor(t * 14.0);
      float gl = step(1.0 - d * 0.45, h21(vec2(blk, bt)));
      uv.x += gl * (h21(vec2(blk, bt + 3.0)) - 0.5) * 0.12 * d;
      uv.y += gl * (h21(vec2(blk, t)) - 0.5) * 0.01 * d;

      vec2 px = vec2(1.0 / uRes.x, 0.0);
      // kirkkaus kapealla sumennuksella
      vec3 c0 = samp(uv), c1 = samp(uv - px * 1.5), c2 = samp(uv + px * 1.5);
      float Y = luma(c0) * 0.5 + luma(c1) * 0.25 + luma(c2) * 0.25;
      // väri leveällä sumennuksella ja hieman myöhässä (VHS:n värivuoto)
      vec2 IQ = vec2(0.0);
      for (int i = -4; i <= 4; i++) {
        vec3 s = samp(uv + px * (float(i) * 2.2 - 3.5));
        IQ += vec2(dot(s, vec3(0.596, -0.274, -0.322)), dot(s, vec3(0.211, -0.523, 0.312)));
      }
      IQ = IQ / 9.0 * (1.1 + d * 0.8);
      vec3 col = vec3(Y + 0.956 * IQ.x + 0.621 * IQ.y, Y - 0.272 * IQ.x - 0.647 * IQ.y, Y - 1.106 * IQ.x + 1.703 * IQ.y);

      // hehku kirkkaista loisteputkista
      vec3 bl = textureLod(tDiffuse, uv, 3.0).rgb * 0.45 + textureLod(tDiffuse, uv, 5.0).rgb * 0.55;
      bl = max(bl * uExposure - 0.5, 0.0);
      col += bl * vec3(1.0, 0.95, 0.7) * 0.6;

      // kellertävä, haalistunut sävy ja nostetut mustat
      col = mix(vec3(luma(col)), col, 0.85);
      col *= vec3(1.0, 1.0, 0.66);
      col = col * 0.93 + vec3(0.03, 0.03, 0.017);

      // rae ja juovat
      col += (h21(vUv * uRes + fract(t * 7.13) * 91.7) - 0.5) * (0.085 + d * 0.12);
      col *= 0.95 + 0.05 * sin(vUv.y * uRes.y * 3.14159);

      // valkoiset dropout-viivat
      float rr = floor(t * 18.0);
      if (h21(vec2(row, rr)) > 0.9965 - d * 0.03) {
        float x0 = h21(vec2(row, rr + 1.7));
        float ln = 0.04 + 0.25 * h21(vec2(row, rr + 5.1));
        col = mix(col, vec3(0.92, 0.92, 0.85), step(x0, vUv.x) * step(vUv.x, x0 + ln) * 0.55);
      }
      col = mix(col, vec3(h21(vUv * uRes * 0.5 + t * 61.0)), hs * 0.35);

      // vinjetti
      vec2 q = vUv - 0.5;
      col *= mix(0.5, 1.0, smoothstep(0.85, 0.25, length(q * vec2(1.0, 1.15))));

      // lumisade, valkoinen ja musta häivytys
      float sn = h21(floor(vUv * uRes * 0.5) + floor(t * 30.0) * 1.3);
      col = mix(col, vec3(sn) * vec3(0.9, 0.9, 1.0), uStatic);
      col = mix(col, vec3(1.0), uWhite);
      col *= 1.0 - uFade;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  class VHS {
    constructor(renderer) {
      this.renderer = renderer;
      this.rt = new THREE.WebGLRenderTarget(4, 3, {
        type: THREE.HalfFloatType,
        samples: 4,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        magFilter: THREE.LinearFilter,
      });
      this.mat = new THREE.ShaderMaterial({
        uniforms: {
          tDiffuse: { value: this.rt.texture },
          uRes: { value: new THREE.Vector2(4, 3) },
          uTime: { value: 0 },
          uDistort: { value: 0 },
          uStatic: { value: 0 },
          uFade: { value: 0 },
          uWhite: { value: 0 },
          uExposure: { value: 1 },
        },
        vertexShader: VERT,
        fragmentShader: FRAG,
        depthTest: false,
        depthWrite: false,
      });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
      quad.frustumCulled = false;
      this.scene = new THREE.Scene();
      this.scene.add(quad);
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }

    // Sisäinen tarkkuus on pieni (enintään 560 riviä), kuten nauhalla.
    setSize(w, h) {
      const rh = Math.max(2, Math.round(Math.min(h, 560))), rw = Math.round((rh * w) / h);
      this.rt.setSize(rw, rh);
      this.mat.uniforms.uRes.value.set(rw, rh);
    }

    render(scene, camera, p) {
      const u = this.mat.uniforms;
      u.uTime.value = p.time;
      u.uDistort.value = p.distort;
      u.uStatic.value = p.static;
      u.uFade.value = p.fade;
      u.uWhite.value = p.white;
      u.uExposure.value = p.exposure;
      const r = this.renderer;
      r.setRenderTarget(this.rt);
      r.render(scene, camera);
      r.setRenderTarget(null);
      r.render(this.scene, this.cam);
    }
  }

  G.VHS = VHS;
})();
