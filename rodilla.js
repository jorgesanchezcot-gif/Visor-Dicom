// Prótesis de rodilla en radiografía AP en carga: puntos de referencia, ángulos y cortes.
// Todo se calcula en milímetros (o en píxeles si la imagen no tiene escala) con y hacia abajo.
const RODILLA = (() => {
  const GRADO = Math.PI / 180, DISTANCIA = 130; // mm del epicóndilo medial al punto de la cortical por el que pasa el eje mecánico femoral
  const ANCHO_EPI = 80; // mm entre epicóndilos cuando no hay referencia para calibrar: valor supuesto, no medido
  // [clave, título, ayuda, grupo]. El orden es el de las preguntas.
  const PASOS = [
    ['c', 'Centro de la interlínea', 'Entre las espinas tibiales y la escotadura.', 'inter'],
    ['em', 'Epicóndilo medial', 'La punta más saliente del epicóndilo medial.', 'fem'],
    ['c13', 'Cortical medial a 13 cm', 'Toca donde el arco discontinuo cruza la cortical medial del fémur. El punto se queda siempre a 13 cm del epicóndilo.', 'fem'],
    ['fm', 'Cóndilo femoral medial', 'Su punto más distal. Si falta hueso, marca la superficie original.', 'inter'],
    ['fl', 'Cóndilo femoral lateral', 'Su punto más distal.', 'inter'],
    ['tm', 'Platillo tibial medial', 'El centro del platillo, sobre el hueso subcondral. Si está hundido, marca la superficie original.', 'inter'],
    ['tl', 'Platillo tibial lateral', 'El centro del platillo, sobre el hueso subcondral.', 'inter'],
    ['t1', 'Tibia, centro alto', 'Toca dentro de la diáfisis, unos 10 cm por debajo de la interlínea. No hace falta acertar: el visor busca las dos corticales y se coloca en el centro.', 'tib'],
    ['t2', 'Tibia, centro bajo', 'Toca dentro de la diáfisis, lo más abajo que se vea. No hace falta que salga el tobillo.', 'tib'],
    ['f1', 'Fémur, centro alto', 'Toca dentro de la diáfisis, lo más arriba que se vea. Estos dos puntos dan el eje del canal, el que sigue la guía intramedular.', 'dia'],
    ['f2', 'Fémur, centro bajo', 'Toca dentro de la diáfisis donde todavía es recta, antes de ensancharse.', 'dia']
  ];
  const EPI_LAT = ['el', 'Epicóndilo lateral', `Sirve para estimar la escala: se suponen ${ANCHO_EPI} mm entre epicóndilos.`, 'fem'];
  const ALIN = { ma: ['Mecánica', 'MA'], aa: ['Anatómica', 'AA'], ama: ['Mecánica ajustada', 'aMA'], rka: ['Cinemática restringida', 'rKA'], ka: ['Cinemática', 'KA'] };
  const nueva = () => ({ p: {}, sin: {}, w: {}, tocado: {}, al: 'ma', df: 0, dt: 0, gf: 9, gt: 10 });

  const res = (a, b) => [a[0] - b[0], a[1] - b[1]], pun = (a, b) => a[0] * b[0] + a[1] * b[1];
  const uni = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; }, lim = (x, a, b) => Math.max(a, Math.min(b, x));
  const ang = (a, b) => Math.acos(lim(pun(uni(a), uni(b)), -1, 1)) / GRADO;

  const pasos = (k, aprox) => aprox ? [PASOS[1], EPI_LAT, ...PASOS.filter(x => x[0] !== 'em')] : PASOS;
  const siguiente = (k, aprox) => pasos(k, aprox).find(([c, , , g]) => !k.p[c] && !k.sin[c] && !k.sin[g]) || null;

  // Lleva el punto a 13 cm exactos del epicóndilo, en la dirección en la que se ha tocado.
  function a13(em, q, sx, sy) { const u = uni([(q[0] - em[0]) * sx, (q[1] - em[1]) * sy]); return [em[0] + u[0] * DISTANCIA / sx, em[1] + u[1] * DISTANCIA / sy]; }

  const CPAK = (a, j) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][(j < 177 ? 0 : j > 183 ? 6 : 3) + (a < -2 ? 0 : a > 2 ? 2 : 1)];

  // Devuelve lo que permiten calcular los puntos ya marcados. HKA < 180 es varo.
  function calcular(k, sx, sy) {
    sx ||= 1; sy ||= sx; const P = {}, r = { P }; for (const [c, q] of Object.entries(k.p)) P[c] = [q[0] * sx, q[1] * sy];
    if (P.c && P.c13) r.F = uni(res(P.c13, P.c)); // eje mecánico femoral, hacia la cadera
    if (P.f1 && P.f2) { r.a1 = P.f1; r.a2 = P.f2; r.A = uni(res(r.a1, r.a2)); }
    if (P.t1 && P.t2) { r.t1 = P.t1; r.t2 = P.t2; r.T = uni(res(r.t2, r.t1)); } // eje tibial, hacia el tobillo
    if (P.fm && P.fl) { if (r.F) r.ldfa = ang(r.F, res(P.fl, P.fm)); if (r.A) r.aldfa = ang(r.A, res(P.fl, P.fm)); }
    if (P.tm && P.tl && r.T) r.mpta = ang(r.T, res(P.tm, P.tl));
    if (r.ldfa != null && r.aldfa != null) r.ama = r.ldfa - r.aldfa;
    if (P.fm && P.fl && P.tm && P.tl) { // positivo: abre por lateral
      const a = uni(res(P.fl, P.fm)), b = uni(res(P.tl, P.tm)), s = Math.sign(P.fl[0] - P.fm[0]) || 1; r.jlca = Math.asin(lim(a[0] * b[1] - a[1] * b[0], -1, 1)) / GRADO * s;
    }
    if (r.ldfa != null && r.mpta != null) {
      r.ahka = r.mpta - r.ldfa; r.jlo = r.mpta + r.ldfa; r.cpak = CPAK(r.ahka, r.jlo); if (r.jlca != null) r.hka = 180 + r.ahka - r.jlca;
    }
    return r;
  }

  // f: LDFA mecánico; m: MPTA. Devuelve los ángulos de los cortes con sus ejes mecánicos: e en el fémur (lateral) y t en la tibia (medial).
  function planear(al, f, m) {
    let e = 90, t = 90;
    if (al === 'aa') e = t = 87;
    if (al === 'ama') e = 270 - lim(180 + m - f, 177, 183);
    if (al === 'ka') { e = f; t = m; }
    if (al === 'rka') { // primero corrige la tibia, hasta su límite, y lo que falte el fémur
      t = lim(m, 85, 95); e = lim(f, 85, 95); const h = 180 + t - e;
      if (h < 177) { const d = 177 - h, u = Math.min(d, 95 - t); t += u; e -= d - u; }
      if (h > 183) { const d = h - 183, u = Math.min(d, t - 85); t -= u; e += d - u; }
    }
    return { e, t };
  }

  // Corte a `g` grados del eje, medidos en el lado de `a`, que quita `mm` donde más se quita. eje: del corte hacia la diáfisis.
  function cortar(eje, a, b, g, mm) {
    const d = res(a, b), k = pun(d, eje), h = uni([d[0] - eje[0] * k, d[1] - eje[1] * k]), c = Math.cos(g * GRADO), s = Math.sin(g * GRADO);
    const dir = [eje[0] * c + h[0] * s, eje[1] * c + h[1] * s], n = [eje[0] * s - h[0] * c, eje[1] * s - h[1] * c], cota = Math.min(pun(a, n), pun(b, n)) + mm;
    const pie = q => { const x = cota - pun(q, n); return [q[0] + n[0] * x, q[1] + n[1] * x]; };
    return { dir, n, cota, a: pie(a), b: pie(b), qa: cota - pun(a, n), qb: cota - pun(b, n) }; // qa y qb: hueso que se quita en cada lado
  }

  function cortes(k, r) {
    if (r.ldfa == null || r.mpta == null) return null;
    const p = planear(k.al, r.ldfa, r.mpta); p.e += k.df; p.t += k.dt; p.hka = 180 + p.t - p.e; p.jlo = p.t + p.e;
    if (r.ama != null) p.guia = r.ama + 90 - p.e;
    p.f = cortar(r.F, r.P.fl, r.P.fm, p.e, k.gf); p.ti = cortar(r.T, r.P.tm, r.P.tl, p.t, k.gt);
    return p;
  }

  // Busca las dos corticales a los lados de `q` (en píxeles) en una línea perpendicular a `eje` (en mm).
  // valor(x, y) da el brillo del hueso. Devuelve { c, a, b } en píxeles, o null si no se distinguen.
  function corticales(valor, q, eje, sx, sy) {
    const PASO = .5, L = 26, N = L / PASO, u = uni([-eje[1], eje[0]]), v = uni(eje), per = [], n = 2 * N + 1;
    const punto = (d, e = 0) => [q[0] + (u[0] * d + v[0] * e) / sx, q[1] + (u[1] * d + v[1] * e) / sy];
    for (let i = 0; i < n; i++) { let s = 0, k = 0; for (let e = -4; e <= 4; e++) { const x = valor(...punto((i - N) * PASO, e)); if (x != null) { s += x; k++; } } per.push(k ? s / k : null); }
    const cae = (i, s) => { let a = 0, b = 0; for (let k = 1; k <= 3; k++) { const x = per[i - s * k], y = per[i + s * k]; if (x == null || y == null) return 0; a += x; b += y; } return (a - b) / 3; }; // cuánto baja el brillo al salir del hueso
    const lado = s => { const g = [], o = []; for (let d = 0; d <= N - 3; d++) g.push(cae(N + s * d, s)); for (let d = 1; d < g.length - 1; d++) if (g[d] > 0 && g[d] >= g[d - 1] && g[d] > g[d + 1]) o.push([d * PASO, g[d]]); return o; };
    const A = lado(-1), B = lado(1), ok = per.filter(x => x != null); if (!A.length || !B.length) return null;
    const rango = Math.max(...ok) - Math.min(...ok); let m = null;
    for (const [da, ga] of A) for (const [db, gb] of B) { const w = da + db, p = Math.min(ga, gb) * 2 + ga + gb; if (w >= 18 && w <= 40 && Math.min(ga, gb) > rango * .15 && (!m || p > m.p)) m = { p, da, db }; }
    return m && rango > 0 ? { c: punto((m.db - m.da) / 2), a: punto(-m.da), b: punto(m.db) } : null;
  }

  // Cómo queda la rodilla: qué corrige cada hueso y qué espacio deja. Positivo en `tibia` y `femur`: varo corregido.
  function resultado(k, r, p) {
    const ancho = Math.hypot(...res(r.P.fm, r.P.fl)), tibia = p.t - r.mpta, femur = r.ldfa - p.e, rot = Math.max(0, tibia);
    return { ancho, tibia, femur, rot, giro: ancho * Math.tan(rot * GRADO), medial: p.f.qb + p.ti.qa, lateral: p.f.qa + p.ti.qb };
  }

  // Avisos sobre puntos que no cuadran entre sí o con el lado elegido. En una AP la rodilla derecha está a la izquierda de la imagen.
  function avisos(k, lado, r) {
    const P = r.P, o = [], s = lado === 'D' ? 1 : -1;
    if ([['fm', 'fl'], ['tm', 'tl'], ['em', 'el'], ['em', 'c']].some(([a, b]) => P[a] && P[b] && (P[a][0] - P[b][0]) * s < 0)) o.push(`Medial y lateral no cuadran con una rodilla ${lado === 'D' ? 'derecha' : 'izquierda'}: revisa los puntos o el lado.`);
    if (k.rev) o.push('Ha cambiado la escala o el epicóndilo: comprueba que el punto a 13 cm sigue sobre la cortical.');
    if (r.T && Math.hypot(...res(r.t1, r.t2)) < 50 || r.A && Math.hypot(...res(r.a1, r.a2)) < 40) o.push('Los puntos alto y bajo de una diáfisis están muy juntos: sepáralos para que el eje sea fiable.');
    return o;
  }
  return { DISTANCIA, ANCHO_EPI, ALIN, nueva, pasos, siguiente, a13, calcular, planear, cortar, cortes, corticales, resultado, avisos, CPAK };
})();
