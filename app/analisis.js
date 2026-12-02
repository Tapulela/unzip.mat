// Analisis de funciones de variable real por familias, con cuentas exactas.
// Dada una formula (f(x) = 2x² − 3x + 1, (2x + 1)/(x − 3), 3·2^(x − 1) − 4,
// log₂(x + 1) − 3...) reconoce la familia y calcula:
//  - dominio (con una restriccion opcional), imagen,
//  - conjuntos de ceros, de positividad y de negatividad,
//  - intervalos de crecimiento y de decrecimiento,
//  - inyectividad (con un contraejemplo si no lo es) y sobreyectividad
//    respecto de un codominio (ℝ si no se da otro),
//  - elementos notables (vertice, asintotas, ordenada al origen, raices).
// Familias: constante, lineal, cuadratica, homografica (ax + b)/(cx + d),
// exponencial k·b^(αx + β) + v y logaritmica k·log_b(αx + β) + v.
// Los numeros son racionales exactos { n, d }; los valores que no son
// racionales (raices con √, logaritmos) se guardan como texto + aproximacion.
// No dibuja nada: lo usa el generador «Análisis de funciones» (generadores.js).
// Expone window.__pizarraAnalisis (y module.exports, para probar con node).
(function (raiz) {
  "use strict";

  function errar(m) { throw { msjAnalisis: m }; }

  // ------------------------------------------------------------ racionales
  function mcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function Q(n, d) {
    d = d === undefined ? 1 : d;
    if (!d) errar("División por cero");
    if (d < 0) { n = -n; d = -d; }
    var g = mcd(n, d);
    n = n / g || 0; d = d / g;
    if (Math.abs(n) > 1e12 || d > 1e12 || !isFinite(n)) errar("Los números son demasiado grandes");
    return { n: n, d: d };
  }
  function qSum(a, b) { return Q(a.n * b.d + b.n * a.d, a.d * b.d); }
  function qRes(a, b) { return Q(a.n * b.d - b.n * a.d, a.d * b.d); }
  function qMul(a, b) { return Q(a.n * b.n, a.d * b.d); }
  function qDiv(a, b) { if (!b.n) errar("División por cero"); return Q(a.n * b.d, a.d * b.n); }
  function qNeg(a) { return { n: -a.n || 0, d: a.d }; }
  function qCero(a) { return a.n === 0; }
  function qVal(a) { return a.n / a.d; }
  function qSigno(a) { return a.n > 0 ? 1 : a.n < 0 ? -1 : 0; }
  function qCmp(a, b) { var t = a.n * b.d - b.n * a.d; return t > 0 ? 1 : t < 0 ? -1 : 0; }
  function qAbs(a) { return a.n < 0 ? qNeg(a) : a; }
  function qEntero(a) { return a.d === 1; }
  function qPot(a, n) {
    var r = Q(1);
    for (var i = 0; i < Math.abs(n); i++) r = qMul(r, a);
    return n < 0 ? qDiv(Q(1), r) : r;
  }
  function qTexto(a) { return (a.n < 0 ? "−" : "") + Math.abs(a.n) + (a.d === 1 ? "" : "/" + a.d); }

  // √n con n entero >= 0 -> { k, m }: n = k²·m
  function raizEntera(n) {
    var k = 1, m = n;
    for (var i = Math.floor(Math.sqrt(n)); i > 1; i--) if (n % (i * i) === 0) { k = i; m = n / (i * i); break; }
    return { k: k, m: m };
  }

  // ---------------------------------------------------------------- valores
  // { q, n }: racional exacto; { num, den, n }: no racional (texto exacto
  // num/den, den puede faltar) con su aproximacion n.
  function V(q) { return { q: q, n: qVal(q) }; }
  function VS(num, den, n) { return { num: num, den: den || null, n: n }; }
  function vTexto(v) {
    if (v.q) return qTexto(v.q);
    if (!v.den) return v.num;
    return (/ /.test(v.num) ? "(" + v.num + ")" : v.num) + "/" + v.den;
  }
  function vIgual(a, b) {
    if (a.q && b.q) return qCmp(a.q, b.q) === 0;
    return Math.abs(a.n - b.n) <= 1e-9 * (1 + Math.abs(a.n));
  }
  function vCmp(a, b) {
    if (a.q && b.q) return qCmp(a.q, b.q);
    if (vIgual(a, b)) return 0;
    return a.n < b.n ? -1 : 1;
  }
  var INF = { inf: 1 }, MINF = { inf: -1 };

  // ------------------------------------------------- conjuntos de intervalos
  // intervalo: { a, b, ca, cb } con a/b valores o null (−∞ / ∞); conjunto:
  // lista ordenada de intervalos disjuntos. Un punto es [p, p].
  function iv(a, b, ca, cb) { return { a: a, b: b, ca: !!(a && ca), cb: !!(b && cb) }; }
  var REALES = [iv(null, null)];
  function punto(v) { return iv(v, v, true, true); }
  function vacio(I) {
    if (!I.a || !I.b) return false;
    var c = vCmp(I.a, I.b);
    return c > 0 || (c === 0 && !(I.ca && I.cb));
  }
  function esPunto(I) { return I.a && I.b && vCmp(I.a, I.b) === 0; }
  // extremo izquierdo mayor y derecho menor
  function interseca(I, J) {
    var a, ca, b, cb;
    if (!I.a) { a = J.a; ca = J.ca; } else if (!J.a) { a = I.a; ca = I.ca; } else {
      var c = vCmp(I.a, J.a);
      if (c > 0) { a = I.a; ca = I.ca; } else if (c < 0) { a = J.a; ca = J.ca; } else { a = I.a; ca = I.ca && J.ca; }
    }
    if (!I.b) { b = J.b; cb = J.cb; } else if (!J.b) { b = I.b; cb = I.cb; } else {
      var d = vCmp(I.b, J.b);
      if (d < 0) { b = I.b; cb = I.cb; } else if (d > 0) { b = J.b; cb = J.cb; } else { b = I.b; cb = I.cb && J.cb; }
    }
    var K = iv(a, b, ca, cb);
    return vacio(K) ? null : K;
  }
  // ordena y une los que se tocan
  function normalizar(L) {
    L = L.filter(function (I) { return !vacio(I); }).slice().sort(function (I, J) {
      if (!I.a) return J.a ? -1 : 0;
      if (!J.a) return 1;
      var c = vCmp(I.a, J.a);
      return c || (I.ca === J.ca ? 0 : I.ca ? -1 : 1);
    });
    var r = [];
    L.forEach(function (N) {
      var C = r[r.length - 1];
      if (C && (!C.b || !N.a || vCmp(N.a, C.b) < 0 || (vCmp(N.a, C.b) === 0 && (C.cb || N.ca)))) {
        if (!C.b) return;
        if (!N.b) { C.b = null; C.cb = false; return; }
        var c = vCmp(N.b, C.b);
        if (c > 0) { C.b = N.b; C.cb = N.cb; } else if (c === 0) C.cb = C.cb || N.cb;
        return;
      }
      r.push(iv(N.a, N.b, N.ca, N.cb));
    });
    return r;
  }
  function interConj(A, B) {
    var r = [];
    A.forEach(function (I) { B.forEach(function (J) { var K = interseca(I, J); if (K) r.push(K); }); });
    return normalizar(r);
  }
  function contiene(I, p) {
    var izq = !I.a || vCmp(p, I.a) > 0 || (vCmp(p, I.a) === 0 && I.ca);
    var der = !I.b || vCmp(p, I.b) < 0 || (vCmp(p, I.b) === 0 && I.cb);
    return izq && der;
  }
  function enConj(A, p) { return A.some(function (I) { return contiene(I, p); }); }
  function quitarPuntos(A, pts) {
    var r = A;
    pts.forEach(function (p) {
      var s = [];
      r.forEach(function (I) {
        if (!contiene(I, p)) { s.push(I); return; }
        var L = iv(I.a, p, I.ca, false), R = iv(p, I.b, false, I.cb);
        if (!vacio(L)) s.push(L);
        if (!vacio(R)) s.push(R);
      });
      r = s;
    });
    return normalizar(r);
  }
  function igualExt(a, b) { return (!a && !b) || (a && b && vIgual(a, b)); }
  function igualConj(A, B) {
    A = normalizar(A); B = normalizar(B);
    return A.length === B.length && A.every(function (I, i) {
      var J = B[i];
      return igualExt(I.a, J.a) && igualExt(I.b, J.b) && I.ca === J.ca && I.cb === J.cb;
    });
  }
  function subconj(A, B) { return igualConj(interConj(A, B), A); }
  // un valor de x dentro del intervalo (para probar el signo)
  function muestra(I) {
    if (esPunto(I)) return I.a.n;
    if (!I.a && !I.b) return 0;
    if (!I.a) return I.b.n - 1 - Math.abs(I.b.n);
    if (!I.b) return I.a.n + 1 + Math.abs(I.a.n);
    return (I.a.n + I.b.n) / 2;
  }
  // interior (sin los extremos)
  function interior(I) { return esPunto(I) ? null : iv(I.a, I.b, false, false); }

  // Conjunto como piezas: textos y valores (el generador dibuja los valores
  // con fracciones). ℝ, ℝ − {2}, {1, 3}, (−∞, 1/2) ∪ (1, ∞), ∅
  function piezasConj(A, sinRmenos) {
    A = normalizar(A);
    if (!A.length) return ["∅"];
    if (A.length === 1 && !A[0].a && !A[0].b) return ["ℝ"];
    // ℝ menos algunos puntos
    var huecos = [];
    var esRmenos = !A[0].a && !A[A.length - 1].b && A.every(function (I, i) {
      if (i === 0) return true;
      var P = A[i - 1];
      if (P.cb || I.ca || !vIgual(P.b, I.a)) return false;
      huecos.push(I.a);
      return true;
    });
    if (esRmenos && huecos.length && !sinRmenos) return ["ℝ − "].concat(piezasLista(huecos));
    var r = [], pts = [];
    function soltarPuntos() {
      if (!pts.length) return;
      if (r.length) r.push(" ∪ ");
      r = r.concat(piezasLista(pts));
      pts = [];
    }
    A.forEach(function (I) {
      if (esPunto(I)) { pts.push(I.a); return; }
      soltarPuntos();
      if (r.length) r.push(" ∪ ");
      r.push(I.ca ? "[" : "(");
      r.push(I.a ? I.a : "−∞");
      r.push(", ");
      r.push(I.b ? I.b : "∞");
      r.push(I.cb ? "]" : ")");
    });
    soltarPuntos();
    return r;
  }
  function piezasLista(vs) {
    var r = ["{"];
    vs.forEach(function (v, i) { if (i) r.push(", "); r.push(v); });
    r.push("}");
    return r;
  }
  function textoPiezas(P) {
    return P.map(function (p) {
      if (typeof p === "string") return p;
      if (p.frac) return "(" + textoPiezas(p.frac[0]) + ")/(" + textoPiezas(p.frac[1]) + ")";
      return vTexto(p);
    }).join("");
  }

  // --------------------------------------------------------------- lectura
  var SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", SUB = "₀₁₂₃₄₅₆₇₈₉";
  // Texto escrito -> { nombre, vari, arbol }
  // arbol: { k: "num", q } | { k: "x" } | { k: "e" } | { k: "suma"|"resta"|"mul"|"div"|"pot", a, b }
  //        | { k: "neg", a } | { k: "log", base: q|"e", a } | { k: "exp", a }
  function leer(texto) {
    var s = String(texto || "").trim(), nombre = null, vari = null, m;
    if (!s) errar("Escribí una función, por ejemplo: f(x) = 2x² − 3x + 1");
    if ((m = /^([A-Za-z][\w']*)\s*\(\s*([A-Za-z])\s*\)\s*=/.exec(s))) { nombre = m[1]; vari = m[2]; s = s.slice(m[0].length); }
    else if ((m = /^y\s*=/.exec(s))) s = s.slice(m[0].length);
    s = s.replace(/[−–—]/g, "-").replace(/[·×∙⋅]/g, "*").replace(/÷/g, "/").replace(/\*\*/g, "^")
      .replace(/(\d),(\d)/g, "$1.$2")
      // superindices: x² -> x^(2), 2⁻ˣ -> 2^(-x)
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ˣ]+/g, function (t) {
        return "^(" + t.split("").map(function (c) {
          var i = SUP.indexOf(c);
          return i >= 0 ? String(i) : c === "⁻" ? "-" : c === "⁺" ? "+" : "x";
        }).join("") + ")";
      })
      // subindices de la base del logaritmo: log₂ -> log_2
      .replace(/log([₀₁₂₃₄₅₆₇₈₉]+)/g, function (_, t) {
        return "log_" + t.split("").map(function (c) { return SUB.indexOf(c); }).join("");
      });
    if (/[<>=≤≥]/.test(s)) errar("Escribí solo la función, sin desigualdades");
    if (/√|sqrt/.test(s)) errar("Por ahora no se analizan raíces: usá lineales, cuadráticas, homográficas, exponenciales o logarítmicas");
    if (/\|/.test(s)) errar("Por ahora no se analiza el valor absoluto");
    if (/sin|cos|tan|sen|tg/.test(s)) errar("Por ahora no se analizan funciones trigonométricas");

    // tokens
    var tk = [], i = 0;
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if ((m = /^(\d+(?:\.\d+)?|\.\d+)/.exec(s.slice(i)))) {
        var dec = m[1].split(".");
        tk.push({ t: "num", q: Q(parseInt((dec[0] || "0") + (dec[1] || ""), 10), Math.pow(10, (dec[1] || "").length)) });
        i += m[0].length; continue;
      }
      if ((m = /^log(?:_\{([^}]+)\}|_(\d+(?:\.\d+)?|e)|(\d+))?/.exec(s.slice(i)))) {
        var b = m[1] || m[2] || m[3];
        var base = !b ? Q(10) : b === "e" ? "e" : leerNumero(b);
        if (base !== "e" && (base.n <= 0 || (base.n === 1 && base.d === 1)))
          errar("La base del logaritmo tiene que ser positiva y distinta de 1");
        tk.push({ t: "fun", f: "log", base: base }); i += m[0].length; continue;
      }
      if (/^ln/.test(s.slice(i))) { tk.push({ t: "fun", f: "log", base: "e" }); i += 2; continue; }
      if (/^exp/.test(s.slice(i))) { tk.push({ t: "fun", f: "exp" }); i += 3; continue; }
      if (/^pi|^π/.test(s.slice(i))) errar("Por ahora los coeficientes tienen que ser racionales (sin π)");
      if (/[A-Za-z]/.test(c)) {
        if (c === "e" && vari !== "e") { tk.push({ t: "e" }); i++; continue; }
        if (vari && c !== vari) errar("La variable es " + vari + ": no se entiende «" + c + "»");
        vari = c;
        tk.push({ t: "x" }); i++; continue;
      }
      if ("+-*/^()[]{}".indexOf(c) >= 0) {
        tk.push({ t: c === "[" || c === "{" ? "(" : c === "]" || c === "}" ? ")" : c }); i++; continue;
      }
      errar("No se entiende «" + c + "»");
    }

    var p = 0;
    function ver(t) { return tk[p] && tk[p].t === t; }
    function expr() {
      var r = termino();
      while (ver("+") || ver("-")) { var o = tk[p++].t, b = termino(); r = { k: o === "+" ? "suma" : "resta", a: r, b: b }; }
      return r;
    }
    function empiezaAtomo() { return tk[p] && /^(num|x|e|fun|\()$/.test(tk[p].t); }
    function termino() {
      var r = unario();
      for (;;) {
        if (ver("*")) { p++; r = { k: "mul", a: r, b: unario() }; }
        else if (ver("/")) { p++; r = { k: "div", a: r, b: unario() }; }
        else if (empiezaAtomo()) r = { k: "mul", a: r, b: potencia(), implicita: true };
        else return r;
      }
    }
    function unario() {
      if (ver("-")) { p++; return { k: "neg", a: unario() }; }
      if (ver("+")) { p++; return unario(); }
      return potencia();
    }
    function potencia() {
      var b = atomo();
      if (ver("^")) { p++; return { k: "pot", a: b, b: unario() }; }
      return b;
    }
    function atomo() {
      var t = tk[p];
      if (!t) errar("Falta un término al final");
      if (t.t === "(") {
        p++;
        var r = expr();
        if (!ver(")")) errar("Falta cerrar un paréntesis");
        p++;
        return { k: "par", a: r };
      }
      p++;
      if (t.t === "num") return { k: "num", q: t.q };
      if (t.t === "x") return { k: "x" };
      if (t.t === "e") return { k: "e" };
      if (t.t === "fun") {
        var arg = potenciaArg();
        return t.f === "log" ? { k: "log", base: t.base, a: arg } : { k: "exp", a: arg };
      }
      errar("No se entiende «" + (t.t === ")" ? ")" : t.t) + "»");
    }
    // argumento de log/exp: entre parentesis o un atomo (ln x, log 2x no)
    function potenciaArg() {
      if (ver("(")) return atomo();
      return potencia();
    }
    var arbol = expr();
    if (p < tk.length) errar("No se entiende «" + (tk[p].t === "num" ? qTexto(tk[p].q) : tk[p].t) + "»");
    return { nombre: nombre, vari: vari || "x", arbol: arbol };
  }

  // numero racional escrito: 2, −3/2, 0,5, 1/3
  function leerNumero(t) {
    var s = String(t).trim().replace(/[−–]/g, "-").replace(/,/g, ".");
    var m = /^([+-]?)(\d+(?:\.\d+)?|\.\d+)(?:\/(\d+(?:\.\d+)?))?$/.exec(s);
    if (!m) return null;
    function dec(x) { var d = x.split("."); return Q(parseInt((d[0] || "0") + (d[1] || ""), 10), Math.pow(10, (d[1] || "").length)); }
    var q = dec(m[2]);
    if (m[3]) q = qDiv(q, dec(m[3]));
    return m[1] === "-" ? qNeg(q) : q;
  }

  // ------------------------------------------------------------- polinomios
  // lista de coeficientes racionales, del grado 0 para arriba
  function pRecortar(P) { P = P.slice(); while (P.length > 1 && qCero(P[P.length - 1])) P.pop(); return P; }
  function pGrado(P) { P = pRecortar(P); return P.length === 1 && qCero(P[0]) ? -1 : P.length - 1; }
  function pSum(A, B) {
    var r = [];
    for (var i = 0; i < Math.max(A.length, B.length); i++) r.push(qSum(A[i] || Q(0), B[i] || Q(0)));
    return pRecortar(r);
  }
  function pNeg(A) { return A.map(qNeg); }
  function pMul(A, B) {
    var r = [];
    for (var i = 0; i < A.length + B.length - 1; i++) r.push(Q(0));
    A.forEach(function (a, i) { B.forEach(function (b, j) { r[i + j] = qSum(r[i + j], qMul(a, b)); }); });
    return pRecortar(r);
  }
  function pEsc(A, k) { return pRecortar(A.map(function (a) { return qMul(a, k); })); }
  function pEval(P, q) { var r = Q(0); for (var i = P.length - 1; i >= 0; i--) r = qSum(qMul(r, q), P[i]); return r; }
  function pEvalN(P, x) { var r = 0; for (var i = P.length - 1; i >= 0; i--) r = r * x + qVal(P[i]); return r; }
  // division con resto
  function pDivRes(A, B) {
    var gb = pGrado(B), r = pRecortar(A), c = [];
    if (gb < 0) errar("División por cero");
    for (var i = 0; i <= Math.max(0, pGrado(r) - gb); i++) c.push(Q(0));
    while (pGrado(r) >= gb && pGrado(r) >= 0) {
      var g = pGrado(r), k = qDiv(r[g], B[gb]), t = [];
      for (var j = 0; j < g - gb; j++) t.push(Q(0));
      t.push(k);
      c[g - gb] = k;
      r = pSum(r, pNeg(pMul(t, B)));
      if (g === 0) break;
    }
    return { c: pRecortar(c), r: r };
  }
  function pMcd(A, B) {
    A = pRecortar(A); B = pRecortar(B);
    while (pGrado(B) >= 0) { var r = pDivRes(A, B).r; A = B; B = r; }
    return pEsc(A, qDiv(Q(1), A[A.length - 1])); // monico
  }

  // ------------------------------------------------------------- formas
  // A partir del arbol, cada subexpresion es una de:
  //  { t: "rac", num, den } (cociente de polinomios)
  //  { t: "exp", k, b, al, be, v }: k·b^(al·x + be) + v
  //  { t: "log", k, b, al, be, v }: k·log_b(al·x + be) + v
  //  { t: "econst" }: el numero e solo (solo sirve como base)
  var NO_FAMILIA = "Por ahora se analizan funciones lineales, cuadráticas, homográficas ((ax + b)/(cx + d)), " +
    "exponenciales y logarítmicas";
  function rac(num, den) { return { t: "rac", num: pRecortar(num), den: pRecortar(den || [Q(1)]) }; }
  function esConst(F) { return F.t === "rac" && pGrado(F.num) <= 0 && pGrado(F.den) === 0; }
  function valorConst(F) { return qDiv(F.num[0] || Q(0), F.den[0]); }
  function racSimple(F) {
    // denominador constante: se pasa al numerador
    if (pGrado(F.den) === 0) return rac(pEsc(F.num, qDiv(Q(1), F.den[0])), [Q(1)]);
    return F;
  }
  function forma(n) {
    switch (n.k) {
      case "par": return forma(n.a);
      case "num": return rac([n.q]);
      case "x": return rac([Q(0), Q(1)]);
      case "e": return { t: "econst" };
      case "neg": return escalar(forma(n.a), Q(-1));
      case "suma": return sumar(forma(n.a), forma(n.b));
      case "resta": return sumar(forma(n.a), escalar(forma(n.b), Q(-1)));
      case "mul": {
        var A = forma(n.a), B = forma(n.b);
        if (A.t === "rac" && B.t === "rac") return racSimple(rac(pMul(A.num, B.num), pMul(A.den, B.den)));
        if (esConst(A)) return escalar(B, valorConst(A));
        if (esConst(B)) return escalar(A, valorConst(B));
        errar(NO_FAMILIA);
      }
      // falls through
      case "div": {
        var N = forma(n.a), D = forma(n.b);
        if (esConst(D)) {
          if (qCero(valorConst(D))) errar("División por cero");
          return escalar(N, qDiv(Q(1), valorConst(D)));
        }
        if (N.t === "rac" && D.t === "rac") {
          if (pGrado(D.num) < 0) errar("División por cero");
          return racSimple(rac(pMul(N.num, D.den), pMul(N.den, D.num)));
        }
        errar(NO_FAMILIA);
      }
      // falls through
      case "pot": return potenciaF(n);
      case "log": {
        var L = lineal(forma(n.a));
        if (!L) errar("El argumento del logaritmo tiene que ser lineal, como x + 1 o 2x − 3");
        if (qCero(L.al)) errar("El argumento del logaritmo tiene que tener " + "x");
        return { t: "log", k: Q(1), b: n.base, al: L.al, be: L.be, v: Q(0) };
      }
      case "exp": {
        var E = lineal(forma(n.a));
        if (!E) errar("El exponente tiene que ser lineal, como x − 1 o 2x");
        return expDe("e", E);
      }
    }
    errar(NO_FAMILIA);
  }
  // al·x + be o null
  function lineal(F) {
    if (F.t !== "rac" || pGrado(F.den) !== 0 || pGrado(F.num) > 1) return null;
    var P = pEsc(F.num, qDiv(Q(1), F.den[0]));
    return { al: P[1] || Q(0), be: P[0] || Q(0) };
  }
  function expDe(b, E) {
    if (qCero(E.al)) errar("El exponente tiene que tener x (si no, es un número)");
    return { t: "exp", k: Q(1), b: b, al: E.al, be: E.be, v: Q(0) };
  }
  function escalar(F, k) {
    if (F.t === "rac") return racSimple(rac(pEsc(F.num, k), F.den));
    if (F.t === "exp" || F.t === "log") {
      if (qCero(k)) return rac([Q(0)]);
      return { t: F.t, k: qMul(F.k, k), b: F.b, al: F.al, be: F.be, v: qMul(F.v, k) };
    }
    errar("Por ahora el número e solo puede ir como base de una potencia (e^x) o en ln");
  }
  function sumar(A, B) {
    if (A.t === "rac" && B.t === "rac") return racSimple(rac(pSum(pMul(A.num, B.den), pMul(B.num, A.den)), pMul(A.den, B.den)));
    if ((A.t === "exp" || A.t === "log") && esConst(B)) return conV(A, valorConst(B));
    if ((B.t === "exp" || B.t === "log") && esConst(A)) return conV(B, valorConst(A));
    if (A.t === "econst" || B.t === "econst") errar("Por ahora el número e solo puede ir como base de una potencia (e^x) o en ln");
    errar(NO_FAMILIA);
  }
  function conV(F, c) { return { t: F.t, k: F.k, b: F.b, al: F.al, be: F.be, v: qSum(F.v, c) }; }
  function potenciaF(n) {
    var B = forma(n.a), E = forma(n.b);
    // exponente constante entero: potencia de un cociente de polinomios
    if (esConst(E) && B.t === "rac") {
      var q = valorConst(E);
      if (!qEntero(q)) errar("Los exponentes fraccionarios (raíces) todavía no se analizan");
      if (Math.abs(q.n) > 12) errar("El exponente es demasiado grande");
      var num = [Q(1)], den = [Q(1)];
      for (var i = 0; i < Math.abs(q.n); i++) { num = pMul(num, B.num); den = pMul(den, B.den); }
      if (q.n < 0) { var t = num; num = den; den = t; if (pGrado(den) < 0) errar("División por cero"); }
      return racSimple(rac(num, den));
    }
    // base constante, exponente lineal en x: exponencial
    var L = lineal(E);
    if (L && !qCero(L.al)) {
      if (B.t === "econst") return expDe("e", L);
      if (esConst(B)) {
        var b = valorConst(B);
        if (b.n <= 0) errar("La base de la exponencial tiene que ser positiva");
        if (b.n === 1 && b.d === 1) errar("Con base 1 la función es constante: escribí 1");
        return expDe(b, L);
      }
      errar("Si el exponente tiene x, la base tiene que ser un número (como 2^x)");
    }
    if (B.t === "econst" && esConst(E)) errar("Por ahora los coeficientes tienen que ser racionales (e² no)");
    errar(NO_FAMILIA);
  }

  // ------------------------------------------------- textos de la formula
  // piezas para dibujar: textos y { frac: [piezas, piezas] }
  var SUPS = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
    "−": "⁻", "+": "⁺", "(": "⁽", ")": "⁾", x: "ˣ", t: "ᵗ", n: "ⁿ", a: "ᵃ", b: "ᵇ", k: "ᵏ", m: "ᵐ", e: "ᵉ", " ": "" };
  var SUBS = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };
  function aSuper(t) {
    var r = "";
    for (var i = 0; i < t.length; i++) { if (SUPS[t[i]] === undefined) return null; r += SUPS[t[i]]; }
    return r;
  }
  function aSub(t) { return String(t).split("").map(function (c) { return SUBS[c] || c; }).join(""); }
  function textoBaseLog(b) {
    if (b === "e") return "ln";
    if (b.d === 1 && b.n === 10) return "log";
    if (b.d === 1) return "log" + aSub(b.n);
    return "log_(" + qTexto(b) + ")";
  }
  function prec(n) {
    return { suma: 1, resta: 1, neg: 2, mul: 2, div: 2, pot: 3 }[n.k] || 4;
  }
  // vari: el nombre de la variable ("x", "x₁") o un valor para reemplazarla
  // (se escribe entre parentesis si es negativo, fraccion o con raiz)
  function piezasArbol(n, vari) {
    var esValor = typeof vari !== "string";
    var xPz = !esValor ? [vari] : vari.q && vari.q.d === 1 && vari.q.n >= 0 ? [vari] : ["(", vari, ")"];
    function sinPar(x) { return x.k === "par" ? sinPar(x.a) : x; }
    function P(x, min) {
      x = sinPar(x);
      var r = pz(x);
      if (prec(x) < min) return ["("].concat(r, [")"]);
      return r;
    }
    function pz(x) {
      switch (x.k) {
        case "num": return x.q.d === 1 ? [qTexto(x.q)] : [{ frac: [[String(Math.abs(x.q.n))], [String(x.q.d)]] }];
        case "x": return xPz.slice();
        case "e": return ["e"];
        case "suma": return P(x.a, 1).concat([" + "], P(x.b, 2));
        case "resta": return P(x.a, 1).concat([" − "], P(x.b, 2));
        case "neg": return ["−"].concat(P(x.a, 3));
        case "mul": {
          var a = sinPar(x.a), b = sinPar(x.b);
          var izq = P(a, 2), der = P(b, 3);
          // 2x, 3(x + 1), 2·3ˣ
          var implic = a.k === "num" && ((b.k === "x" && !esValor) || b.k === "log" || b.k === "exp" || prec(b) < 2 ||
            (b.k === "pot" && sinPar(b.a).k !== "num" && !(esValor && sinPar(b.a).k === "x"))) ||
            (prec(b) < 2 && a.k !== "num");
          return izq.concat(implic ? [] : ["·"], der);
        }
        case "div": return [{ frac: [pz(sinPar(x.a)), pz(sinPar(x.b))] }];
        case "pot": {
          var ba = sinPar(x.a);
          // base fraccion: (1/2)ˣ en una linea
          var fracNum = ba.k === "div" && sinPar(ba.a).k === "num" && sinPar(ba.b).k === "num";
          var base = ba.k === "num" && ba.q.d !== 1 ? ["(" + qTexto(ba.q) + ")"]
            : fracNum ? ["(" + qTexto(sinPar(ba.a).q) + "/" + qTexto(sinPar(ba.b).q) + ")"] : P(x.a, 4);
          var ex = textoPlano(pz(sinPar(x.b)));
          var sup = aSuper(ex);
          if (sup !== null && base.every(function (p) { return typeof p === "string" || p.n !== undefined; }))
            return base.concat([sup]);
          return base.concat(["^(" + ex + ")"]);
        }
        case "log": return [textoBaseLog(x.base), "("].concat(pz(sinPar(x.a)), [")"]);
        case "exp": {
          var e2 = aSuper(textoPlano(pz(sinPar(x.a))));
          return e2 !== null ? ["e" + e2] : ["e^(" + textoPlano(pz(sinPar(x.a))) + ")"];
        }
      }
      return ["?"];
    }
    return pz(sinPar(n));
  }
  function textoPlano(P) {
    return P.map(function (p) {
      if (typeof p === "string") return p;
      if (!p.frac) return vTexto(p);
      return textoPlano(p.frac[0]) + "/" + textoPlano(p.frac[1]);
    }).join("");
  }
  // polinomio como texto: 2x² − 3x + 1
  function textoPoli(P, vari) {
    var r = "";
    for (var g = P.length - 1; g >= 0; g--) {
      var c = P[g];
      if (qCero(c)) continue;
      var neg = c.n < 0, a = qAbs(c), s;
      var vx = g === 0 ? "" : g === 1 ? vari : vari + (aSuper(String(g)) || "^" + g);
      if (!g) s = qTexto(a);
      else s = a.n === 1 && a.d === 1 ? vx : (a.d === 1 ? qTexto(a) : "(" + qTexto(a) + ")") + vx;
      r += r ? (neg ? " − " : " + ") + s : (neg ? "−" : "") + s;
    }
    return r || "0";
  }

  // código JavaScript para el graficador (x => ...)
  function jsArbol(n) {
    function j(x) {
      switch (x.k) {
        case "par": return j(x.a);
        case "num": return "(" + x.q.n + "/" + x.q.d + ")";
        case "x": return "x";
        case "e": return "E";
        case "suma": return "(" + j(x.a) + " + " + j(x.b) + ")";
        case "resta": return "(" + j(x.a) + " - " + j(x.b) + ")";
        case "neg": return "(-" + j(x.a) + ")";
        case "mul": return "(" + j(x.a) + " * " + j(x.b) + ")";
        case "div": return "(" + j(x.a) + " / " + j(x.b) + ")";
        case "pot": return "(" + j(x.a) + " ** " + j(x.b) + ")";
        case "log": return x.base === "e" ? "log(" + j(x.a) + ")" : "(log(" + j(x.a) + ") / log(" + qVal(x.base) + "))";
        case "exp": return "exp(" + j(x.a) + ")";
      }
      return "NaN";
    }
    return "x => " + j(n);
  }

  // -------------------------------------------- potencias y logaritmos exactos
  // b^e con e racional (b racional positivo o "e")
  function potencia(b, e) {
    var n = b === "e" ? Math.exp(qVal(e)) : Math.pow(qVal(b), qVal(e));
    if (qCero(e)) return V(Q(1));
    if (b === "e") {
      if (qEntero(e)) return VS(e.n === 1 ? "e" : "e" + aSuper(String(e.n).replace("-", "−")), null, n);
      var rad = e.n === 1 ? "e" : "(e" + aSuper(String(Math.abs(e.n))) + ")";
      var t = e.d === 2 ? "√" + rad : "√[" + e.d + "]" + rad;
      return e.n < 0 ? VS("1", t, n) : VS(t, null, n);
    }
    if (qEntero(e)) return V(qPot(b, e.n));
    // b^(m/2): √(b^m) simplificada
    var r = qPot(b, Math.abs(e.n)), inv = e.n < 0;
    if (e.d === 2) {
      var s = raizEntera(r.n * r.d); // √(n/d) = √(n·d)/d
      var coef = Q(s.k, r.d);
      if (s.m === 1) return V(inv ? qDiv(Q(1), coef) : coef);
      // 1/(c√m) = √m/(c·m): sin raices en el denominador
      if (inv) coef = Q(coef.d, coef.n * s.m);
      var txt = (coef.n === 1 ? "" : coef.n) + "√" + s.m;
      return VS(txt, coef.d === 1 ? null : String(coef.d), n);
    }
    var rt = "√[" + e.d + "](" + qTexto(r) + ")";
    return inv ? VS("1", rt, n) : VS(rt, null, n);
  }
  // log_b(q) con q > 0: exacto si q es potencia entera de b
  function logaritmo(b, q) {
    var n = Math.log(qVal(q)) / (b === "e" ? 1 : Math.log(qVal(b)));
    if (q.n === q.d) return V(Q(0));
    if (b !== "e") {
      var k = Math.round(n);
      if (Math.abs(k) <= 60 && Math.abs(n - k) < 1e-9) {
        try { if (qCmp(qPot(b, k), q) === 0) return V(Q(k)); } catch (e) { if (!e.msjAnalisis) throw e; }
      }
    }
    // base 1/m: log_(1/m)(q) = log_m(1/q)
    if (b !== "e" && b.n === 1 && b.d > 1) { b = Q(b.d); q = qDiv(Q(1), q); }
    if (b !== "e" && b.d !== 1) return VS("ln(" + qTexto(q) + ")", "ln(" + qTexto(b) + ")", n);
    // log₂(1/3) = −log₂(3)
    if (q.n < q.d) return VS("−" + textoBaseLog(b) + "(" + qTexto(qDiv(Q(1), q)) + ")", null, n);
    return VS(textoBaseLog(b) + "(" + qTexto(q) + ")", null, n);
  }
  // −P (texto con «−» adelante y sin denominador) -> P sin el signo, o null
  function sinMenos(P) {
    if (P.q || P.den || P.num[0] !== "−" || / /.test(P.num)) return null;
    return VS(P.num.slice(1), null, -P.n);
  }
  // valor que no se puede escribir exacto: ≈ con tres decimales (0 si lo es)
  function aprox(n) {
    if (Math.abs(n) < 1e-9) return V(Q(0));
    return VS("≈ " + (Math.round(n * 1000) / 1000).toString().replace(".", ",").replace("-", "−"), null, n);
  }
  // k·P + v como valor (P puede no ser racional)
  function combinar(k, P, v) {
    if (P.q) return V(qSum(qMul(k, P.q), v));
    var Pm = sinMenos(P);
    if (Pm) return combinar(qNeg(k), Pm, v);
    var n = qVal(k) * P.n + qVal(v), pt = vTexto(P);
    if (P.den || / /.test(P.num)) pt = "(" + (P.den ? P.num : pt) + ")" + (P.den ? "/" + P.den : "");
    var kt = k.n === 1 && k.d === 1 ? "" : k.n === -1 && k.d === 1 ? "−" : qTexto(k) + "·";
    var t = kt + pt;
    if (!qCero(v)) t = t + (v.n < 0 ? " − " : " + ") + qTexto(qAbs(v));
    return VS(t, null, n);
  }
  // (P − be)/al, con P no racional: queda como fraccion num/den
  function despejar(P, al, be) {
    if (P.q) return V(qDiv(qRes(P.q, be), al));
    var Pm = sinMenos(P);
    if (Pm) return despejar(Pm, qNeg(al), qNeg(be)); // (−P − β)/α = (P + β)/(−α)
    var n = (P.n - qVal(be)) / qVal(al);
    if (P.den && qCero(be)) {
      // (num/den)/α: un solo denominador
      var aa = qAbs(al), nu = (al.n < 0 ? "−" : "") + (aa.d === 1 ? "" : aa.d + (/^√/.test(P.num) ? "" : "·")) + P.num;
      var dd = /^\d+$/.test(P.den) ? String(aa.n * parseInt(P.den, 10)) : (aa.n === 1 ? "" : aa.n + "·") + P.den;
      return VS(nu, dd === "1" ? null : dd, n);
    }
    var pt = P.den ? "(" + P.num + ")/" + P.den : P.num;
    var sg = qSigno(al), num;
    if (qCero(be)) num = (sg < 0 ? "−" : "") + pt;
    else if (sg > 0) num = pt + (be.n > 0 ? " − " : " + ") + qTexto(qAbs(be));
    else num = qTexto(be) + " − " + pt;
    var a = qAbs(al), den = a.n === 1 ? null : String(a.n);
    if (a.d !== 1) num = a.d + (/ /.test(num) ? "(" + num + ")" : "·" + num);
    return VS(num, den, n);
  }

  // ------------------------------------------------------------- familias
  // Cada familia da: f numerica, dominio natural, huecos (puntos que se
  // simplificaron), tramos de monotonia (particion: {I, dir}), valor exacto,
  // limites en los extremos, raices, elementos notables y notas.
  function familiaPoli(P, vari) {
    var g = pGrado(P), c0 = P[0] || Q(0), c1 = P[1] || Q(0), c2 = P[2] || Q(0);
    var F = {
      dom: REALES, f: function (x) { return pEvalN(P, x); },
      valor: function (v) {
        if (v.q) return V(pEval(P, v.q));
        if (v.qr) { var r = qrEvalPoli(P, v.qr); return valQr(r.a, r.b, v.qr.m); }
        return VS("≈ " + (Math.round(pEvalN(P, v.n) * 1000) / 1000).toString().replace(".", ","), null, pEvalN(P, v.n));
      },
      elementos: [], notas: {},
    };
    if (g <= 0) {
      F.familia = "constante";
      F.tramos = [{ I: iv(null, null), dir: 0 }];
      F.lim = function () { return V(c0); };
      F.raices = qCero(c0) ? "todos" : [];
      F.notas.dom = "Polinómica: no tiene restricciones";
      F.notas.im = "Toma un solo valor";
      F.notas.mono = "Es constante";
      return F;
    }
    if (g === 1) {
      F.familia = "lineal";
      var s1 = qSigno(c1);
      F.tramos = [{ I: iv(null, null), dir: s1 }];
      F.lim = function (p, lado) { return p ? F.valor(p) : (lado === "a" ? -s1 : s1) > 0 ? INF : MINF; };
      var r = V(qDiv(qNeg(c0), c1));
      F.raices = [r];
      F.elementos.push(["Pendiente: m = ", V(c1)]);
      F.elementos.push(["Ordenada al origen: b = ", V(c0)]);
      F.notas.dom = "Polinómica: no tiene restricciones";
      F.notas.im = "Recta no horizontal: toma todos los valores";
      F.notas.c0 = textoPoli(P, vari) + " = 0  ⇒  " + vari + " = " + vTexto(r);
      F.notas.mono = "Pendiente m = " + qTexto(c1) + (s1 > 0 ? " > 0: creciente" : " < 0: decreciente");
      return F;
    }
    if (g === 2) {
      F.familia = "cuadrática";
      var sa = qSigno(c2), xv = qDiv(qNeg(c1), qMul(Q(2), c2)), yv = pEval(P, xv), Xv = V(xv);
      F.tramos = [{ I: iv(null, Xv, false, true), dir: -sa }, { I: iv(Xv, null, false, false), dir: sa }];
      F.lim = function (p) { return p ? F.valor(p) : sa > 0 ? INF : MINF; };
      var D = qRes(qMul(c1, c1), qMul(Q(4), qMul(c2, c0)));
      F.raices = [];
      if (qCero(D)) F.raices = [Xv];
      else if (D.n > 0) {
        var s = raizEntera(D.n * D.d), w = qDiv(Q(s.k, D.d), qAbs(qMul(Q(2), c2)));
        if (s.m === 1) F.raices = [V(qRes(xv, w)), V(qSum(xv, w))];
        else F.raices = [valQr(xv, qNeg(w), s.m), valQr(xv, w, s.m)];
      }
      F.marcar = [Xv];
      F.elementos.push(["Vértice: V = (", Xv, ", ", V(yv), ")"]);
      F.elementos.push(["Eje de simetría: " + vari + " = ", Xv]);
      F.elementos.push(["Ordenada al origen: " + "(0, ", V(c0), ")"]);
      F.notas.dom = "Polinómica: no tiene restricciones";
      F.notas.im = "a = " + qTexto(c2) + (sa > 0 ? " > 0: el vértice es el mínimo" : " < 0: el vértice es el máximo");
      F.notas.c0 = "Δ = b² − 4ac = " + qTexto(D) + (D.n < 0 ? " < 0: no tiene raíces reales" :
        D.n === 0 ? ": una raíz doble" : " > 0: fórmula cuadrática");
      F.notas.mono = "Cambia en el vértice, " + vari + " = " + qTexto(xv);
      return F;
    }
    if (g === 3) return familiaCubica(P, vari, F);
    errar("Las polinómicas de grado " + g + " todavía no se analizan (hasta grado 3)");
  }

  // ------------------------------------------------ numeros a + b√m exactos
  // (raices de una cuadratica): para evaluar polinomios en ellas sin redondear
  function qrMul(x, y, m) {
    return { a: qSum(qMul(x.a, y.a), qMul(qMul(x.b, y.b), Q(m))), b: qSum(qMul(x.a, y.b), qMul(x.b, y.a)) };
  }
  function qrEvalPoli(P, r) {
    var acc = { a: Q(0), b: Q(0) };
    for (var i = P.length - 1; i >= 0; i--) { acc = qrMul(acc, r, r.m); acc.a = qSum(acc.a, P[i]); }
    return acc;
  }
  // a + b√m como valor: (U ± W√m)/L con un solo denominador
  function valQr(a, b, m) {
    if (qCero(b) || m === 1) return V(qSum(a, qMul(b, Q(Math.sqrt(m)))));
    var L = a.d * b.d / mcd(a.d, b.d), U = a.n * (L / a.d), W = b.n * (L / b.d);
    var rz = (Math.abs(W) === 1 ? "" : Math.abs(W)) + "√" + m;
    var t = U === 0 ? (W < 0 ? "−" : "") + rz : U + (W < 0 ? " − " : " + ") + rz;
    var v = VS(t.replace(/-/g, "−"), L === 1 ? null : String(L), qVal(a) + qVal(b) * Math.sqrt(m));
    v.qr = { a: a, b: b, m: m };
    return v;
  }

  // ------------------------------------------------- Gauss y Ruffini
  function divisores(n) {
    n = Math.abs(n);
    var r = [];
    for (var i = 1; i <= n; i++) if (n % i === 0) r.push(i);
    if (r.length > 60) errar("Los coeficientes tienen demasiados divisores para probar con Gauss");
    return r;
  }
  // P de grado 3: una raiz racional por el teorema de Gauss (o x = 0 con
  // factor comun) y el cociente por Ruffini. Devuelve los datos del
  // procedimiento, para escribirlo en la pizarra.
  function gauss(P) {
    var G = {};
    if (qCero(P[0])) {
      G.tipo = "comun"; G.raiz = Q(0);
      G.cociente = P.slice(1);
      return G;
    }
    // coeficientes enteros: se multiplica por el mcm de los denominadores
    var L = 1;
    P.forEach(function (c) { L = L * c.d / mcd(L, c.d); });
    var E = P.map(function (c) { return c.n * (L / c.d); });
    G.tipo = "gauss"; G.escala = L; G.entero = E.map(function (n) { return Q(n); });
    G.a0 = E[0]; G.an = E[E.length - 1];
    G.ps = divisores(E[0]); G.qs = divisores(E[E.length - 1]);
    var cands = [];
    G.qs.forEach(function (q) {
      G.ps.forEach(function (p) {
        var c = Q(p, q);
        if (!cands.some(function (x) { return qCmp(x, c) === 0; })) cands.push(c);
      });
    });
    G.candidatos = cands;
    G.pruebas = [];
    var orden = [];
    // primero los enteros (q = 1), despues las fracciones, de menor a mayor
    cands.slice().sort(function (a, b) { return a.d - b.d || qCmp(a, b); }).forEach(function (c) { orden.push(c, qNeg(c)); });
    for (var i = 0; i < orden.length; i++) {
      var y = pEval(P, orden[i]);
      G.pruebas.push({ x: orden[i], y: y });
      if (qCero(y)) { G.raiz = orden[i]; break; }
    }
    if (!G.raiz) errar("Ningún candidato de Gauss es raíz: no tiene raíces racionales y no se puede factorizar así");
    // Ruffini: coeficientes de mayor a menor grado
    var co = P.slice().reverse(), b = [co[0]], pr = [null];
    for (var k = 1; k < co.length; k++) {
      var m = qMul(G.raiz, b[k - 1]);
      pr.push(m);
      b.push(qSum(co[k], m));
    }
    G.ruffini = { coef: co, prod: pr, res: b };
    G.cociente = b.slice(0, -1).reverse();
    return G;
  }

  // factor (x − r) como piezas: x − 3, x + 1/2, x, x − (1 + √2)/2
  function piezasFactor(r, vari) {
    if (r.q) {
      if (qCero(r.q)) return [vari];
      return [vari + (r.q.n > 0 ? " − " : " + "), V(qAbs(r.q))];
    }
    return [vari + " − ", r];
  }

  function familiaCubica(P, vari, F) {
    var c3 = P[3], s = qSigno(c3), G = gauss(P), Fq = familiaPoli(G.cociente, vari);
    G.cuad = { raices: Fq.raices, nota: Fq.notas.c0 };
    // con multiplicidad: si el cociente tiene una raiz doble, cuenta dos veces
    var rq = Fq.raices.length === 1 ? [Fq.raices[0], Fq.raices[0]] : Fq.raices;
    var raices = [V(G.raiz)].concat(rq).sort(function (a, b) { return a.n - b.n; });
    // multiplicidad de cada raiz
    var dist = [];
    raices.forEach(function (r) {
      var u = dist.filter(function (d) { return vIgual(d.r, r); })[0];
      if (u) u.k++; else dist.push({ r: r, k: 1 });
    });
    F.familia = "polinómica de grado 3";
    F.raices = dist.map(function (d) { return d.r; });
    // forma factorizada: a(x − x₁)(x − x₂)(x − x₃) o (x − r)(cociente sin raices)
    var fact = [];
    if (raices.length === 3) {
      fact.push(qUnoAbs(c3) ? (c3.n < 0 ? "−" : "") : c3.d === 1 ? qTexto(c3) : V(c3));
      // primero el factor x (x(x − 1)(x + 2)), despues los demas en orden
      dist.sort(function (a, b) { return (a.r.q && qCero(a.r.q) ? -1 : 0) - (b.r.q && qCero(b.r.q) ? -1 : 0) || a.r.n - b.r.n; });
      dist.forEach(function (d) {
        var pz = piezasFactor(d.r, vari);
        if (pz.length === 1) fact.push(pz[0] + (d.k > 1 ? aSuper(String(d.k)) : ""));
        else fact = fact.concat(["("], pz, [")" + (d.k > 1 ? aSuper(String(d.k)) : "")]);
      });
      // x solo adelante: x(x − 1)(x + 2) queda bien; a·x se escribe ax
    } else {
      fact = ["("].concat(piezasFactor(V(G.raiz), vari), [")(" + textoPoli(G.cociente, vari) + ")"]);
    }
    G.factorizada = fact;
    F.gauss = G;
    // derivada: puntos criticos
    var D = [P[1] || Q(0), qMul(Q(2), P[2] || Q(0)), qMul(Q(3), c3)], Fd = familiaPoli(D, vari);
    var crit = Fd.raices.length === 2 ? Fd.raices : [];
    if (crit.length) {
      var x1 = crit[0], x2 = crit[1];
      F.tramos = [{ I: iv(null, x1, false, true), dir: s }, { I: iv(x1, x2, false, true), dir: -s }, { I: iv(x2, null), dir: s }];
      var mx = s > 0 ? x1 : x2, mn = s > 0 ? x2 : x1;
      var eM = ["Máximo relativo: (", mx, ", ", F.valor(mx), ")"], em = ["Mínimo relativo: (", mn, ", ", F.valor(mn), ")"];
      eM.x = mx; em.x = mn;
      F.elementos.push(eM, em);
    } else F.tramos = [{ I: iv(null, null), dir: s }];
    F.lim = function (p, lado) { return p ? F.valor(p) : (lado === "a" ? -s : s) > 0 ? INF : MINF; };
    F.elementos.push(["Ordenada al origen: (0, ", V(P[0] || Q(0)), ")"]);
    F.marcar = crit;
    F.notas.dom = "Polinómica: no tiene restricciones";
    F.notas.im = "Grado impar: toma todos los valores";
    F.notas.c0 = G.tipo === "comun" ? "Factor común " + vari + " y fórmula cuadrática" : "Teorema de Gauss y regla de Ruffini";
    var dt = textoPoli(D, vari);
    F.notas.mono = "f′(" + vari + ") = " + dt + (crit.length ? ": se anula en " + vari + " = " + vTexto(crit[0]) + " y " + vTexto(crit[1])
      : (s > 0 ? " ≥ 0" : " ≤ 0") + ": no cambia de signo");
    return F;
  }

  function familiaHomografica(N, Dn, vari) {
    var a = N[1] || Q(0), b = N[0] || Q(0), c = Dn[1], d = Dn[0] || Q(0);
    var det = qRes(qMul(a, d), qMul(b, c)), x0 = qDiv(qNeg(d), c), yh = qDiv(a, c), X0 = V(x0);
    var sd = qSigno(det), n0 = qSum(qMul(a, x0), b), sgn = qSigno(qDiv(n0, c));
    var F = {
      familia: "homográfica",
      dom: [iv(null, X0), iv(X0, null)],
      f: function (x) { return pEvalN(N, x) / pEvalN(Dn, x); },
      valor: function (v) { return v.q ? V(qDiv(pEval(N, v.q), pEval(Dn, v.q))) : aprox(F.f(v.n)); },
      tramos: [{ I: iv(null, X0), dir: sd }, { I: iv(X0, null), dir: sd }],
      lim: function (p, lado) {
        if (!p) return V(yh);
        if (vIgual(p, X0)) return (lado === "a" ? sgn : -sgn) > 0 ? INF : MINF;
        return F.valor(p);
      },
      raices: qCero(a) ? [] : [V(qDiv(qNeg(b), a))],
      elementos: [["Asíntota vertical: " + vari + " = ", X0], ["Asíntota horizontal: y = ", V(yh)]],
      asintotas: [{ x: qVal(x0) }, { y: qVal(yh) }],
      notas: {
        dom: "El denominador no puede ser 0: " + textoPoli(Dn, vari) + " ≠ 0",
        im: "Toma todos los valores menos la asíntota horizontal y = " + qTexto(yh),
        c0: qCero(a) ? "El numerador nunca es 0" : "Se anula el numerador: " + textoPoli(N, vari) + " = 0",
        mono: "ad − bc = " + qTexto(det) + (sd > 0 ? " > 0: crece" : " < 0: decrece") + " en cada tramo",
      },
    };
    if (!qCero(d)) F.elementos.push(["Ordenada al origen: (0, ", V(qDiv(b, d)), ")"]);
    return F;
  }

  function signoLn(b) { return b === "e" ? 1 : qCmp(b, Q(1)); }
  function textoBase(b) { return b === "e" ? "e" : b.d === 1 && b.n > 0 ? qTexto(b) : "(" + qTexto(b) + ")"; }
  function textoBaseN(b) { return b === "e" ? "e" : qTexto(b); }
  // b^(texto): 2ˣ⁻¹ o 5^(x/2)
  function potTexto(b, ex) { return textoBase(b) + (aSuper(ex) || "^(" + ex + ")"); }
  // por que crece o decrece: base, signo del coeficiente de x y de k
  function notaMono(b, al, k, dir, que) {
    var t = "Base " + textoBaseN(b) + (signoLn(b) > 0 ? " > 1" : " < 1");
    if (al.n < 0) t += ", " + que + " con −x";
    if (k.n < 0) t += ", k < 0";
    return t + ": " + (dir > 0 ? "creciente" : "decreciente");
  }

  function familiaExp(E, vari) {
    var k = E.k, b = E.b, al = E.al, be = E.be, v = E.v;
    var sl = signoLn(b), dir = qSigno(k) * qSigno(al) * sl, crece = qSigno(al) * sl; // b^(αx+β) -> ∞ en +∞ si crece > 0
    var lnb = b === "e" ? 1 : Math.log(qVal(b));
    var F = {
      familia: "exponencial",
      dom: REALES,
      f: function (x) { return qVal(k) * Math.exp(lnb * (qVal(al) * x + qVal(be))) + qVal(v); },
      valor: function (p) { return p.q ? combinar(k, potencia(b, qSum(qMul(al, p.q), be)), v) : aprox(F.f(p.n)); },
      tramos: [{ I: iv(null, null), dir: dir }],
      lim: function (p, lado) {
        if (p) return F.valor(p);
        var aInf = (lado === "b" ? crece : -crece) > 0; // la potencia tiende a ∞ (si no, a 0)
        return aInf ? (k.n > 0 ? INF : MINF) : V(v);
      },
      raices: [],
      elementos: [["Asíntota horizontal: y = ", V(v)]],
      asintotas: [{ y: qVal(v) }],
      notas: {
        dom: "La exponencial está definida para todo " + vari,
        im: "Asíntota horizontal y = " + qTexto(v) + "; k = " + qTexto(k) + (k.n > 0 ? " > 0: por encima" : " < 0: por debajo"),
        mono: notaMono(b, al, k, dir, "exponente"),
      },
    };
    var q = qDiv(qNeg(v), k), ex = textoPoli([be, al], vari), pot = potTexto(b, ex);
    if (q.n > 0) {
      F.raices = [despejar(logaritmo(b, q), al, be)];
      F.notas.c0 = pot + " = " + qTexto(q) + "  ⇒  " + ex + " = " + (b === "e" ? "ln" : textoBaseLog(b)) + "(" + qTexto(q) + ")";
    } else F.notas.c0 = pot + " > 0: nunca es " + qTexto(q) + ", no tiene raíces";
    F.elementos.push(["Ordenada al origen: (0, ", F.valor(V(Q(0))), ")"]);
    return F;
  }
  function qUnoAbs(a) { return Math.abs(a.n) === 1 && a.d === 1; }

  function familiaLog(L, vari) {
    var k = L.k, b = L.b, al = L.al, be = L.be, v = L.v;
    var sl = signoLn(b), dir = qSigno(k) * qSigno(al) * sl, x0 = qDiv(qNeg(be), al), X0 = V(x0);
    var lnb = b === "e" ? 1 : Math.log(qVal(b)), der = al.n > 0; // dominio a la derecha de x0
    var dom = der ? iv(X0, null) : iv(null, X0);
    var arg = textoPoli([be, al], vari);
    var F = {
      familia: "logarítmica",
      dom: [dom],
      f: function (x) { var t = qVal(al) * x + qVal(be); return t > 0 ? qVal(k) * Math.log(t) / lnb + qVal(v) : NaN; },
      valor: function (p) { return p.q ? combinar(k, logaritmo(b, qSum(qMul(al, p.q), be)), v) : aprox(F.f(p.n)); },
      tramos: [{ I: dom, dir: dir }],
      lim: function (p, lado) {
        // en x0 el argumento tiende a 0⁺ (el log a −∞ si b > 1); en el otro extremo, a ∞
        var enX0 = p && vIgual(p, X0);
        if (p && !enX0) return F.valor(p);
        var s = enX0 ? -sl * qSigno(k) : sl * qSigno(k);
        return s > 0 ? INF : MINF;
      },
      raices: [],
      elementos: [["Asíntota vertical: " + vari + " = ", X0]],
      asintotas: [{ x: qVal(x0) }],
      notas: {
        dom: "El argumento tiene que ser positivo: " + arg + " > 0",
        im: "La logarítmica toma todos los valores reales",
        mono: notaMono(b, al, k, dir, "argumento"),
      },
    };
    var p = qDiv(qNeg(v), k);
    F.raices = [despejar(potencia(b, p), al, be)];
    F.notas.c0 = textoBaseLog(b) + "(" + arg + ") = " + qTexto(p) + "  ⇒  " + arg + " = " + potTexto(b, qTexto(p));
    if (enConj([dom], V(Q(0)))) F.elementos.push(["Ordenada al origen: (0, ", F.valor(V(Q(0))), ")"]);
    return F;
  }

  // raices racionales (o con √) de un polinomio de grado <= 2
  function raicesPoli(P) {
    var g = pGrado(P);
    if (g <= 0) return [];
    if (g > 2) errar("La función se simplifica, pero no se pueden calcular los puntos que se excluyen");
    var F = familiaPoli(P, "x");
    return F.raices === "todos" ? [] : F.raices;
  }

  // ------------------------------------------- dominio y codominio escritos
  // ℝ, R, ℝ⁺, ℝ₀⁺, ℝ − {2, 3}, [0, ∞), (−∞, 1) ∪ (2, 5], x > 1, −2 < x ≤ 3
  function leerConjunto(texto, vari) {
    var t = String(texto || "").trim().replace(/[−–]/g, "-").replace(/\s+/g, " ").replace(/<=/g, "≤").replace(/>=/g, "≥");
    if (!t) return null;
    var R = "(?:ℝ|R|IR)";
    var m;
    if (new RegExp("^" + R + "$").test(t)) return REALES;
    if (new RegExp("^" + R + "\\s*(?:\\^\\s*)?[+⁺]$").test(t)) return [iv(V(Q(0)), null)];
    if (new RegExp("^" + R + "\\s*(?:\\^\\s*)?[-⁻]$").test(t)) return [iv(null, V(Q(0)))];
    if (new RegExp("^" + R + "\\s*(?:_?0|₀)\\s*(?:\\^\\s*)?[+⁺]$|^" + R + "\\s*(?:\\^\\s*)?[+⁺]\\s*(?:_?0|₀)$").test(t)) return [iv(V(Q(0)), null, true)];
    if (new RegExp("^" + R + "\\s*(?:_?0|₀)\\s*(?:\\^\\s*)?[-⁻]$|^" + R + "\\s*(?:\\^\\s*)?[-⁻]\\s*(?:_?0|₀)$").test(t)) return [iv(null, V(Q(0)), false, true)];
    if ((m = new RegExp("^" + R + "\\s*[-\\\\]\\s*\\{([^}]*)\\}$").exec(t))) {
      var pts = m[1].split(/[;,](?!\d)/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
        var q = leerNumero(x);
        if (!q) errar("No se entiende «" + x + "»");
        return V(q);
      });
      return quitarPuntos(REALES, pts);
    }
    // desigualdades
    var s = t.replace(/\s+/g, "");
    var num = function (x) { var q = leerNumero(x); if (!q) errar("No se entiende «" + x + "»"); return V(q); };
    if ((m = /^(.+?)(≤|<)[A-Za-z](≤|<)(.+)$/.exec(s))) {
      var A = iv(num(m[1]), num(m[4]), m[2] === "≤", m[3] === "≤");
      if (vacio(A)) errar("Ese intervalo está vacío");
      return [A];
    }
    if ((m = /^[A-Za-z](≥|>|≤|<)(.+)$/.exec(s))) {
      var w = num(m[2]);
      return [m[1] === ">" || m[1] === "≥" ? iv(w, null, m[1] === "≥") : iv(null, w, false, m[1] === "≤")];
    }
    // intervalos unidos con ∪ (o U)
    var partes = t.split(/\s*(?:∪|\bU\b|\bu\b)\s*/), res = [];
    partes.forEach(function (p) {
      var k = /^([\[(\]])\s*([^,;]+?)\s*[,;]\s*([^,;]+?)\s*([\])\[])$/.exec(p.trim());
      if (k) {
        var izqInf = /^-\s*(∞|inf)/i.test(k[2]), derInf = /^\+?\s*(∞|inf)/i.test(k[3]);
        if (/^\+?\s*(∞|inf)/i.test(k[2])) errar("∞ no puede ser el extremo izquierdo");
        if (/^-\s*(∞|inf)/i.test(k[3])) errar("−∞ no puede ser el extremo derecho");
        var I = iv(izqInf ? null : num(k[2]), derInf ? null : num(k[3]), k[1] === "[", k[4] === "]");
        if (vacio(I)) errar("El intervalo " + p.trim() + " está vacío");
        res.push(I);
        return;
      }
      var c = /^\{([^}]*)\}$/.exec(p.trim());
      if (c) { c[1].split(/[;,](?!\d)/).forEach(function (x) { if (x.trim()) res.push(punto(num(x))); }); return; }
      errar("Escribí un intervalo como [0, ∞), una desigualdad como " + (vari || "x") + " > 1 o ℝ");
    });
    return normalizar(res);
  }

  // ------------------------------------------------------------- analisis
  // texto: la formula; opciones: { dominio, codominio } (textos, opcionales)
  function analizar(texto, opciones) {
    opciones = opciones || {};
    try {
      var L = leer(texto), vari = L.vari, Fm = forma(L.arbol), F, huecos = [], original = null;
      if (Fm.t === "econst") errar("Es el número e: escribí una función de " + vari);
      if (Fm.t === "rac") {
        original = { num: Fm.num, den: Fm.den };
        var g = pMcd(Fm.num, Fm.den);
        if (pGrado(Fm.num) >= 0 && pGrado(g) >= 1) {
          huecos = raicesPoli(g);
          Fm = racSimple(rac(pDivRes(Fm.num, g).c, pDivRes(Fm.den, g).c));
        }
        var gd = pGrado(Fm.den);
        if (gd === 0) F = familiaPoli(Fm.num, vari);
        else if (gd === 1 && pGrado(Fm.num) <= 1) F = familiaHomografica(Fm.num, Fm.den, vari);
        else errar(gd === 1 ? "Las racionales con numerador de grado " + pGrado(Fm.num) + " todavía no se analizan" :
          "Por ahora, en las racionales el denominador tiene que ser de grado 1 (homográficas)");
      } else if (Fm.t === "exp") F = familiaExp(Fm, vari);
      else F = familiaLog(Fm, vari);

      // datos exactos de la familia, para las demostraciones
      var datos;
      if (Fm.t !== "rac") datos = { tipo: Fm.t, k: Fm.k, b: Fm.b, al: Fm.al, be: Fm.be, v: Fm.v };
      else if (pGrado(Fm.den) === 0) {
        var Pd = pRecortar(Fm.num);
        datos = { tipo: "poli", P: Pd };
        if (Pd.length === 3) {
          datos.h = qDiv(qNeg(Pd[1]), qMul(Q(2), Pd[2]));
          datos.k = pEval(Pd, datos.h);
        }
        if (Pd.length === 4) {
          datos.B = qDiv(Pd[2], Pd[3]); datos.C = qDiv(Pd[1], Pd[3]);
          datos.resto = qRes(datos.C, qDiv(qMul(datos.B, datos.B), Q(3)));
          datos.crit = F.marcar || [];
          datos.der = [Pd[1], qMul(Q(2), Pd[2]), qMul(Q(3), Pd[3])];
        }
      } else {
        // (ax + b)/(cx + d) = yh + K/(x − h)
        var dc = Fm.den[1], h0 = qDiv(qNeg(Fm.den[0] || Q(0)), dc);
        datos = { tipo: "homo", h: h0, yh: qDiv(Fm.num[1] || Q(0), dc), K: qDiv(pEval(Fm.num, h0), dc) };
      }

      var restr = leerConjunto(opciones.dominio, vari), codom = leerConjunto(opciones.codominio, vari) || REALES;
      var domNat = quitarPuntos(F.dom, huecos), dom = restr ? interConj(domNat, restr) : domNat;
      if (!dom.length) errar("El dominio queda vacío: la restricción no tiene puntos donde f esté definida");
      if (restr && !subconj(restr, domNat)) {
        F.avisos = ["La restricción tiene puntos fuera del dominio natural: se usa la intersección"];
      }
      // se simplifico un factor del numerador y del denominador
      if (huecos.length) {
        F.notas.dom = "El denominador no puede ser 0: " + textoPoli(original.den, vari) + " ≠ 0";
        F.notas.im = "Como la simplificada, sin la imagen del punto excluido";
        F.notas.simplificada = textoPoli(Fm.num, vari) + (pGrado(Fm.den) > 0 ? " / (" + textoPoli(Fm.den, vari) + ")" : "");
        huecos.forEach(function (h) { F.elementos.push(["Punto excluido (se simplificó): (", h, ", ", F.valor(h), ")"]); });
      }
      if (restr) {
        F.notas.dom = "Se restringe a " + textoPiezas(piezasConj(restr)) +
          (igualConj(domNat, REALES) ? "" : ", dentro del dominio natural " + textoPiezas(piezasConj(domNat)));
        F.notas.im = "Se evalúa f en los extremos de cada tramo del dominio";
      }

      // tramos de monotonia dentro del dominio
      var piezas = [];
      F.tramos.forEach(function (t) {
        interConj(dom, [t.I]).forEach(function (J) { piezas.push({ I: J, dir: esPunto(J) ? 0 : t.dir }); });
      });
      function extremo(p, cerrado, lado) {
        if (p && cerrado) return { v: F.valor(p), c: true };
        var l = F.lim(p, lado);
        return l.inf ? { inf: l.inf } : { v: l, c: false };
      }
      piezas.forEach(function (P) {
        var J = P.I;
        if (P.dir === 0) { var y0 = F.valor(J.a || J.b || V(Q(0))); P.img = [punto(y0)]; return; }
        var A = extremo(J.a, J.ca, "a"), B = extremo(J.b, J.cb, "b");
        if (P.dir < 0) { var t = A; A = B; B = t; }
        P.img = [iv(A.inf ? null : A.v, B.inf ? null : B.v, A.c, B.c)].filter(function (I) { return !vacio(I); });
        if (!P.img.length && A.v) P.img = [punto(A.v)];
      });
      var im = normalizar([].concat.apply([], piezas.map(function (P) { return P.img; })));

      // ceros y signos
      var c0, cpos = [], cneg = [];
      if (F.raices === "todos") c0 = dom;
      else {
        var ceros = F.raices.filter(function (r) { return enConj(dom, r); });
        c0 = normalizar(ceros.map(punto));
        quitarPuntos(dom, ceros).forEach(function (I) {
          var y = F.f(muestra(I));
          if (y > 0) cpos.push(I); else if (y < 0) cneg.push(I);
        });
        cpos = normalizar(cpos); cneg = normalizar(cneg);
      }

      // crecimiento (intervalos abiertos)
      var crece = [], decrece = [], constante = [];
      piezas.forEach(function (P) {
        var K = interior(P.I);
        if (!K) return;
        (P.dir > 0 ? crece : P.dir < 0 ? decrece : constante).push(K);
      });
      // los tramos de la misma monotonia que se tocan en un punto del dominio
      // (sin hueco ni asintota en el medio) se escriben juntos
      function juntar(L) {
        var r = [];
        L.forEach(function (I) {
          var U = r[r.length - 1];
          if (U && U.b && I.a && vIgual(U.b, I.a) && enConj(dom, I.a)) { U.b = I.b; U.cb = I.cb; }
          else r.push(iv(I.a, I.b, I.ca, I.cb));
        });
        return r;
      }
      crece = juntar(crece); decrece = juntar(decrece);

      // inyectividad: cada tramo estrictamente monotono y las imagenes de los
      // tramos sin puntos en comun
      var iny = !piezas.some(function (P) { return P.dir === 0 && !esPunto(P.I); });
      for (var i = 0; iny && i < piezas.length; i++)
        for (var j = i + 1; iny && j < piezas.length; j++)
          if (interConj(piezas[i].img, piezas[j].img).length) iny = false;
      var contra = null;
      if (!iny) contra = contraejemplo(F, dom, piezas);

      var contenida = subconj(im, codom), sobre = contenida && igualConj(im, codom);
      var falta = null;
      if (contenida && !sobre) falta = noImagen(codom, im);

      var Lx = rangoGrafico(F, dom, c0, huecos);
      return {
        familia: F.familia, nombre: L.nombre, vari: vari,
        formula: original && pGrado(original.den) > 0 ? [{ frac: [[textoPoli(original.num, vari)], [textoPoli(original.den, vari)]] }]
          : piezasArbol(L.arbol, vari),
        dom: dom, im: im, c0: c0, cpos: cpos, cneg: cneg, crece: crece, decrece: decrece, constante: constante,
        datos: datos, piezas: piezas, domNatural: igualConj(dom, F.dom),
        restringido: !!restr, huecos: huecos, codominio: codom, codominioDado: !!String(opciones.codominio || "").trim(),
        inyectiva: iny, contraejemplo: contra, sobreyectiva: sobre, contenida: contenida, falta: falta,
        biyectiva: iny && sobre,
        elementos: F.elementos.filter(function (e) {
          // la ordenada al origen solo si 0 esta en el dominio
          if (e.x && !enConj(dom, e.x)) return false;
          return !/^Ordenada al origen/.test(e[0]) || enConj(dom, V(Q(0)));
        }),
        raices: F.raices === "todos" ? "todos" : F.raices.filter(function (r) { return enConj(dom, r); }),
        notas: F.notas, avisos: F.avisos || [], gauss: F.gauss || null,
        js: jsArbol(L.arbol), grafico: Lx,
        // la formula con la variable cambiada por otro nombre (x₁) o por un valor
        formulaCon: function (x) { return piezasArbol(L.arbol, x); },
        // f en un valor exacto (racional o a + b√m) y la paridad
        valor: function (x) { return F.valor(x); },
        paridad: paridad(F, dom),
        marcar: (F.marcar || []).filter(function (v) { return enConj(dom, v); }).map(vTexto),
      };
    } catch (e) {
      if (e && e.msjAnalisis) return { error: e.msjAnalisis };
      throw e;
    }
  }

  // dos x distintos con la misma imagen
  var CANDIDATOS = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 10, -10].map(function (n) { return Q(n); })
    .concat([Q(1, 2), Q(-1, 2), Q(1, 4), Q(3, 2), Q(1, 10)]);
  // opuesto de un valor (exacto si es racional o a + b√m)
  function vNeg(v) {
    if (v.q) return V(qNeg(v.q));
    if (v.qr) return valQr(qNeg(v.qr.a), qNeg(v.qr.b), v.qr.m);
    var t = vTexto(v);
    return VS("−" + (/[ \/]/.test(t) ? "(" + t + ")" : t), null, -v.n);
  }

  // Paridad: dominio simetrico y f(−x) = f(x) (par) o f(−x) = −f(x) (impar).
  // Con dominio simetrico se compara en varios puntos: para las familias que
  // se analizan (polinomios de grado ≤ 3, homograficas, exponenciales) eso
  // alcanza para decidir. Si no es par (o impar), un contraejemplo x:
  // motivo "dom" (−x no esta en el dominio) o "valor" (f(−x) distinto).
  function paridad(F, dom) {
    var refl = normalizar(dom.map(function (I) { return iv(I.b ? vNeg(I.b) : null, I.a ? vNeg(I.a) : null, I.cb, I.ca); }));
    var res = { simetrico: igualConj(dom, refl), par: true, impar: true, contraPar: null, contraImpar: null };
    var cands = CANDIDATOS.filter(function (q) { return !qCero(q); }).map(V);
    dom.forEach(function (I) { [I.a, I.b].forEach(function (p) { if (p && p.q) cands.push(V(qSum(p.q, Q(p.q.n >= 0 ? 1 : -1)))); }); });
    if (!res.simetrico) {
      var x = cands.filter(function (c) { return enConj(dom, c) && !enConj(dom, vNeg(c)); })[0] || null;
      res.par = res.impar = false;
      res.contraPar = res.contraImpar = x && { x: x, motivo: "dom" };
      return res;
    }
    cands.filter(function (c) { return enConj(dom, c) && c.n > 0; }).slice(0, 8).forEach(function (x) {
      var a = F.valor(vNeg(x)), b = F.valor(x), nb = vNeg(b);
      if (res.par && !vIgual(a, b)) { res.par = false; res.contraPar = { x: x, motivo: "valor", fmx: a, fx: b }; }
      if (res.impar && !vIgual(a, nb)) { res.impar = false; res.contraImpar = { x: x, motivo: "valor", fmx: a, fx: b, mfx: nb }; }
    });
    return res;
  }

  // k valores racionales "lindos" dentro del intervalo (sin los extremos):
  // primero enteros, despues mitades, cuartos, decimos..., cerca del centro
  function puntosEn(I, k) {
    var lo = I.a ? I.a.n : -Infinity, hi = I.b ? I.b.n : Infinity;
    var c = isFinite(lo) && isFinite(hi) ? (lo + hi) / 2 : isFinite(lo) ? lo + 1 : isFinite(hi) ? hi - 1 : 0.4;
    var r = [];
    [1, 2, 4, 10, 100, 1000].forEach(function (den) {
      if (r.length >= k) return;
      var cs = [];
      for (var j = -60; j <= 60; j++) {
        var q = Q(Math.round(c * den) + j, den), v = V(q);
        if (q.d !== den && den !== 1) continue; // ya estaba con un denominador mas chico
        if (!contiene(I, v) || (I.a && vIgual(v, I.a)) || (I.b && vIgual(v, I.b))) continue;
        if (r.some(function (x) { return vIgual(x, v); })) continue;
        cs.push(v);
      }
      cs.sort(function (a, b) { return Math.abs(a.n - c) - Math.abs(b.n - c) || b.n - a.n; });
      r = r.concat(cs.slice(0, k - r.length));
    });
    return r.sort(function (a, b) { return a.n - b.n; });
  }

  function contraejemplo(F, dom, piezas) {
    // constante en un tramo: dos puntos de ese tramo
    var P = piezas.filter(function (p) { return p.dir === 0 && !esPunto(p.I); })[0];
    if (P) {
      var en = CANDIDATOS.filter(function (q) { return contiene(P.I, V(q)); }).slice(0, 2);
      if (en.length < 2 && P.I.a && P.I.b) en = [qDiv(qSum(P.I.a.q, qMul(Q(2), P.I.b.q)), Q(3)), qDiv(qSum(qMul(Q(2), P.I.a.q), P.I.b.q), Q(3))];
      if (en.length === 2 && en.every(Boolean)) return { x1: V(en[0]), x2: V(en[1]), y: F.valor(V(en[0])) };
      return null;
    }
    // dos raices dentro del dominio
    var rd = F.raices === "todos" ? [] : F.raices.filter(function (r) { return enConj(dom, r); });
    if (rd.length >= 2) return { x1: rd[0], x2: rd[1], y: V(Q(0)) };
    if (F.familia !== "cuadrática") return null;
    // simetricos respecto del vertice
    var xv = F.tramos[0].I.b.q;
    var ds = [1, 2, 3, 4, 5, 10].map(function (n) { return Q(n); }).concat([Q(1, 2), Q(1, 4), Q(1, 10), Q(1, 100)]);
    for (var i = 0; i < ds.length; i++) {
      var a = V(qRes(xv, ds[i])), b = V(qSum(xv, ds[i]));
      if (enConj(dom, a) && enConj(dom, b)) return { x1: a, x2: b, y: F.valor(a) };
    }
    return null;
  }
  // un valor del codominio que no es imagen
  function noImagen(B, im) {
    var c = CANDIDATOS.map(V);
    B.forEach(function (I) { if (I.a) c.push(I.a); if (I.b) c.push(I.b); });
    im.forEach(function (I) { if (I.a) c.push(I.a); if (I.b) c.push(I.b); });
    for (var i = 0; i < c.length; i++) if (enConj(B, c[i]) && !enConj(im, c[i])) return c[i];
    return null;
  }

  // ventana del grafico: los puntos notables con margen
  function rangoGrafico(F, dom, c0, huecos) {
    var xs = [0];
    dom.forEach(function (I) { if (I.a) xs.push(I.a.n); if (I.b) xs.push(I.b.n); });
    c0.forEach(function (I) { if (I.a) xs.push(I.a.n); });
    huecos.forEach(function (h) { xs.push(h.n); });
    F.tramos.forEach(function (t) { if (t.I.a) xs.push(t.I.a.n); if (t.I.b) xs.push(t.I.b.n); });
    var a = Math.min.apply(null, xs), b = Math.max.apply(null, xs), d = Math.max(1.5, (b - a) * 0.5);
    a = Math.floor(a - d); b = Math.ceil(b + d);
    // al menos 6 unidades de ancho (las exponenciales y logaritmicas se ven mejor)
    if (b - a < 6) { var cx = (a + b) / 2; a = Math.floor(cx - 3); b = Math.ceil(cx + 3); }

    // rango y: los valores notables (0, asintotas horizontales, f en los x
    // notables) y lo que toma la funcion en la ventana, sin irse demasiado
    // lejos (cerca de una asintota vertical la funcion se dispara)
    var asin = F.asintotas || [], fy = [0];
    asin.forEach(function (s) { if (s.y !== undefined) fy.push(s.y); });
    xs.forEach(function (x) { if (enConj(dom, { n: x })) { var y = F.f(x); if (isFinite(y)) fy.push(y); } });
    var lo = Math.min.apply(null, fy), hi = Math.max.apply(null, fy), span = hi - lo, cap = Math.max(4, 0.6 * span);
    var bordes = asin.filter(function (s) { return s.x !== undefined; }).map(function (s) { return s.x; });
    for (var i = 0; i <= 300; i++) {
      var x = a + (b - a) * i / 300;
      if (!enConj(dom, { n: x })) continue;
      if (bordes.some(function (xb) { return Math.abs(x - xb) < (b - a) * 0.03; })) continue;
      var y = F.f(x);
      if (!isFinite(y)) continue;
      lo = Math.min(lo, Math.max(y, Math.min.apply(null, fy) - cap));
      hi = Math.max(hi, Math.min(y, Math.max.apply(null, fy) + cap));
    }
    var pad = Math.max(0.5, (hi - lo) * 0.08);
    return { xMin: a, xMax: b, yMin: Math.floor(lo - pad), yMax: Math.ceil(hi + pad), asintotas: asin };
  }

  var API = {
    analizar: analizar, leerConjunto: leerConjunto, piezasConj: piezasConj, textoPiezas: textoPiezas,
    vTexto: vTexto, qTexto: qTexto, vNeg: vNeg, vCmp: vCmp, enConj: enConj, intervalo: iv, vIgual: vIgual, puntosEn: puntosEn, V: V, Q: Q, textoPoli: textoPoli, piezasFactor: piezasFactor, textoConj: function (A) { return textoPiezas(piezasConj(A)); },
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (raiz) raiz.__pizarraAnalisis = API;
})(typeof window !== "undefined" ? window : null);
