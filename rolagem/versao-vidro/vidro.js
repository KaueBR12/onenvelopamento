// ON Envelopamento — abertura: a página vira cacos grossos de vidro fumê com película.
// O texto real vive no HTML (#camada); aqui ele é "impresso" nos cacos e a camada
// transparente é mapeada sobre o vidro inclinado, então continua selecionável e clicável.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const raiz = document.documentElement;
const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

function temWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch (e) { return false; }
}

if (!reduzido && temWebGL()) {
  iniciar().catch((erro) => {
    console.warn("Vidro desligado:", erro);
    raiz.classList.remove("vidro-on");
  });
}

/* ---------------- utilidades ---------------- */
const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
const suave = (a, b, x) => { const t = limitar((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeInCubic = (t) => t * t * t;
function easeOutBack(t) { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
function aleatorio(semente) { let s = semente; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

// recuo de um polígono convexo (anti-horário) por d — interseção das arestas deslocadas
function recuar(pts, d) {
  const n = pts.length, linhas = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    let dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    const nx = -dy, ny = dx; // normal interna (polígono anti-horário)
    linhas.push({ px: a.x + nx * d, py: a.y + ny * d, dx, dy });
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const L1 = linhas[(i - 1 + n) % n], L2 = linhas[i];
    const den = L1.dx * L2.dy - L1.dy * L2.dx;
    if (Math.abs(den) < 1e-6) { out.push({ x: L2.px, y: L2.py }); continue; }
    const t = ((L2.px - L1.px) * L2.dy - (L2.py - L1.py) * L2.dx) / den;
    out.push({ x: L1.px + L1.dx * t, y: L1.py + L1.dy * t });
  }
  return out;
}
function area(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y; } return s / 2; }
function centroide(pts) { let x = 0, y = 0; pts.forEach((p) => { x += p.x; y += p.y; }); return { x: x / pts.length, y: y / pts.length }; }

function formaArredondada(pts, raio, cx, cy) {
  const s = new THREE.Shape(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const la = Math.hypot(a.x - p.x, a.y - p.y), lb = Math.hypot(b.x - p.x, b.y - p.y);
    const r = Math.min(raio, la * 0.45, lb * 0.45);
    const p1 = { x: p.x + (a.x - p.x) / la * r, y: p.y + (a.y - p.y) / la * r };
    const p2 = { x: p.x + (b.x - p.x) / lb * r, y: p.y + (b.y - p.y) / lb * r };
    if (i === 0) s.moveTo(p1.x - cx, p1.y - cy); else s.lineTo(p1.x - cx, p1.y - cy);
    s.quadraticCurveTo(p.x - cx, p.y - cy, p2.x - cx, p2.y - cy);
  }
  s.closePath();
  return s;
}

// homografia: retângulo (w×h) → quadrilátero na tela [TL, TR, BR, BL]
function homografia(w, h, q) {
  const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  let g = (dx3 * dy2 - dx2 * dy3) / den, k = (dx1 * dy3 - dx3 * dy1) / den;
  let a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, c = x0;
  let d = y1 - y0 + g * y1, e = y3 - y0 + k * y3, f = y0;
  a /= w; d /= w; g /= w; b /= h; e /= h; k /= h;
  return `matrix3d(${a},${d},0,${g},${b},${e},0,${k},0,0,1,0,${c},${f},0,1)`;
}

/* ---------------- o padrão de cortes ---------------- */
// coordenadas normalizadas do painel (x à direita, y para baixo)
const BASE = {
  TL: [0, 0], TR: [1, 0], BR: [1, 1], BL: [0, 1],
  tAB: [0.22, 0], tBC: [0.515, 0], tCE: [0.84, 0],
  bAD: [0.34, 1], bDE: [0.865, 1],
  J0: [0.385, 0.72], J1: [0.48, 0.62], J2: [0.716, 0.49]
};
const CELULAS = [
  ["TL", "tAB", "J0", "bAD", "BL"],          // A — a célula principal
  ["tAB", "tBC", "J1", "J0"],                // B
  ["tBC", "tCE", "J2", "J1"],                // C
  ["J0", "J1", "J2", "bDE", "bAD"],          // D
  ["tCE", "TR", "BR", "bDE", "J2"]           // E
];
const BORDA_X = ["tAB", "tBC", "tCE", "bAD", "bDE"];
const JUNCOES = ["J0", "J1", "J2"];
const DERIVA = {};
{
  const r = aleatorio(7);
  [...BORDA_X, ...JUNCOES].forEach((k) => {
    DERIVA[k] = { px: 10 + r() * 10, py: 10 + r() * 10, fx: r() * 6.28, fy: r() * 6.28 };
  });
}

/* ---------------- cena ---------------- */
async function iniciar() {
  const palco = document.querySelector(".abertura-palco");
  const secao = document.getElementById("abertura");
  const tela = document.getElementById("vidro");
  const camada = document.getElementById("camada");

  await Promise.all([
    document.fonts.load('800 100px "Archivo"'),
    document.fonts.load('700 20px "Archivo"'),
    document.fonts.load('500 16px "Manrope"'),
    document.fonts.load('600 16px "Manrope"')
  ]).catch(() => {});
  await document.fonts.ready;

  raiz.classList.add("vidro-on");

  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const cena = new THREE.Scene();
  cena.background = new THREE.Color("#070708");
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.42;

  const chave = new THREE.DirectionalLight(0xdfe8ff, 1.5);
  chave.position.set(-0.8, 1.1, 0.9);
  cena.add(chave);
  const contra = new THREE.DirectionalLight(0xffd34d, 0.35); // calor da marca vindo de baixo
  contra.position.set(1, -0.8, 0.5);
  cena.add(contra);

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 20000);
  const bloco = new THREE.Group();
  cena.add(bloco);

  // material base do vidro com película
  const uniformesBrilho = { uPonteiro: { value: new THREE.Vector3(9e4, 9e4, 0) }, uBrilho: { value: 0 }, uRaio: { value: 300 } };
  function novoMaterial() {
    const m = new THREE.MeshPhysicalMaterial({
      color: 0x17171b, roughness: 0.36, metalness: 0.0,
      clearcoat: 0.7, clearcoatRoughness: 0.12, specularIntensity: 0.7,
      iridescence: 0.55, iridescenceIOR: 1.3, iridescenceThicknessRange: [250, 650],
      envMapIntensity: 1, transparent: true
    });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniformesBrilho);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vMundo;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vMundo;\nuniform vec3 uPonteiro;\nuniform float uBrilho;\nuniform float uRaio;")
        .replace("#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\nfloat dd = distance(vMundo.xy, uPonteiro.xy) / uRaio;\ntotalEmissiveRadiance += vec3(0.95, 0.74, 0.10) * 0.15 * uBrilho * exp(-1.6 * dd * dd);");
    };
    return m;
  }

  const textura = new THREE.CanvasTexture(document.createElement("canvas"));
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  const matTexto = new THREE.MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false, toneMapped: false });

  // pedaços: 0 = faixa (nav), 1..5 = células A..E
  const pecas = [];
  const sorteio = aleatorio(42);
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const vidro = new THREE.Mesh(new THREE.BufferGeometry(), novoMaterial());
    const mt = matTexto.clone(); mt.map = textura;
    const texto = new THREE.Mesh(new THREE.BufferGeometry(), mt);
    texto.renderOrder = 2;
    g.add(vidro, texto);
    bloco.add(g);
    const eixo = new THREE.Vector3(sorteio() - 0.5, sorteio() - 0.5, sorteio() - 0.5).normalize();
    pecas.push({
      g, vidro, texto,
      c: { x: 0, y: 0 }, raioPeca: 100,
      z: 0, vz: 0, rx: 0, vrx: 0, ry: 0, vry: 0,
      alvoZ: 0, alvoRx: 0, alvoRy: 0, hover: 0,
      voo: { ang: (sorteio() - 0.5) * 0.9, vel: 0.6 + sorteio() * 0.5, frente: 420 + sorteio() * 380, giro: 2 + sorteio() * 1.6, eixo, atraso: i === 0 ? 0 : 0.06 + i * 0.03 }
    });
  }

  /* ---------------- layout ---------------- */
  let W = 0, H = 0, bw = 0, bh = 0, S = 1, navH = 0, gap = 14, prof = 13, bisel = 2.6, retrato = false, zTopo = 0;

  function medir() {
    W = palco.clientWidth; H = palco.clientHeight;
    const celular = W < 700;
    retrato = H > W * 1.05;
    const mx = celular ? 16 : W * 0.055, my = celular ? 16 : H * 0.085;
    bw = W - 2 * mx; bh = H - 2 * my;
    S = celular ? bw / 760 : bw / 1730;
    navH = celular ? 56 : bh * 0.108;
    gap = 14 * S; prof = 13 * S; bisel = 2.6 * S; zTopo = prof + bisel;

    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.set(0, 0, (H / 2) / Math.tan(THREE.MathUtils.degToRad(15)));
    camera.updateProjectionMatrix();
    uniformesBrilho.uRaio.value = 300 * Math.max(S, 0.5);

    camada.style.setProperty("--bw", bw + "px");
    camada.style.setProperty("--bh", bh + "px");
    camada.style.setProperty("--navH", navH + "px");
    camada.style.setProperty("--gap", gap + "px");
    imprimir();
  }

  // imprime o texto real da camada numa textura, palavra por palavra, na posição exata
  function imprimir() {
    camada.style.transform = "none";
    const ref = camada.getBoundingClientRect();
    const dpr = Math.max(1.5, Math.min(devicePixelRatio, 2));
    const cv = textura.image;
    cv.width = Math.round(bw * dpr); cv.height = Math.round(bh * dpr);
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, bw, bh);
    ctx.textBaseline = "alphabetic";
    const largura = { "100%": "normal", "112.5%": "semi-expanded", "125%": "expanded", "87.5%": "semi-condensed" };

    camada.querySelectorAll("[data-imprimir]").forEach((el) => {
      const passeio = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let no;
      while ((no = passeio.nextNode())) {
        const pai = no.parentElement;
        const cs = getComputedStyle(pai);
        ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        ctx.fontStretch = largura[cs.fontStretch] || "normal";
        ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
        ctx.fillStyle = cs.getPropertyValue("--impresso").trim() || "#ECEAE4";
        const asc = ctx.measureText("Hg").fontBoundingBoxAscent;
        const maiusc = cs.textTransform === "uppercase";
        const txt = no.textContent;
        const re = /\S+/g; let m;
        while ((m = re.exec(txt))) {
          const r = document.createRange();
          r.setStart(no, m.index); r.setEnd(no, m.index + m[0].length);
          const rects = r.getClientRects();
          if (!rects.length) continue;
          const q = rects[0];
          const palavra = maiusc ? m[0].toLocaleUpperCase("pt-BR") : m[0];
          ctx.fillText(palavra, q.left - ref.left, q.top - ref.top + asc);
        }
      }
    });
    textura.needsUpdate = true;
  }

  /* ---------------- geometria viva ---------------- */
  const ponteiro = { nx: 0, ny: 0, mx: 0, my: 0, ativo: false, presenca: 0 };
  let pu = 9, pv = 9; // ponteiro em coordenadas do painel

  function pontoNoMundo(u, v) {
    if (retrato) { const t = u; u = v; v = t; }
    const topoPainel = bh / 2 - navH;
    const ph = topoPainel + bh / 2;
    return { x: -bw / 2 + u * bw, y: topoPainel - v * ph };
  }
  function mundoParaPainel(x, y) {
    const topoPainel = bh / 2 - navH;
    const ph = topoPainel + bh / 2;
    let u = (x + bw / 2) / bw, v = (topoPainel - y) / ph;
    if (retrato) { const t = u; u = v; v = t; }
    return [u, v];
  }

  function pontosAtuais(t) {
    const P = {};
    for (const k in BASE) P[k] = [BASE[k][0], BASE[k][1]];
    BORDA_X.forEach((k) => { const d = DERIVA[k]; P[k][0] += 0.03 * Math.sin((t / d.px) * 6.283 + d.fx); });
    JUNCOES.forEach((k) => {
      const d = DERIVA[k];
      P[k][0] += 0.03 * Math.sin((t / d.px) * 6.283 + d.fx);
      P[k][1] += 0.05 * Math.sin((t / d.py) * 6.283 + d.fy);
    });
    // o cursor empurra os cortes: a célula sob ele cresce
    const forca = ponteiro.presenca;
    if (forca > 0.01) {
      [...BORDA_X, ...JUNCOES].forEach((k) => {
        const dx = P[k][0] - pu, dy = P[k][1] - pv, d = Math.hypot(dx, dy);
        if (d < 0.6 && d > 1e-4) {
          const e = 0.05 * Math.pow(1 - d / 0.6, 2) * forca;
          P[k][0] += (dx / d) * e;
          if (JUNCOES.includes(k)) P[k][1] += (dy / d) * e;
        }
      });
    }
    return P;
  }

  function reconstruir(t) {
    const P = pontosAtuais(t);
    const poligonos = [];
    // faixa de navegação
    const topo = bh / 2, baseNav = bh / 2 - navH;
    poligonos.push([{ x: -bw / 2, y: baseNav }, { x: bw / 2, y: baseNav }, { x: bw / 2, y: topo }, { x: -bw / 2, y: topo }]);
    CELULAS.forEach((cel) => {
      let pts = cel.map((k) => pontoNoMundo(P[k][0], P[k][1]));
      if (area(pts) < 0) pts.reverse();
      poligonos.push(pts);
    });

    poligonos.forEach((pts, i) => {
      if (i === 0) pts = pts.map((p) => ({ x: p.x, y: p.y }));
      const dentro = recuar(pts, gap / 2 + bisel);
      const c = centroide(dentro);
      const peca = pecas[i];
      peca.c = c;
      peca.raioPeca = Math.max(...dentro.map((p) => Math.hypot(p.x - c.x, p.y - c.y)));
      const forma = formaArredondada(dentro, 20 * S, c.x, c.y);

      peca.vidro.geometry.dispose();
      peca.vidro.geometry = new THREE.ExtrudeGeometry(forma, {
        depth: prof, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 3, curveSegments: 5
      });
      const gt = new THREE.ShapeGeometry(forma, 5);
      const pos = gt.attributes.position, uv = gt.attributes.uv;
      for (let j = 0; j < pos.count; j++) {
        uv.setXY(j, (pos.getX(j) + c.x + bw / 2) / bw, (pos.getY(j) + c.y + bh / 2) / bh);
      }
      peca.texto.geometry.dispose();
      peca.texto.geometry = gt;
      peca.texto.position.z = zTopo + 0.4;
    });
  }

  /* ---------------- entrada do ponteiro ---------------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const fino = matchMedia("(pointer: fine)").matches;
  if (fino) {
    addEventListener("pointermove", (e) => {
      if (e.movementX === 0 && e.movementY === 0) return; // ignora movimentos sintéticos (rolagem)
      ponteiro.mx = e.clientX; ponteiro.my = e.clientY;
      ponteiro.nx = (e.clientX / innerWidth) * 2 - 1;
      ponteiro.ny = -((e.clientY / innerHeight) * 2 - 1);
      ponteiro.ativo = true;
    }, { passive: true });
    document.addEventListener("pointerleave", () => { ponteiro.ativo = false; });
    addEventListener("blur", () => { ponteiro.ativo = false; });
  }

  /* ---------------- rolagem ---------------- */
  function progressoRolagem() {
    const r = secao.getBoundingClientRect();
    const percurso = secao.offsetHeight - innerHeight;
    return percurso > 0 ? limitar(-r.top / percurso, 0, 1) : 0;
  }

  /* ---------------- laço ---------------- */
  medir();
  reconstruir(0);
  let ultimo = performance.now(), inicio = ultimo, ultimaReconstrucao = 0;
  let tiltX = 0, tiltY = 0;
  const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const ptMundo = new THREE.Vector3();
  const cantos = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let visivel = true;

  new IntersectionObserver((es) => { visivel = es[0].isIntersecting; }).observe(secao);
  let redim = 0;
  addEventListener("resize", () => { clearTimeout(redim); redim = setTimeout(() => { medir(); reconstruir((performance.now() - inicio) / 1000); }, 120); });

  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (!visivel) { ultimo = agora; return; }
    const dt = Math.min(Math.max((agora - ultimo) / 1000, 0), 1 / 20);
    ultimo = agora;
    const t = (agora - inicio) / 1000;

    // rolagem: a página se estilhaça e sai da frente
    const pr = progressoRolagem();
    const pRol = suave(0.04, 0.72, pr);
    camada.style.opacity = String(Math.min(suave(0.55, 1.05, t), 1 - suave(0.0, 0.2, pr)));
    camada.style.pointerEvents = pr > 0.15 ? "none" : "";

    // inclinação global, como se o ponteiro pressionasse o bloco
    const presente = ponteiro.ativo && pr < 0.3;
    ponteiro.presenca += ((presente ? 1 : 0) - ponteiro.presenca) * (1 - Math.exp(-dt / 0.25));
    const ociosoX = fino ? 0 : Math.sin(t * 0.5) * 0.35, ociosoY = fino ? 0 : Math.cos(t * 0.37) * 0.3;
    const nx = presente ? ponteiro.nx : ociosoX, ny = presente ? ponteiro.ny : ociosoY;
    const alvoY = THREE.MathUtils.degToRad(nx * 7 - 1.2);
    const alvoX = THREE.MathUtils.degToRad(-ny * 5.5 + 0.8);
    const k = 1 - Math.exp(-dt / 0.3);
    tiltY += (alvoY - tiltY) * k; tiltX += (alvoX - tiltX) * k;
    bloco.rotation.set(tiltX, tiltY, 0);
    bloco.updateMatrixWorld(true);

    // ponteiro no plano do bloco
    let sobre = -1;
    if (presente) {
      ndc.set(ponteiro.nx, ponteiro.ny);
      raycaster.setFromCamera(ndc, camera);
      const inv = bloco.matrixWorld.clone().invert();
      const raioLocal = raycaster.ray.clone().applyMatrix4(inv);
      plano.constant = -zTopo;
      if (raioLocal.intersectPlane(plano, ptMundo)) {
        [pu, pv] = mundoParaPainel(ptMundo.x, ptMundo.y);
        uniformesBrilho.uPonteiro.value.copy(ptMundo).applyMatrix4(bloco.matrixWorld);
      }
      if (pRol < 0.02) {
        const hits = raycaster.intersectObjects(pecas.map((p) => p.vidro), false);
        if (hits.length) sobre = pecas.findIndex((p) => p.vidro === hits[0].object);
      }
    }
    uniformesBrilho.uBrilho.value = ponteiro.presenca * (1 - pRol);

    if (t - ultimaReconstrucao > 1 / 45) { reconstruir(t); ultimaReconstrucao = t; }

    // molas + voo de cada peça
    const tEntrada = t - 0.15;
    pecas.forEach((p, i) => {
      if (i === sobre) {
        p.alvoZ = (i === 0 ? 32 : 50) * S;
        const lx = (ptMundo.x - p.c.x) / p.raioPeca, ly = (ptMundo.y - p.c.y) / p.raioPeca;
        p.alvoRy = limitar(lx * 0.24, -0.24, 0.24);
        p.alvoRx = limitar(-ly * 0.24, -0.24, 0.24);
      } else { p.alvoZ = 0; p.alvoRx = 0; p.alvoRy = 0; }
      const kk = 170, cc = 19;
      p.vz += ((p.alvoZ - p.z) * kk - p.vz * cc) * dt; p.z += p.vz * dt;
      p.vrx += ((p.alvoRx - p.rx) * kk - p.vrx * cc) * dt; p.rx += p.vrx * dt;
      p.vry += ((p.alvoRy - p.ry) * kk - p.vry * cc) * dt; p.ry += p.vry * dt;
      p.hover += ((i === sobre ? 1 : 0) - p.hover) * (1 - Math.exp(-dt / 0.15));
      p.vidro.material.iridescence = 0.55 + 0.45 * p.hover;
      p.vidro.material.envMapIntensity = 1 + 0.9 * p.hover;

      // entrada (voo ao contrário com leve passagem do ponto) e saída pela rolagem
      const e = limitar((tEntrada - p.voo.atraso) / 0.72, 0, 1);
      const pEntrada = 1 - easeOutBack(e);
      const v = Math.max(pRol > 0 ? easeInCubic(limitar(pRol * 1.15 - p.voo.atraso * 0.6, 0, 1)) : 0, pEntrada);
      const T = v * 0.9;
      const dir = Math.atan2(p.c.y, p.c.x || 0.001) + p.voo.ang;
      const vOut = 620 * Math.max(S, 0.45) * p.voo.vel;
      const gravidade = -1500 * Math.max(S, 0.45);
      const ox = Math.cos(dir) * vOut * T;
      const oy = (Math.sin(dir) * vOut - 220 * Math.max(S, 0.45)) * T + 0.5 * gravidade * T * T;
      const oz = p.voo.frente * Math.max(S, 0.45) * T;

      p.g.position.set(p.c.x + ox, p.c.y + oy, p.z + oz);
      p.g.quaternion.setFromAxisAngle(p.voo.eixo, p.voo.giro * v);
      const tip = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx, p.ry, 0));
      p.g.quaternion.multiply(tip);
      const op = 1 - suave(0.45, 1, Math.max(v, 0));
      p.vidro.material.opacity = op;
      p.texto.material.opacity = op;
      p.g.visible = op > 0.01;
    });

    // a camada de texto real acompanha o plano do bloco
    const zf = zTopo;
    cantos[0].set(-bw / 2, bh / 2, zf); cantos[1].set(bw / 2, bh / 2, zf);
    cantos[2].set(bw / 2, -bh / 2, zf); cantos[3].set(-bw / 2, -bh / 2, zf);
    const q = cantos.map((c) => {
      const v = c.clone().applyMatrix4(bloco.matrixWorld).project(camera);
      return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H];
    });
    camada.style.transform = homografia(bw, bh, q);

    renderer.render(cena, camera);
  }
  requestAnimationFrame(quadro);
}
