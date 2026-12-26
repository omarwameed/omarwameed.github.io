/* The pixel canvas.
   A fixed set of points takes the shape of whatever element asks for it:
   the name, the project screen, a quiet field, the greeting. Every point is
   drawn three times, once per colour channel. At rest the three land on the
   same spot and read as one picture; while moving they drift apart.
   Dark adds light (red + green + blue on black), light removes it (cyan,
   magenta and yellow on white), so both themes share one shader. */

const VS = `
precision highp float;
attribute vec2 a, b; attribute vec3 ca, cb, r;
uniform vec2 V, M; uniform vec4 A, B, S; uniform float t, I, T, ch, vel, dpr, push, O;
varying float c;
float ease(float x){ x = clamp(x, 0., 1.); return x*x*x*(x*(x*6.-15.)+10.); }
vec2 swirl(vec2 p){ return vec2(sin(p.y*.0052 + r.y*5. + T*.5), cos(p.x*.0046 + r.z*5. - T*.4)); }
void main(){
  float move = sin(3.14159*clamp(t, 0., 1.));
  float k = ease((t + ch*.05*move)*1.45 - r.x*.45);
  vec2 pa = A.xy + a*A.zw, pb = B.xy + b*B.zw;
  float field = S.z*(1.-k) + S.w*k;
  float wave = sin(a.x*S.z*14. + b.x*S.w*14. + T*.7) + cos((a.y*S.z + b.y*S.w)*11. - T*.5);
  vec2 p = mix(pa, pb, k);
  p.y += field*wave*13.;
  p += swirl(p)*sin(3.14159*k)*min(V.x, V.y)*(.10 + .34*r.z)*(1. + ch*.22);
  float i = ease((I + ch*.05*sin(3.14159*I))*1.6 - r.x*.6);
  vec2 from = vec2(r.y, r.z)*V*1.3 - V*.15;
  p = mix(from + swirl(from)*60., p, i);
  vec2 d = p - M; float l = length(d) + .001;
  p += d/l*exp(-l*l/14000.)*push*(1. + ch*.5);
  p.y += ch*vel;
  
  float grow = 1. + sin(3.14159*k)*r.y*.9;
  float size = floor(max(1., mix(S.x, S.y, k)*dpr*grow) + .5), odd = mod(size, 2.)*.5;
  p = (floor(p*dpr - odd + .5) + odd)/dpr; /* land on whole device pixels, so neighbours touch without seams */
  gl_Position = vec4(p.x/V.x*2.-1., 1.-p.y/V.y*2., 0., 1.);
  gl_PointSize = size;
  vec3 col = mix(ca, cb, k);
  c = ch < -.5 ? col.r : ch < .5 ? col.g : col.b;
}`;
const FS = `
precision mediump float;
uniform vec3 C; uniform float O, light; varying float c;
void main(){
  if (light > .5) gl_FragColor = vec4(vec3(1.) - C*(1.-c)*O, 1.);
  else gl_FragColor = vec4(C*c*O, 1.);
}`;

const SMALL = matchMedia("(max-width: 999px)");

export function createPixels(calm) {
  const cv = document.createElement("canvas");
  cv.id = "px";
  cv.setAttribute("aria-hidden", "true");
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return null;

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const at = {}, un = {};
  for (const n of ["a", "b", "ca", "cb", "r"]) { at[n] = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(at[n]); }
  for (const n of ["V", "M", "A", "B", "S", "t", "I", "T", "ch", "vel", "dpr", "push", "O", "C", "light"]) un[n] = gl.getUniformLocation(pr, n);

  const N = SMALL.matches ? 11000 : 26000;
  const rnd = new Float32Array(N * 3).map(() => Math.random());
  const rb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, rb);
  gl.bufferData(gl.ARRAY_BUFFER, rnd, gl.STATIC_DRAW);

  document.body.prepend(cv);
  let dpr = 1, vw = 0, vh = 0;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.75);
    vw = cv.clientWidth; vh = cv.clientHeight;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
  }

  const shapes = {};
  /* pts: [x, y] in 0..1 of the element; colour: 0..1 rgb; size: css px per point */
  function store(name, pts, cols, size, field = 0) {
    const s = shapes[name] || (shapes[name] = { p: gl.createBuffer(), c: gl.createBuffer() });
    gl.bindBuffer(gl.ARRAY_BUFFER, s.p); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, s.c); gl.bufferData(gl.ARRAY_BUFFER, cols, gl.STATIC_DRAW);
    s.size = size; s.field = field;
  }

  /* A word, sampled on a regular grid so it reads like a lit panel. */
  function text(name, word, w, h, light) {
    const c = document.createElement("canvas"), q = 2;
    c.width = Math.max(1, w / q | 0); c.height = Math.max(1, h / q | 0);
    const x = c.getContext("2d", { willReadFrequently: true });
    let fs = c.height;
    const font = () => { x.font = `900 ${fs}px Alexandria`; return x.measureText(word); };
    let m = font();
    const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    fs *= Math.min(c.width * .985 / wide, c.height * .94 / tall);
    m = font();
    x.fillText(word, (c.width - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft)) / 2, (c.height + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let on = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 127) on++;
    /* whole device pixels only: a fractional pitch shows up as plaid */
    const pitch = Math.max(2, Math.ceil(Math.sqrt(on * q * q / (N * .98)) * dpr)) / dpr, step = pitch / q;
    const found = [];
    for (let j = step / 2; j < c.height; j += step) for (let i = step / 2; i < c.width; i += step)
      if (d[((j | 0) * c.width + (i | 0)) * 4 + 3] > 127) found.push(i * q / w, j * q / h);
    const n = Math.max(1, found.length / 2), pts = new Float32Array(N * 2), order = shuffle(N);
    for (let i = 0; i < N; i++) { const k = (i < n ? i : Math.random() * n | 0) * 2, o = order[i] * 2; pts[o] = found[k]; pts[o + 1] = found[k + 1]; }
    store(name, pts, new Float32Array(N * 3).fill(light ? 0 : 1), pitch);
  }

  /* A picture, drawn the way the <img> shows it (object-fit: cover, top, start side). */
  function image(name, img, w, h, rtl, light) {
    const pitch = Math.max(2, Math.ceil(Math.sqrt(w * h / N) * dpr)) / dpr, cols = Math.floor(w / pitch), rows = Math.floor(h / pitch);
    const c = document.createElement("canvas"); c.width = cols; c.height = rows;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.imageSmoothingQuality = "high";
    const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / k, shh = h / k;
    x.drawImage(img, rtl ? img.naturalWidth - sw : 0, 0, sw, shh, 0, 0, cols, rows);
    const d = x.getImageData(0, 0, cols, rows).data, pts = new Float32Array(N * 2), col = new Float32Array(N * 3), order = shuffle(N);
    for (let i = 0; i < N; i++) {
      const g = i % (cols * rows), o = order[i];
      pts[o * 2] = (g % cols + .5) * pitch / w; pts[o * 2 + 1] = ((g / cols | 0) + .5) * pitch / h;
      for (let e = 0; e < 3; e++) { const v = i < cols * rows ? d[g * 4 + e] / 255 : +light; /* spare points stay invisible */ col[o * 3 + e] = light ? v : Math.min(1, Math.pow(v, .72) * 1.15); }
    }
    store(name, pts, col, pitch);
  }

  function field(light) {
    const cols = Math.round(Math.sqrt(N * vw / vh / 5)), rows = Math.round(N / 5 / cols), pts = new Float32Array(N * 2), order = shuffle(N);
    for (let i = 0; i < N; i++) { const g = i % (cols * rows), o = order[i] * 2; pts[o] = (g % cols + .5) / cols; pts[o + 1] = ((g / cols | 0) + .5) / rows; }
    store("field", pts, new Float32Array(N * 3).fill(light ? .93 : .06), 2, 1);
  }

  const bind = (loc, buf, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); };

  function draw(s) {
    const a = shapes[s.from], b = shapes[s.to] || a;
    const g = s.light ? 1 : 0;
    gl.clearColor(g, g, g, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!a || s.opacity < .01) return;
    gl.enable(gl.BLEND);
    if (s.light) gl.blendFunc(gl.DST_COLOR, gl.ZERO); else gl.blendFunc(gl.ONE, gl.ONE);
    bind(at.a, a.p, 2); bind(at.b, b.p, 2); bind(at.ca, a.c, 3); bind(at.cb, b.c, 3); bind(at.r, rb, 3);
    gl.uniform2f(un.V, vw, vh); gl.uniform2f(un.M, s.mx, s.my);
    gl.uniform4fv(un.A, s.fromRect); gl.uniform4fv(un.B, s.toRect);
    gl.uniform4f(un.S, a.size, b.size, a.field, b.field);
    gl.uniform1f(un.t, s.t); gl.uniform1f(un.I, s.intro); gl.uniform1f(un.T, calm ? 0 : s.time);
    gl.uniform1f(un.vel, s.vel); gl.uniform1f(un.dpr, dpr); gl.uniform1f(un.push, s.push);
    gl.uniform1f(un.O, s.opacity); gl.uniform1f(un.light, g);
    for (let i = 0; i < 3; i++) { gl.uniform1f(un.ch, i - 1); gl.uniform3f(un.C, i === 0, i === 1, i === 2); gl.drawArrays(gl.POINTS, 0, N); }
  }

  return { canvas: cv, resize, text, image, field, draw };
}

function shuffle(n) {
  const o = Uint32Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, t = o[i]; o[i] = o[j]; o[j] = t; }
  return o;
}
