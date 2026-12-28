import type { MascotMood } from "@/components/kiosk/mascot";

/**
 * Moves the single Kitabdost picture as a soft puppet. The picture is drawn on
 * a fine mesh and the vertex shader bends it: the torso breathes and sways over
 * planted feet, the head tilts, and the tote bag swings. weights.png says how
 * much each spot belongs to the bag (G) and the head (B). The free arm is
 * drawn behind the robe from arms.webp, which holds eight drawings of it from
 * hanging to raised.
 */
const W = 775;
const H = 1100;
/** Room around the picture so a hop or an arm swing is not cut off. */
const MARGIN = 190;
const SHOULDER = [185, 500];
/**
 * The drawings of the arm. "at" is its place in the full picture, "cut" its place
 * in arms.webp, "joints" its elbow, wrist and fingertips, and "path" where those
 * joints should be at moment "when" of the lift. Each drawing is bent to follow
 * the path, so two neighbours are in the same pose when one fades to the next.
 */
const ARMS = [
  { when: 0, at: [0, 420, 216, 460], cut: [0.00416, 0.02083, 0.08994, 0.95833], joints: [85, 610, 75, 735, 85, 855], path: [85, 610, 75, 735, 85, 855] }, // hanging
  { when: 0.21, at: [-74.38, 435.0, 282.5, 340.62], cut: [0.09826, 0.02083, 0.11749, 0.70964], joints: [105, 605, 25, 670, -35, 755], path: [100, 606, 25, 675, -35, 757] }, // lifted a little
  { when: 0.31, at: [-88.75, 435.0, 296.88, 283.75], cut: [0.21991, 0.02083, 0.12347, 0.59115], joints: [95, 590, 22, 635, -70, 700], path: [102, 594, 20, 635, -72, 697] }, // lifted
  { when: 0.46, at: [-114.38, 432.5, 322.5, 210.0], cut: [0.34754, 0.02083, 0.13413, 0.4375], joints: [105, 580, 28, 588, -105, 585], path: [104, 582, 24, 592, -108, 588] }, // turning over
  { when: 0.58, at: [-110.0, 435.0, 318.12, 210.62], cut: [0.48583, 0.02083, 0.13231, 0.4388], joints: [115, 575, 45, 590, -95, 540], path: [104, 570, 28, 565, -98, 500] }, // half open
  { when: 0.78, at: [-113.75, 330.62, 321.88, 282.5], cut: [0.6223, 0.02083, 0.13387, 0.58854], joints: [105, 545, 20, 475, -60, 365], path: [100, 545, 20, 473, -58, 363] }, // open
  { when: 0.88, at: [-93.12, 208.75, 300.0, 370.0], cut: [0.76033, 0.02083, 0.12477, 0.77083], joints: [95, 485, 37, 368, -40, 240], path: [84, 520, 22, 410, -45, 290] }, // nearly up
  { when: 1, at: [-48.75, 257.5, 256.25, 345.0], cut: [0.88926, 0.02083, 0.10658, 0.71875], joints: [65, 520, 48, 423, 40, 270], path: [65, 520, 48, 423, 40, 270] }, // up
];
const COLS = 80;
const ROWS = 112;

const VERTEX = `#version 300 es
precision highp float;
in vec2 at;
uniform sampler2D weights;
uniform float breath, lean, head, bag, hop, squash, brow, smile;
uniform bool isArm;
uniform vec4 place, cut;
uniform vec2 joint[4], goal[4];
out vec2 uv;
vec2 turn(vec2 p, vec2 pivot, float a) {
  vec2 d = p - pivot; float c = cos(a), s = sin(a);
  return pivot + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
}
float spot(vec2 p, vec2 centre, vec2 size) { vec2 d = (p - centre) / size; return exp(-dot(d, d)); }
/** Carries p along as the bone a-b turns and stretches into c-d. */
vec2 carry(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d) {
  vec2 from = b - a, to = d - c, q = p - a;
  vec2 k = vec2(dot(from, to), from.x * to.y - from.y * to.x) / dot(from, from);
  return c + vec2(k.x * q.x - k.y * q.y, k.y * q.x + k.x * q.y);
}
/** 0 before the joint, 1 after it, soft across it. */
float past(vec2 p, vec2 a, vec2 b, vec2 c, float soft) {
  return smoothstep(-soft, soft, dot(p - b, normalize(normalize(b - a) + normalize(c - b))));
}
void main() {
  uv = at;
  vec2 rest = at * vec2(${W}., ${H}.), p = rest;
  if (isArm) {
    uv = cut.xy + at * cut.zw;
    rest = place.xy + at * place.zw;
    vec2 upper = carry(rest, joint[0], joint[1], goal[0], goal[1]);
    vec2 fore = carry(rest, joint[1], joint[2], goal[1], goal[2]);
    vec2 hand = carry(rest, joint[2], joint[3], goal[2], goal[3]);
    p = mix(mix(upper, fore, past(rest, joint[0], joint[1], joint[2], 46.)), hand, past(rest, joint[1], joint[2], joint[3], 30.));
    // The end under the robe stays put.
    p = mix(rest, p, smoothstep(0., 75., 192. - rest.x));
    rest = joint[0];
  } else {
  vec3 w = textureLod(weights, at, 0.).rgb;
  p.y -= brow * (spot(rest, vec2(305., 178.), vec2(75., 26.)) + spot(rest, vec2(484., 178.), vec2(75., 26.)));
  p += smile * (vec2(-1., -.8) * spot(rest, vec2(345., 328.), vec2(34.)) + vec2(1., -.8) * spot(rest, vec2(444., 328.), vec2(34.)));
  p = turn(p, vec2(590., 705.), bag * w.g);
  p = turn(p, vec2(390., 425.), head * w.b);
  }
  p.x += (p.x - 390.) * .014 * breath * spot(rest, vec2(390., 620.), vec2(420., 190.));
  p.y -= 6. * breath * (1. - smoothstep(430., 1000., rest.y));
  float up = clamp((1010. - rest.y) / 1010., 0., 1.);
  p.x += lean * up * sqrt(up);
  p = vec2(390. + (p.x - 390.) * (1. + squash * .6), 1085. - (1085. - p.y) * (1. - squash));
  p.y -= hop;
  vec2 full = vec2(${W + 2 * MARGIN}., ${H + 2 * MARGIN}.);
  vec2 clip = (p + ${MARGIN}.) / full * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D body, iris;
uniform vec2 look;
uniform float lid, fade;
uniform bool isArm;
out vec4 colour;
vec4 eye(vec2 origin, vec2 size, float centre) {
  vec2 q = (uv - origin) / size;
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return vec4(0.);
  vec3 c = mix(vec3(.85, .81, .8), vec3(.985, .973, .96), smoothstep(0., .38, q.y));
  float across = .52 * size.x * ${W}.;
  vec2 at = (uv - origin - vec2(centre, .5) * size) * vec2(${W}., ${H}.) / across - look * vec2(.34, .09);
  if (max(abs(at.x), abs(at.y)) < .5) { vec4 i = textureLod(iris, at + .5, 0.); c = i.rgb + c * (1. - i.a); }
  float bow = (q.x - .5) * 2.;
  float edge = lid * (1.12 - .22 * bow * bow * (1. - lid));
  vec3 skin = mix(vec3(.81, .14, .13), vec3(.9, .2, .18), q.y);
  skin = mix(skin, vec3(.49, .06, .09), smoothstep(edge - .1, edge - .02, q.y));
  return vec4(mix(c, skin, step(q.y, edge) * step(.001, lid)), 1.);
}
void main() {
  vec4 b = texture(body, uv);
  if (isArm) { colour = b * fade; return; }
  vec4 e = eye(vec2(.336, .2), vec2(.129, .056), .578) + eye(vec2(.551, .2), vec2(.127, .056), .419);
  colour = b + e * (1. - b.a);
}`;

/** Seconds to raise the arm and to let it down. */
const LIFT = .8;
const LOWER = .75;

/** Shoulder, elbow, wrist and fingertips at a moment of the lift, on a smooth curve. */
function armPath(moment: number) {
  let k = 0;
  while (k < ARMS.length - 2 && moment > ARMS[k + 1].when) k++;
  const slope = (n: number, axis: number) => {
    const before = ARMS[Math.max(0, n - 1)];
    const after = ARMS[Math.min(ARMS.length - 1, n + 1)];
    return (after.path[axis] - before.path[axis]) / (after.when - before.when);
  };
  const span = ARMS[k + 1].when - ARMS[k].when;
  const t = (moment - ARMS[k].when) / span;
  const joints = ARMS[k].path.map((from, axis) => {
    const to = ARMS[k + 1].path[axis];
    return (2 * t ** 3 - 3 * t ** 2 + 1) * from + (t ** 3 - 2 * t ** 2 + t) * span * slope(k, axis)
      + (3 * t ** 2 - 2 * t ** 3) * to + (t ** 3 - t ** 2) * span * slope(k + 1, axis);
  });
  return [...SHOULDER, ...joints];
}

/** Turns every joint after the given one around it. */
function spin(points: number[], around: number, angle: number) {
  const x = points[around * 2];
  const y = points[around * 2 + 1];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  for (let i = around * 2 + 2; i < points.length; i += 2) {
    const dx = points[i] - x;
    const dy = points[i + 1] - y;
    points[i] = x + c * dx - s * dy;
    points[i + 1] = y + s * dx + c * dy;
  }
}

/** How solid a drawing is: the next one appears over it, and only then does it go. */
function shows(index: number, moment: number) {
  const into = (n: number) => {
    const from = ARMS[n].when;
    const to = ARMS[n + 1].when;
    return Math.max(0, Math.min(1, ((moment - from) / (to - from) - .28) / .44));
  };
  const came = index === 0 ? 1 : Math.min(1, into(index - 1) * 2);
  const gone = index === ARMS.length - 1 ? 0 : Math.max(0, into(index) * 2 - 1);
  return Math.min(came, 1 - gone);
}

type Pose = { breath: number; lean: number; head: number; bag: number; hop: number; squash: number; brow: number; smile: number; lid: number };

export type Rig = { setMood(mood: MascotMood): void; poke(): void; lookAt(x: number, y: number): void; stop(): void };

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error(src));
  image.src = src;
});

function program(gl: WebGL2RenderingContext) {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  return gl.getProgramParameter(made, gl.LINK_STATUS) ? made : null;
}

/** Returns null when the tablet cannot draw it; the still picture then stays. */
export function startRig(host: HTMLElement, firstMood: MascotMood, onLive: (live: boolean) => void): Rig | null {
  const canvas = document.createElement("canvas");
  canvas.className = "k-mascot-canvas";
  canvas.style.cssText = `left:${-MARGIN / W * 100}%;top:${-MARGIN / H * 100}%;width:${(W + 2 * MARGIN) / W * 100}%;height:${(H + 2 * MARGIN) / H * 100}%`;
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const made = program(gl);
  if (!made) return null;
  host.append(canvas);

  let mood = firstMood;
  let stopped = false;
  let frame = 0;
  let moodAt = performance.now();
  let pokedAt = -1e9;
  let waveFrom = -1e9;
  let waveUntil = -1e9;
  let raised = 0;
  let swing = 0;
  let flick = 0;
  const arm = { shoulder: 0, elbow: 0 };
  let touchedAt = -1e9;
  let blinkAt = performance.now() + 1800;
  let glanceAt = 0;
  let last = 0;
  let bagSpeed = 0;
  let lastLean = 0;
  const touch = { x: 0, y: 0 };
  const glance = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  const pose: Pose = { breath: 0, lean: 0, head: 0, bag: 0, hop: 0, squash: 0, brow: 0, smile: 0, lid: 0 };

  const size = () => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  };
  const watcher = new ResizeObserver(size);

  const move = (now: number) => {
    const step = Math.max(.0001, Math.min(.05, (now - last) / 1000));
    last = now;
    const t = now / 1000;
    const since = (now - moodAt) / 1000;
    const wave = (seconds: number, shift = 0) => Math.sin((t / seconds + shift) * Math.PI * 2);

    // At rest: slow breathing, weight moving from foot to foot, a loose arm.
    const goal = { breath: wave(3.8), lean: 9 * wave(7.3), head: .016 * wave(6.1, .2) + .008 * wave(3.7), arm: .035 + .025 * wave(4.6, .1), bend: .04 + .04 * wave(4.6, .02), hop: 0, squash: 0, brow: 0, smile: 0 };
    if (mood === "listen") { goal.lean = 11 + 4 * wave(5.2); goal.head = .05 + .014 * wave(2.6); goal.brow = 5; goal.smile = 1; }
    if (mood === "think") { goal.lean = -6 + 4 * wave(6); goal.head = -.05 + .012 * wave(4.4); goal.brow = 4 + 3 * wave(3); }
    if (mood === "cheer") {
      goal.smile = 5; goal.brow = 7; goal.arm = .09 + .03 * wave(1.1);
      if (since < 2.8) {
        const beat = (since % .7) / .7;
        goal.hop = 62 * Math.max(0, Math.sin((beat - .15) / .85 * Math.PI));
        goal.squash = beat < .15 ? .045 * Math.sin(beat / .15 * Math.PI) : -.012;
        goal.arm = .1 + .12 * Math.sin(beat * Math.PI);
        goal.head = .035 * Math.sin(since / 1.4 * Math.PI * 2);
      }
    }
    const poked = (now - pokedAt) / 1000;
    if (poked < .75) {
      goal.squash += .07 * Math.exp(-poked * 5) * Math.cos(poked * 17);
      goal.hop += poked > .1 && poked < .55 ? 30 * Math.sin((poked - .1) / .45 * Math.PI) : 0;
    }
    const waving = now < waveUntil;
    if (waving) { goal.brow += 6; goal.smile += 4; goal.head += .035; goal.lean += 5; }

    if (now - touchedAt > 3500 && now > glanceAt) {
      const away = Math.random() < .5;
      glance.x = away ? Math.random() * 1.6 - .8 : 0;
      glance.y = away ? Math.random() * .8 - .3 : 0;
      glanceAt = now + 1300 + Math.random() * 2200;
    }
    const eyes = mood === "think" ? { x: .75, y: -1 } : now - touchedAt > 3500 ? glance : touch;
    look.x += (eyes.x - look.x) * (1 - Math.exp(-step * 13));
    look.y += (eyes.y - look.y) * (1 - Math.exp(-step * 13));
    goal.head += look.x * .022;

    const soft = 1 - Math.exp(-step * 6);
    const quick = 1 - Math.exp(-step * 28);
    for (const key of ["breath", "lean", "head", "brow", "smile"] as const) pose[key] += (goal[key] - pose[key]) * soft;
    arm.shoulder += (goal.arm - arm.shoulder) * soft;
    arm.elbow += (goal.bend - arm.elbow) * soft;
    raised = Math.max(0, Math.min(1, raised + (waving ? step / LIFT : -step / LOWER)));
    // Once up, the forearm rocks and the hand follows a moment later.
    const beat = Math.max(0, (now - waveFrom) / 1000 - LIFT * .9) / .72 * Math.PI * 2;
    const strength = Math.max(0, raised - .8) / .2 * Math.min(1, beat);
    swing = strength * (-.05 - .17 * Math.sin(beat));
    flick = strength * -.09 * Math.sin(beat - .9);
    const hopBefore = pose.hop;
    for (const key of ["hop", "squash"] as const) pose[key] += (goal[key] - pose[key]) * quick;

    // The bag hangs from the hand: it lags behind the body and settles.
    const push = (pose.lean - lastLean) / step * .02 + (pose.hop - hopBefore) / step * .0022;
    lastLean = pose.lean;
    bagSpeed += (-38 * (pose.bag - .012 * wave(3.3)) - 3.2 * bagSpeed + push) * step;
    pose.bag = Math.max(-.07, Math.min(.05, pose.bag + bagSpeed * step));

    const blink = (now - blinkAt) / 1000;
    if (blink > .26) blinkAt = now + (Math.random() < .18 ? 160 : 2200 + Math.random() * 3200);
    pose.lid = blink > 0 && blink < .26 ? Math.min(1, Math.sin(blink / .26 * Math.PI) * 1.25) : 0;
  };

  let places: Record<string, WebGLUniformLocation | null> = {};
  const draw = (now: number) => {
    if (stopped) return;
    frame = requestAnimationFrame(draw);
    move(now);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const key of Object.keys(pose) as (keyof Pose)[]) gl.uniform1f(places[key], pose[key]);
    gl.uniform2f(places.look, look.x, look.y);
    const lift = raised * raised * (3 - 2 * raised);
    const loose = 1 - Math.min(1, lift * 4);
    const goal = armPath(lift);
    spin(goal, 0, arm.shoulder * loose);
    spin(goal, 1, arm.elbow * loose + swing);
    spin(goal, 2, flick);
    gl.uniform1i(places.isArm, 1);
    gl.uniform1i(places.body, 3);
    gl.uniform2fv(places.goal, goal);
    ARMS.forEach(({ at, cut, joints }, index) => {
      const fade = Math.min(shows(index, lift), 1);
      if (fade <= 0) return;
      gl.uniform1f(places.fade, fade);
      gl.uniform4fv(places.place, at);
      gl.uniform4fv(places.cut, cut);
      gl.uniform2fv(places.joint, [...SHOULDER, ...joints]);
      gl.drawElements(gl.TRIANGLES, COLS * ROWS * 6, gl.UNSIGNED_SHORT, 0);
    });
    gl.uniform1i(places.isArm, 0);
    gl.uniform1i(places.body, 0);
    gl.drawElements(gl.TRIANGLES, COLS * ROWS * 6, gl.UNSIGNED_SHORT, 0);
    host.style.setProperty("--hop", (pose.hop / 62).toFixed(3));
  };

  const lost = () => { stopped = true; cancelAnimationFrame(frame); canvas.style.visibility = "hidden"; onLive(false); };
  canvas.addEventListener("webglcontextlost", lost);

  void Promise.all(["torso.webp", "iris.webp", "weights.png", "arms.webp"].map((name) => loadImage(`/mascot/${name}`))).then((images) => {
    if (stopped) return;
    gl.useProgram(made);
    images.forEach((image, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit !== 2);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, unit !== 2 ? gl.BROWSER_DEFAULT_WEBGL : gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit === 0 || unit > 2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (unit === 0 || unit > 2) gl.generateMipmap(gl.TEXTURE_2D);
    });
    gl.uniform1i(gl.getUniformLocation(made, "iris"), 1);
    gl.uniform1i(gl.getUniformLocation(made, "weights"), 2);
    const points = new Float32Array((COLS + 1) * (ROWS + 1) * 2);
    const corners = new Uint16Array(COLS * ROWS * 6);
    let at = 0;
    for (let row = 0; row <= ROWS; row++) for (let col = 0; col <= COLS; col++) { points[at++] = col / COLS; points[at++] = row / ROWS; }
    at = 0;
    for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
      const a = row * (COLS + 1) + col;
      const b = a + COLS + 1;
      corners.set([a, b, a + 1, a + 1, b, b + 1], at);
      at += 6;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    const place = gl.getAttribLocation(made, "at");
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    places = Object.fromEntries([...Object.keys(pose), "look", "body", "isArm", "place", "cut", "joint", "goal", "fade"].map((key) => [key, gl.getUniformLocation(made, key)]));
    size();
    watcher.observe(canvas);
    moodAt = last = performance.now();
    draw(last);
    onLive(true);
  }).catch(() => undefined);

  return {
    setMood(next) { if (next !== mood) { mood = next; moodAt = performance.now(); } },
    poke() {
      const now = performance.now();
      pokedAt = now;
      // Tapping again keeps the wave going instead of starting it over.
      if (now > waveUntil) waveFrom = now;
      waveUntil = now + 3000;
    },
    lookAt(x, y) { touch.x = x; touch.y = y; touchedAt = performance.now(); },
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
