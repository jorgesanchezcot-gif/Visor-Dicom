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
    ['tm', 'Platillo tibial medial', 'El centro del platillo, sobre el hueso subcondral que se ve, aunque esté hundido: los milímetros del corte se cuentan desde aquí.', 'inter'],
    ['tl', 'Platillo tibial lateral', 'El centro del platillo, sobre el hueso subcondral.', 'inter'],
    ['t1', 'Tibia, centro alto', 'Toca dentro de la diáfisis, unos 10 cm por debajo de la interlínea. No hace falta acertar: el visor busca las dos corticales y se coloca en el centro.', 'tib'],
    ['t2', 'Tibia, centro bajo', 'Toca dentro de la diáfisis, lo más abajo que se vea. No hace falta que salga el tobillo.', 'tib'],
    ['f1', 'Fémur, centro alto', 'Toca dentro de la diáfisis, lo más arriba que se vea. Estos dos puntos dan el eje del canal, el que sigue la guía intramedular.', 'dia'],
    ['f2', 'Fémur, centro bajo', 'Toca dentro de la diáfisis donde todavía es recta, antes de ensancharse.', 'dia']
  ];
  // Placa larga, con cadera y tobillo: los ejes mecánicos se miden de verdad y no hacen falta ni el punto a 13 cm ni la diáfisis tibial.
  const borde = (n, t) => ['h' + n, `Cabeza femoral, borde ${n} de 3`, t, 'cad'];
  const LARGA = [PASOS[0], borde(1, 'Toca tres puntos separados del contorno de la cabeza. El visor traza el círculo y calcula el centro.'), borde(2, 'Otro punto del contorno, lejos del primero.'), borde(3, 'El último punto del contorno.'), ...PASOS.filter(x => x[3] === 'inter' && x[0] !== 'c'),
    ['k', 'Centro del tobillo', 'El centro de la cúpula del astrágalo.', 'tib'],
    ['f1', 'Fémur, centro alto', 'Toca dentro de la diáfisis, hacia la mitad del fémur. Estos dos puntos dan el eje del canal, el que sigue la guía intramedular.', 'dia'], PASOS.at(-1)];
  const EPI_LAT = ['el', 'Epicóndilo lateral', `Sirve para estimar la escala: se suponen ${ANCHO_EPI} mm entre epicóndilos.`, 'fem'];
  const ALIN = { ma: ['Mecánica', 'MA'], aa: ['Anatómica', 'AA'], ama: ['Mecánica ajustada', 'aMA'], rka: ['Cinemática restringida', 'rKA'], ka: ['Cinemática', 'KA'] };
  const nueva = () => ({ p: {}, sin: {}, w: {}, tocado: {}, larga: false, fijo: false, vf: 5, al: 'ma', df: 0, dt: 0, gf: 9, gt: 2 });

  const res = (a, b) => [a[0] - b[0], a[1] - b[1]], pun = (a, b) => a[0] * b[0] + a[1] * b[1];
  const uni = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; }, lim = (x, a, b) => Math.max(a, Math.min(b, x));
  const ang = (a, b) => Math.acos(lim(pun(uni(a), uni(b)), -1, 1)) / GRADO;

  // k.larga: se ven cadera y tobillo. k.fijo: el eje mecánico femoral se supone a k.vf grados del eje del canal.
  function pasos(k, aprox) {
    const l = k.larga ? LARGA : k.fijo ? PASOS.filter(x => x[3] !== 'fem') : PASOS;
    return aprox ? [PASOS[1], EPI_LAT, ...l.filter(x => x[0] !== 'em')] : l;
  }
  const usados = k => new Set([...pasos(k, !!k.p.el), ...(k.larga ? [] : PASOS)].map(x => x[0]));
  const siguiente = (k, aprox) => pasos(k, aprox).find(([c, , , g]) => !k.p[c] && !k.sin[c] && (!k.sin[g] || k.fijo)) || null;

  // Lleva el punto a 13 cm exactos del epicóndilo, en la dirección en la que se ha tocado.
  function a13(em, q, sx, sy) { const u = uni([(q[0] - em[0]) * sx, (q[1] - em[1]) * sy]); return [em[0] + u[0] * DISTANCIA / sx, em[1] + u[1] * DISTANCIA / sy]; }

  function circulo(a, b, c) { // centro y radio del círculo que pasa por tres puntos; null si están casi en línea
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), q = p => p[0] * p[0] + p[1] * p[1], l = Math.max(Math.hypot(...res(a, b)), Math.hypot(...res(b, c)), Math.hypot(...res(a, c)));
    if (Math.abs(d) < l * l * .05) return null;
    const o = [(q(a) * (b[1] - c[1]) + q(b) * (c[1] - a[1]) + q(c) * (a[1] - b[1])) / d, (q(a) * (c[0] - b[0]) + q(b) * (a[0] - c[0]) + q(c) * (b[0] - a[0])) / d];
    return { o, r: Math.hypot(...res(a, o)) };
  }

  const CPAK = (a, j) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][(j < 177 ? 0 : j > 183 ? 6 : 3) + (a < -2 ? 0 : a > 2 ? 2 : 1)];

  // Devuelve lo que permiten calcular los puntos ya marcados. HKA < 180 es varo.
  function calcular(k, sx, sy) {
    sx ||= 1; sy ||= sx; const P = {}, r = { P }, si = usados(k); for (const [c, q] of Object.entries(k.p)) if (si.has(c)) P[c] = [q[0] * sx, q[1] * sy];
    // Eje mecánico femoral, hacia la cadera: medido en la placa larga y estimado con el punto a 13 cm en la corta.
    if (k.larga) { if (P.h1 && P.h2 && P.h3) r.cab = circulo(P.h1, P.h2, P.h3); if (P.c && r.cab) r.F = uni(res(r.cab.o, P.c)); }
    else if (P.c && P.c13) r.F = uni(res(P.c13, P.c));
    if (P.f1 && P.f2) { r.a1 = P.f1; r.a2 = P.f2; r.A = uni(res(r.a1, r.a2)); }
    if (r.F && r.A && P.fm && P.fl) r.amaCalc = ang(r.F, res(P.fl, P.fm)) - ang(r.A, res(P.fl, P.fm)); // positivo: valgo de la guía
    if (k.fijo) { // el eje del canal, girado hacia medial los grados elegidos
      delete r.F; if (r.A && P.fm && P.fl) { const d = res(P.fm, P.fl), x = pun(d, r.A), h = uni([d[0] - r.A[0] * x, d[1] - r.A[1] * x]), c = Math.cos(k.vf * GRADO), s = Math.sin(k.vf * GRADO); r.F = [r.A[0] * c + h[0] * s, r.A[1] * c + h[1] * s]; }
    }
    if (k.larga) { if (P.c && P.k) { r.t1 = P.c; r.t2 = P.k; r.T = uni(res(P.k, P.c)); } }
    else if (P.t1 && P.t2) { r.t1 = P.t1; r.t2 = P.t2; r.T = uni(res(r.t2, r.t1)); } // eje tibial, hacia el tobillo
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

  // Corte a `g` grados del eje, medidos en el lado de `a`. Quita `mm` en `ref` o, si no se da, en el lado que más sobresale. eje: del corte hacia la diáfisis.
  function cortar(eje, a, b, g, mm, ref) {
    const d = res(a, b), k = pun(d, eje), h = uni([d[0] - eje[0] * k, d[1] - eje[1] * k]), c = Math.cos(g * GRADO), s = Math.sin(g * GRADO);
    const dir = [eje[0] * c + h[0] * s, eje[1] * c + h[1] * s], n = [eje[0] * s - h[0] * c, eje[1] * s - h[1] * c], cota = (ref ? pun(ref, n) : Math.min(pun(a, n), pun(b, n))) + mm;
    const pie = q => { const x = cota - pun(q, n); return [q[0] + n[0] * x, q[1] + n[1] * x]; };
    return { dir, n, cota, a: pie(a), b: pie(b), qa: cota - pun(a, n), qb: cota - pun(b, n) }; // qa y qb: hueso que se quita en cada lado
  }

  function cortes(k, r) {
    if (r.ldfa == null || r.mpta == null) return null;
    const p = planear(k.al, r.ldfa, r.mpta); p.e += k.df; p.t += k.dt; p.hka = 180 + p.t - p.e; p.jlo = p.t + p.e;
    if (r.ama != null) p.guia = r.ama + 90 - p.e;
    if (k.fijo && r.amaCalc != null) p.hkaCalc = 180 + p.t - (r.amaCalc + 90 - p.guia); // cómo quedaría la pierna si el eje bueno fuera el calculado
    p.f = cortar(r.F, r.P.fl, r.P.fm, p.e, k.gf); p.afecto = r.hka > 180 ? 'lateral' : 'medial'; // el lado gastado: medial en varo, lateral en valgo
    p.ti = cortar(r.T, r.P.tm, r.P.tl, p.t, k.gt, r.P[p.afecto === 'medial' ? 'tm' : 'tl']); p.sano = p.afecto === 'medial' ? p.ti.qb : p.ti.qa;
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

  // Contorno del hueso que se quita: de la línea de corte `k` a la superficie articular. m, l y o: cóndilo o platillo medial, lateral y centro, en mm.
  // Parte de una forma típica que pasa por los puntos marcados y la ajusta al borde donde cae el brillo. Donde no hay borde (hueso contra hueso) manda la forma.
  function contorno(valor, k, m, l, o, femur, sx, sy) {
    const P = .5, D = 14, n = k.n, h = res(m, l), t = pun(h, n), U = uni([h[0] - n[0] * t, h[1] - n[1] * t]); // x: de lateral a medial; v: del corte hacia la articulación
    const xy = q => [pun(q, U), k.cota - pun(q, n)], pos = (x, v) => [U[0] * x + n[0] * (k.cota - v), U[1] * x + n[1] * (k.cota - v)], luz = (x, v) => { const q = pos(x, v); return valor(q[0] / sx, q[1] / sy); };
    const [xm, vm] = xy(m), [xl, vl] = xy(l), xo = xy(o)[0], base = x => vl + (vm - vl) * (x - xl) / (xm - xl);
    const media = (x, v, dx, dv) => { let s = 0, c = 0; for (let i = 1; i <= 5; i++) for (let j = -2; j <= 2; j++) { const y = luz(x + dx * i * P + (dv ? j * P : 0), v + dv * i * P + (dx ? j * 1.2 : 0)); if (y != null) { s += y; c++; } } return c ? s / c : null; };
    const cae = (x, v, dx, dv) => { const a = media(x, v, -dx, -dv), b = media(x, v, dx, dv); return a == null || b == null ? 0 : a - b; };
    const tope = (x0, v0, s) => { const g = []; let max = 1e-6; for (let d = 6; d <= 28; d += P) { const e = cae(x0 + s * d, v0 - 5, s, 0); g.push([d, e]); max = Math.max(max, e); } return x0 + s * g.reduce((b, [d, e]) => { const p = e / max - .004 * (d - 16) ** 2; return p > b[0] ? [p, d] : b; }, [-9, 16])[1]; };
    const x0 = tope(xl, vl, -1), x1 = tope(xm, vm, 1), N = Math.max(2, Math.round((x1 - x0) / P)), R = 25;
    const forma = x => { if (!femur) return base(x) + 8 * Math.max(0, 1 - Math.abs(x - xo) / 9); const d = Math.min(Math.abs(x - xm), Math.abs(x - xl)); return base(x) - (d < R ? Math.min(18, R - Math.sqrt(R * R - d * d)) : 18); };
    const X = [], E = []; let max = 1e-6; for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N, f = forma(x), e = []; for (let j = -D; j <= D; j++) { const y = Math.max(0, cae(x, f + j * P, 0, 1)); e.push(y); max = Math.max(max, y); } X.push(x); E.push(e); }
    const orden = E.map(e => Math.max(...e)).sort((a, b) => a - b), ref = orden[Math.floor(orden.length * .7)] || max; // brillo típico del borde, sin dejarse llevar por un metal
    let C = null; const T = []; // camino de menor coste, de lateral a medial
    for (let i = 0; i <= N; i++) { const ancla = Math.min(Math.abs(X[i] - xm), Math.abs(X[i] - xl)) < 1.5, c = [], d = []; for (let j = 0; j <= 2 * D; j++) { const q = (j - D) * P, propio = -Math.min(1.3, E[i][j] / ref) + .008 * q * q + (ancla ? q * q : 0); let b = 0, bj = j; if (C) { b = Infinity; for (let a = Math.max(0, j - 3); a <= Math.min(2 * D, j + 3); a++) { const y = C[a] + .12 * (a - j) ** 2; if (y < b) { b = y; bj = a; } } } c.push(b + propio); d.push(bj); } C = c; T.push(d); }
    let j = C.indexOf(Math.min(...C)); const v = []; for (let i = N; i >= 0; i--) { v[i] = forma(X[i]) + (j - D) * P; j = T[i][j]; }
    const sup = X.map((x, i) => pos(x, Math.max(0, v[i])));
    return { sup, pol: [pos(x0, 0), ...sup, pos(x1, 0)], corte: [pos(x0, 0), pos(x1, 0)] };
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
    if (k.larga && P.h1 && P.h2 && P.h3 && !r.cab) o.push('Los tres puntos de la cabeza femoral están casi en línea: sepáralos por el contorno.');
    if (!k.fijo && r.amaCalc != null && (r.amaCalc > 9 || r.amaCalc < 3)) o.push(`El ángulo calculado entre los ejes del fémur (${r.amaCalc.toFixed(1).replace('.', ',')}°) se sale de lo habitual. Revisa ${k.larga ? 'la cabeza femoral y ' : 'la escala, el punto a 13 cm y '}que los dos puntos del canal estén en zona recta. Una pierna rotada también lo altera.`);
    if (k.rev && P.c13 && !k.fijo) o.push('Ha cambiado la escala o el epicóndilo: comprueba que el punto a 13 cm sigue sobre la cortical.');
    if (!k.larga && r.T && Math.hypot(...res(r.t1, r.t2)) < 50 || r.A && Math.hypot(...res(r.a1, r.a2)) < 40) o.push('Los puntos alto y bajo de una diáfisis están muy juntos: sepáralos para que el eje sea fiable.');
    return o;
  }
  return { DISTANCIA, ANCHO_EPI, ALIN, nueva, pasos, usados, siguiente, a13, calcular, planear, cortar, cortes, corticales, contorno, resultado, avisos, CPAK };
})();
