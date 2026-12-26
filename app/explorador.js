// Motor de «Explorar paso a paso»: una expresión, igualdad o desigualdad que se transforma
// con acciones que elige quien la usa. No dibuja nada: da los renglones (items de
// dibujarBloqueF) y generadores.js los dibuja.
//
// La diferencia con los otros lectores de la pizarra es que acá NO se hace ninguna cuenta
// sola: 1 − (1 − 0,01)^n queda como se escribió hasta que se pide operar.
//
// Árbol (los nodos no se modifican, se copian):
//   { k: "n", v: { n, d }, dec }  número ≥ 0, racional exacto (BigInt); dec: se escribe con coma
//   { k: "neg", a }               opuesto
//   { k: "v", v: "x" }            variable        { k: "c", c: "π" | "e" }
//   { k: "+", l } { k: "*", l }   una suma dentro de otra es un paréntesis escrito
//   { k: "/", a, b } { k: "^", a, b } { k: "r", a, i } raíz { k: "f", f, a, base }
// Marcas para dibujar: `col` (lo que aplicó el paso) y `tach` (lo que se simplifica).
//
// Estado: { m: [miembros], r: [relaciones entre ellos] }; una expresión sola no tiene relación.
(function (raiz) {
  function falla(m) { throw { msjEx: m }; }

  // ------------------------------------------------------------ racionales
  function mcd(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { var t = a % b; a = b; b = t; } return a; }
  function Q(n, d) {
    n = BigInt(n); d = d === undefined ? 1n : BigInt(d);
    if (d === 0n) falla("No se puede dividir por 0");
    if (d < 0n) { n = -n; d = -d; }
    var g = mcd(n, d) || 1n;
    return { n: n / g, d: d / g };
  }
  var Q0 = Q(0), Q1 = Q(1);
  function qSuma(a, b) { return Q(a.n * b.d + b.n * a.d, a.d * b.d); }
  function qPor(a, b) { return Q(a.n * b.n, a.d * b.d); }
  function qDiv(a, b) { return Q(a.n * b.d, a.d * b.n); }
  function qNeg(a) { return { n: -a.n, d: a.d }; }
  function qAbs(a) { return a.n < 0n ? qNeg(a) : a; }
  function qIgual(a, b) { return a.n === b.n && a.d === b.d; }
  function qVal(a) {
    var n = Number(a.n), d = Number(a.d);
    if (isFinite(n) && isFinite(d)) return n / d;
    var k = Math.max(0, String(a.d).length - 300), z = 10n ** BigInt(k);
    return Number(a.n / z) / Number(a.d / z);
  }
  function qPot(a, e) {
    var r = { n: a.n ** BigInt(Math.abs(e)), d: a.d ** BigInt(Math.abs(e)) };
    return e < 0 ? Q(r.d, r.n) : r;
  }
  function decimal(q) { var d = q.d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; }
  function textoDec(q) {
    var k = 0, d = q.d;
    while ((10n ** BigInt(k)) % d) k++;
    var s = String(q.n * 10n ** BigInt(k) / d).padStart(k + 1, "0");
    return k ? s.slice(0, -k) + "," + s.slice(-k) : s;
  }
  function raizEntera(n, i) { // la raíz i de n ≥ 0, si es exacta
    var r = BigInt(Math.round(Math.pow(Number(n), 1 / i)));
    for (var k = r > 1n ? r - 1n : 0n; k <= r + 1n; k++) if (k ** BigInt(i) === n) return k;
    return null;
  }
  function qRaiz(q, i) {
    if (q.n < 0n || q.n > 10n ** 24n || q.d > 10n ** 24n) return null;
    var a = raizEntera(q.n, i), b = raizEntera(q.d, i);
    return a === null || b === null ? null : Q(a, b);
  }

  // ------------------------------------------------------------ nodos
  function num(q, dec) { // cualquier racional: el signo va afuera
    if (typeof q === "number" || typeof q === "bigint") q = Q(q);
    var n = { k: "n", v: qAbs(q), dec: !!dec && q.d !== 1n && decimal(q) };
    return q.n < 0n ? { k: "neg", a: n } : n;
  }
  function neg(a) { return { k: "neg", a: a }; }
  function opuesto(a) { return a.k === "neg" ? a.a : esCero(a) ? a : neg(a); }
  function suma(l) { return !l.length ? num(0) : l.length === 1 ? l[0] : { k: "+", l: l }; }
  function prod(l) { return !l.length ? num(1) : l.length === 1 ? l[0] : { k: "*", l: l }; }
  function pot(a, b) { return { k: "^", a: a, b: b }; }
  function fun(f, a, base) { var n = { k: "f", f: f, a: a }; if (base) n.base = base; return n; }
  // un cociente; el de dos enteros sin factores comunes es directamente el número
  function sobre(a, b) {
    if (a.k === "n" && b.k === "n" && a.v.d === 1n && b.v.d === 1n && b.v.n > 1n && mcd(a.v.n, b.v.n) === 1n) return { k: "n", v: Q(a.v.n, b.v.n), dec: false };
    return { k: "/", a: a, b: b };
  }
  function esCero(n) { return n.k === "n" && n.v.n === 0n; }
  function esUno(n) { return n.k === "n" && qIgual(n.v, Q1); }
  function esNum(n) { return n.k === "n" || n.k === "neg" && n.a.k === "n"; }
  function valorNum(n) { return n.k === "neg" ? qNeg(n.a.v) : n.v; }
  function decNum(n) { return n.k === "neg" ? n.a.dec : n.dec; }
  function entero(n) { // el valor, si es un entero escrito como número
    if (!esNum(n)) return null;
    var q = valorNum(n);
    return q.d === 1n && q.n < 10000n && q.n > -10000n ? Number(q.n) : null;
  }
  function hijos(n) { return n.l || (n.k === "/" || n.k === "^" ? [n.a, n.b] : n.a ? [n.a] : []); }
  function conHijos(n, h) {
    var r = Object.assign({}, n);
    if (n.l) r.l = h; else if (h.length === 2) { r.a = h[0]; r.b = h[1]; } else if (h.length) r.a = h[0];
    return r;
  }
  function mapa(n, f) { return hijos(n).length ? conHijos(n, hijos(n).map(f)) : n; }
  function alguno(n, p) { return p(n) || hijos(n).some(function (h) { return alguno(h, p); }); }
  function esConst(n) { return !alguno(n, function (q) { return q.k === "v"; }); }
  function variables(n, r) { r = r || []; if (n.k === "v" && r.indexOf(n.v) < 0) r.push(n.v); hijos(n).forEach(function (h) { variables(h, r); }); return r; }
  function limpio(n) { var r = mapa(n, limpio); if (r.k === "/") r = sobre(r.a, r.b); if (r.col || r.tach || r.plano) { r = Object.assign({}, r); delete r.col; delete r.tach; delete r.plano; } return r; }
  function pinta(n, c) { return Object.assign({}, n, { col: c }); }
  function tacha(n) { return Object.assign({}, n, { tach: true }); }
  function clave(n) {
    if (n.k === "n") return n.v.n + "/" + n.v.d;
    if (n.k === "v" || n.k === "c") return n.v || n.c;
    var h = hijos(n).map(clave);
    if (n.k === "+" || n.k === "*") h.sort();
    return n.k + (n.f || "") + (n.base ? clave(n.base) : "") + (n.i || "") + "(" + h.join(";") + ")";
  }
  function igual(a, b) { return clave(a) === clave(b); }
  // después de cada paso: sin sumas ni productos de un solo término; una suma marcada
  // `plano` (la que salió de una distributiva) no lleva paréntesis dentro de otra
  function ordenar(n) {
    var r = mapa(n, ordenar);
    if (r.k !== "+" && r.k !== "*") return r;
    var l = [];
    r.l.forEach(function (t) {
      if (r.k === "*" && t.k === "*" || r.k === "+" && t.k === "+" && t.plano) l = l.concat(t.col ? t.l.map(function (q) { return q.col ? q : pinta(q, t.col); }) : t.l);
      else l.push(t);
    });
    if (l.length === 1) return r.col && !l[0].col ? pinta(l[0], r.col) : l[0];
    return Object.assign({}, r, { l: l });
  }

  // ------------------------------------------------------------ valores y signos
  function val(n, W) {
    switch (n.k) {
      case "n": return qVal(n.v);
      case "neg": return -val(n.a, W);
      case "c": return n.c === "e" ? Math.E : Math.PI;
      case "v": return W && n.v in W ? W[n.v] : NaN;
      case "+": return n.l.reduce(function (s, t) { return s + val(t, W); }, 0);
      case "*": return n.l.reduce(function (s, t) { return s * val(t, W); }, 1);
      case "/": return val(n.a, W) / val(n.b, W);
      case "^":
        var b = val(n.a, W);
        if (b < 0 && n.b.k === "n" && n.b.v.d > 1n && n.b.v.d % 2n) return Math.pow(-b, qVal(n.b.v)) * (n.b.v.n % 2n ? -1 : 1);
        return Math.pow(b, val(n.b, W));
      case "r": var r = val(n.a, W); return n.i === 2 ? Math.sqrt(r) : r < 0 && n.i % 2 ? -Math.pow(-r, 1 / n.i) : Math.pow(r, 1 / n.i);
      case "f":
        var a = val(n.a, W);
        return n.f === "abs" ? Math.abs(a) : n.f === "ln" ? Math.log(a) : n.f === "log" ? Math.log(a) / Math.log(n.base ? val(n.base) : 10)
          : n.f === "sen" ? Math.sin(a) : n.f === "cos" ? Math.cos(a) : Math.tan(a);
    }
    return NaN;
  }
  // "+", "−", "0", "≥", "≤", null (no se sabe) o "∄" (una constante que no existe en ℝ)
  function signo(n) {
    if (esConst(n)) { var v = val(n); return isNaN(v) ? "∄" : Math.abs(v) < 1e-13 ? "0" : v > 0 ? "+" : "−"; }
    var DA = { "+": "−", "−": "+", "≥": "≤", "≤": "≥", "0": "0" }, s, i;
    if (n.k === "neg") return DA[signo(n.a)] || null;
    if (n.k === "^") {
      s = signo(n.a);
      if (s === "+") return "+";
      var e = entero(n.b);
      if (e !== null && e % 2 === 0) return s === "−" || e < 0 ? "+" : "≥";
      return s === "≥" ? "≥" : e !== null && e > 0 ? s : null;
    }
    if (n.k === "r") { s = signo(n.a); return s === "+" ? "+" : n.i % 2 ? s : "≥"; }
    if (n.k === "f") { if (n.f !== "abs") return null; s = signo(n.a); return s === "+" || s === "−" ? "+" : "≥"; }
    if (n.k === "+") {
      var ss = n.l.map(signo), todos = function (a, b) { return ss.every(function (q) { return q === a || q === b || q === "0"; }); };
      if (todos("+", "≥")) return ss.indexOf("+") >= 0 ? "+" : "≥";
      if (todos("−", "≤")) return ss.indexOf("−") >= 0 ? "−" : "≤";
      return null;
    }
    if (n.k === "*" || n.k === "/") {
      var hs = hijos(n);
      s = "+";
      for (i = 0; i < hs.length; i++) {
        var t = signo(hs[i]);
        if (!t || t === "∄") return null;
        if (t === "0" || s === "0") { s = "0"; continue; }
        var negat = (s === "−" || s === "≤") !== (t === "−" || t === "≤"), nulo = /[≥≤]/.test(s + t);
        s = nulo ? (negat ? "≤" : "≥") : negat ? "−" : "+";
      }
      return s;
    }
    return null;
  }
  // valores para comparar dos expresiones: { x: 0,7, ... }
  var PRUEBAS = [0.7, 1.3, 2, 3.1, 5, 0.25, -0.6, -2.3, -4, 11];
  function pruebas(vs) {
    if (!vs.length) return [{}];
    return PRUEBAS.map(function (_, i) { var W = {}; vs.forEach(function (v, j) { W[v] = PRUEBAS[(i + 3 * j) % PRUEBAS.length] + j * 0.37; }); return W; });
  }
  function cerca(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-8) * Math.max(1, Math.abs(a), Math.abs(b)); }
  // null si valen lo mismo; si no, { W, a, b } donde difieren
  function diferencia(A, B, tol) {
    var vs = variables(B, variables(A)), hay = 0, mal = null;
    pruebas(vs).forEach(function (W) {
      var a = val(A, W), b = val(B, W);
      if (!isFinite(a) || !isFinite(b)) return;
      hay++;
      if (!mal && !cerca(a, b, tol)) mal = { W: W, a: a, b: b };
    });
    return mal || (hay ? null : { nada: true });
  }

  // ------------------------------------------------------------ lectura
  var FUNS = { sen: "sen", sin: "sen", cos: "cos", tan: "tg", tg: "tg", log: "log", ln: "ln", exp: "exp", abs: "abs", raiz: "raiz", "raíz": "raiz", sqrt: "raiz" };
  var SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹", SUBS = "₀₁₂₃₄₅₆₇₈₉";
  function leer(txt) {
    var t = String(txt === undefined || txt === null ? "" : txt).replace(/[-–—]/g, "−").replace(/[*×∙⋅]/g, "·").replace(/[÷:]/g, "/").replace(/\[/g, "(").replace(/\]/g, ")")
      .replace(/⁻/g, "^−").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function (s, k, todo) { return (todo[k - 1] === "−" && todo[k - 2] === "^" ? "" : "^") + s.replace(/./g, function (c) { return SUPS.indexOf(c); }); })
      .replace(/ˣ/g, "^x").replace(/ⁿ/g, "^n").replace(/∛/g, "√_3").replace(/∜/g, "√_4").replace(/[₀-₉]+/g, function (s) { return "_" + s.replace(/./g, function (c) { return SUBS.indexOf(c); }); })
      .replace(/pi(?![a-z])/gi, "π");
    var tk = [], re = /\s*(?:(\d+(?:\.\d{3})+(?![\d.])(?:,\d+)?|\d+(?:[.,]\d+)?)|(sen|sin|cos|tan|tg|log|ln|exp|abs|raiz|raíz|sqrt|√)|([A-Za-zα-ωπ])|([()+−·\/^|_]))/gy, m, fin = 0;
    while ((m = re.exec(t))) { fin = re.lastIndex; tk.push(m[1] ? { n: m[1] } : m[2] ? { f: m[2] === "√" ? "raiz" : FUNS[m[2]] } : m[3] ? { l: m[3] } : { s: m[4] }); }
    if (t.slice(fin).trim()) falla("No se entiende «" + t.slice(fin).trim().charAt(0) + "»");
    if (!tk.length) falla("Falta una expresión");
    var i = 0, barras = 0, hondo = 0;
    var es = function (s) { return tk[i] && tk[i].s === s; };
    function cerrar(s) { if (!es(s)) falla("Falta cerrar un «" + (s === ")" ? "(" : s) + "»"); i++; }
    function sumaL() {
      if (++hondo > 60) falla("La expresión tiene demasiados paréntesis");
      var l = [termino()];
      while (es("+") || es("−")) { var r = tk[i++].s === "−", q = termino(); l.push(r ? neg(q) : q); }
      hondo--;
      return suma(l);
    }
    function termino() {
      if (es("−")) { i++; return neg(termino()); }
      if (es("+")) { i++; return termino(); }
      var l = [potencia()];
      for (;;) {
        var c = tk[i];
        if (c && c.s === "·") { i++; l.push(conSigno()); }
        else if (c && c.s === "/") { i++; var d = conSigno(); if (esCero(d)) falla("No se puede dividir por 0"); l = [sobre(prod(l), d)]; }
        else if (c && (c.l || c.f || c.s === "(" || c.s === "|" && !barras)) l.push(potencia());
        else if (c && c.n) falla("Falta una operación antes de «" + c.n + "»");
        else return prod(l);
      }
    }
    function conSigno() { if (es("−")) { i++; return neg(conSigno()); } return potencia(); }
    function potencia() { var b = atomo(); if (!es("^")) return b; i++; return pot(b, conSigno()); }
    function subindice() { if (!es("_")) return null; i++; var a = atomo(); if (!esConst(a) || !(val(a) > 0)) falla("La base tiene que ser un número positivo"); return a; }
    function argumento() {
      if (es("(")) { i++; var a = sumaL(); cerrar(")"); return a; }
      var l = [potencia()];
      while (tk[i] && tk[i].l) l.push(potencia());
      return prod(l);
    }
    function atomo() {
      var c = tk[i++], r;
      if (!c) falla("Falta un término al final");
      if (c.n) {
        var s = /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(c.n) ? c.n.replace(/\./g, "") : c.n, p = s.replace(",", ".").split(".");
        if (s.length > 24) falla("El número es demasiado largo");
        return num(Q(BigInt(p[0] + (p[1] || "")), 10n ** BigInt((p[1] || "").length)), !!p[1]);
      }
      if (c.l === "π" || c.l === "e") return { k: "c", c: c.l };
      if (c.l) return { k: "v", v: c.l };
      if (c.f) {
        if (!tk[i]) falla("Falta el argumento de «" + (c.f === "raiz" ? "√" : c.f) + "»");
        var base = c.f === "log" || c.f === "raiz" ? subindice() : null, e = null;
        if (es("^") && c.f !== "raiz") { i++; e = conSigno(); }
        if (c.f === "raiz") {
          var ind = base ? entero(base) : 2;
          if (!ind || ind < 2 || ind > 20) falla("El índice de la raíz tiene que ser un entero de 2 en adelante");
          r = { k: "r", a: es("(") ? argumento() : atomo(), i: ind };
        } else {
          if (base && esUno(base)) falla("La base del logaritmo no puede ser 1");
          r = argumento();
          r = c.f === "exp" ? pot({ k: "c", c: "e" }, r) : fun(c.f, r, base && !igual(base, num(10)) ? base : null);
        }
        return e ? pot(r, e) : r;
      }
      if (c.s === "(") { r = sumaL(); cerrar(")"); return r; }
      if (c.s === "|") { barras++; r = sumaL(); barras--; cerrar("|"); return fun("abs", r); }
      return falla("No se entiende «" + c.s + "» en ese lugar");
    }
    var E = sumaL();
    if (i < tk.length) falla(tk[i].s === ")" ? "Sobra un «)»" : "No se entiende «" + (tk[i].s || tk[i].n || tk[i].l || tk[i].f) + "» en ese lugar");
    return ordenar(E);
  }
  function leerEstado(txt) {
    var t = String(txt || "").trim();
    if (!t) falla("Escribí una expresión, una ecuación o una inecuación");
    var ps = t.replace(/<=|=</g, "≤").replace(/>=|=>/g, "≥").split(/([<>≤≥=≈])/), m = [], r = [];
    ps.forEach(function (p, i) { if (i % 2) r.push(p); else { if (!p.trim() && ps.length > 1) falla("Falta un miembro al lado de «" + (ps[i + 1] || ps[i - 1]) + "»"); m.push(leer(p)); } });
    if (r.length > 2) falla("Hay demasiados signos de relación");
    if (r.length === 2 && !(/^[<≤]{2}$/.test(r.join("")) || /^[>≥]{2}$/.test(r.join("")))) falla("En una desigualdad doble, los dos signos van en el mismo sentido: −3 < x ≤ 5");
    m.forEach(function (n) { if (esConst(n) && isNaN(val(n))) falla(texto(n) + " no existe en los números reales"); });
    return { m: m, r: r };
  }

  // ------------------------------------------------------------ escritura
  function T(t, col) { var r = { t: t }; if (col) r.color = col; return r; }
  function par(its, col) { return [T("(", col)].concat(its, [T(")", col)]); }
  function unir(its) {
    var r = [];
    its.forEach(function (it) {
      var u = r[r.length - 1];
      if (u && typeof u.t === "string" && typeof it.t === "string" && u.color === it.color && u.tachar === it.tachar) r[r.length - 1] = Object.assign({}, u, { t: u.t + it.t });
      else r.push(it);
    });
    return r;
  }
  var COLOR_TACHADO = "#e64980";
  // `ini`: está al principio (de la expresión, de un paréntesis): puede empezar con «−»
  function items(n, ini) {
    var its = crudo(n, ini !== false);
    if (n.col) its = its.map(function teñir(it) {
      var r = it.color ? it : Object.assign({}, it, { color: n.col });
      if (it.frac) { r = Object.assign({}, r, { frac: it.frac.map(function (q) { return q.map(teñir); }), barra: it.barra || n.col }); }
      return r;
    });
    if (n.tach) its = its.map(function tachar(it) {
      return typeof it.t === "string" ? Object.assign({}, it, { tachar: COLOR_TACHADO }) : it.frac ? Object.assign({}, it, { frac: it.frac.map(function (q) { return q.map(tachar); }) }) : it;
    });
    return unir(its);
  }
  function empiezaConMenos(n) { return n.k === "neg" || (n.k === "*" && n.l[0].k === "neg"); }
  function crudo(n, ini) {
    var r = [], v;
    switch (n.k) {
      case "n": return n.dec || n.v.d === 1n ? [T(textoDec(n.v))] : [{ frac: [[T(String(n.v.n))], [T(String(n.v.d))]] }];
      case "v": return [T(n.v)];
      case "c": return [T(n.c)];
      case "neg":
        v = items(n.a, false);
        return [T("−")].concat(n.a.k === "+" || empiezaConMenos(n.a) ? par(v) : v);
      case "+":
        n.l.forEach(function (t, i) {
          var menos = t.k === "neg", q = menos ? t.a : t, col = t.col;
          v = items(q, false);
          if (q.k === "+" || empiezaConMenos(q) && (i || menos)) v = par(v);
          if (col) v = v.map(function (it) { return it.color ? it : Object.assign({}, it, { color: col }); });
          var sg = T(i ? (menos ? " − " : " + ") : "−", col);
          if (t.tach) { v = items(Object.assign({}, q, { tach: true }), false); if (q.k === "+") v = par(v).map(function (it) { return Object.assign({ tachar: COLOR_TACHADO }, it); }); if (menos && !i) sg.tachar = COLOR_TACHADO; }
          if (i || menos) r.push(sg);
          r = r.concat(v);
        });
        return r;
      case "*":
        n.l.forEach(function (t, i) {
          v = items(t, !i && ini);
          var enPar = t.k === "+" || t.k === "neg" && (i > 0 || !ini);
          if (enPar) { v = par(v, t.col); if (t.tach) v = v.map(function (it) { return typeof it.t === "string" ? Object.assign({}, it, { tachar: COLOR_TACHADO }) : it; }); }
          if (i) {
            var ant = n.l[i - 1], simple = function (q) { return q.k === "v" || q.k === "c" || q.k === "^" && (q.a.k === "v" || q.a.k === "c"); };
            var antNum = ant.k === "n" && (ant.dec || ant.v.d === 1n), antPar = ant.k === "+" || ant.k === "neg" && (i > 1 || !ini);
            var junto = enPar ? t.k === "+" && (antNum || simple(ant) || antPar) : (simple(t) || t.k === "^" && t.a.k === "+") && (antNum || simple(ant) || antPar) || (t.k === "r" && t.i === 2 || t.k === "f") && antNum;
            if (!junto) r.push(T(" · "));
          }
          r = r.concat(v);
        });
        return r;
      case "/": return [{ frac: [items(n.a), items(n.b)] }];
      case "r": v = { raiz: items(n.a) }; if (n.i !== 2) v.indice = String(n.i); return [v];
      case "^":
        var a = n.a, suelto = a.k === "n" && (a.dec || a.v.d === 1n) || a.k === "v" || a.k === "c" || a.k === "f" && a.f === "abs", e = n.b.k === "n" && n.b.v.d === 1n && !n.b.col ? String(n.b.v.n) : null;
        v = items(a);
        return (suelto ? v : par(v)).concat(e ? [T(e.replace(/./g, function (c) { return SUPS[c]; }))] : [{ sup: items(n.b) }]);
      case "f":
        v = items(n.a);
        if (n.f === "abs") return [T("|")].concat(v, [T("|")]);
        return [T(n.f)].concat(n.base ? [{ sub: items(n.base) }] : [], par(v));
    }
    return r;
  }
  // como texto, de manera que `leer` lo entienda igual
  function textoDe(its) { // (los paréntesis de una fracción que está sola no hacen falta)
    var sola = its.length === 1;
    return its.map(function (it) {
      if (typeof it.t === "string") return it.t;
      if (it.frac) { var p = it.frac.map(function (q) { var s = textoDe(q); return /^[\d,]+$|^[a-zπ]$/.test(s) ? s : "(" + s + ")"; }); return sola ? p[0] + "/" + p[1] : "(" + p[0] + "/" + p[1] + ")"; }
      if (it.raiz) return (it.indice === "3" ? "∛" : "√" + (it.indice ? "_" + it.indice : "")) + "(" + textoDe(it.raiz) + ")";
      var s = textoDe(it.sup || it.sub), solo = /^[\d,]+$|^[a-zπ]$/.test(s);
      return (it.sup ? "^" : "_") + (solo ? s : "(" + s + ")");
    }).join("");
  }
  function texto(n) { return textoDe(items(limpio(n))); }
  function textoEstado(E) { return E.m.map(function (n, i) { return (i ? " " + E.r[i - 1] + " " : "") + texto(n); }).join(""); }

  // ------------------------------------------------------------ factores
  // un término como cn/cd · n1^e1 ··· / (d1^f1 ···), sin simplificar: sirve para comparar
  // términos, sacar factor común y cancelar
  function factores(t) {
    var R = { cn: Q1, cd: Q1, dec: false, n: [], d: [], negs: 0 };
    (function ver(q, abajo, e) {
      if (q.k === "neg") { if (e % 2) R.negs++; ver(q.a, abajo, e); return; }
      if (q.k === "n" && e === 1) {
        if (q.dec) R.dec = true;
        if (q.dec || q.v.d === 1n) { if (abajo) R.cd = qPor(R.cd, q.v); else R.cn = qPor(R.cn, q.v); }
        else { var a = Q(q.v.n), b = Q(q.v.d); R.cn = qPor(R.cn, abajo ? b : a); R.cd = qPor(R.cd, abajo ? a : b); }
        return;
      }
      if (q.k === "*" && e === 1) { q.l.forEach(function (z) { ver(z, abajo, 1); }); return; }
      if (q.k === "/" && e === 1) { ver(q.a, abajo, 1); ver(q.b, !abajo, 1); return; }
      var m = q.k === "^" && !esNum(q.a) && !/[*\/]|neg/.test(q.a.k) ? entero(q.b) : null, b0 = m > 0 ? q.a : q, ex = m > 0 ? m : 1;
      var lst = abajo ? R.d : R.n, k = clave(b0), u = lst.filter(function (z) { return z.k === k; })[0];
      if (u) u.e += ex; else lst.push({ b: b0, e: ex, k: k });
    })(t, false, 1);
    return R;
  }
  function coef(R) { var c = qDiv(R.cn, R.cd); return R.negs % 2 ? qNeg(c) : c; }
  function claveResto(R) { var f = function (l) { return l.map(function (z) { return z.k + "^" + z.e; }).sort().join("·"); }; return f(R.n) + "//" + f(R.d); }
  function conExp(z) { return z.e === 1 ? z.b : pot(z.b, num(z.e)); }
  // números, constantes y letras, potencias, y al final lo demás
  function enOrden(l) { var g = function (z) { return z.b.k === "c" ? 0 : z.b.k === "v" ? 1 : 2; }; return l.map(function (z, i) { return [z, i]; }).sort(function (a, b) { return g(a[0]) - g(b[0]) || a[1] - b[1]; }).map(function (p) { return p[0]; }); }
  function armar(c, dec, ns, ds) {
    if (c.n === 0n) return num(0);
    var a = qAbs(c), enDec = dec && decimal(a), p = enDec ? a : Q(a.n), q = enDec ? Q1 : Q(a.d);
    var arriba = enOrden(ns).map(conExp), abajo = enOrden(ds).map(conExp);
    if (!qIgual(p, Q1) || !arriba.length) arriba.unshift(num(p, enDec));
    if (!qIgual(q, Q1)) abajo.unshift(num(q));
    var r = abajo.length ? sobre(prod(arriba), prod(abajo)) : prod(arriba);
    return c.n < 0n ? neg(r) : r;
  }
  function porF(A, B) { // el producto, ya simplificado
    var ns = [], ds = [], mete = function (l, z) { var u = l.filter(function (q) { return q.k === z.k; })[0]; if (u) u.e += z.e; else l.push({ b: z.b, e: z.e, k: z.k }); };
    A.n.concat(B.n).forEach(function (z) { mete(ns, z); });
    A.d.concat(B.d).forEach(function (z) { mete(ds, z); });
    cancelar(ns, ds);
    return armar(qPor(coef(A), coef(B)), A.dec || B.dec, ns.filter(vivo), ds.filter(vivo));
  }
  function vivo(z) { return z.e > 0; }
  function cancelar(ns, ds) {
    var hubo = [];
    ns.forEach(function (z) { ds.forEach(function (w) { if (z.k === w.k) { var m = Math.min(z.e, w.e); if (m) { z.e -= m; w.e -= m; hubo.push(z); } } }); });
    return hubo;
  }
  function por(a, b) { return porF(factores(a), factores(b)); }
  function cuadrado(a) { return por(a, a); }
  // la raíz cuadrada exacta de un término positivo: 9x² → 3x
  function raizDe(t) {
    var F = factores(t), c = coef(F), r = c.n > 0n && qRaiz(c, 2);
    if (!r || F.n.concat(F.d).some(function (z) { return z.e % 2; })) return null;
    var m = function (l) { return l.map(function (z) { return { b: z.b, e: z.e / 2, k: z.k }; }); };
    return armar(r, F.dec, m(F.n), m(F.d));
  }
  // polinomio de grado ≤ 2 en una letra: [c, b, a] (racionales) o null
  function cuadratica(n) {
    var vs = variables(n), p = [Q0, Q0, Q0];
    if (n.k !== "+" || vs.length !== 1) return null;
    for (var i = 0; i < n.l.length; i++) {
      var F = factores(n.l[i]), z = F.n[0];
      if (F.d.length || F.n.length > 1 || z && (z.b.k !== "v" || z.e > 2)) return null;
      p[z ? z.e : 0] = qSuma(p[z ? z.e : 0], coef(F));
    }
    return p[2].n ? { p: p, v: { k: "v", v: vs[0] } } : null;
  }

  // ------------------------------------------------------------ acciones sobre una parte
  // Cada regla recibe un nodo (y su padre) y devuelve null si ahí no se aplica, el nodo
  // nuevo, o { n: nuevo, antes: el de antes con lo tachado, aviso: la condición }.
  var C = { suma: "#2f9e44", prod: "#9c36b5", prop: "#e8590c", log: "#0c8599", dato: "#1971c2" };
  function plano(n) { return n.k === "+" ? Object.assign({}, n, { plano: true }) : n; }
  function noCero(b) { var s = signo(b); return esConst(b) || s === "+" || s === "−" ? null : "vale si " + texto(b) + " ≠ 0"; }
  function positivo(b, rel) { var s = signo(b); return s === "+" || rel === "≥" && s === "≥" ? null : "vale si " + texto(b) + " " + (rel || ">") + " 0"; }
  function avisos(l) { return l.filter(function (a, i) { return a && l.indexOf(a) === i; }).join(" y ").replace(/ y vale si /g, " y ") || null; }
  function esLog(n) { return n.k === "f" && (n.f === "ln" || n.f === "log"); }
  function baseLog(n) { return n.f === "ln" ? { k: "c", c: "e" } : n.base || num(10); }
  function esPot(n) { return n.k === "^"; }
  function partes(n) { return n.k === "*" ? n.l : [n]; }

  var REGLAS = [
    { id: "operar", nombre: "Operar términos semejantes", color: C.suma, anidada: true, f: function (n) {
      if (n.k !== "+") return null;
      var gs = [], cambia = false;
      n.l.forEach(function (t) {
        var F = factores(t), k = claveResto(F), u = gs.filter(function (g) { return g.k === k; })[0];
        if (!u) gs.push(u = { k: k, F: F, c: Q0, dec: false, ts: [] });
        u.c = qSuma(u.c, coef(F)); u.dec = u.dec || F.dec; u.ts.push(t);
      });
      gs.forEach(function (g) { g.junta = g.ts.length > 1 || g.c.n === 0n; cambia = cambia || g.junta; });
      if (!cambia) return null;
      var l = gs.filter(function (g) { return g.c.n !== 0n; }).map(function (g) { return g.junta ? pinta(armar(g.c, g.dec, g.F.n, g.F.d), C.suma) : g.ts[0]; });
      return { n: l.length ? suma(l) : pinta(num(0), C.suma),
        antes: Object.assign({}, n, { l: n.l.map(function (t) { return gs.some(function (g) { return g.c.n === 0n && g.ts.indexOf(t) >= 0; }) ? tacha(t) : t; }) }) };
    } },
    { id: "cuentas", nombre: "Resolver las cuentas", color: C.prop, f: function (n) {
      var r = calcular(n);
      return r && pinta(r, C.prop);
    } },
    { id: "parentesis", nombre: "Quitar los paréntesis", color: C.suma, f: function (n, padre) {
      var inv = function (s) { return s.l.map(function (t) { return pinta(opuesto(t), C.suma); }); };
      if (n.k === "neg" && n.a.k === "+" && !(padre && padre.k === "+")) return { k: "+", l: inv(n.a), plano: true };
      if (n.k !== "+") return null;
      var hay = false, l = [];
      n.l.forEach(function (t) {
        if (t.k === "+") { hay = true; l = l.concat(t.l); }
        else if (t.k === "neg" && t.a.k === "+") { hay = true; l = l.concat(inv(t.a)); }
        else l.push(t);
      });
      return hay ? { k: "+", l: l } : null;
    } },
    { id: "distributiva", nombre: "Aplicar la distributiva", color: C.prod, f: function (n, padre) {
      if (n.k === "*" && padre && padre.k === "neg") return null;
      var menos = n.k === "neg", p = menos ? n.a : n;
      if (p.k !== "*") return null;
      var sumas = p.l.filter(function (t) { return t.k === "+"; }), otros = p.l.filter(function (t) { return t.k !== "+"; });
      if (!sumas.length) return null;
      var S = sumas[0], resto = sumas.slice(1), r;
      if (otros.length || !resto.length) {
        var f = prod(otros);
        if (menos) f = opuesto(f);
        r = suma(S.l.map(function (t) { return pinta(por(f, t), C.prod); }));
        return resto.length ? prod([r].concat(resto)) : plano(r);
      }
      // (a + b)(c + d) = a(c + d) + b(c + d): los productos, en el paso siguiente
      return plano(suma(S.l.map(function (t) {
        var m = (t.k === "neg") !== menos, a = t.k === "neg" ? t.a : t, q = esUno(a) ? prod(resto) : prod([pinta(a, C.prod)].concat(resto));
        return m ? neg(q) : q;
      })));
    } },
    { id: "factorComun", nombre: "Sacar factor común", color: C.prod, f: function (n) {
      if (n.k !== "+") return null;
      var Fs = n.l.map(factores);
      if (Fs.every(function (F) { return !F.n.length; }) || Fs.some(function (F) { return coef(F).n === 0n; })) return null;
      var ent = Fs.every(function (F) { return !F.dec && coef(F).d === 1n; }), g = ent ? Fs.reduce(function (r, F) { return mcd(r, coef(F).n); }, 0n) : 1n;
      if (Fs.every(function (F) { return coef(F).n < 0n; })) g = -g;
      var com = Fs[0].n.map(function (z) {
        return { b: z.b, k: z.k, e: Fs.reduce(function (e, F) { var u = F.n.filter(function (w) { return w.k === z.k; })[0]; return Math.min(e, u ? u.e : 0); }, z.e) };
      }).filter(vivo);
      if (!com.length && g === 1n) return null;
      var fc = armar(Q(g), false, com, []), inv = factores(sobre(num(1), fc));
      if (fc.k === "neg" && esUno(fc.a)) return pinta(neg(suma(n.l.map(opuesto))), C.prod);
      var dentro = suma(Fs.map(function (F) { return porF(F, inv); }));
      return fc.k === "neg" ? neg(prod([pinta(fc.a, C.prod), dentro])) : prod([pinta(fc, C.prod), dentro]);
    } },
    { id: "simplificar", nombre: "Simplificar", color: C.dato, f: function (n) {
      if (n.k !== "/" && !(n.k === "*" && n.l.some(function (t) { return t.k === "/" || t.k === "n" && !t.dec && t.v.d !== 1n; }))) return null;
      var F = factores(n);
      if (!F.n.length && !F.d.length) return null; // solo números: es una cuenta
      var enteros = F.cn.d === 1n && F.cd.d === 1n, comun = enteros ? mcd(F.cn.n, F.cd.n) > 1n : !qIgual(F.cd, Q1);
      var ns = F.n.map(function (z) { return Object.assign({}, z); }), ds = F.d.map(function (z) { return Object.assign({}, z); }), van = cancelar(ns, ds);
      var signos = n.k === "/" && (n.b.k === "neg" || n.b.k === "*" && n.b.l.some(function (t) { return t.k === "neg"; }));
      if (!comun && !van.length && !signos) return null;
      if (F.cn.n === 0n) return null;
      var todo = {}; // lo que se cancela entero queda tachado arriba y abajo
      van.forEach(function (z) { todo[z.k] = F.n.concat(F.d).filter(function (w) { return w.k === z.k; }).every(function (w, _, l) { return w.e === l[0].e; }); });
      var numIgual = comun && qIgual(F.cn, F.cd);
      var marca = function (t) {
        if (t.k === "*") return Object.assign({}, t, { l: t.l.map(marca) });
        if (t.k === "/") return Object.assign({}, t, { a: marca(t.a), b: marca(t.b) });
        if (t.k === "neg") return esNum(t) ? (numIgual ? tacha(t) : t) : neg(marca(t.a));
        if (t.k === "n") return numIgual && !esUno(t) && (t.dec || t.v.d === 1n) ? tacha(t) : t;
        var G = factores(t);
        return G.n.length === 1 && todo[G.n[0].k] ? tacha(t) : t;
      };
      return { n: plano(armar(coef(F), F.dec, ns.filter(vivo), ds.filter(vivo))), antes: marca(n), aviso: avisos(van.map(function (z) { return noCero(z.b); })) };
    } },
    { id: "fracciones", nombre: "Escribir una sola fracción", color: C.dato, f: function (n) {
      var frac = function (t) { return t.k === "/" ? [t.a, t.b] : t.k === "n" && !t.dec && t.v.d !== 1n ? [num(Q(t.v.n)), num(Q(t.v.d))] : null; };
      var sinUno = function (l) { return prod(l.filter(function (t) { return !esUno(t); })); };
      if (n.k === "*" && n.l.some(frac)) {
        var a = [], b = [];
        n.l.forEach(function (t) { var q = frac(t); if (q) { a.push(q[0]); b.push(q[1]); } else a.push(t); });
        return sobre(sinUno(a), sinUno(b));
      }
      if (n.k === "/") {
        var A = frac(n.a), B = frac(n.b);
        if (!A && !B) return null;
        A = A || [n.a, num(1)]; B = B || [n.b, num(1)];
        return sobre(sinUno([A[0], B[1]]), sinUno([A[1], B[0]]));
      }
      return null;
    } },
    { id: "denComun", nombre: "Sumar las fracciones (denominador común)", color: C.dato, f: function (n) {
      if (n.k !== "+") return null;
      var ts = n.l.map(function (t) {
        var m = t.k === "neg", q = m ? t.a : t;
        return q.k === "/" ? { m: m, a: q.a, b: q.b } : q.k === "n" && !q.dec && q.v.d !== 1n ? { m: m, a: num(Q(q.v.n)), b: num(Q(q.v.d)) } : { m: m, a: q, b: num(1) };
      });
      if (!ts.some(function (t) { return !esUno(t.b); })) return null;
      var c = 1n, ds = [], Fs = ts.map(function (t) { return factores(t.b); });
      if (Fs.some(function (F) { return F.d.length || F.cn.d !== 1n || F.cd.d !== 1n || F.cd.n !== 1n; })) return null;
      Fs.forEach(function (F) {
        c = c * F.cn.n / mcd(c, F.cn.n);
        F.n.forEach(function (z) { var u = ds.filter(function (w) { return w.k === z.k; })[0]; if (!u) ds.push({ b: z.b, k: z.k, e: z.e }); else u.e = Math.max(u.e, z.e); });
      });
      var D = armar(Q(c), false, ds, []), FD = factores(D);
      return sobre(suma(ts.map(function (t) {
        var k = por(D, sobre(num(1), t.b)), a = t.a, m = t.m !== (k.k === "neg");
        if (k.k === "neg") k = k.a;
        if (!esUno(k)) a = esUno(a) ? pinta(k, C.dato) : prod([pinta(k, C.dato), a]);
        return m ? neg(a) : a;
      })), FD.n.length || c !== 1n ? D : num(1));
    } },
    { id: "separar", nombre: "Separar la fracción", color: C.dato, f: function (n) {
      if (n.k !== "/" || n.a.k !== "+") return null;
      return plano(suma(n.a.l.map(function (t) { return t.k === "neg" ? neg(sobre(t.a, n.b)) : sobre(t, n.b); })));
    } },
    { id: "igualBase", nombre: "Producto de potencias de igual base", color: C.prop, f: function (n) {
      if (n.k !== "*") return null;
      var B = n.l.map(function (t) { return esPot(t) ? { b: t.a, e: t.b, p: true } : { b: t, e: num(1) }; });
      for (var i = 0; i < B.length; i++) {
        var js = [];
        B.forEach(function (q, j) { if (igual(q.b, B[i].b)) js.push(j); });
        if (js.length < 2 || esNum(B[i].b) && !js.some(function (j) { return B[j].p; })) continue;
        var es = js.map(function (j) { return B[j].e; }), e = es.every(esNum) ? num(es.reduce(function (s, q) { return qSuma(s, valorNum(q)); }, Q0)) : ordenar(suma(es.map(plano)));
        return prod(n.l.map(function (t, j) { return j === js[0] ? pot(B[i].b, pinta(e, C.prop)) : js.indexOf(j) < 0 ? t : null; }).filter(Boolean));
      }
      return null;
    } },
    { id: "cocienteBase", nombre: "Cociente de potencias de igual base", color: C.prop, f: function (n) {
      if (n.k !== "/") return null;
      var ns = partes(n.a), ds = partes(n.b), q = function (t) { return esPot(t) ? { b: t.a, e: t.b } : { b: t, e: num(1) }; };
      for (var i = 0; i < ns.length; i++) for (var j = 0; j < ds.length; j++) {
        var A = q(ns[i]), B = q(ds[j]);
        if (!igual(A.b, B.b) || esConst(A.e) && esConst(B.e) || esCero(A.b)) continue;
        var e = suma([A.e].concat(B.e.k === "+" ? [neg(B.e)] : [opuesto(B.e)]));
        var a = prod(ns.map(function (t, k) { return k === i ? pot(A.b, pinta(e, C.prop)) : t; })), b = ds.filter(function (_, k) { return k !== j; });
        return { n: b.length ? sobre(a, prod(b)) : a, aviso: noCero(A.b) };
      }
      return null;
    } },
    { id: "potPot", nombre: "Potencia de una potencia", color: C.prop, f: function (n) {
      if (!esPot(n) || !esPot(n.a) || entero(n.b) === null && signo(n.a.a) !== "+") return null;
      var a = n.a.b, b = n.b;
      return pot(n.a.a, pinta(esNum(a) && esNum(b) ? por(a, b) : prod([a, b]), C.prop));
    } },
    { id: "potProd", nombre: "Distribuir la potencia", color: C.prop, f: function (n) {
      if (!esPot(n) || n.a.k !== "*" && n.a.k !== "/" && !(n.a.k === "n" && !n.a.dec && n.a.v.d !== 1n)) return null;
      var a = n.a.k === "n" ? { k: "/", a: num(Q(n.a.v.n)), b: num(Q(n.a.v.d)) } : n.a;
      if (entero(n.b) === null && !hijos(a).every(function (t) { return signo(t) === "+"; })) return null;
      return conHijos(a, hijos(a).map(function (t) { return esUno(t) ? t : pot(t, pinta(n.b, C.prop)); }));
    } },
    { id: "expSuma", nombre: "Separar la suma del exponente", color: C.prop, f: function (n) {
      if (!esPot(n) || n.b.k !== "+" || signo(n.a) !== "+") return null;
      return prod(n.b.l.map(function (t) { return pot(n.a, pinta(t, C.prop)); }));
    } },
    { id: "expNeg", nombre: "Exponente negativo: pasar al denominador", color: C.prop, f: function (n) {
      if (!esPot(n) || !empiezaConMenos(n.b)) return null;
      var e = n.b.k === "neg" ? n.b.a : prod([n.b.l[0].a].concat(n.b.l.slice(1)).filter(function (t) { return !esUno(t); }));
      return { n: sobre(num(1), pinta(esUno(e) ? n.a : pot(n.a, e), C.prop)), aviso: noCero(n.a) };
    } },
    { id: "baseComun", nombre: "Escribir como potencia", color: C.prop, f: function (n, padre, E) {
      if (n.k !== "n" || n.dec || n.v.d !== 1n || n.v.n < 4n || n.v.n > 1000000n || padre && (padre.k === "^" && padre.b === n || padre.k === "f" || padre.k === "r")) return null;
      if (!E.m.some(function (m) { return alguno(m, function (q) { return esPot(q) && !esConst(q.b); }); })) return null;
      for (var i = 19; i > 1; i--) { var r = raizEntera(n.v.n, i); if (r !== null && r > 1n) return pot(pinta(num(r), C.prop), pinta(num(i), C.prop)); }
      return null;
    } },
    { id: "binomio", nombre: "Desarrollar el cuadrado del binomio", color: C.prod, f: function (n) {
      if (!esPot(n) || entero(n.b) !== 2 || n.a.k !== "+" || n.a.l.length !== 2) return null;
      var a = n.a.l[0], b = n.a.l[1];
      return plano(suma([cuadrado(a), por(num(2), por(a, b)), cuadrado(b)].map(function (t) { return pinta(t, C.prod); })));
    } },
    { id: "difCuadrados", nombre: "Factorizar la diferencia de cuadrados", color: C.prod, f: function (n) {
      if (n.k !== "+" || n.l.length !== 2 || esConst(n)) return null;
      var i = n.l[1].k === "neg" ? 0 : 1, p = n.l[i], q = n.l[1 - i];
      if (p.k === "neg" || q.k !== "neg") return null;
      var a = raizDe(p), b = raizDe(q.a);
      return a && b ? prod([{ k: "+", l: [a, pinta(b, C.prod)] }, { k: "+", l: [a, pinta(neg(b), C.prod)] }]) : null;
    } },
    { id: "trinomio", nombre: "Factorizar el trinomio", color: C.prod, f: function (n) {
      var P = cuadratica(n);
      if (!P || n.l.length !== 3 || !P.p[0].n || !P.p[1].n) return null;
      var a = P.p[2], b = P.p[1], c = P.p[0], D = qSuma(qPor(b, b), qNeg(qPor(Q(4), qPor(a, c)))), s = D.n >= 0n ? qRaiz(D, 2) : null;
      if (!s) return null;
      var dec = n.l.some(function (t) { return factores(t).dec; });
      var fs = [s, qNeg(s)].map(function (z) { return qDiv(qSuma(qNeg(b), z), qPor(Q(2), a)); }).map(function (r) { return { k: "+", l: [P.v, pinta(num(qNeg(r), dec), C.prod)] }; });
      var l = s.n ? fs : [pot(fs[0], num(2))];
      if (qIgual(a, Q1)) return prod(l);
      if (qIgual(a, Q(-1))) return neg(prod(l));
      return a.n < 0n ? neg(prod([num(qNeg(a), dec)].concat(l))) : prod([num(a, dec)].concat(l));
    } },
    { id: "logPot", nombre: "Logaritmo de una potencia", color: C.prop, f: function (n) {
      if (!esLog(n) || !esPot(n.a)) return null;
      var s = signo(n.a.a), e = entero(n.a.b), u = n.a.a, aviso = null;
      if (s !== "+" && e !== null && e % 2 === 0) u = fun("abs", u);
      else if (s === "−" || s === "∄") return null;
      else if (s !== "+") aviso = positivo(u);
      return { n: prod([pinta(n.a.b, C.prop), fun(n.f, u, n.base)]), aviso: aviso };
    } },
    { id: "logProd", nombre: "Logaritmo de un producto", color: C.prop, f: function (n) {
      if (!esLog(n) || n.a.k !== "*" || n.a.l.some(function (t) { return signo(t) === "−" || signo(t) === "≤"; })) return null;
      return { n: plano(suma(n.a.l.map(function (t, i) { return i ? pinta(fun(n.f, t, n.base), C.prop) : fun(n.f, t, n.base); }))), aviso: avisos(n.a.l.map(function (t) { return positivo(t); })) };
    } },
    { id: "logCociente", nombre: "Logaritmo de un cociente", color: C.prop, f: function (n) {
      var a = n.a;
      if (!esLog(n)) return null;
      if (a.k === "n" && !a.dec && a.v.d !== 1n) a = { a: num(Q(a.v.n)), b: num(Q(a.v.d)), k: "/" };
      if (a.k !== "/" || signo(a.a) === "−" || signo(a.b) === "−") return null;
      return { n: plano(suma([fun(n.f, a.a, n.base), pinta(neg(fun(n.f, a.b, n.base)), C.prop)])), aviso: avisos([positivo(a.a), positivo(a.b)]) };
    } },
    { id: "logJuntar", nombre: "Juntar los logaritmos en uno", color: C.prop, f: function (n) {
      if (n.k !== "+") return null;
      var q = n.l.map(function (t) { var m = t.k === "neg", a = m ? t.a : t; return esLog(a) ? { m: m, L: a, k: clave(baseLog(a)) } : null; });
      var k = (q.filter(Boolean)[0] || {}).k, mios = q.filter(function (z) { return z && z.k === k; });
      if (mios.length < 2) return null;
      var arr = mios.filter(function (z) { return !z.m; }), aba = mios.filter(function (z) { return z.m; }), L = mios[0].L, arg = function (z) { return z.L.a; }, r;
      if (!arr.length) r = neg(fun(L.f, prod(aba.map(arg)), L.base));
      else r = fun(L.f, aba.length ? sobre(prod(arr.map(arg)), prod(aba.map(arg))) : prod(arr.map(arg)), L.base);
      var puesto = false;
      return { n: suma(n.l.map(function (t, i) { if (mios.indexOf(q[i]) < 0) return t; if (puesto) return null; puesto = true; return pinta(r, C.prop); }).filter(Boolean)),
        aviso: avisos(mios.map(function (z) { return positivo(z.L.a); })) };
    } },
    { id: "inversas", nombre: "Cancelar operaciones inversas", color: C.prop, f: function (n) {
      if (esLog(n) && esPot(n.a) && igual(n.a.a, baseLog(n))) return pinta(n.a.b, C.prop);
      if (esPot(n) && esLog(n.b) && igual(n.a, baseLog(n.b))) return { n: pinta(n.b.a, C.prop), aviso: positivo(n.b.a) };
      if (esPot(n) && n.a.k === "r" && entero(n.b) === n.a.i) return { n: pinta(n.a.a, C.prop), aviso: n.a.i % 2 ? null : positivo(n.a.a, "≥") };
      if (n.k === "r" && esPot(n.a) && entero(n.a.b) === n.i) {
        var u = n.a.a, s = signo(u);
        return pinta(n.i % 2 || s === "+" || s === "≥" ? u : fun("abs", u), C.prop);
      }
      return null;
    } },
    { id: "sinModulo", nombre: "Quitar el valor absoluto", color: C.prop, f: function (n) {
      if (n.k !== "f" || n.f !== "abs") return null;
      var s = signo(n.a);
      return s === "+" || s === "≥" ? n.a : s === "−" || s === "≤" ? opuesto(n.a) : null;
    } },
    { id: "decimales", nombre: "Calcular con decimales", color: C.dato, aprox: true, f: function (n, padre) {
      if (!esConst(n) || padre && esConst(padre)) return null;
      var u = n.k === "neg" ? n.a : n;
      if (u.k === "n" && (u.dec || u.v.d === 1n)) return null;
      var v = val(n), r = redondear(v);
      return r && { n: pinta(r, C.dato), inexacto: !cerca(val(r), v, 1e-12) };
    } },
  ];
  // con hasta cuatro decimales (o cuatro cifras, si es muy chico)
  function redondear(v) {
    if (!isFinite(v) || Math.abs(v) >= 1e15) return null;
    var a = Math.abs(v), dg = a >= 0.01 || !a ? 4 : Math.min(20, 3 - Math.floor(Math.log10(a)));
    var p = a.toFixed(dg).split(".");
    return num(Q(BigInt((v < 0 ? "-" : "") + p[0] + p[1]), 10n ** BigInt(dg)), true);
  }
  // una cuenta entre números, o con 0 y 1 y los signos: el resultado, o null
  function calcular(n) {
    var chico = function (q) { return String(q.n).length <= 13 && String(q.d).length <= 13 ? q : null; }, e, q, s, r;
    if (n.k === "neg") return n.a.k === "neg" ? n.a.a : esCero(n.a) ? n.a : null;
    if (n.k === "*") {
      if (n.l.some(esCero)) return num(0);
      var ns = n.l.filter(esNum), otros = n.l.filter(function (t) { return !esNum(t); }), negs = n.l.filter(function (t) { return t.k === "neg"; }).length;
      if (ns.length < 2 && !negs && !ns.some(esUno)) return null;
      q = ns.reduce(function (a, t) { return qPor(a, valorNum(t)); }, Q1);
      otros = otros.map(function (t) { if (t.k !== "neg") return t; q = qNeg(q); return t.a; });
      if (!chico(q)) return null;
      s = num(qAbs(q), ns.some(decNum));
      r = prod((esUno(s) && otros.length ? [] : [s]).concat(otros));
      return q.n < 0n ? neg(r) : r;
    }
    if (n.k === "/") {
      if (esCero(n.a) && !esCero(n.b)) return num(0);
      if (esUno(n.b)) return n.a;
      if (esNum(n.a) && esNum(n.b) && !esCero(n.b)) {
        q = qDiv(valorNum(n.a), valorNum(n.b));
        return chico(q) && num(q, decNum(n.a) || decNum(n.b));
      }
      return n.b.k === "neg" ? (esUno(n.b.a) ? opuesto(n.a) : n.a.k === "neg" ? sobre(n.a.a, n.b.a) : neg(sobre(n.a, n.b.a))) : null;
    }
    if (n.k === "^") {
      if (esUno(n.b)) return n.a;
      if (esUno(n.a) || esCero(n.b) && !esCero(n.a)) return num(1);
      e = entero(n.b);
      if (e === null || esCero(n.a) && e <= 0) return null;
      if (esNum(n.a)) { q = valorNum(n.a); if (Math.abs(e) * String(q.n > q.d ? q.n : q.d).length > 60) return null; q = chico(qPot(q, e)); return q && num(q, decNum(n.a)); }
      return n.a.k === "neg" ? (e % 2 ? neg(pot(n.a.a, n.b)) : pot(n.a.a, n.b)) : null;
    }
    if (n.k === "r" && esNum(n.a)) {
      q = valorNum(n.a);
      if (q.n < 0n && n.i % 2 === 0) return null;
      r = qRaiz(qAbs(q), n.i);
      return r && num(q.n < 0n ? qNeg(r) : r, decNum(n.a));
    }
    if (n.k === "f") {
      if (n.f === "abs") return esNum(n.a) ? (n.a.k === "neg" ? n.a.a : n.a) : null;
      if (esLog(n)) {
        if (esUno(n.a)) return num(0);
        if (igual(n.a, baseLog(n))) return num(1);
        if (n.a.k === "n" && esNum(baseLog(n))) for (e = -20; e <= 20; e++) if (e && qIgual(qPot(baseLog(n).v, e), n.a.v)) return num(e);
        return null;
      }
      return esCero(n.a) ? num(n.f === "cos" ? 1 : 0) : null;
    }
    return null;
  }

  // ------------------------------------------------------------ dónde se aplica cada una
  function enRuta(n, ruta) { return ruta.reduce(function (q, i) { return hijos(q)[i]; }, n); }
  function poner(n, ruta, x) {
    if (!ruta.length) return x;
    return conHijos(n, hijos(n).map(function (h, i) { return i === ruta[0] ? poner(h, ruta.slice(1), x) : h; }));
  }
  // aplica la regla a un nodo y controla el resultado con números
  function probar(regla, n, padre, E) {
    var r;
    try { r = regla.f(n, padre, E); } catch (e) { if (e && e.msjEx) return null; throw e; }
    if (!r) return null;
    if (!r.n) r = { n: r };
    var nuevo = ordenar(limpio(r.n));
    if (textoDe(items(nuevo)) === textoDe(items(limpio(n)))) return null; // no se vería ningún cambio
    if (!regla.aprox) { var d = diferencia(n, nuevo); if (d && !d.nada) return null; }
    return r;
  }
  // todos los lugares, de adentro hacia afuera: [{ i: miembro, ruta, t: texto }]
  function sitios(regla, E, nodos) {
    var res = [];
    E.m.forEach(function (m, i) {
      (function ver(n, ruta, padre) {
        hijos(n).forEach(function (h, j) { ver(h, ruta.concat(j), n); });
        if (probar(regla, n, padre, E)) res.push(nodos ? { i: i, ruta: ruta, n: n } : { i: i, ruta: ruta });
      })(m, [], null);
    });
    return res;
  }
  // donde: undefined (en todos los lugares) o el número de lugar
  function aplicarRegla(regla, E, donde) {
    var ss = sitios(regla, E), M = E.m.slice(), A = E.m.slice(), av = [], hechas = [], inexacto = false;
    if (!ss.length) falla("Acá no hay dónde «" + regla.nombre.toLowerCase() + "»");
    if (donde !== undefined && donde !== null) { if (!ss[donde]) falla("Ese lugar ya no está en la expresión"); ss = [ss[donde]]; }
    ss.forEach(function (s) {
      var dentro = hechas.some(function (h) { return h.i === s.i && s.ruta.every(function (x, k) { return h.ruta[k] === x; }); });
      if (dentro && !regla.anidada) return;
      var padre = s.ruta.length ? enRuta(M[s.i], s.ruta.slice(0, -1)) : null, r = probar(regla, enRuta(M[s.i], s.ruta), padre, E);
      if (!r) return;
      var a = dentro ? probar(regla, enRuta(A[s.i], s.ruta), null, E) : r;
      if (a && a.antes) A[s.i] = poner(A[s.i], s.ruta, a.antes);
      M[s.i] = poner(M[s.i], s.ruta, r.n);
      if (r.aviso) av.push(r.aviso);
      if (r.inexacto) inexacto = true;
      hechas.push(s);
    });
    var rel = E.r.map(function (q) { return inexacto && q === "=" ? "≈" : q; });
    return { E: { m: M.map(ordenar), r: rel }, antes: { m: A, r: E.r }, nota: [regla.nombre].concat(av.length ? ["(" + avisos(av) + ")"] : []), color: regla.color, inexacto: inexacto };
  }

  // ------------------------------------------------------------ propiedad uniforme
  var VUELTA = { "<": ">", ">": "<", "≤": "≥", "≥": "≤", "=": "=", "≈": "≈" };
  function darVuelta(r) { return r.map(function (q) { return VUELTA[q]; }); }
  function esIgualdad(E) { return E.r.every(function (q) { return q === "=" || q === "≈"; }); }
  function miembros(E) { return E.m.length === 3 ? "en los tres miembros" : "en ambos miembros"; }
  var CAMBIA = "cambia el sentido de la desigualdad";
  var OPS = {
    sumar: { nombre: "Sumar", signo: "+", dato: true, f: function (E, d) {
      return { m: E.m.map(function (n) { var l = n.k === "+" ? n.l : esCero(n) ? [n] : [n]; return { k: "+", l: l.concat(d.k === "+" ? d.l.map(function (t) { return pinta(t, C.suma); }) : [pinta(d, C.suma)]) }; }), nota: "Sumar " + texto(d) + " " + miembros(E), color: C.suma };
    } },
    restar: { nombre: "Restar", signo: "−", dato: true, f: function (E, d) {
      return { m: E.m.map(function (n) { return { k: "+", l: (n.k === "+" ? n.l : [n]).concat([pinta(neg(d), C.suma)]) }; }), nota: "Restar " + texto(d) + " " + miembros(E), color: C.suma };
    } },
    multiplicar: { nombre: "Multiplicar por", signo: "·", dato: true, f: function (E, d) {
      var s = factorUniforme(E, d, "multiplicar");
      return { m: E.m.map(function (n) { return { k: "*", l: [pinta(d, C.prod)].concat(partes(n)) }; }), vuelta: s.vuelta, nota: "Multiplicar por " + texto(d) + " " + miembros(E), mas: s.mas, color: C.prod };
    } },
    dividir: { nombre: "Dividir por", signo: "/", dato: true, f: function (E, d) {
      var s = factorUniforme(E, d, "dividir");
      return { m: E.m.map(function (n) { return { k: "/", a: n, b: pinta(d, C.prod) }; }), vuelta: s.vuelta, nota: "Dividir por " + texto(d) + " " + miembros(E), mas: s.mas, color: C.prod };
    } },
    elevar: { nombre: "Elevar a la", signo: "^", dato: true, f: function (E, d) {
      var e = entero(d), ss = E.m.map(signo), des = !esIgualdad(E), mas = null, vuelta = false;
      if (e === 0) falla("Elevar a la 0 deja 1 " + (des ? "en los dos lados" : "= 1") + ": se pierde la expresión");
      if (e === null) falla("El exponente tiene que ser un número entero. Para sacar una raíz, usá «raíz»");
      var mayores = ss.every(function (s) { return /[+≥0]/.test(s || "?"); }), menores = ss.every(function (s) { return /[−≤0]/.test(s || "?"); });
      if (e < 0) {
        E.m.forEach(function (n) { if (signo(n) === "0") falla("0 no se puede elevar a un exponente negativo"); });
        if (des && !mayores && !menores) falla("Para elevar a la " + texto(d) + " una desigualdad hay que saber que todos los miembros tienen el mismo signo");
        vuelta = des && (mayores || e % 2 !== 0);
        mas = avisos(E.m.map(noCero));
      } else if (e % 2 === 0) {
        if (des && !mayores && !menores) falla("Con exponente par, una desigualdad solo se conserva si se sabe que todos los miembros son positivos (o cero): −3 < 2, pero 9 > 4");
        vuelta = des && !mayores;
        if (!des && !mayores) mas = "puede agregar soluciones: verificar al final";
      }
      return { m: E.m.map(function (n) { return pot(n, pinta(d, C.prop)); }), vuelta: vuelta, mas: mas, nota: (e === 2 ? "Elevar al cuadrado " : e === 3 ? "Elevar al cubo " : "Elevar a la " + texto(d) + " ") + miembros(E), color: C.prop };
    } },
    raiz: { nombre: "Raíz", signo: "√", dato: "2", f: function (E, d) {
      var i = entero(d);
      if (!i || i < 2 || i > 20) falla("El índice de la raíz tiene que ser un entero de 2 en adelante");
      if (i % 2 === 0) E.m.forEach(function (n) { if (/[−≤]/.test(signo(n) || "")) falla(texto(n) + " es negativo: no tiene raíz de índice par en ℝ"); });
      return { m: E.m.map(function (n) { return pinta({ k: "r", a: Object.assign({ col: "#1e1e1e" }, n), i: i }, C.prop); }), mas: i % 2 ? null : avisos(E.m.map(function (n) { return positivo(n, "≥"); })),
        nota: (i === 2 ? "Raíz cuadrada " : i === 3 ? "Raíz cúbica " : "Raíz de índice " + i + " ") + miembros(E), color: C.prop };
    } },
    log: { nombre: "Logaritmo", signo: "log", dato: "10", f: function (E, d) {
      var b = val(d);
      if (!esConst(d) || !(b > 0) || Math.abs(b - 1) < 1e-13) falla("La base del logaritmo tiene que ser un número positivo distinto de 1");
      E.m.forEach(function (n) { if (/[−≤0]/.test(signo(n) || "")) falla("No se puede aplicar logaritmo: " + texto(n) + (signo(n) === "0" ? " es 0" : " es negativo") + ", y solo tienen logaritmo los números positivos"); });
      var ln = d.k === "c" && d.c === "e", base = ln || igual(d, num(10)) ? null : d;
      return { m: E.m.map(function (n) { return pinta(fun(ln ? "ln" : "log", Object.assign({ col: "#1e1e1e" }, n), base), C.log); }), vuelta: b < 1 && !esIgualdad(E), porque: "la base es menor que 1",
        mas: avisos(E.m.map(function (n) { return positivo(n); })), nota: "Aplicar logaritmo " + (ln ? "natural " : base ? "en base " + texto(d) + " " : "") + miembros(E), color: C.log };
    } },
    exponencial: { nombre: "Potencia de base", signo: "bˣ", dato: true, f: function (E, d) {
      var b = val(d);
      if (!esConst(d) || !(b > 0) || Math.abs(b - 1) < 1e-13) falla("La base tiene que ser un número positivo distinto de 1");
      return { m: E.m.map(function (n) { return pot(pinta(d, C.log), n); }), vuelta: b < 1 && !esIgualdad(E), porque: "la base es menor que 1", nota: "Escribir como exponente de " + texto(d) + " " + miembros(E), color: C.log };
    } },
    funcion: { nombre: "Aplicar la función", signo: "f(x)", libre: true, f: function (E, txt) {
      var F = leerFuncion(txt), des = !esIgualdad(E), ss = E.m.map(signo);
      E.m.forEach(function (n) {
        if (!esConst(n)) return;
        var W = {}; W[F.v] = val(n);
        if (!isFinite(val(F.n, W))) falla("No se puede aplicar: " + F.nombre + " no está definida en " + texto(n));
      });
      // si se sabe el signo de los miembros, alcanza con mirar la función ahí (x² con x > 0)
      var lado = ss.every(function (s) { return /[+≥0]/.test(s || "?"); }) ? 1 : ss.every(function (s) { return /[−≤0]/.test(s || "?"); }) ? -1 : 0;
      var S = estudiar(F, lado, ss.every(function (s) { return s === "+" || s === "−"; })), mas = [];
      if (S.constante) falla(F.nombre + " es constante: quedaría lo mismo en los dos lados y se pierde la información");
      if (des && !S.sentido) falla(F.texto + " no conserva el orden ni lo invierte siempre, así que no se puede aplicar a una desigualdad" + (S.ejemplo ? ". Por ejemplo, " + S.ejemplo : ""));
      if (!des && S.repite) mas.push("puede agregar soluciones: verificar al final");
      // en una igualdad con un miembro constante, las soluciones están donde la función existe
      var fuera = S.huecos && (des || !E.m.some(esConst));
      if (fuera) mas.push("falta mirar aparte dónde " + F.nombre + " no está definida");
      return { m: E.m.map(function (n) { return pinta(reemplazar(F.n, Object.assign({ col: "#1e1e1e" }, n)), C.log); }), vuelta: des && S.sentido < 0, porque: F.nombre + " es decreciente",
        mas: mas.join("; ") || null, fuera: fuera, nota: "Aplicar " + F.texto + " " + miembros(E), color: C.log };
    } },
  };
  function reemplazar(n, x) { return n.k === "v" ? x : mapa(n, function (h) { return reemplazar(h, x); }); }
  // «f(x) = x² + 1», «x² + 1» o «sen» -> { n: árbol, v: su variable, nombre: "f(x)", texto }
  function leerFuncion(txt) {
    var t = String(txt || "").trim(), m = /^([A-Za-z])\s*\(\s*([A-Za-z])\s*\)\s*=\s*(.*)$/.exec(t), f = m ? m[1] : "f", v = m ? m[2] : null;
    if (m) t = m[3];
    if (!t.trim()) falla("Falta escribir la función: por ejemplo, f(x) = x² + 1");
    if (/^(sen|sin|cos|tan|tg|ln|log|abs|exp)$/i.test(t)) t = t.toLowerCase() + "(" + (v || "x") + ")";
    if (/[=<>≤≥]/.test(t)) falla("La función se escribe f(x) = x² + 1, con un solo «=»");
    var n = leer(t), vs = variables(n);
    if (vs.length > 1 || v && vs.length && vs[0] !== v) falla("La función tiene que depender solo de " + (v || "una variable"));
    if (!vs.length) falla(texto(n) + " es constante: quedaría lo mismo en los dos lados y se pierde la información");
    return { n: n, v: vs[0], nombre: f + "(" + vs[0] + ")", texto: f + "(" + vs[0] + ") = " + texto(n) };
  }
  // cómo es la función, mirando muchos valores (no es una demostración): sentido 1 creciente,
  // −1 decreciente, 0 ninguno; repite: toma dos veces un mismo valor; huecos: no existe en algún lugar
  function estudiar(F, lado, sinCero) {
    var W = {}, f = function (x) { W[F.v] = x; return val(F.n, W); }, P = [], i, x;
    for (i = -600; i <= 600; i++) P.push(i / 20);
    for (x = 32; x < 1e4; x *= 1.1) { P.push(x); P.unshift(-x); }
    P = P.filter(function (p) { return (!lado || p * lado >= 0) && !(sinCero && p === 0); }).map(function (p) { return { x: p, y: f(p) }; });
    var R = { sentido: 0, repite: false, huecos: false, constante: false, ejemplo: null }, sube = null, baja = null, llano = false, tramos = [], medio;
    P.forEach(function (p, j) {
      var a = P[j - 1], b = P[j + 1];
      if (isNaN(p.y) || !isFinite(p.y) && (!a || isFinite(a.y)) && (!b || isFinite(b.y))) R.huecos = true;
    });
    P = P.filter(function (p) { return isFinite(p.y); });
    if (!P.length) falla(F.nombre + " no está definida para los valores que pueden tomar los miembros");
    for (i = 1; i < P.length; i++) {
      var p = P[i - 1], q = P[i], tol = 1e-11 * Math.max(Math.abs(p.y), Math.abs(q.y));
      if (q.y - p.y > tol) sube = sube || [p, q]; else if (p.y - q.y > tol) baja = baja || [p, q]; else if (Math.abs(p.x) <= 5) llano = true;
    }
    if (!sube && !baja) { R.constante = true; return R; }
    if (!(sube && baja) && !llano) R.sentido = sube ? 1 : -1;
    // un salto por el infinito (1/x en 0) no es un cruce: ahí la función no existe
    function cruza(p, q, c) {
      var a = p.x, b = q.x, ya = p.y - c;
      if (ya * (q.y - c) >= 0) return false;
      for (var k = 0; k < 60; k++) { medio = (a + b) / 2; var y = f(medio) - c; if (!isFinite(y)) { R.huecos = true; return false; } if (ya * y > 0) a = medio; else b = medio; }
      if (Math.abs(f(a) - f(b)) > 1e-3 * (1 + Math.abs(p.y) + Math.abs(q.y))) { R.huecos = true; return false; }
      return true;
    }
    for (i = 1; i < P.length; i++) cruza(P[i - 1], P[i], 0);
    if (!R.sentido) {
      R.repite = llano;
      for (var j = 0; j < P.length && !R.repite; j += Math.max(1, Math.floor(P.length / 60))) {
        var c = P[j].y + 1e-7 * (1 + Math.abs(P[j].y)), n = 0;
        for (i = 1; i < P.length && n < 2; i++) if (cruza(P[i - 1], P[i], c)) n++;
        R.repite = n > 1;
      }
      // dos valores donde se ve que no conserva el orden y otros dos donde no lo invierte
      var E = [-3, -2, -1, 0, 1, 2, 3, 4].filter(function (z) { return (!lado || z * lado >= 0) && isFinite(f(z)); }), cre = null, dec = null;
      E.forEach(function (a) { E.forEach(function (b) { if (a >= b) return; var d = f(b) - f(a); if (d > 1e-9) cre = cre || [a, b]; if (d < -1e-9) dec = dec || [a, b]; }); });
      var fn = F.nombre.charAt(0), decir = function (s) { return s.map(function (z) { return fn + "(" + nroTexto(z) + ") = " + nroTexto(f(z)); }).join(" y "); };
      if (cre && dec) R.ejemplo = nroTexto(dec[0]) + " < " + nroTexto(dec[1]) + " da " + decir(dec) + ", pero " + nroTexto(cre[0]) + " < " + nroTexto(cre[1]) + " da " + decir(cre);
    }
    return R;
  }
  function factorUniforme(E, d, verbo) {
    var s = signo(d), des = !esIgualdad(E);
    if (s === "∄") falla(texto(d) + " no existe en los números reales");
    if (s === "0" || !esConst(d) && esCero(limpio(d))) falla(verbo === "dividir" ? "No se puede dividir por 0" : "Multiplicar por 0 deja 0 en los dos lados: se pierde la información");
    if (des && s !== "+" && s !== "−") falla("No se sabe si " + texto(d) + " es positivo o negativo, y de eso depende el sentido de la desigualdad. Probá restar para dejar un miembro en 0");
    var mas = esConst(d) ? null : s === "+" || s === "−" ? null : verbo === "dividir" ? "si " + texto(d) + " ≠ 0; el caso = 0 se mira aparte" : "puede agregar soluciones: verificar " + texto(d) + " ≠ 0";
    return { vuelta: des && s === "−", mas: mas };
  }
  function aplicarOp(id, E, dato) {
    var op = OPS[id], d = null;
    if (!E.r.length) falla("Para operar en ambos miembros hace falta una igualdad o una desigualdad");
    if (op.libre) d = dato;
    else if (op.dato) {
      var t = String(dato === undefined || dato === null || dato === "" ? (typeof op.dato === "string" ? op.dato : "") : dato);
      if (!t.trim()) falla("Falta escribir con qué: por ejemplo, «" + op.nombre.toLowerCase() + " 2»");
      d = leer(t);
      if (esConst(d) && isNaN(val(d))) falla(texto(d) + " no existe en los números reales");
    }
    var R = op.f(E, d), nota = [R.nota];
    if (R.vuelta) nota.push("(" + (R.porque || (signo(d) === "−" ? texto(d) + " < 0" : "por el signo")) + ": " + CAMBIA + ")");
    if (R.mas) nota.push("(" + R.mas + ")");
    return { E: { m: R.m.map(ordenar), r: R.vuelta ? darVuelta(E.r) : E.r }, antes: E, nota: nota, color: R.color,
      pierde: id === "dividir" && !!R.mas, fuera: !!R.fuera, agrega: id !== "dividir" && /^puede agregar/.test(R.mas || "") };
  }
  // «sumar 2 en ambos miembros», «+2», «· (−1)», «dividir por log(0,99)», «ln», «√»...
  var FRASES = [
    [/^(?:aplicar\s+)?(?:(?:la\s+)?funci[oó]n\s+)?([a-z]\s*\(\s*[a-z]\s*\)\s*=.*)$/i, "funcion"], [/^(?:aplicar\s+)?(?:la\s+)?funci[oó]n\s+(.+)$/i, "funcion"],
    [/^(?:aplicar\s+)?(?:el\s+)?seno?$/i, "funcion", "sen"], [/^(?:aplicar\s+)?(?:el\s+)?cos(?:eno)?$/i, "funcion", "cos"], [/^(?:aplicar\s+)?(?:la\s+)?(?:tg|tan|tangente)$/i, "funcion", "tg"],
    [/^(?:(?:aplicar|tomar)\s+)?(?:el\s+)?(?:abs|m[oó]dulo|valor\s+absoluto)$/i, "funcion", "abs"],
    [/^(?:sumar(?:le)?|sumo|suma|\+)\s*(.*)$/i, "sumar"], [/^(?:restar(?:le)?|resto|resta|[-−–])\s*(.*)$/i, "restar"],
    [/^(?:multiplicar|multiplico|multiplica|[·*×])\s*(?:por\s+)?(.*)$/i, "multiplicar"], [/^(?:dividir|divido|divide|[\/÷:])\s*(?:por\s+|entre\s+)?(.*)$/i, "dividir"],
    [/^(?:elevar|elevo)\s+al\s+cuadrado$/i, "elevar", "2"], [/^(?:elevar|elevo)\s+al\s+cubo$/i, "elevar", "3"], [/^(?:elevar|elevo|\^)\s*(?:a\s+la\s+|a\s+)?(.*)$/i, "elevar"],
    [/^(?:(?:sacar|aplicar|tomar)\s+)?ra[ií]z(?:\s+cuadrada)?$/i, "raiz", "2"], [/^(?:(?:sacar|aplicar|tomar)\s+)?ra[ií]z\s+c[uú]bica$/i, "raiz", "3"], [/^√$/, "raiz", "2"], [/^∛$/, "raiz", "3"],
    [/^(?:(?:sacar|aplicar|tomar)\s+)?ra[ií]z\s+(?:de\s+[ií]ndice\s+)?(\d+)$/i, "raiz"],
    [/^(?:(?:sacar|aplicar|tomar)\s+)?(?:ln|logaritmo\s+natural|logaritmo\s+neperiano)$/i, "log", "e"], [/^(?:(?:sacar|aplicar|tomar)\s+)?(?:log|logaritmo)$/i, "log", "10"],
    [/^(?:(?:sacar|aplicar|tomar)\s+)?(?:log(?:aritmo)?\s+(?:en|de)\s+base\s+|log\s*_?\s*)(.+)$/i, "log"],
    [/^(?:exponencial|potencia)\s+(?:de|en)\s+base\s+(.+)$/i, "exponencial"], [/^(?:exponente|escribir\s+como\s+exponente)\s+de\s+(.+)$/i, "exponencial"],
  ];
  function leerOperacion(txt) {
    var t = String(txt || "").trim().replace(/\s+(?:en|a)\s+(?:ambos|los\s+(?:dos|tres))(?:\s+(?:miembros|lados))?\.?$/i, "").replace(/\s+(?:miembro\s+a\s+miembro)$/i, "").trim();
    if (!t) falla("Escribí una operación: sumar 2, dividir por −1, logaritmo…");
    t = t.replace(/log\s*([₀-₉]+)$/, function (_, s) { return "log " + s.replace(/./g, function (c) { return SUBS.indexOf(c); }); });
    for (var i = 0; i < FRASES.length; i++) {
      var m = FRASES[i][0].exec(t);
      if (m) return { a: FRASES[i][1], d: FRASES[i][2] || (m[1] || "").trim() };
    }
    return falla("No se entiende la operación. Se puede sumar, restar, multiplicar, dividir, elevar, sacar raíz, aplicar logaritmo o cualquier función: f(x) = x² + 1");
  }

  // ------------------------------------------------------------ acciones sobre toda la relación
  // casos(E) -> lista de { t: texto del botón, E: el estado nuevo, nota }
  var GLOBALES = [
    { id: "intercambiar", nombre: "Intercambiar los miembros", color: C.dato, casos: function (E) {
      return E.r.length === 1 ? [{ E: { m: [E.m[1], E.m[0]], r: darVuelta(E.r) }, nota: "Intercambiar los miembros" }] : [];
    } },
    { id: "exponentes", nombre: "Igualar los exponentes", color: C.prop, casos: function (E) {
      if (!E.r.length || !E.m.every(function (n) { return esPot(n) && igual(n.a, E.m[0].a); }) || !esConst(E.m[0].a)) return [];
      var b = val(E.m[0].a), des = !esIgualdad(E);
      if (!(b > 0) || Math.abs(b - 1) < 1e-13) return [];
      return [{ t: des ? "Comparar los exponentes" : null, E: { m: E.m.map(function (n) { return pinta(n.b, C.prop); }), r: b < 1 && des ? darVuelta(E.r) : E.r }, nota: [des ? "Misma base: comparar los exponentes" : "Misma base: igualar los exponentes"].concat(b < 1 && des ? ["(la base es menor que 1: " + CAMBIA + ")"] : []) }];
    } },
    { id: "argumentos", nombre: "Igualar los argumentos", color: C.log, casos: function (E) {
      if (!E.r.length || !E.m.every(function (n) { return esLog(n) && igual(baseLog(n), baseLog(E.m[0])); })) return [];
      var b = val(baseLog(E.m[0])), des = !esIgualdad(E), av = avisos(E.m.map(function (n) { return positivo(n.a); }));
      return [{ t: des ? "Comparar los argumentos" : null, E: { m: E.m.map(function (n) { return pinta(n.a, C.log); }), r: b < 1 && des ? darVuelta(E.r) : E.r }, nota: ["Mismo logaritmo: " + (des ? "comparar" : "igualar") + " los argumentos"].concat(b < 1 && des ? ["(la base es menor que 1: " + CAMBIA + ")"] : [], av ? ["(" + av + ")"] : []) }];
    } },
    { id: "modulo", nombre: "Separar el valor absoluto", color: C.prop, casos: function (E) {
      var A = E.m[0], B = E.m[1], q = E.r[0];
      if (E.r.length !== 1 || A.k !== "f" || A.f !== "abs" || !esConst(B) || !(val(B) >= 0)) return [];
      var u = A.a, mB = pinta(opuesto(B), C.prop), cB = pinta(B, C.prop);
      if (q === "<" || q === "≤") return [{ t: "Escribir sin valor absoluto", E: { m: [mB, u, cB], r: [q, q] }, nota: "|a| " + q + " b equivale a −b " + q + " a " + q + " b" }];
      if (esCero(B)) return q === "=" || q === "≈" ? [{ t: "Escribir sin valor absoluto", E: { m: [u, B], r: [q] }, nota: "|a| = 0 solo si a = 0" }] : [];
      return [{ E: { m: [u, cB], r: [q] }, nota: "Primer caso del valor absoluto" }, { E: { m: [u, mB], r: darVuelta([q]) }, nota: "Segundo caso del valor absoluto" }];
    } },
    { id: "producto", nombre: "Producto igual a 0", color: C.prod, casos: function (E) {
      if (E.r.length !== 1 || E.r[0] !== "=" || !esCero(E.m[1])) return [];
      var A = E.m[0].k === "neg" ? E.m[0].a : E.m[0], fs = partes(A).filter(function (t) { return !esConst(t); });
      if (partes(A).length < 2 && !(esPot(A) && entero(A.b) > 0)) return [];
      return fs.map(function (t) {
        return { E: { m: [pinta(esPot(t) && entero(t.b) > 0 ? t.a : t, C.prod), E.m[1]], r: E.r }, nota: fs.length > 1 ? ["Un producto es 0 si alguno de sus factores es 0", "(seguir con uno de los factores)"] : "Un producto es 0 si alguno de sus factores es 0" };
      });
    } },
    { id: "naturales", nombre: "Buscar el natural", color: C.dato, casos: function (E) {
      var A = E.m[0], B = E.m[1], q = E.r[0];
      if (E.r.length !== 1 || esIgualdad(E) || A.k !== "v" || !/^[nmk]$/.test(A.v) || !esConst(B)) return [];
      var v = val(B), ent = Math.abs(v - Math.round(v)) < 1e-9, r;
      if (!isFinite(v) || Math.abs(v) > 1e14 || ent && /[≤≥]/.test(q)) return [];
      if (ent) v = Math.round(v);
      r = /[>≥]/.test(q) ? (ent ? v + 1 : Math.ceil(v)) : ent ? v - 1 : Math.floor(v);
      return [{ E: { m: [A, pinta(num(Q(BigInt(r))), C.dato)], r: [/[>≥]/.test(q) ? "≥" : "≤"] }, nota: A.v + " es natural: " + (/[>≥]/.test(q) ? "el primero que cumple es " : "el último que cumple es ") + r }];
    } },
  ];

  // ------------------------------------------------------------ escribir el renglón siguiente
  function nroTexto(v) { return texto(redondear(v) || num(0)); }
  function donde(W) { return Object.keys(W).map(function (v) { return v + " = " + nroTexto(W[v]); }).join(", "); }
  function reescribir(E, txt) {
    var N = leerEstado(txt), nom = ["izquierdo", "derecho"];
    if (N.m.length !== E.m.length) falla(E.r.length ? "Tiene que tener " + E.m.length + " miembros, como el renglón anterior" : "Tiene que ser una expresión sola, sin «" + N.r[0] + "»");
    if (textoEstado(N) === textoEstado(E)) falla("Es igual al renglón anterior");
    var dif = N.m.map(function (n, i) { return diferencia(E.m[i], n); }), mismas = N.r.every(function (q, i) { return q === E.r[i]; });
    var bien = function (nota, mas) { return { E: N, antes: E, nota: [nota].concat(mas ? ["(" + mas + ")"] : []), color: C.dato }; };
    if (dif.some(function (d) { return d && d.nada; })) falla("No se pudo comparar con el renglón anterior: no hay valores donde existan los dos");
    var iguales = dif.every(function (d) { return !d; });
    if (iguales && mismas) return bien("Reescribir la expresión");
    // redondeado a mano: log(0,01)/log(0,99) → 458,21
    var redondeo = N.m.every(function (n, i) { return !dif[i] || esConst(n) && esConst(E.m[i]) && cerca(val(n), val(E.m[i]), 1e-3); });
    if (redondeo && N.r.every(function (q, i) { return q === E.r[i] || q === "≈" && E.r[i] === "="; })) return bien("Calcular con decimales", "valor redondeado");
    if (!E.r.length) return falla("No es equivalente: " + contra(E.m[0], N.m[0], dif[0], "la expresión anterior", "la nueva"));
    if (E.r.length === 1) {
      if (!diferencia(E.m[0], N.m[1]) && !diferencia(E.m[1], N.m[0])) {
        if (N.r[0] === VUELTA[E.r[0]]) return bien("Intercambiar los miembros");
        falla("Al intercambiar los miembros, «" + E.r[0] + "» pasa a ser «" + VUELTA[E.r[0]] + "»");
      }
      // lo que se pasó de un miembro al otro: A′ − B′ = k · (A − B) con k constante
      var D = suma([E.m[0], neg(E.m[1])]), D2 = suma([N.m[0], neg(N.m[1])]), k = null, ok = true, hay = 0;
      pruebas(variables(D2, variables(D))).forEach(function (W) {
        var a = val(D, W), b = val(D2, W);
        if (!isFinite(a) || !isFinite(b) || Math.abs(a) < 1e-9) { if (isFinite(b) && isFinite(a) && Math.abs(b) > 1e-7) ok = false; return; }
        hay++;
        if (k === null) k = b / a; else if (!cerca(k, b / a, 1e-7)) ok = false;
      });
      if (ok && hay > 1 && Math.abs(k) > 1e-12) {
        var q = k < 0 ? VUELTA[E.r[0]] : E.r[0];
        if (N.r[0] === q) return bien("Operar en ambos miembros", k < 0 && !esIgualdad(E) ? CAMBIA : null);
        falla(k < 0 && N.r[0] === E.r[0] ? "Falta cambiar el sentido de la desigualdad: tiene que ser «" + q + "»" : "El signo tiene que ser «" + q + "»");
      }
    }
    if (iguales) falla("Los miembros están bien, pero cambió el signo de la relación");
    var i = dif.findIndex(Boolean), que = E.m.length === 2 ? "el miembro " + nom[i] : "el miembro n.º " + (i + 1);
    return falla("No coincide con el renglón anterior: " + contra(E.m[i], N.m[i], dif[i], que, "ahora") + ". Si hiciste una operación en ambos miembros, elegila más arriba");
  }
  function contra(A, B, d, a, b) {
    var W = donde(d.W);
    return (W ? "con " + W + ", " : "") + a + " " + (b === "ahora" ? "valía " : "vale ") + nroTexto(d.a) + " y " + b + " " + (b === "ahora" ? "vale " : "") + nroTexto(d.b);
  }

  // ------------------------------------------------------------ uso
  // el renglón como se dibuja: lo tachado por el paso que sigue y el color de lo que aplicó
  // el anterior (los dos árboles tienen la misma forma)
  function combinar(A, B) {
    var a = hijos(A), b = hijos(B), r = a.length && A.k === B.k && a.length === b.length ? conHijos(A, a.map(function (h, i) { return combinar(h, b[i]); })) : A;
    return B.col ? pinta(r, B.col) : r;
  }
  function renglones(R) {
    return R.estados.map(function (E, i) {
      var p = R.pasos[i];
      return { m: p ? E.m.map(function (n, j) { return combinar(p.antes.m[j], n); }) : E.m, r: E.r };
    });
  }
  function porId(l, id) { return l.filter(function (r) { return r.id === id; })[0]; }
  // acción: { a: id, d: dato, en: lugar }
  function aplicar(E0, acc) {
    var E = { m: E0.m.map(limpio), r: E0.r }, g = porId(GLOBALES, acc.a), r = porId(REGLAS, acc.a);
    if (acc.a === "reescribir") return reescribir(E, acc.d);
    if (OPS[acc.a]) return aplicarOp(acc.a, E, acc.d);
    if (r) return aplicarRegla(r, E, acc.en);
    if (!g) falla("No se conoce la acción «" + acc.a + "»");
    var c = g.casos(E)[acc.en || 0];
    if (!c) falla("Acá no se puede «" + g.nombre.toLowerCase() + "»");
    return { E: { m: c.E.m.map(ordenar), r: c.E.r }, antes: E, nota: [].concat(c.nota), color: g.color, caso: g.casos(E).length > 1 };
  }
  // lo que se puede hacer: [{ a, nombre, lugares: [texto] }] (con más de un lugar se puede elegir)
  function disponibles(E0) {
    var E = { m: E0.m.map(limpio), r: E0.r }, res = [];
    REGLAS.forEach(function (r) {
      var ss = sitios(r, E, true);
      if (ss.length) res.push({ a: r.id, nombre: r.nombre, lugares: ss.map(function (s) { return texto(s.n); }) });
    });
    GLOBALES.forEach(function (g) {
      var cs = g.casos(E);
      cs.forEach(function (c, i) { res.push({ a: g.id, en: i, nombre: cs.length > 1 ? "Seguir con " + textoEstado({ m: c.E.m.map(ordenar), r: c.E.r }) : c.t || g.nombre, lugares: [] }); });
    });
    return res;
  }
  // cómo quedó: { t: "despejada", v } · { t: "siempre" } · { t: "nunca" } · null
  function final(E) {
    if (!E.r.length) return null;
    var vs = E.m.reduce(function (r, n) { return variables(n, r); }, []);
    if (!vs.length) {
      var si = E.r.every(function (q, i) {
        var a = val(E.m[i]), b = val(E.m[i + 1]), ig = cerca(a, b, q === "≈" ? 1e-3 : 1e-10);
        return q === "=" || q === "≈" ? ig : q === "≤" ? a < b || ig : q === "≥" ? a > b || ig : !ig && (q === "<" ? a < b : a > b);
      });
      return { t: si ? "siempre" : "nunca" };
    }
    var i = E.m.length === 3 ? 1 : E.m.findIndex(function (n) { return n.k === "v"; });
    if (i < 0 || E.m[i].k !== "v" || E.m.some(function (n, j) { return j !== i && variables(n).indexOf(E.m[i].v) >= 0; })) return null;
    return { t: "despejada", v: E.m[i].v };
  }
  // cómo terminó todo el desarrollo, con lo que los pasos dejaron pendiente (dividir por algo
  // que puede ser 0 pierde soluciones; elevar al cuadrado las agrega; un caso no es todo)
  function cierre(R) {
    var f = R.error || !R.estados.length ? null : final(R.estados[R.estados.length - 1]), hay = function (k) { return R.pasos.some(function (p) { return p[k]; }); };
    if (!f) return null;
    var caso = hay("caso") ? "En este caso, " : "", may = function (t) { return caso ? caso + t : t.charAt(0).toUpperCase() + t.slice(1); };
    if (f.t === "despejada") f.texto = "Quedó despejada " + f.v + (hay("agrega") ? ": falta verificar en la expresión original" : hay("caso") ? ": falta el otro caso" : hay("pierde") ? ": falta mirar cuándo es 0 lo que se dividió" : hay("fuera") ? ": falta mirar dónde la función aplicada no está definida" : "") + ".";
    else if (f.t === "nunca") f.texto = may(hay("pierde") ? "es falso, pero se dividió por algo que puede ser 0: falta mirar ese caso." : hay("fuera") ? "es falso, pero falta mirar dónde la función aplicada no está definida." : "es falso: ningún valor la cumple.");
    else f.texto = may(hay("agrega") ? "es verdadero, pero un paso puede haber agregado soluciones: hay que verificar en la expresión original." : "es verdadero: se cumple siempre que la expresión exista.");
    return f;
  }
  // el desarrollo entero: { estados, pasos, error, en } (error: la acción n.º `en` no se puede hacer)
  function desarrollar(txt, acciones) {
    var R = { estados: [], pasos: [], error: null, en: -1 };
    try { R.estados.push(leerEstado(txt)); } catch (e) { if (!e || !e.msjEx) throw e; R.error = e.msjEx; return R; }
    for (var i = 0; i < (acciones || []).length; i++) {
      try { var p = aplicar(R.estados[i], acciones[i]); R.pasos.push(p); R.estados.push(p.E); }
      catch (e) { if (!e || !e.msjEx) throw e; R.error = e.msjEx; R.en = i; break; }
    }
    return R;
  }
  function intentar(f) { try { return { r: f() }; } catch (e) { if (!e || !e.msjEx) throw e; return { error: e.msjEx }; } }

  var API = {
    leer: leer, leerEstado: leerEstado, items: items, texto: texto, textoEstado: textoEstado, aplicar: aplicar, disponibles: disponibles, final: final, cierre: cierre,
    desarrollar: desarrollar, renglones: renglones, leerOperacion: leerOperacion, intentar: intentar, limpio: limpio, val: val, diferencia: diferencia, variables: variables,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (raiz) raiz.__pizarraExplorador = API;
})(typeof window !== "undefined" ? window : null);
