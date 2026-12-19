// Analisis de funciones de variable real por familias, con cuentas exactas.
// Dada una formula (f(x) = 2x² − 3x + 1, (2x + 1)/(x − 3), 3·2^(x − 1) − 4,
// log₂(x + 1) − 3...) reconoce la familia y calcula:
//  - dominio (con una restriccion opcional), imagen,
//  - conjuntos de ceros, de positividad y de negatividad,
//  - intervalos de crecimiento y de decrecimiento,
//  - inyectividad (con un contraejemplo si no lo es) y sobreyectividad
//    respecto de un codominio (ℝ si no se da otro),
//  - elementos notables (vertice, asintotas, ordenada al origen, raices).
// Familias: constante, lineal, cuadratica, cubica, homografica (ax + b)/(cx + d),
// exponencial k·b^(αx + β) + v y logaritmica k·log_b(αx + β) + v; las demas
// polinomicas y racionales (con la derivada: familiaRacional), con raiz
// k·ⁿ√g(x) + v o k/ⁿ√g(x) + v (familiaRaiz), con valor absoluto (se separan en
// casos segun el signo de lo de adentro) y definidas por tramos:
// x² si x < 0; x − 1 si 0 ≤ x ≤ 2; √x si x > 2 (familiaTramos).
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
  // ℝ − A, y A − B
  function complemento(A) {
    var r = [], a = null, ca = false, fin = false;
    normalizar(A).forEach(function (I) {
      if (I.a) r.push(iv(a, I.a, ca, !I.ca));
      a = I.b; ca = !I.cb; fin = !I.b;
    });
    if (!fin) r.push(iv(a, null, ca));
    return r.filter(function (I) { return !vacio(I); });
  }
  function menos(A, B) { return interConj(A, complemento(B)); }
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
      if (p.raiz) return textoRaiz(p, textoPiezas(p.raiz));
      return vTexto(p);
    }).join("");
  }

  function textoRaiz(p, t) {
    return (p.indice === "3" ? "∛" : p.indice ? "√[" + p.indice + "]" : "√") + (/^(\w|\d+)$/.test(t) ? t : "(" + t + ")");
  }
  // un conjunto escrito como condicion: −2 ≤ x < 0, x ≠ 2, x ≤ −3 o x ≥ 3
  function piezasCondicion(A, vari) {
    A = normalizar(A);
    if (A.length === 1 && !A[0].a && !A[0].b) return [vari + " ∈ ℝ"];
    var C = complemento(A), r = [];
    if (C.every(esPunto)) {
      C.forEach(function (I, i) { r.push((i ? " y " : "") + vari + " ≠ ", I.a); });
      return r;
    }
    A.forEach(function (I, i) {
      if (i) r.push(" o ");
      if (esPunto(I)) r.push(vari + " = ", I.a);
      else if (!I.a) r.push(vari + (I.cb ? " ≤ " : " < "), I.b);
      else if (!I.b) r.push(vari + (I.ca ? " ≥ " : " > "), I.a);
      else r.push(I.a, (I.ca ? " ≤ " : " < ") + vari + (I.cb ? " ≤ " : " < "), I.b);
    });
    return r;
  }

  // --------------------------------------------------------------- lectura
  var SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", SUB = "₀₁₂₃₄₅₆₇₈₉";
  // Texto escrito -> { nombre, vari, arbol }
  // arbol: { k: "num", q } | { k: "x" } | { k: "e" } | { k: "suma"|"resta"|"mul"|"div"|"pot", a, b }
  //        | { k: "neg", a } | { k: "log", base: q|"e", a } | { k: "exp", a }
  //        | { k: "raiz", n, a } | { k: "abs", a }
  // Por tramos (x² si x < 0; x − 1 si x ≥ 0), arbol es { k: "tramos",
  // ramas: [{ arbol, conj }] }; «en otro caso» es lo que queda de ℝ.
  var OTRO_CASO = /^(?:en\s+(?:otro|cualquier otro)\s+caso|en\s+caso\s+contrario|si\s+no)\.?$/i;
  function leer(texto) {
    var s = String(texto || "").trim();
    if (!/\bsi\b|\ben\s+(?:otro|caso|cualquier)/i.test(s)) {
      if (/;/.test(s)) errar("Por tramos, escribí la condición de cada uno: x² si x < 0; x − 1 si x ≥ 0");
      return leerFormula(s);
    }
    var nombre = null, vari = null, m;
    if ((m = /^([A-Za-z][\w']*)\s*\(\s*([A-Za-z])\s*\)\s*=/.exec(s))) { nombre = m[1]; vari = m[2]; s = s.slice(m[0].length); }
    else if ((m = /^y\s*=/.exec(s))) s = s.slice(m[0].length);
    s = s.trim().replace(/^\{/, "");
    var partes = s.split(/[;\n]/).map(function (t) { return t.trim(); }).filter(Boolean), ramas = [], resto = null;
    partes.forEach(function (t, i) {
      var k = /^(.*?)[,\s]+(si\s+no\b|si\b|en\s+(?:otro|caso|cualquier).*$)(.*)$/i.exec(t);
      if (!k) errar("Falta la condición del tramo «" + t + "»: escribí, por ejemplo, x² si x < 0");
      var L = leerFormula(k[1]), otro = OTRO_CASO.test((k[2] + k[3]).trim());
      if (L.conX) {
        if (vari && L.vari !== vari) errar("Todos los tramos tienen que usar la misma variable (" + vari + ")");
        vari = L.vari;
      }
      var rama = { arbol: L.arbol, conj: null };
      if (otro) {
        if (i !== partes.length - 1) errar("«en otro caso» va en el último tramo");
        resto = rama;
      } else {
        if (!k[3].trim()) errar("Falta la condición del tramo «" + t + "»");
        rama.conj = leerCondicion(k[3]);
      }
      ramas.push(rama);
    });
    if (resto) {
      resto.conj = complemento([].concat.apply([], ramas.map(function (q) { return q.conj || []; })));
      if (!resto.conj.length) errar("«en otro caso» no deja ningún valor: los otros tramos ya cubren ℝ");
    }
    ramas.forEach(function (a, i) {
      ramas.slice(i + 1).forEach(function (b) {
        var K = interConj(a.conj, b.conj);
        if (K.length) errar("Dos tramos se superponen en " + textoPiezas(piezasConj(K)) + ": no sería una función");
      });
    });
    return { nombre: nombre, vari: vari || "x", arbol: { k: "tramos", ramas: ramas } };
  }
  // x < 0, −2 ≤ x < 0, x ≠ 2, x = 2, x ∈ [0, 1], x ≤ −3 o x ≥ 3
  function leerCondicion(t) {
    var A = [];
    t.trim().replace(/\.$/, "").split(/\s+(?:o|ó|∨)\s+/).forEach(function (p) {
      var s = p.trim().replace(/^[A-Za-z]\s*∈\s*/, ""), m;
      if ((m = /^[A-Za-z]\s*(≠|!=|=)\s*(.+)$/.exec(s))) {
        var q = leerNumero(m[2].replace(/\s+/g, ""));
        if (!q) errar("No se entiende la condición «" + p.trim() + "»");
        A = A.concat(m[1] === "=" ? [punto(V(q))] : quitarPuntos(REALES, [V(q)]));
      } else A = A.concat(leerConjunto(s) || []);
    });
    return normalizar(A);
  }
  function leerFormula(texto) {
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
    if (/[<>=≤≥]/.test(s)) errar("Escribí solo la función, sin desigualdades (por tramos: x² si x < 0; x − 1 si x ≥ 0)");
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
      if ((m = /^(?:√\s*\[\s*(\d+)\s*\]|√|∛|∜|sqrt|cbrt)/.exec(s.slice(i)))) {
        var ind = m[1] ? parseInt(m[1], 10) : /∛|cbrt/.test(m[0]) ? 3 : m[0] === "∜" ? 4 : 2;
        if (ind < 2 || ind > 9) errar("El índice de la raíz tiene que estar entre 2 y 9");
        tk.push({ t: "fun", f: "raiz", n: ind }); i += m[0].length; continue;
      }
      if (/^abs/.test(s.slice(i))) { tk.push({ t: "fun", f: "abs" }); i += 3; continue; }
      if (/^exp/.test(s.slice(i))) { tk.push({ t: "fun", f: "exp" }); i += 3; continue; }
      if (/^pi|^π/.test(s.slice(i))) errar("Por ahora los coeficientes tienen que ser racionales (sin π)");
      if (/[A-Za-z]/.test(c)) {
        if (c === "e" && vari !== "e") { tk.push({ t: "e" }); i++; continue; }
        if (vari && c !== vari) errar("La variable es " + vari + ": no se entiende «" + c + "»");
        vari = c;
        tk.push({ t: "x" }); i++; continue;
      }
      if ("+-*/^()[]{}|".indexOf(c) >= 0) {
        tk.push({ t: c === "[" || c === "{" ? "(" : c === "]" || c === "}" ? ")" : c }); i++; continue;
      }
      errar("No se entiende «" + c + "»");
    }

    // barras: cuantas «|» hay abiertas en el parentesis actual. Donde empieza
    // un termino, «|» abre; despues de uno, cierra la ultima que se abrio.
    var p = 0, barras = 0;
    function ver(t) { return tk[p] && tk[p].t === t; }
    function expr() {
      var r = termino();
      while (ver("+") || ver("-")) { var o = tk[p++].t, b = termino(); r = { k: o === "+" ? "suma" : "resta", a: r, b: b }; }
      return r;
    }
    function empiezaAtomo() { return tk[p] && (/^(num|x|e|fun|\()$/.test(tk[p].t) || (tk[p].t === "|" && !barras)); }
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
        var antes = barras;
        barras = 0;
        var r = expr();
        barras = antes;
        if (!ver(")")) errar("Falta cerrar un paréntesis");
        p++;
        return { k: "par", a: r };
      }
      if (t.t === "|") {
        p++;
        barras++;
        var d = expr();
        barras--;
        if (!ver("|")) errar("Falta cerrar una barra del valor absoluto");
        p++;
        return { k: "abs", a: d };
      }
      p++;
      if (t.t === "num") return { k: "num", q: t.q };
      if (t.t === "x") return { k: "x" };
      if (t.t === "e") return { k: "e" };
      if (t.t === "fun" && (t.f === "raiz" || t.f === "abs")) {
        // √x, √(x + 1): la raíz toma solo lo que tiene al lado
        var ar = atomo();
        return t.f === "abs" ? { k: "abs", a: ar } : { k: "raiz", n: t.n, a: ar };
      }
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
    return { nombre: nombre, vari: vari || "x", arbol: arbol, conX: !!vari };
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
  //  { t: "raiz", k, n, inv, g, v }: k·ⁿ√g(x) + v, o k/ⁿ√g(x) + v con inv
  //  { t: "econst" }: el numero e solo (solo sirve como base)
  var NO_FAMILIA = "Esa combinación todavía no se analiza: se pueden usar polinómicas, racionales, exponenciales, " +
    "logarítmicas y con una raíz (k·√(…) + v), también con valor absoluto o por tramos";
  // condiciones g(x) ≥ 0 de las raices que se cancelan al operar: (√x)² − 5
  // es x − 5, pero solo para x ≥ 0
  var condiciones = [];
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
        if (A.t === "raiz" && B.t === "raiz" && mismaRaiz(A, B)) return potRaiz(A, 2, qMul(A.k, B.k));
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
        if (esConst(N) && D.t === "raiz" && qCero(D.v)) {
          if (qCero(valorConst(N))) errar("El numerador es 0: escribí 0");
          return { t: "raiz", k: qDiv(valorConst(N), D.k), n: D.n, inv: !D.inv, g: D.g, v: Q(0) };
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
      case "raiz": return raizDe(forma(n.a), n.n);
    }
    errar(NO_FAMILIA);
  }
  function raizDe(G, n) {
    if (G.t !== "rac") errar("Dentro de la raíz tiene que haber un polinomio o un cociente de polinomios");
    if (esConst(G)) {
      var c = valorConst(G);
      if (c.n < 0 && n % 2 === 0) errar("La raíz de índice par de un número negativo no es real");
      var w = raizN(V(c), n);
      if (!w.q) errar("Por ahora los coeficientes tienen que ser racionales (sin " + vTexto(w) + ")");
      return rac([w.q]);
    }
    return { t: "raiz", k: Q(1), n: n, inv: false, g: G, v: Q(0) };
  }
  function mismaRaiz(A, B) {
    return A.n === 2 && B.n === 2 && !A.inv && !B.inv && qCero(A.v) && qCero(B.v) &&
      pGrado(pSum(pMul(A.g.num, B.g.den), pNeg(pMul(B.g.num, A.g.den)))) < 0;
  }
  // k·(ⁿ√g)^e con e multiplo de n: k·g^(e/n) (solo donde existe la raiz)
  function potRaiz(F, e, k) {
    if (!qCero(F.v) || e % F.n) errar(NO_FAMILIA);
    if (F.n % 2 === 0) condiciones.push({ g: F.g, estricta: F.inv !== e < 0 });
    var num = [Q(1)], den = [Q(1)];
    for (var i = 0; i < Math.abs(e / F.n); i++) { num = pMul(num, F.g.num); den = pMul(den, F.g.den); }
    return racSimple(F.inv !== e < 0 ? rac(pEsc(den, k), num) : rac(pEsc(num, k), den));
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
    if (F.t === "raiz") {
      if (qCero(k)) return rac([Q(0)]);
      return { t: "raiz", k: qMul(F.k, k), n: F.n, inv: F.inv, g: F.g, v: qMul(F.v, k) };
    }
    if (F.t === "exp" || F.t === "log") {
      if (qCero(k)) return rac([Q(0)]);
      return { t: F.t, k: qMul(F.k, k), b: F.b, al: F.al, be: F.be, v: qMul(F.v, k) };
    }
    errar("Por ahora el número e solo puede ir como base de una potencia (e^x) o en ln");
  }
  function sumar(A, B) {
    if (A.t === "rac" && B.t === "rac") return racSimple(rac(pSum(pMul(A.num, B.den), pMul(B.num, A.den)), pMul(A.den, B.den)));
    var conK = /^(exp|log|raiz)$/;
    if (conK.test(A.t) && esConst(B)) return conV(A, valorConst(B));
    if (conK.test(B.t) && esConst(A)) return conV(B, valorConst(A));
    if (A.t === "econst" || B.t === "econst") errar("Por ahora el número e solo puede ir como base de una potencia (e^x) o en ln");
    errar(NO_FAMILIA);
  }
  function conV(F, c) { return Object.assign({}, F, { v: qSum(F.v, c) }); }
  function potenciaF(n) {
    var B = forma(n.a), E = forma(n.b);
    if (esConst(E) && B.t === "raiz") {
      var er = valorConst(E);
      if (!qEntero(er) || Math.abs(er.n) > 12 || !er.n) errar(NO_FAMILIA);
      return potRaiz(B, er.n, qPot(B.k, er.n));
    }
    // exponente ±1/n: raiz
    if (esConst(E) && B.t === "rac") {
      var e1 = valorConst(E);
      if (Math.abs(e1.n) === 1 && e1.d > 1 && e1.d <= 9) {
        var Rz = raizDe(B, e1.d);
        if (e1.n > 0) return Rz;
        return Rz.t === "raiz" ? Object.assign(Rz, { inv: true }) : rac(Rz.den, Rz.num);
      }
    }
    // exponente constante entero: potencia de un cociente de polinomios
    if (esConst(E) && B.t === "rac") {
      var q = valorConst(E);
      if (!qEntero(q)) errar("De los exponentes fraccionarios se analizan los de la forma 1/n (una raíz)");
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
          var implic = a.k === "num" && ((b.k === "x" && !esValor) || b.k === "log" || b.k === "exp" || b.k === "raiz" || b.k === "abs" || prec(b) < 2 ||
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
          if (ba.k === "raiz") base = ["("].concat(base, [")"]);
          if (sup !== null && (ba.k === "raiz" || ba.k === "abs")) return base.concat([sup]);
          if (sup !== null && base.every(function (p) { return typeof p === "string" || p.n !== undefined; }))
            return base.concat([sup]);
          return base.concat(["^(" + ex + ")"]);
        }
        case "raiz": { var rz = { raiz: pz(sinPar(x.a)) }; if (x.n !== 2) rz.indice = String(x.n); return [rz]; }
        case "abs": return ["|"].concat(pz(sinPar(x.a)), ["|"]);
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
      if (p.raiz) return textoRaiz(p, textoPlano(p.raiz));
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
        case "abs": return "abs(" + j(x.a) + ")";
        case "raiz": return x.n === 2 ? "sqrt(" + j(x.a) + ")" : x.n === 3 ? "cbrt(" + j(x.a) + ")"
          : x.n % 2 ? "(sign(" + j(x.a) + ") * abs(" + j(x.a) + ") ** (1/" + x.n + "))" : "(" + j(x.a) + " ** (1/" + x.n + "))";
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
    return familiaRacional(P, [Q(1)], vari);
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
    if (qCero(b)) return V(a);
    if (m === 1) return V(qSum(a, b));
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
    return r.length > 60 ? null : r;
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
    if (Math.abs(E[0]) > 1e6 || Math.abs(E[E.length - 1]) > 1e6) return null;
    G.ps = divisores(E[0]); G.qs = divisores(E[E.length - 1]);
    if (!G.ps || !G.qs) return null; // demasiados divisores para probar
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
    if (!G.raiz) return null; // ningun candidato es raiz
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
    var c3 = P[3], s = qSigno(c3), G = gauss(P);
    if (!G) return familiaRacional(P, [Q(1)], vari); // sin raices racionales: con la derivada
    var Fq = familiaPoli(G.cociente, vari);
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

  // ---------------------------------------------------------- raices exactas
  // ⁿ√v: exacta si se puede (√12 = 2√3, ∛(8/27) = 2/3)
  function raizN(v, n) {
    if (Math.abs(v.n) < 1e-12) return V(Q(0));
    var sg = v.n < 0 ? -1 : 1, num = sg * Math.pow(Math.abs(v.n), 1 / n);
    if (v.q) {
      var q = qAbs(v.q), a = Math.round(Math.pow(q.n, 1 / n)), b = Math.round(Math.pow(q.d, 1 / n));
      if (Math.pow(a, n) === q.n && Math.pow(b, n) === q.d) return V(Q(sg * a, b));
      if (n === 2 && q.n * q.d <= 1e12) { var s = raizEntera(q.n * q.d); return valQr(Q(0), Q(s.k, q.d), s.m); }
      if (n === 3 && q.n * q.d * q.d <= 1e12) {
        var m = q.n * q.d * q.d, k = 1;
        for (var i = Math.floor(Math.pow(m, 1 / 3)) + 1; i > 1; i--) if (m % (i * i * i) === 0) { k = i; m /= i * i * i; break; }
        var co = Q(k, q.d);
        return VS((sg < 0 ? "−" : "") + (co.n === 1 ? "" : co.n) + "∛" + m, co.d === 1 ? null : String(co.d), num);
      }
      return VS((sg < 0 ? "−" : "") + "√[" + n + "](" + qTexto(q) + ")", null, num);
    }
    if (/≈/.test(v.num) || sg < 0) return aprox(num);
    return VS((n === 2 ? "√" : n === 3 ? "∛" : "√[" + n + "]") + "(" + vTexto(v) + ")", null, num);
  }
  function pDeriv(P) {
    var r = P.slice(1).map(function (c, i) { return qMul(c, Q(i + 1)); });
    return r.length ? pRecortar(r) : [Q(0)];
  }
  // raices reales distintas, de menor a mayor: exactas (racionales, con √ o ∛)
  // cuando se puede; si no, aproximadas (≈)
  function raicesTodas(P) {
    P = pRecortar(P);
    var r = [], g = pGrado(P);
    if (g > 8) errar("El grado es demasiado alto (hasta 8)");
    function sumar1(v) { if (!r.some(function (x) { return vIgual(x, v); })) r.push(v); }
    while (g > 2) {
      var G = gauss(P);
      if (!G) break;
      sumar1(V(G.raiz));
      P = pRecortar(G.cociente); g = pGrado(P);
    }
    if (g === 1 || g === 2) familiaPoli(P, "x").raices.forEach(sumar1);
    else if (g > 2) {
      var medio = P.slice(1, -1).every(qCero), par = P.every(function (c, i) { return i % 2 === 0 || qCero(c); });
      if (medio) {
        var w = qDiv(qNeg(P[0]), P[g]);
        if (g % 2) sumar1(raizN(V(w), g));
        else if (w.n > 0) { var x0 = raizN(V(w), g); sumar1(vNeg(x0)); sumar1(x0); }
      } else if (par) {
        raicesTodas(P.filter(function (_, i) { return i % 2 === 0; })).forEach(function (t) {
          if (t.n < 0) return;
          var x1 = raizN(t, 2);
          sumar1(vNeg(x1)); sumar1(x1);
        });
      } else raicesNum(P.map(qVal)).forEach(function (x) { sumar1(aprox(x)); });
    }
    return r.sort(function (a, b) { return a.n - b.n; });
  }
  // raices reales de un polinomio con coeficientes decimales: entre dos ceros
  // seguidos de la derivada hay a lo sumo una (biseccion)
  function raicesNum(P) {
    var g = P.length - 1;
    while (g > 0 && Math.abs(P[g]) < 1e-14) g--;
    if (g < 1) return [];
    P = P.slice(0, g + 1);
    if (g === 1) return [-P[0] / P[1]];
    function f(x) { var y = 0; for (var i = g; i >= 0; i--) y = y * x + P[i]; return y; }
    var cota = 1 + Math.max.apply(null, P.slice(0, g).map(function (c) { return Math.abs(c / P[g]); }));
    var cr = [-cota].concat(raicesNum(P.slice(1).map(function (c, i) { return c * (i + 1); }))
      .filter(function (x) { return Math.abs(x) < cota; }), [cota]);
    var r = [], esc = P.reduce(function (a, c) { return a + Math.abs(c); }, 0);
    for (var i = 0; i + 1 < cr.length; i++) {
      var a = cr[i], b = cr[i + 1], fa = f(a), fb = f(b);
      if (i && Math.abs(fa) < 1e-10 * esc) { r.push(a); continue; } // raiz doble
      if (fa * fb >= 0) continue;
      for (var k = 0; k < 200 && b - a > 1e-15 * (1 + Math.abs(a)); k++) {
        var m = (a + b) / 2, fm = f(m);
        if (fm === 0) { a = b = m; break; }
        if ((fm > 0) === (fa > 0)) a = m; else b = m;
      }
      r.push((a + b) / 2);
    }
    return r.filter(function (x, j) { return !j || x - r[j - 1] > 1e-9 * (1 + Math.abs(x)); });
  }

  // x tal que F(x) = y (y racional) para una forma (rac, exp, log, raiz), sin
  // mirar el dominio
  function preimagenes(Fm, y) {
    if (Fm.t === "rac") {
      var P = pSum(Fm.num, pNeg(pEsc(Fm.den, y)));
      return pGrado(P) <= 0 ? [] : raicesTodas(P);
    }
    var q = qDiv(qRes(y, Fm.v), Fm.k);
    if (Fm.t === "exp") return q.n > 0 ? [despejar(logaritmo(Fm.b, q), Fm.al, Fm.be)] : [];
    if (Fm.t === "log") return [despejar(potencia(Fm.b, q), Fm.al, Fm.be)];
    if (Fm.inv) { if (!q.n) return []; q = qDiv(Q(1), q); }
    if (q.n < 0 && Fm.n % 2 === 0) return [];
    return preimagenes(Fm.g, qPot(q, Fm.n));
  }

  // Cociente de polinomios N/D sin factores comunes (y polinomios que no tienen
  // su propia familia, con D = 1): crecimiento con el signo de la derivada
  function familiaRacional(N, D, vari) {
    var gN = pGrado(N), gD = pGrado(D), esPoli = gD === 0;
    var polos = esPoli ? [] : raicesTodas(D);
    var der = pSum(pMul(pDeriv(N), D), pNeg(pMul(N, pDeriv(D))));
    var crit = raicesTodas(der).filter(function (c) { return !polos.some(function (p) { return vIgual(p, c); }); });
    function f(x) { return pEvalN(N, x) / pEvalN(D, x); }
    var cortes = polos.concat(crit).sort(function (a, b) { return a.n - b.n; }), tramos = [], a = null;
    function esPolo(c) { return polos.indexOf(c) >= 0; }
    cortes.concat([null]).forEach(function (c) {
      var I = iv(a, c, false, !!c && !esPolo(c));
      tramos.push({ I: I, dir: pEvalN(der, muestra(I)) > 0 ? 1 : -1 });
      a = c;
    });
    var lc = qDiv(N[gN] || Q(0), D[gD]), dif = gN - gD;
    var F = {
      familia: esPoli ? "polinómica de grado " + gN : "racional",
      dom: quitarPuntos(REALES, polos), f: f, tramos: tramos, crit: crit,
      valor: function (v) {
        if (v.q) return V(qDiv(pEval(N, v.q), pEval(D, v.q)));
        if (v.qr) {
          var m = v.qr.m, n = qrEvalPoli(N, v.qr), d = qrEvalPoli(D, v.qr);
          var nor = qRes(qMul(d.a, d.a), qMul(qMul(d.b, d.b), Q(m)));
          var r = qrMul(n, { a: qDiv(d.a, nor), b: qDiv(qNeg(d.b), nor) }, m);
          return valQr(r.a, r.b, m);
        }
        return aprox(f(v.n));
      },
      lim: function (p, lado) {
        if (!p) return dif < 0 ? V(Q(0)) : dif === 0 ? V(lc) : qSigno(lc) * (lado === "a" && dif % 2 ? -1 : 1) > 0 ? INF : MINF;
        if (!polos.some(function (c) { return vIgual(c, p); })) return F.valor(p);
        var e = 1e-6 * (1 + Math.abs(p.n));
        return f(p.n + (lado === "a" ? e : -e)) > 0 ? INF : MINF;
      },
      raices: gN <= 0 ? [] : raicesTodas(N),
      elementos: [], asintotas: polos.map(function (p) { return { x: p.n }; }), marcar: crit, notas: {},
    };
    polos.forEach(function (p) { F.elementos.push(["Asíntota vertical: " + vari + " = ", p]); });
    if (!esPoli && dif <= 0) {
      var yh = dif < 0 ? Q(0) : lc;
      F.elementos.push(["Asíntota horizontal: y = ", V(yh)]);
      F.asintotas.push({ y: qVal(yh) });
    } else if (!esPoli && dif === 1) F.elementos.push(["Asíntota oblicua: y = " + textoPoli(pDivRes(N, D).c, vari)]);
    crit.forEach(function (c) {
      var i = cortes.indexOf(c), d0 = tramos[i].dir, d1 = tramos[i + 1].dir;
      if (d0 === d1) return;
      var e = [(d0 > 0 ? "Máximo" : "Mínimo") + " relativo: (", c, ", ", F.valor(c), ")"];
      e.x = c;
      F.elementos.push(e);
    });
    if (!polos.some(function (p) { return p.n === 0; })) F.elementos.push(["Ordenada al origen: (0, ", F.valor(V(Q(0))), ")"]);
    var tD = textoPoli(D, vari), tN = textoPoli(N, vari), td = textoPoli(der, vari);
    F.notas.dom = esPoli ? "Polinómica: no tiene restricciones" : "El denominador no puede ser 0: " + tD + " ≠ 0" +
      (polos.length ? "" : " (nunca es 0)");
    F.notas.im = esPoli && gN % 2 ? "Grado impar: toma todos los valores"
      : crit.length ? "Con los extremos relativos y los límites en los bordes" : "Con los límites en los bordes del dominio";
    F.notas.c0 = gN <= 0 ? "El numerador nunca es 0"
      : (esPoli ? "" : "Se anula el numerador: ") + tN + " = 0" + (F.raices.length ? "" : " no tiene raíces reales");
    F.notas.mono = "f′(" + vari + ") = " + (esPoli ? td : "(" + td + ")/(" + tD + ")²") + (crit.length ? ": se anula en " + vari + " = " +
      crit.map(vTexto).join(" y ") : ": no se anula");
    return F;
  }

  // k·ⁿ√g(x) + v, o k/ⁿ√g(x) + v. La raiz es creciente: crece donde crece g
  // (al reves si k < 0 o si divide)
  function familiaRaiz(E, vari) {
    var S = familiaDeRac(E.g, vari), G = S.F, k = E.k, v = E.v, n = E.n, par = n % 2 === 0;
    var gDom = quitarPuntos(G.dom, S.huecos), sg = signos(G, gDom);
    var dom = par ? normalizar(sg.pos.concat(E.inv ? [] : sg.ceros)) : E.inv ? menos(gDom, sg.ceros) : gDom;
    if (!dom.length) errar("El radicando nunca es " + (E.inv ? "positivo" : "≥ 0") + ": la función no está definida para ningún " + vari);
    var nomRaiz = n === 2 ? "raíz cuadrada" : n === 3 ? "raíz cúbica" : "raíz de índice " + n, tg = textoRac(E.g, vari);
    var sr = (n === 2 ? "√" : n === 3 ? "∛" : "√[" + n + "]") + "(" + tg + ")", T = qDiv(qNeg(v), k);
    function rz(y) { return (y < 0 ? -1 : 1) * Math.pow(Math.abs(y), 1 / n); }
    function cuenta(r) { // k·r + v, o k/r + v, con r = ⁿ√g exacta
      if (!E.inv) return r.qr ? valQr(qSum(qMul(k, r.qr.a), v), qMul(k, r.qr.b), r.qr.m) : combinar(k, r, v);
      if (r.q) return V(qSum(qDiv(k, r.q), v));
      if (r.qr && qCero(r.qr.a)) return valQr(v, qDiv(k, qMul(r.qr.b, Q(r.qr.m))), r.qr.m); // k/(c√m) = k√m/(cm)
      return aprox(qVal(k) / r.n + qVal(v));
    }
    var F = {
      familia: "con " + nomRaiz,
      dom: dom,
      f: function (x) {
        var y = G.f(x);
        if (par && y < 0) return y > -1e-9 && !E.inv ? qVal(v) : NaN;
        return (E.inv ? qVal(k) / rz(y) : qVal(k) * rz(y)) + qVal(v);
      },
      valor: function (p) { return cuenta(raizN(G.valor(p), n)); },
      tramos: [],
      lim: function (p, lado) {
        var L = G.lim(p, lado), s = qSigno(k);
        if (L.inf) return E.inv ? V(v) : L.inf * s > 0 ? INF : MINF;
        if (Math.abs(L.n) > 1e-12) return cuenta(raizN(L, n));
        if (!E.inv) return V(v);
        // 1/ⁿ√g con g → 0: el signo de g cerca
        var x = p ? p.n + (lado === "a" ? 1 : -1) * 1e-6 * (1 + Math.abs(p.n)) : (lado === "a" ? -1e6 : 1e6);
        return (par || G.f(x) > 0 ? 1 : -1) * s > 0 ? INF : MINF;
      },
      raices: [], elementos: [], asintotas: [], notas: {}, marcar: [], sub: S,
    };
    if (G.raices === "todos") errar("El radicando es siempre 0: escribí la función sin la raíz");
    G.tramos.forEach(function (t) {
      interConj(dom, [t.I]).forEach(function (J) { F.tramos.push({ I: J, dir: t.dir * qSigno(k) * (E.inv ? -1 : 1) }); });
    });
    F.raices = preimagenes(E, Q(0)).filter(function (r) { return enConj(dom, r); });
    F.marcar = (G.marcar || []).filter(function (p) { return enConj(dom, p); });
    if (par && !E.inv) dom.forEach(function (I) {
      if (I.a && I.ca) F.elementos.push(["Punto de arranque: (", I.a, ", ", F.valor(I.a), ")"]);
      if (I.b && I.cb && !esPunto(I)) F.elementos.push(["Punto de arranque: (", I.b, ", ", F.valor(I.b), ")"]);
    });
    dom.forEach(function (I) {
      [[I.a, I.ca, "a"], [I.b, I.cb, "b"]].forEach(function (b) {
        if (!b[0] || b[1] || !F.lim(b[0], b[2]).inf || F.asintotas.some(function (s) { return s.x === b[0].n; })) return;
        F.asintotas.push({ x: b[0].n });
        F.elementos.push(["Asíntota vertical: " + vari + " = ", b[0]]);
      });
    });
    if (enConj(dom, V(Q(0)))) F.elementos.push(["Ordenada al origen: (0, ", F.valor(V(Q(0))), ")"]);
    F.notas.dom = par ? "El radicando " + (E.inv ? "(en el denominador) tiene que ser positivo: " + tg + " > 0" : "no puede ser negativo: " + tg + " ≥ 0")
      : "La " + nomRaiz + " está definida para todo número real" + (E.inv ? ", pero el denominador no puede ser 0" : "");
    var uno = k.n === 1 && k.d === 1, luego = [];
    if (E.inv) luego.push("divide a " + qTexto(k)); else if (!uno) luego.push("multiplica por " + qTexto(k));
    if (!qCero(v)) luego.push((v.n > 0 ? "suma " : "resta ") + qTexto(qAbs(v)));
    F.notas.im = !par ? "Con los límites en los bordes de cada tramo"
      : E.inv ? "La raíz es > 0 y " + luego[0] + (luego[1] ? "; después se " + luego[1] : "")
        : "La raíz es ≥ 0" + (luego.length ? "; después se " + luego.join(" y se ") : "");
    F.notas.c0 = E.inv ? (qCero(v) ? "Una fracción con numerador no nulo nunca es 0" : qTexto(k) + "/" + sr + " = " + qTexto(qNeg(v)))
      : sr + " = " + qTexto(T) + (par && T.n < 0 ? ": una raíz de índice par nunca es negativa"
        : n === 2 || n === 3 ? "  ⇒  " + tg + " = " + qTexto(qPot(T, n)) : "");
    F.notas.mono = "La raíz es creciente: " + (!E.inv && k.n > 0 ? "crece donde crece el radicando"
      : E.inv && k.n < 0 ? "dividir por ella y k < 0 se compensan"
        : (E.inv ? "dividir por ella" : "k < 0") + " invierte el crecimiento del radicando");
    return F;
  }
  function textoRac(F, vari) {
    var t = textoPoli(F.num, vari);
    return pGrado(F.den) > 0 ? "(" + t + ")/(" + textoPoli(F.den, vari) + ")" : t;
  }

  // Ceros y signo dentro de dom, mirando cada tramo de monotonia por separado
  // (entre dos tramos la funcion puede saltar)
  function signos(F, dom) {
    var ceros = F.raices === "todos" ? dom : F.ceros ? interConj(dom, F.ceros)
      : normalizar(F.raices.filter(function (r) { return enConj(dom, r); }).map(punto));
    var pos = [], neg = [];
    F.tramos.forEach(function (t) {
      menos(interConj(dom, [t.I]), ceros).forEach(function (K) {
        var y = F.f(muestra(K));
        if (y > 0) pos.push(K); else if (y < 0) neg.push(K);
      });
    });
    return { ceros: ceros, pos: normalizar(pos), neg: normalizar(neg) };
  }

  // Los casos de una formula con valor absoluto: [{ conj, arbol }], con cada
  // |g| cambiado por g donde g ≥ 0 y por −g donde g < 0
  function separarAbs(arbol, vari) {
    var hallado = null;
    (function ver(n) { // la barra de mas adentro
      if (hallado || !n || typeof n !== "object") return;
      ver(n.a); ver(n.b);
      if (!hallado && n.k === "abs") hallado = n;
    })(arbol);
    if (!hallado) return null;
    function cambiar(n, por) {
      if (n === hallado) return por;
      var c = Object.assign({}, n);
      if (n.a && n.a.k) c.a = cambiar(n.a, por);
      if (n.b && n.b.k) c.b = cambiar(n.b, por);
      return c;
    }
    var S = familiaDe(hallado.a, vari), sg = signos(S.F, S.dom), r = [];
    [[normalizar(sg.pos.concat(sg.ceros)), { k: "par", a: hallado.a }],
      [sg.neg, { k: "par", a: { k: "neg", a: { k: "par", a: hallado.a } } }]].forEach(function (c) {
      if (!c[0].length) return;
      var otro = cambiar(arbol, c[1]), mas = separarAbs(otro, vari);
      if (!mas) { r.push({ conj: c[0], arbol: otro }); return; }
      mas.forEach(function (q) {
        var K = interConj(c[0], q.conj);
        if (K.length) r.push({ conj: K, arbol: q.arbol });
      });
    });
    return r;
  }

  // Varias formulas, cada una en su conjunto: [{ conj, arbol }]. `deAbs`: los
  // casos salen de un valor absoluto (se escriben las formulas simplificadas)
  function familiaTramos(casos, vari, deAbs) {
    var ramas = [], formulas = [];
    casos.forEach(function (c) {
      var arbol = c.arbol, S = familiaDe(arbol, vari);
      if (deAbs && S.Fm && S.Fm.t === "rac") {
        arbol = leerFormula(textoRac(S.Fm, vari)).arbol;
        S = Object.assign(familiaDe(arbol, vari), { dom: S.dom });
      }
      var dr = interConj(S.dom, c.conj);
      if (!dr.length) return;
      var tx = textoPiezas(piezasArbol(arbol, vari)), ya = formulas.indexOf(tx);
      if (deAbs && ya >= 0) { // dos casos que dan la misma formula
        ramas[ya].dom = normalizar(ramas[ya].dom.concat(dr));
        ramas[ya].conj = normalizar(ramas[ya].conj.concat(c.conj));
        return;
      }
      formulas.push(tx);
      ramas.push({ S: S, F: S.F, arbol: arbol, dom: dr, conj: c.conj });
    });
    if (!ramas.length) errar("Ningún tramo tiene puntos donde la función esté definida");
    function desde(I) { return I.a ? I.a.n : -Infinity; }
    function enOrden(I, J) { var x = desde(I), y = desde(J); return x === y ? (I.ca ? -1 : J.ca ? 1 : 0) : x < y ? -1 : 1; }
    ramas.sort(function (a, b) { return enOrden(a.dom[0], b.dom[0]); });
    function ramaDe(v) { return ramas.filter(function (r) { return enConj(r.dom, v); })[0]; }
    var F = {
      familia: deAbs ? "con valor absoluto" : "definida por tramos",
      ramas: ramas, ramaDe: ramaDe, deAbs: !!deAbs,
      dom: normalizar([].concat.apply([], ramas.map(function (r) { return r.dom; }))),
      f: function (x) { var r = ramaDe({ n: x }); return r ? r.F.f(x) : NaN; },
      valor: function (v) { var r = ramaDe(v); return r ? r.F.valor(v) : VS("no está definida", null, NaN); },
      // `rama`: de qué tramo es el límite (en el borde, cada lado tiene el suyo)
      lim: function (p, lado, rama) {
        if (!rama.F.ramas) return rama.F.lim(p, lado);
        return rama.F.lim(p, lado, rama.F.tramos.filter(function (t) { return tocaLado(t.I, p, lado); })[0].rama);
      },
      tramos: [], ceros: [], elementos: [], asintotas: [], marcar: [], notas: {},
    };
    ramas.forEach(function (r) {
      r.F.tramos.forEach(function (t) {
        interConj(r.dom, [t.I]).forEach(function (J) { F.tramos.push({ I: J, dir: esPunto(J) ? 0 : t.dir, rama: r }); });
      });
      F.ceros = F.ceros.concat(signos(r.F, r.dom).ceros);
      (r.F.marcar || []).forEach(function (v) { if (enConj(r.dom, v)) F.marcar.push(v); });
    });
    F.tramos.sort(function (a, b) { return enOrden(a.I, b.I); });
    F.ceros = normalizar(F.ceros);
    F.raices = F.ceros.filter(esPunto).map(function (I) { return I.a; });
    // el intervalo I llega a p por la derecha de p (lado "a") o por la izquierda ("b")
    function tocaLado(I, p, lado) {
      if (esPunto(I)) return false;
      if (!p) return lado === "a" ? !I.a : !I.b;
      if (lado === "a") return (!I.a || vCmp(I.a, p) <= 0) && (!I.b || vCmp(I.b, p) > 0);
      return (!I.a || vCmp(I.a, p) < 0) && (!I.b || vCmp(I.b, p) >= 0);
    }
    function lateral(p, lado) {
      var t = F.tramos.filter(function (q) { return tocaLado(q.I, p, lado); })[0];
      return t ? F.lim(p, lado, t.rama) : null;
    }
    F.continua = function (p) {
      var i = lateral(p, "b"), d = lateral(p, "a"), y = enConj(F.dom, p) ? F.valor(p) : null;
      return !!(i && d && y && !i.inf && !d.inf && vIgual(i, y) && vIgual(d, y));
    };
    var bordes = [];
    F.tramos.forEach(function (t) {
      [t.I.a, t.I.b].forEach(function (p) { if (p && !bordes.some(function (b) { return vIgual(b, p); })) bordes.push(p); });
    });
    bordes.sort(function (a, b) { return a.n - b.n; }).forEach(function (p) {
      var i = lateral(p, "b"), d = lateral(p, "a");
      if ((i && i.inf) || (d && d.inf)) {
        F.asintotas.push({ x: p.n });
        F.elementos.push(["Asíntota vertical: " + vari + " = ", p]);
      } else if (i && d && !vIgual(i, d)) F.elementos.push(["Salto en " + vari + " = ", p, ": por la izquierda se acerca a ", i, " y por la derecha a ", d]);
    });
    if (enConj(F.dom, V(Q(0)))) F.elementos.push(["Ordenada al origen: (0, ", F.valor(V(Q(0))), ")"]);
    F.notas.dom = !deAbs ? "La unión de los intervalos de cada tramo"
      : igualConj(F.dom, REALES) ? "El valor absoluto está definido para todo número real" : "Donde está definida cada fórmula";
    F.notas.im = "La unión de las imágenes de cada tramo";
    F.notas.c0 = "Se iguala a 0 cada tramo; la raíz vale si está en su intervalo";
    F.notas.mono = "Se estudia cada tramo con su fórmula";
    return F;
  }

  // ------------------------------------------------------- arbol -> familia
  // cociente de polinomios: { F, huecos, Fm (simplificado), original, datos }
  function familiaDeRac(Fm, vari) {
    var S = { huecos: [], original: { num: Fm.num, den: Fm.den } };
    if (pGrado(Fm.num) < 0 && pGrado(Fm.den) > 0) { S.huecos = raicesTodas(Fm.den); Fm = rac([Q(0)]); } else {
      var g = pMcd(Fm.num, Fm.den);
      if (pGrado(Fm.num) >= 0 && pGrado(g) >= 1) {
        S.huecos = raicesTodas(g);
        Fm = racSimple(rac(pDivRes(Fm.num, g).c, pDivRes(Fm.den, g).c));
      }
    }
    S.Fm = Fm;
    // datos exactos de la familia, para las demostraciones
    if (pGrado(Fm.den) <= 0) {
      var P = pRecortar(Fm.num), F = S.F = familiaPoli(P, vari);
      S.datos = { tipo: "poli", P: P };
      if (P.length === 3) { S.datos.h = qDiv(qNeg(P[1]), qMul(Q(2), P[2])); S.datos.k = pEval(P, S.datos.h); }
      if (P.length === 4) {
        S.datos.B = qDiv(P[2], P[3]); S.datos.C = qDiv(P[1], P[3]);
        S.datos.resto = qRes(S.datos.C, qDiv(qMul(S.datos.B, S.datos.B), Q(3)));
        // con una sola raiz (doble), la derivada no cambia de signo
        S.datos.crit = (F.marcar || []).length === 2 ? F.marcar : [];
        S.datos.der = [P[1], qMul(Q(2), P[2]), qMul(Q(3), P[3])];
      }
      if (P.length > 4) S.datos = { tipo: "racG", N: P, D: [Q(1)], der: pDeriv(P), crit: F.crit };
    } else if (pGrado(Fm.den) === 1 && pGrado(Fm.num) <= 1) {
      // (ax + b)/(cx + d) = yh + K/(x − h)
      var dc = Fm.den[1], h0 = qDiv(qNeg(Fm.den[0] || Q(0)), dc);
      S.F = familiaHomografica(Fm.num, Fm.den, vari);
      S.datos = { tipo: "homo", h: h0, yh: qDiv(Fm.num[1] || Q(0), dc), K: qDiv(pEval(Fm.num, h0), dc) };
    } else {
      S.F = familiaRacional(Fm.num, Fm.den, vari);
      S.datos = { tipo: "racG", N: Fm.num, D: Fm.den, crit: S.F.crit,
        der: pSum(pMul(pDeriv(Fm.num), Fm.den), pNeg(pMul(Fm.num, pDeriv(Fm.den)))) };
    }
    return S;
  }
  // { F, huecos, Fm, original, datos, dom }: dom es el dominio natural
  function familiaDe(arbol, vari) {
    var S, casos = arbol.k === "tramos" ? arbol.ramas : separarAbs(arbol, vari);
    if (casos) {
      S = { F: familiaTramos(casos, vari, arbol.k !== "tramos"), huecos: [], original: null, Fm: null, datos: { tipo: "tramos" } };
      S.dom = S.F.dom;
      return S;
    }
    var antes = condiciones, Fm, conds;
    condiciones = [];
    try { Fm = forma(arbol); conds = condiciones; } finally { condiciones = antes; }
    if (Fm.t === "econst") errar("Es el número e: escribí una función de " + vari);
    if (Fm.t === "rac") S = familiaDeRac(Fm, vari);
    else {
      S = { F: Fm.t === "exp" ? familiaExp(Fm, vari) : Fm.t === "log" ? familiaLog(Fm, vari) : familiaRaiz(Fm, vari), huecos: [], original: null, Fm: Fm };
      if (Fm.t === "raiz") {
        S.datos = { tipo: "raiz", k: Fm.k, v: Fm.v, n: Fm.n, inv: Fm.inv, g: S.F.sub.datos, h: S.F.sub.datos.h };
        if (S.F.sub.huecos.length) S.huecos = S.F.sub.huecos.slice();
      } else S.datos = { tipo: Fm.t, k: Fm.k, b: Fm.b, al: Fm.al, be: Fm.be, v: Fm.v };
    }
    S.dom = quitarPuntos(S.F.dom, S.huecos);
    if (Fm.t === "raiz") S.huecos = [];
    conds.forEach(function (c) {
      var G = familiaDeRac(c.g, vari), sg = signos(G.F, quitarPuntos(G.F.dom, G.huecos));
      S.dom = interConj(S.dom, normalizar(sg.pos.concat(c.estricta ? [] : sg.ceros)));
      S.F.notas.dom = "El radicando " + (c.estricta ? "tiene que ser positivo: " : "no puede ser negativo: ") + textoRac(c.g, vari) + (c.estricta ? " > 0" : " ≥ 0");
      S.F.notas.im = "Se evalúa en los bordes del dominio";
      S.condicionada = true;
    });
    if (!S.dom.length) errar("La función no está definida para ningún " + vari);
    return S;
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
    if ((m = /^([^\[(\]{]+?)(≥|>|≤|<)[A-Za-z]$/.exec(s))) { // 2 < x
      var z = num(m[1]);
      return [m[2] === "<" || m[2] === "≤" ? iv(z, null, m[2] === "≤") : iv(null, z, false, m[2] === "≥")];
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
      var L = leer(texto), vari = L.vari, S = familiaDe(L.arbol, vari);
      var F = S.F, Fm = S.Fm, huecos = S.huecos, original = S.original, datos = S.datos;

      var restr = leerConjunto(opciones.dominio, vari), codom = leerConjunto(opciones.codominio, vari) || REALES;
      var domNat = S.dom, dom = restr ? interConj(domNat, restr) : domNat;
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
        interConj(dom, [t.I]).forEach(function (J) { piezas.push({ I: J, dir: esPunto(J) ? 0 : t.dir, rama: t.rama }); });
      });
      function extremo(p, cerrado, lado, rama) {
        if (p && cerrado) return { v: F.valor(p), c: true };
        var l = F.lim(p, lado, rama);
        return l.inf ? { inf: l.inf } : { v: l, c: false };
      }
      piezas.forEach(function (P) {
        var J = P.I;
        if (P.dir === 0) { var y0 = (P.rama ? P.rama.F : F).valor(J.a || J.b || V(Q(0))); P.img = [punto(y0)]; return; }
        var A = extremo(J.a, J.ca, "a", P.rama), B = extremo(J.b, J.cb, "b", P.rama);
        if (P.dir < 0) { var t = A; A = B; B = t; }
        P.img = [iv(A.inf ? null : A.v, B.inf ? null : B.v, A.c, B.c)].filter(function (I) { return !vacio(I); });
        if (!P.img.length && A.v) P.img = [punto(A.v)];
      });
      var im = normalizar([].concat.apply([], piezas.map(function (P) { return P.img; })));

      // ceros y signos
      var c0, cpos = [], cneg = [];
      if (F.ramas) { var sgn = signos(F, dom); c0 = sgn.ceros; cpos = sgn.pos; cneg = sgn.neg; }
      else if (F.raices === "todos") c0 = dom;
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
          if (U && U.b && I.a && vIgual(U.b, I.a) && enConj(dom, I.a) && (!F.continua || F.continua(I.a))) { U.b = I.b; U.cb = I.cb; }
          else r.push(iv(I.a, I.b, I.ca, I.cb));
        });
        return r;
      }
      crece = juntar(crece); decrece = juntar(decrece);
      if (F.ramas) constante = juntar(constante);

      // inyectividad: cada tramo estrictamente monotono y las imagenes de los
      // tramos sin puntos en comun
      var iny = !piezas.some(function (P) { return P.dir === 0 && !esPunto(P.I); });
      for (var i = 0; iny && i < piezas.length; i++)
        for (var j = i + 1; iny && j < piezas.length; j++)
          if (interConj(piezas[i].img, piezas[j].img).length) iny = false;
      var contra = null;
      if (!iny) contra = contraejemplo(F, dom, piezas, Fm);

      var contenida = subconj(im, codom), sobre = contenida && igualConj(im, codom);
      var falta = null;
      if (contenida && !sobre) falta = noImagen(codom, im);

      var Lx = rangoGrafico(F, dom, c0, huecos);
      var porTramos = L.arbol.k === "tramos", ramas = F.ramas ? ramasDe(F, dom, piezas, vari) : null;
      return {
        familia: F.familia, nombre: L.nombre, vari: vari,
        // ramas: los tramos (o los casos del valor absoluto), cada uno con su
        // formula, su condicion (cond) y sus datos; porTramos: se escribio asi
        porTramos: porTramos, ramas: ramas,
        formula: porTramos ? piezasRamas(ramas) : original && pGrado(original.den) > 0 && !tieneAbsORaiz(L.arbol) ? [{ frac: [[textoPoli(original.num, vari)], [textoPoli(original.den, vari)]] }]
          : piezasArbol(L.arbol, vari),
        dom: dom, im: im, c0: c0, cpos: cpos, cneg: cneg, crece: crece, decrece: decrece, constante: constante,
        datos: datos, piezas: piezas, domNatural: igualConj(dom, F.dom) && !S.condicionada,
        restringido: !!restr, huecos: huecos, codominio: codom, codominioDado: !!String(opciones.codominio || "").trim(),
        inyectiva: iny, contraejemplo: contra, sobreyectiva: sobre, contenida: contenida, falta: falta,
        biyectiva: iny && sobre,
        elementos: F.elementos.filter(function (e) {
          // la ordenada al origen solo si 0 esta en el dominio
          if (e.x && !enConj(dom, e.x)) return false;
          return !/^Ordenada al origen/.test(e[0]) || enConj(dom, V(Q(0)));
        }),
        raices: F.raices === "todos" || (F.ramas && igualConj(c0, dom)) ? "todos" : F.raices.filter(function (r) { return enConj(dom, r); }),
        notas: F.notas, avisos: F.avisos || [], gauss: F.gauss || null,
        js: porTramos ? null : jsArbol(L.arbol), grafico: Lx,
        // por tramos: una curva por cada parte sin saltos, { js, dom }
        graficos: porTramos ? graficosTramos(F, ramas, dom) : null,
        // la formula con la variable cambiada por otro nombre (x₁) o por un valor
        // (por tramos, con un valor: la del tramo que le toca; con un nombre, null)
        formulaCon: function (x) {
          if (!porTramos) return piezasArbol(L.arbol, x);
          var r = typeof x === "string" ? null : F.ramaDe(x);
          return r ? piezasArbol(r.arbol, x) : null;
        },
        // f en un valor exacto (racional o a + b√m) y la paridad
        valor: function (x) { return F.valor(x); },
        paridad: paridad(F, dom),
        reflejo: function (impar) { return porTramos ? null : reflejo(L.arbol, vari, impar); },
        discriminante: !restr && datos.tipo === "racG" && pGrado(datos.N) <= 2 && pGrado(datos.D) <= 2 && pGrado(datos.D) > 0
          ? discriminante(datos, im) : null,
        marcar: (F.marcar || []).filter(function (v) { return enConj(dom, v); }).map(vTexto),
      };
    } catch (e) {
      if (e && e.msjAnalisis) return { error: e.msjAnalisis };
      throw e;
    }
  }

  // Para demostrar la paridad: f(−x) y f(x) (o −f(x)) simplificadas, como listas
  // de piezas, si quedan escritas igual; si no, null. Los terminos llevan el
  // signo aparte: x² − |x| son [+, x²] y [−, |x|].
  function reflejo(arbol, vari, impar) {
    function unir(L) {
      var P = [];
      L.forEach(function (t, i) { P = P.concat([i ? (t.sg < 0 ? " − " : " + ") : t.sg < 0 ? "−" : ""], t.P); });
      return P.filter(function (p) { return p !== ""; });
    }
    function monomios(P) {
      var L = [];
      for (var g = P.length - 1; g >= 0; g--) {
        if (qCero(P[g])) continue;
        var M = P.map(function (c, i) { return i === g ? qAbs(c) : Q(0); });
        L.push({ sg: qSigno(P[g]), P: [textoPoli(M, vari)] });
      }
      return L.length ? L : [{ sg: 1, P: ["0"] }];
    }
    function flip(L) { return L.map(function (t) { return { sg: -t.sg, P: t.P }; }); }
    function en(P, m) { return m ? P.map(function (c, i) { return i % 2 ? qNeg(c) : c; }) : P; }
    function terminos(n, m) { // m: con −x en lugar de x
      if (n.k === "par") return terminos(n.a, m);
      if (!tieneAbsORaiz(n)) {
        var F = forma(n);
        if (F.t !== "rac") return null;
        var N = en(F.num, m), D = en(F.den, m);
        if (pGrado(D) === 0) return monomios(pEsc(N, qDiv(Q(1), D[0])));
        var sg = 1;
        if (D[pGrado(D)].n < 0) { D = pNeg(D); sg = -sg; }
        if (pGrado(N) >= 0 && N[pGrado(N)].n < 0) { N = pNeg(N); sg = -sg; }
        return [{ sg: sg, P: [{ frac: [[textoPoli(N, vari)], [textoPoli(D, vari)]] }] }];
      }
      var A = n.a && n.a.k ? terminos(n.a, m) : null, B = n.b && n.b.k ? terminos(n.b, m) : null;
      if (!A) return null;
      if (n.k === "neg") return flip(A);
      if (n.k === "abs") return [{ sg: 1, P: ["|"].concat(unir(A[0].sg < 0 ? flip(A) : A), ["|"]) }];
      if (n.k === "raiz") {
        var s = n.n % 2 && A[0].sg < 0 ? -1 : 1, rz = { raiz: unir(s < 0 ? flip(A) : A) };
        if (n.n !== 2) rz.indice = String(n.n);
        return [{ sg: s, P: [rz] }];
      }
      if (!B) return null;
      if (n.k === "suma") return A.concat(B);
      if (n.k === "resta") return A.concat(flip(B));
      if (A.length > 1 || (B.length > 1 && n.k !== "div")) return null;
      if (n.k === "mul") return [{ sg: A[0].sg * B[0].sg, P: A[0].P.concat(["·"], B[0].P) }];
      if (n.k === "div") {
        var sd = B[0].sg;
        return [{ sg: A[0].sg * sd, P: [{ frac: [A[0].P, unir(sd < 0 ? flip(B) : B)] }] }];
      }
      if (n.k === "pot" && B[0].sg > 0 && /^\d+$/.test(String(B[0].P[0]))) {
        var e = parseInt(B[0].P[0], 10), par = typeof A[0].P[0] === "string" && A[0].P[0] === "|";
        return [{ sg: e % 2 ? A[0].sg : 1, P: (par ? A[0].P : ["("].concat(A[0].P, [")"])).concat([aSuper(String(e))]) }];
      }
      return null;
    }
    try {
      var I = terminos(arbol, true), X = terminos(arbol, false);
      if (!I || !X) return null;
      if (impar) X = flip(X);
      I = unir(I); X = unir(X);
      return textoPiezas(I) === textoPiezas(X) ? { izq: I, der: X } : null;
    } catch (e) { if (e && e.msjAnalisis) return null; throw e; }
  }
  // Imagen de N/D (grados ≤ 2) como dominio de la relacion inversa:
  // y = N/D  ⇔  a(y)x² + b(y)x + c(y) = 0, que tiene solucion si Δ(y) ≥ 0
  function discriminante(D, im) {
    function co(i) { return pRecortar([D.N[i] || Q(0), qNeg(D.D[i] || Q(0))]); }
    var a = co(2), b = co(1), c = co(0), d = pSum(pMul(b, b), pNeg(pEsc(pMul(a, c), Q(4))));
    var F = familiaPoli(d, "y"), sg = signos(F, REALES);
    var y0 = pGrado(a) === 1 ? V(qDiv(qNeg(a[0]), a[1])) : null;
    return { a: textoPoli(a, "y"), b: textoPoli(b, "y"), c: textoPoli(c, "y"), delta: textoPoli(d, "y"), grado: pGrado(a) < 0 ? 1 : 2,
      conj: normalizar(sg.pos.concat(sg.ceros)), y0: y0, y0EnIm: !!y0 && enConj(im, y0) };
  }

  function tieneAbsORaiz(n) {
    return !!n && typeof n === "object" && (n.k === "abs" || n.k === "raiz" || tieneAbsORaiz(n.a) || tieneAbsORaiz(n.b));
  }

  // cada tramo como si fuera una funcion (para escribirlo y demostrar en el)
  function ramasDe(F, dom, piezas, vari) {
    return F.ramas.map(function (r) {
      return { dom: interConj(r.dom, dom), cond: piezasCondicion(r.conj, vari), formula: piezasArbol(r.arbol, vari), js: jsArbol(r.arbol),
        datos: r.S.datos, huecos: r.S.huecos, vari: vari, codominio: REALES, domNatural: false, ramas: null,
        formulaCon: function (x) { return piezasArbol(r.arbol, x); },
        piezas: piezas.filter(function (p) { return p.rama === r; }) };
    }).filter(function (r) { return r.dom.length; });
  }
  // x² si x < 0; x − 1 si x ≥ 0, en una linea (el dibujo usa la llave)
  function piezasRamas(ramas) {
    var r = [];
    ramas.forEach(function (q, i) { r = r.concat(i ? ["; "] : [], q.formula, [" si "], q.cond); });
    return r;
  }
  // lo que se grafica: una curva por cada parte sin saltos (asi, donde dos
  // tramos se pegan, no queda un ○ encima de un ●)
  function graficosTramos(F, ramas, dom) {
    var res = [], actual = null, partes = [];
    ramas.forEach(function (r) { r.dom.forEach(function (I) { partes.push({ I: I, js: r.js.replace(/^x => /, "") }); }); });
    partes.sort(function (a, b) {
      var x = a.I.a ? a.I.a.n : -Infinity, y = b.I.a ? b.I.a.n : -Infinity;
      return x === y ? (a.I.ca ? -1 : 1) : x < y ? -1 : 1;
    });
    partes.forEach(function (p) {
      if (actual && actual.hasta && p.I.a && vIgual(actual.hasta, p.I.a) && F.continua(p.I.a) && enConj(dom, p.I.a)) {
        actual.js += "x < " + p.I.a.n + " ? " + actual.ult + " : ";
        actual.dom = normalizar(actual.dom.concat([p.I]));
      } else { actual = { js: "x => ", dom: [p.I] }; res.push(actual); }
      actual.ult = p.js;
      actual.hasta = p.I.b;
    });
    return res.map(function (g) { return { js: g.js + g.ult, dom: g.dom }; });
  }

  // dos x distintos con la misma imagen
  var CANDIDATOS = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 10, -10].map(function (n) { return Q(n); })
    .concat([Q(1, 2), Q(-1, 2), Q(1, 4), Q(3, 2), Q(1, 10)]);
  // opuesto de un valor (exacto si es racional o a + b√m)
  function vNeg(v) {
    if (v.q) return V(qNeg(v.q));
    if (v.qr) return valQr(qNeg(v.qr.a), qNeg(v.qr.b), v.qr.m);
    var t = vTexto(v);
    return VS("−" + (/[ \/]/.test(t) && !/^(√|∛)(\[\d+\])?\([^()]*\)$/.test(t) ? "(" + t + ")" : t), null, -v.n);
  }

  // Paridad: dominio simetrico y f(−x) = f(x) (par) o f(−x) = −f(x) (impar).
  // Con dominio simetrico se compara en varios puntos: para las familias que
  // se analizan (polinomios de grado ≤ 3, homograficas, exponenciales) eso
  // alcanza para decidir. Si no es par (o impar), un contraejemplo x:
  // motivo "dom" (−x no esta en el dominio) o "valor" (f(−x) distinto).
  function paridad(F, dom) {
    var refl = normalizar(dom.map(function (I) { return iv(I.b ? vNeg(I.b) : null, I.a ? vNeg(I.a) : null, I.cb, I.ca); }));
    var res = { simetrico: igualConj(dom, refl), par: true, impar: true, contraPar: null, contraImpar: null };
    var cands = CANDIDATOS.filter(function (q) { return !qCero(q) || F.ramas; }).map(V);
    // por tramos, ocho puntos cualesquiera no alcanzan: varios de cada tramo
    if (F.ramas) F.tramos.forEach(function (t) {
      puntosEn(t.I, 4).concat(t.I.ca ? [t.I.a] : [], t.I.cb ? [t.I.b] : []).forEach(function (v) { cands.push(v.n < 0 ? vNeg(v) : v); });
    });
    dom.forEach(function (I) { [I.a, I.b].forEach(function (p) { if (p && p.q) cands.push(V(qSum(p.q, Q(p.q.n >= 0 ? 1 : -1)))); }); });
    if (!res.simetrico) {
      var x = cands.filter(function (c) { return enConj(dom, c) && !enConj(dom, vNeg(c)); })[0] || null;
      res.par = res.impar = false;
      res.contraPar = res.contraImpar = x && { x: x, motivo: "dom" };
      return res;
    }
    cands.filter(function (c) { return enConj(dom, c) && (c.n > 0 || F.ramas); }).slice(0, F.ramas ? 200 : 8).forEach(function (x) {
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

  function esAprox(v) { return !v.q && /≈/.test(v.num); }
  function contraejemplo(F, dom, piezas, Fm) {
    // constante en un tramo: dos puntos de ese tramo
    var P = piezas.filter(function (p) { return p.dir === 0 && !esPunto(p.I); })[0];
    if (P) {
      var en = CANDIDATOS.filter(function (q) { return contiene(P.I, V(q)); }).slice(0, 2);
      if (en.length < 2) en = puntosEn(P.I, 2).map(function (v) { return v.q; });
      if (en.length < 2 && P.I.a && P.I.b && P.I.a.q && P.I.b.q) en = [qDiv(qSum(P.I.a.q, qMul(Q(2), P.I.b.q)), Q(3)), qDiv(qSum(qMul(Q(2), P.I.a.q), P.I.b.q), Q(3))];
      if (en.length === 2 && en.every(Boolean)) return { x1: V(en[0]), x2: V(en[1]), y: F.valor(V(en[0])) };
      return null;
    }
    // dos raices dentro del dominio
    var rd = F.raices === "todos" ? [] : F.raices.filter(function (r) { return enConj(dom, r); });
    if (rd.length >= 2 && !rd.slice(0, 2).some(esAprox)) return { x1: rd[0], x2: rd[1], y: V(Q(0)) };
    if (F.familia !== "cuadrática") return mismaImagen(F, dom, piezas, Fm);
    // simetricos respecto del vertice
    var xv = F.tramos[0].I.b.q;
    var ds = [1, 2, 3, 4, 5, 10].map(function (n) { return Q(n); }).concat([Q(1, 2), Q(1, 4), Q(1, 10), Q(1, 100)]);
    for (var i = 0; i < ds.length; i++) {
      var a = V(qRes(xv, ds[i])), b = V(qSum(xv, ds[i]));
      if (enConj(dom, a) && enConj(dom, b)) return { x1: a, x2: b, y: F.valor(a) };
    }
    return null;
  }
  // dos x con la misma imagen en una funcion cualquiera: primero entre valores
  // sencillos; si no, un y que este en la imagen de dos tramos y sus preimagenes
  function mismaImagen(F, dom, piezas, Fm) {
    function par(a, b, y) { return a.n < b.n ? { x1: a, x2: b, y: y } : { x1: b, x2: a, y: y }; }
    function pre(p, y) {
      if (esPunto(p.I)) return p.I.a;
      var G = p.rama ? p.rama.S.Fm : Fm;
      return G ? preimagenes(G, y).filter(function (x) { return contiene(p.I, x); })[0] : null;
    }
    var xs = [], ys;
    CANDIDATOS.map(V).concat([].concat.apply([], piezas.map(function (p) { return [p.I.a, p.I.b]; }))).forEach(function (x) {
      if (x && x.q && enConj(dom, x) && !xs.some(function (z) { return vIgual(z, x); })) xs.push(x);
    });
    ys = xs.map(F.valor);
    for (var i = 0; i < xs.length; i++) for (var j = 0; j < i; j++) if (vIgual(ys[i], ys[j])) return par(xs[j], xs[i], ys[i]);
    // un par exacto, o el primero con algun valor aproximado
    var flojo = null;
    function probar(x1, x2, y) {
      if (!x1 || !x2 || vIgual(x1, x2)) return null;
      if (!esAprox(x1) && !esAprox(x2)) return par(x1, x2, y);
      flojo = flojo || par(x1, x2, y);
      return null;
    }
    var res = null;
    xs.forEach(function (x, k) {
      if (ys[k].q) piezas.forEach(function (p) { if (!res && !contiene(p.I, x)) res = probar(x, pre(p, ys[k].q), ys[k]); });
    });
    for (i = 0; !res && i < piezas.length; i++) for (j = i + 1; !res && j < piezas.length; j++) {
      interConj(piezas[i].img, piezas[j].img).forEach(function (K) {
        (esPunto(K) ? [K.a] : puntosEn(K, 3)).forEach(function (y) {
          if (!res && y.q) res = probar(pre(piezas[i], y.q), pre(piezas[j], y.q), y);
        });
      });
    }
    return res || flojo;
  }
  // un valor del codominio que no es imagen
  function noImagen(B, im) {
    var c = CANDIDATOS.map(V);
    B.forEach(function (I) { if (I.a) c.push(I.a); if (I.b) c.push(I.b); });
    im.forEach(function (I) { if (I.a) c.push(I.a); if (I.b) c.push(I.b); });
    for (var i = 0; i < c.length; i++) if (enConj(B, c[i]) && !enConj(im, c[i])) return c[i];
    var falta = menos(B, im);
    for (i = 0; i < falta.length; i++) { var p = puntosEn(falta[i], 1)[0]; if (p) return p; }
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
    vTexto: vTexto, qTexto: qTexto, vNeg: vNeg, vCmp: vCmp, enConj: enConj, interConj: interConj, intervalo: iv, vIgual: vIgual, puntosEn: puntosEn, V: V, Q: Q, textoPoli: textoPoli, piezasFactor: piezasFactor, textoConj: function (A) { return textoPiezas(piezasConj(A)); },
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (raiz) raiz.__pizarraAnalisis = API;
})(typeof window !== "undefined" ? window : null);
