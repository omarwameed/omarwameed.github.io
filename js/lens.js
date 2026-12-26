/* The hero lens: a real screen standing out of focus in a dim room, and a glass
   lens that shows part of it clearly. Drawn only when something changes, so an
   idle page costs nothing. */

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const COMMON = `#version 300 es
precision highp float;
uniform vec2 V, L;          /* view size, lens centre (device px) */
uniform float r, light, tall, haze, k, flip, floorY;   /* k: 0 resting, 1 turned to face the visitor */
uniform sampler2D A; uniform vec3 bg, lamp;
out vec4 o;

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }

/* where a camera ray meets the screen: xy on the picture, z distance */
vec3 hit(vec2 p){
  vec2 q = (p - V*.5)/V.y; q.y = -q.y;
  vec3 d = normalize(vec3(q, -1.55));
  vec3 c = mix(tall > .5 ? vec3(-.02, .40, -3.) : vec3(-.80, .06, -2.75), vec3(0., .05, -2.75), k);
  float a = mix(tall > .5 ? .30 : .50, 0., k), b = mix(-.10, 0., k);
  vec3 X = vec3(cos(a), 0., -sin(a)), Y = vec3(sin(b)*sin(a), cos(b), sin(b)*cos(a)), N = cross(X, Y);
  float t = dot(c, N)/dot(d, N); vec3 h = d*t - c;
  float see = 2.75/1.55, w = mix(tall > .5 ? 1.5 : 2.55, min(see*V.x/V.y*.88, see*.74*1.6), k);
  return vec3(dot(h, X)/w + .5, .5 - dot(h, Y)/(w*.625), t);
}
vec3 room(vec2 p){
  vec2 q = p/V; float g = exp(-3.2*distance(q*vec2(V.x/V.y, 1.), mix(vec2(tall > .5 ? .25 : .55, .42), vec2(V.x/V.y*.5, .45), k)));
  return mix(bg, bg*mix(.62, .93, light), smoothstep(.1, 1.2, distance(q, vec2(.4, .45)))*(1. - k)) + lamp*g*mix(.20, .10, light);
}
vec3 view(vec2 p, float blur, int most){
  vec3 s = vec3(0.); int n = blur < 1. ? 1 : most; float j = hash(p)*6.28;
  for (int i = 0; i < n; i++){
    float f = float(i), g = f*2.39996 + j;
    vec2 e = n == 1 ? vec2(0.) : sqrt((f + .5)/float(n))*vec2(cos(g), sin(g))*blur;
    vec2 u = hit(p + e).xy;
    vec2 edge = smoothstep(vec2(0.), vec2(.0015), u)*smoothstep(vec2(1.), vec2(.9985), u);
    vec2 uv = vec2(mix(u.x, 1. - u.x, flip), u.y);
    vec3 c = (n == 1 ? texture(A, uv) : textureLod(A, uv, log2(blur*.22 + 1.))).rgb;
    float lit = mix(mix(.34, .86, exp(-2.1*distance(u, vec2(.42, .36)))), .92, k);
    c *= mix(lit, mix(.80, 1., lit), light);
    c = mix(c, c*lamp*1.45, .35*(1. - light)*(1. - k*.75));
    s += mix(room(p + e), c, edge.x*edge.y);
  }
  return s/float(n);
}
`;

/* Pass one: the blurred room. Kept in a texture and redrawn only when it changes,
   so moving the lens costs almost nothing. */
const ROOM = COMMON + `
uniform float q;            /* drawn at half size while it is very blurred */
void main(){
  vec2 p = gl_FragCoord.xy/q; p.y = V.y - p.y; p.x = mix(p.x, V.x - p.x, flip);
  o = vec4(view(p, V.y*(.016 + .012*abs(hit(p).z - 2.7))*haze*(1. - k), 40), 1.);
}`;

/* Pass two: the glass, its shadow and light, and the quiet ground for the words. */
const GLASS = COMMON + `
uniform sampler2D R; uniform float q;
void main(){
  vec2 p = vec2(gl_FragCoord.x, V.y - gl_FragCoord.y); p.x = mix(p.x, V.x - p.x, flip);
  vec2 d = p - L; float l = length(d)/r;
  vec3 c = textureLod(R, min(gl_FragCoord.xy, V - 1./q)*q/V, 0.).rgb;
  float glass = 1. - smoothstep(.45, .9, k);
  /* shadow under the lens, and the light it gathers */
  c *= 1. - smoothstep(1.5, .9, length(d - vec2(-.10, .16)*r)/r)*mix(.55, .28, light)*glass;
  float ca = length(d - vec2(-.46, 1.12)*r)/r/.34; c += lamp*exp(-ca*ca)*mix(.30, .16, light)*glass;
  if (l < 1.02 && glass > 0.){
    float e = min(l, 1.), mag = mix(mix(.66, 1., e*e*e) - .55*pow(e, 14.), 1., k);
    vec3 g = view(L + d*mag, smoothstep(.80, 1., e)*V.y*.012*(1. - k), 14)*mix(1.14, 1.02, light);
    vec2 n = d/r, u = normalize(n + 1e-5);
    g = mix(g, mix(bg*.35, bg*.72, light), smoothstep(.93, 1., e)*.75);
    g += mix(lamp*1.2 + .25, vec3(1.), light)*smoothstep(.10, 0., abs(e - .955))*pow(max(0., dot(u, vec2(-.552, -.834))), 5.)*.95;
    g += lamp*smoothstep(.06, 0., abs(e - .965))*pow(max(0., dot(u, vec2(.6, .8))), 7.)*.7;
    g += smoothstep(0., 1., 1. - length((n - vec2(-.34, -.46))/vec2(.62, .34)))*.055;
    c = mix(c, g, smoothstep(1.006, .994, l)*glass);
  }
  /* quiet ground behind the words and the navigation */
  float v = tall > .5 ? smoothstep(floorY - .13, floorY + .01, p.y/V.y) : smoothstep(.50, .68, p.x/V.x);
  c = mix(c, room(p), v*.96*(1. - smoothstep(0., .6, k)));
  c = mix(c, bg, smoothstep(.80, .97, p.y/V.y)*.92);
  o = vec4(c + (hash(p + 7.) - .5)*.018, 1.);
}`;

const COLORS = { dark: [[27, 30, 35], 0], light: [[239, 234, 225], 1] };
const LAMP = [217, 167, 102];
const unit = (c) => c.map((v) => v / 255);

/* Returns { setPicture, setScene, setProgress, dispose } or null when WebGL 2 is missing. */
export function createLens(stage, copy, { calm = false } = {}) {
  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  const gl = cv.getContext("webgl2", { antialias: false, alpha: false, depth: false });
  if (!gl) return null;

  const NAMES = ["V", "L", "r", "light", "tall", "haze", "k", "flip", "floorY", "bg", "lamp", "q", "A", "R"];
  function program(frag) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {};
    for (const n of NAMES) u[n] = gl.getUniformLocation(p, n);
    return { p, u };
  }
  const roomPass = program(ROOM), glassPass = program(GLASS);
  if (!roomPass || !glassPass) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const roomTex = gl.createTexture(), roomBuf = gl.createFramebuffer();
  let roomKey = "";

  /* How often this display refreshes (30, 60, 120 times a second, or a battery-saver
     limit), read before any drawing: "slow" only means slower than that. */
  let beat = 1000;
  const beats = [];
  (function listen(prev) {
    requestAnimationFrame((t) => {
      if (prev) beats.push(t - prev);
      if (beats.length < 9) listen(t); else beat = beats.sort((m, n) => m - n)[4];
    });
  })(0);

  let w = 0, h = 0, dpr = 1, tall = false, flip = false, theme = "dark", k = 0;
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0, born = 0, last = 0, slow = 0, quality = 1, ready = false, picture = 0;

  /* positions are kept as if the page were Arabic; English mirrors the scene */
  /* on phones the lens lives in the free space between the top bar and the words */
  const TOP = 56;
  let floor = 0;
  const rest = () => { tx = w * (tall ? .42 : .315); ty = tall ? (TOP + floor) / 2 : h * .43; };
  function resize() {
    w = stage.clientWidth; h = stage.clientHeight;
    tall = w < 900 && h > w * .75;
    floor = copy.offsetTop;
    /* never more than about 2 million pixels: most of the picture is out of focus anyway */
    dpr = Math.min(devicePixelRatio || 1, tall ? 1.6 : 1.25, Math.sqrt(2.1e6 / (w * h))) * quality;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, roomTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, roomBuf);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, roomTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    roomKey = "";
    rest(); x = tx; y = ty; wake();
  }
  function draw(now) {
    raf = 0;
    if (!ready || !w) return;
    if (!born) born = now;
    const a = calm ? 1 : Math.min(1, (now - born) / 1500), open = 1 - Math.pow(1 - a, 3), pull = calm ? 1 : .1;
    x += (tx - x) * pull; y += (ty - y) * pull;
    const [bg, light] = COLORS[theme], size = tall ? Math.max(24, Math.min(w * .31, (floor - TOP) * .42)) : Math.min(h * .255, w * .17);
    const haze = 1 + 2.2 * (1 - open), q = haze * (1 - k) > .45 ? .5 : 1;
    const use = ({ p, u }) => {
      gl.useProgram(p);
      gl.uniform2f(u.V, cv.width, cv.height); gl.uniform2f(u.L, x * dpr, y * dpr);
      gl.uniform1f(u.r, size * dpr * (.86 + .14 * open) * (1 + k * k * 3));
      gl.uniform1f(u.light, light); gl.uniform1f(u.tall, +tall); gl.uniform1f(u.flip, +flip);
      gl.uniform1f(u.floorY, floor / h); gl.uniform1f(u.haze, haze); gl.uniform1f(u.k, k); gl.uniform1f(u.q, q);
      gl.uniform3fv(u.bg, unit(bg)); gl.uniform3fv(u.lamp, unit(LAMP));
      gl.uniform1i(u.A, 0); gl.uniform1i(u.R, 1);
    };
    const key = [cv.width, cv.height, haze, k, theme, flip, tall, picture].join();
    if (key !== roomKey) {
      roomKey = key;
      gl.bindFramebuffer(gl.FRAMEBUFFER, roomBuf);
      gl.viewport(0, 0, Math.ceil(cv.width * q), Math.ceil(cv.height * q));
      use(roomPass);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindTexture(gl.TEXTURE_2D, roomTex);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, cv.width, cv.height);
    }
    use(glassPass);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const busy = a < 1 || Math.abs(tx - x) + Math.abs(ty - y) > .3;
    /* step the resolution down once or twice on slow graphics */
    slow = busy && last && now - last > Math.max(beat * 1.6, 40) && now - last < 250 ? slow + 1 : Math.max(0, slow - 1);
    last = busy ? now : 0;
    if (slow > 12 && quality > .6) { quality *= .75; slow = 0; last = 0; resize(); return; }
    if (busy) wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };

  function point(e) {
    const b = stage.getBoundingClientRect(), px = flip ? b.right - e.clientX : e.clientX - b.left, py = e.clientY - b.top;
    if (px < w * (tall ? 1 : .6) && py < (tall ? floor : h * .82)) { tx = px; ty = py; } else rest();
    wake();
  }
  const leave = () => { rest(); wake(); };
  if (!calm) { stage.addEventListener("pointermove", point); stage.addEventListener("pointerdown", point); stage.addEventListener("pointerleave", leave); }
  const watch = new ResizeObserver(resize);
  watch.observe(stage);
  watch.observe(copy);

  const tex = gl.createTexture();
  return {
    canvas: cv,
    setPicture(img) {
      picture++;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (!ready) { ready = true; stage.append(cv); }
      draw(performance.now()); wake();
    },
    setScene(next) { theme = next.theme; flip = next.ltr; draw(performance.now()); wake(); },
    setProgress(v) { if (v !== k) { k = v; wake(); } },
    dispose() { cancelAnimationFrame(raf); watch.disconnect(); cv.remove(); }
  };
}
