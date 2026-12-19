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
  function enConj(A, p) { if (A.tiene) return A.tiene(p); return A.some(function (I) { return contiene(I, p); }); }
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
    if (A.etiqueta) return A.piezas || [A.etiqueta]; // ℕ, ℤ, {1, 2, 3} (ver leerDiscreto)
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
      if (p.sup) return "^(" + textoPlano(p.sup) + ")";
      return vTexto(p);
    }).join("");
  }

  function textoRaiz(p, t) {
    return (p.indice === "3" ? "∛" : p.indice ? "√[" + p.indice + "]" : "√") + (/^(\w|\d+)$/.test(t) ? t : "(" + t + ")");
  }
  // un conjunto escrito como condicion: −2 ≤ x < 0, x ≠ 2, x ≤ −3 o x ≥ 3
  function piezasCondicion(A, vari) {
    if (A.etiqueta) return [vari + " ∈ "].concat(piezasConj(A));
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
        var kp = /^(?:[A-Za-z]\s+)?(?:es\s+)?(im)?par$/i.exec(k[3].trim().replace(/\.$/, ""));
        if (kp) { rama.conj = REALES; rama.par = kp[1] ? 1 : 0; }
        else rama.conj = leerCondicion(k[3]);
      }
      ramas.push(rama);
    });
    var pares = ramas.filter(function (q) { return q.par !== undefined; });
    if (pares.length) {
      if (pares.length + (resto ? 1 : 0) !== ramas.length || ramas.length !== 2 || (!resto && pares[0].par === pares[1].par))
        errar("Con «par» e «impar» van dos tramos: n/2 si n es par; n + 1 si n es impar");
      if (resto) { resto.conj = REALES; resto.par = 1 - pares[0].par; }
      return { nombre: nombre, vari: vari || "x", arbol: { k: "tramos", ramas: ramas } };
    }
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
  // funs: nombres de funciones que se pueden usar (f(2), (f ∘ g)(x)), como una
  // alternativa de expresion regular: { k: "ap", nombres, a }
  function leerFormula(texto, funs) {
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
      if (funs && (m = new RegExp("^(?:(" + funs + ")|\\(\\s*((?:" + funs + ")(?:\\s*∘\\s*(?:" + funs + "))+)\\s*\\))\\s*(?=\\()").exec(s.slice(i)))) {
        tk.push({ t: "fun", f: "ap", nombres: (m[1] || m[2]).split("∘").map(function (x) { return x.trim(); }) });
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
      if (t.t === "fun" && t.f === "ap") return { k: "ap", nombres: t.nombres, a: atomo() };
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
    // val: numero negativo ya calculado; se escribe entre parentesis salvo al principio
    if (n.k === "vv") return /^−| /.test(vTexto(n.v)) ? 1 : 4;
    return { suma: 1, resta: 1, val: 1, neg: 2, mul: 2, div: 2, pot: 3 }[n.k] || 4;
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
        case "letra": return [x.t];
        case "val": return x.q.d === 1 ? [qTexto(x.q)] : ["−", { frac: [[String(-x.q.n)], [String(x.q.d)]] }];
        case "vv": return [x.v];
        case "ap": return [(x.nombres.length > 1 ? "(" + x.nombres.join(" ∘ ") + ")" : x.nombres[0]) + "("].concat(pz(sinPar(x.a)), [")"]);
        case "e": return ["e"];
        case "suma": return P(x.a, 1).concat([" + "], P(x.b, 2));
        case "resta": return P(x.a, 1).concat([" − "], P(x.b, 2));
        case "neg": return ["−"].concat(P(x.a, sinPar(x.a).k === "div" ? 2 : 3)); // la raya ya agrupa
        case "mul": {
          var a = sinPar(x.a), b = sinPar(x.b);
          var izq = P(a, 2), der = P(b, b.k === "div" ? 2 : 3);
          // 2x, 3(x + 1), 2·3ˣ
          var cf = a.k === "num" || (a.k === "neg" && sinPar(a.a).k === "num"); // 2x, −4x
          var implic = b.k !== "val" && b.k !== "num" && cf && (b.k === "ap" || (b.k === "x" && !esValor) || b.k === "log" || b.k === "exp" || b.k === "raiz" || b.k === "abs" || prec(b) < 2 ||
            (b.k === "pot" && sinPar(b.a).k !== "num" && !(esValor && sinPar(b.a).k === "x"))) ||
            (prec(b) < 2 && !cf && b.k !== "val" && a.k !== "val");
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
          if (sup !== null && base[0] === "(" && base[base.length - 1] === ")") return base.concat([sup]);
          if (sup !== null && base.every(function (p) { return typeof p === "string" || p.n !== undefined; }))
            return base.concat([sup]);
          return base.concat([{ sup: pz(sinPar(x.b)) }]);
        }
        case "raiz": { var rz = { raiz: pz(sinPar(x.a)) }; if (x.n !== 2) rz.indice = String(x.n); return [rz]; }
        case "abs": return ["|"].concat(pz(sinPar(x.a)), ["|"]);
        case "log": return [textoBaseLog(x.base), "("].concat(pz(sinPar(x.a)), [")"]);
        case "exp": {
          var e2 = aSuper(textoPlano(pz(sinPar(x.a))));
          return e2 !== null ? ["e" + e2] : ["e", { sup: pz(sinPar(x.a)) }];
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
      if (p.sup) return "^(" + textoPlano(p.sup) + ")";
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
      // opciones.arbol, vari, conj: una formula ya armada y su dominio (operar)
      var L = opciones.arbol ? { arbol: opciones.arbol, vari: opciones.vari, nombre: opciones.nombre || null } : leer(texto), vari = L.vari;
      var D = opciones.conj ? (opciones.conj.tiene ? opciones.conj : null) : leerDiscreto(opciones.dominio);
      if (D) return analizarDiscreta(L, D, opciones);
      if (conParidad(L.arbol)) errar("«par» e «impar» son para números enteros: escribí el dominio, ℕ o ℤ");
      var dc = leerDiscreto(opciones.codominio);
      if (dc && !dc.finito) errar("Con codominio " + dc.etiqueta + ", el dominio también tiene que ser ℕ, ℤ o un conjunto finito");
      var S = familiaDe(L.arbol, vari);
      var F = S.F, Fm = S.Fm, huecos = S.huecos, original = S.original, datos = S.datos;

      var restr = leerConjunto(opciones.dominio, vari), codom = leerConjunto(opciones.codominio, vari) || REALES;
      var domNat = S.dom, dom = opciones.conj ? interConj(domNat, opciones.conj) : restr ? interConj(domNat, restr) : domNat;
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
        familia: F.familia, nombre: L.nombre, vari: vari, arbol: L.arbol, S: S,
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

  // ===================================================== DOMINIOS DISCRETOS
  // ℕ = {1, 2, 3, …}, ℕ₀, ℤ, ℤ⁺ (con o sin algunos elementos: ℤ − {0}) y los
  // conjuntos finitos {−2, −1, 0}. Son la lista de intervalos que los encierra
  // (asi sirve el estudio de la funcion en ℝ) con lo propio del conjunto:
  //   etiqueta   como se escribe          tiene(v)   si v es un elemento
  //   finito     lista de valores o null  desde      primer entero (null en ℤ)
  var VENTANA = 60; // cuantos enteros se miran a cada lado
  function finitoD(vs) {
    vs = vs.slice().sort(vCmp).filter(function (v, i, L) { return !i || !vIgual(v, L[i - 1]); });
    var D = vs.length ? [iv(vs[0], vs[vs.length - 1], true, true)] : [];
    D.etiqueta = vs.length ? "{" + vs.map(vTexto).join(", ") + "}" : "∅";
    D.finito = vs;
    D.tiene = function (v) { return vs.some(function (w) { return vIgual(w, v); }); };
    return D;
  }
  function enterosD(nombre, desde, sin) {
    sin = sin || [];
    var D = quitarPuntos([desde === null ? iv(null, null) : iv(V(Q(desde)), null, true)], sin);
    D.etiqueta = nombre + (sin.length ? " − {" + sin.map(vTexto).join(", ") + "}" : "");
    D.base = nombre; D.desde = desde; D.sin = sin; D.finito = null;
    D.tiene = function (v) {
      var n = v.q ? (v.q.d === 1 ? v.q.n : NaN) : Object.keys(v).length === 1 && Math.floor(v.n) === v.n ? v.n : NaN;
      return n === n && (desde === null || n >= desde) && !sin.some(function (w) { return w.n === n; });
    };
    return D;
  }
  // el texto de un conjunto discreto, o null si no lo es
  function leerDiscreto(texto) {
    var t = String(texto || "").trim().replace(/[−–]/g, "-").replace(/\s+/g, " "), m;
    if (/^(ℕ|ℤ|N|Z)₀?\s*(×|x\s)/.test(t)) errar("Por ahora solo se estudian funciones de una variable");
    function lista(s) {
      var sep = /;/.test(s) ? /;/ : /,\s/.test(s) ? /,\s+/ : /,/;
      return s.split(sep).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
        var q = leerNumero(x);
        if (!q) errar("No se entiende «" + x + "»");
        return V(q);
      });
    }
    if ((m = /^\{([^{}]*)\}$/.exec(t))) {
      var vs = lista(m[1]);
      if (!vs.length) errar("El conjunto está vacío");
      return finitoD(vs);
    }
    m = /^(?:(ℕ|N|IN)\s*(?:_?0|₀)|(ℕ|N|IN)\s*(?:\^?\+|⁺)?|(ℤ|Z)\s*(?:(?:\^?\+|⁺)\s*(?:_?0|₀)|(?:_?0|₀)\s*(?:\^?\+|⁺))|(ℤ|Z)\s*(?:\^?\+|⁺)|(ℤ|Z))(\s*∪\s*\{\s*0\s*\})?(?:\s*[-\\]\s*\{([^{}]*)\})?$/.exec(t);
    if (!m) return null;
    var cero = !!m[6], sin = m[7] ? lista(m[7]) : [];
    if (m[1] || (m[2] && cero)) return enterosD("ℕ₀", 0, sin);
    if (m[2]) return enterosD("ℕ", 1, sin);
    if (m[3] || (m[4] && cero)) return enterosD("ℤ₀⁺", 0, sin);
    return m[4] ? enterosD("ℤ⁺", 1, sin) : enterosD("ℤ", null, sin);
  }
  // elementos: todos si es finito; si no, los de la ventana (alrededor de los
  // puntos donde cambia la funcion)
  function elementosD(D, notables) {
    if (D.finito) return D.finito;
    var c = [0].concat(notables || []), lo = Math.floor(Math.min.apply(null, c)) - VENTANA, hi = Math.ceil(Math.max.apply(null, c)) + VENTANA, r = [];
    if (hi - lo > 4000) errar("Los números de la función son demasiado grandes para un dominio discreto");
    for (var n = D.desde === null ? lo : Math.max(lo, D.desde); n <= hi; n++) if (D.tiene({ n: n })) r.push(V(Q(n)));
    return r;
  }
  // los elementos de D que estan en S
  function restringirD(D, S) {
    if (S.tiene && !D.tiene) { var t = D; D = S; S = t; }
    var ext = [];
    S.forEach(function (I) { if (I.a) ext.push(I.a.n); if (I.b) ext.push(I.b.n); });
    var E = elementosD(D, ext), si = E.filter(function (v) { return enConj(S, v); });
    if (si.length === E.length) return D;
    if (D.finito || !si.length) return finitoD(si);
    var no = E.filter(function (v) { return !enConj(S, v); }), u = E[E.length - 1], p = E[0];
    if (!enConj(S, u) && (D.desde !== null || !enConj(S, p))) return finitoD(si);
    if (no.length < 6) return enterosD(D.base, D.desde, D.sin.concat(no));
    errar("El dominio que queda no se puede escribir con ℕ, ℤ o un conjunto finito");
  }
  function cumplePar(q, v) { return q.par === undefined || (v.n % 2 === 0) === (q.par === 0); }
  // la rama de un arbol por tramos que le toca a v
  function ramaEn(arbol, v) { return arbol.ramas.filter(function (q) { return cumplePar(q, v) && enConj(q.conj, v); })[0]; }
  function condicionRama(q, vari) { return q.par === undefined ? piezasCondicion(q.conj, vari) : [vari + (q.par ? " es impar" : " es par")]; }
  function conParidad(arbol) { return arbol.k === "tramos" && arbol.ramas.some(function (q) { return q.par !== undefined; }); }

  // Estudio de una funcion con dominio discreto. El resultado tiene los mismos
  // campos que analizar (dom, im, inyectiva, contraejemplo, sobreyectiva…) y:
  //   discreta true     valores  [{ x, y }] para la tabla
  //   fuera   { x, y }  un elemento cuya imagen no esta en el codominio
  //   lineal  si es una sola formula de grado 1
  function analizarDiscreta(L, D, opciones) {
    var vari = L.vari, porTramos = L.arbol.k === "tramos", nom = L.nombre || "f";
    var textoCod = String(opciones.codominio || "").trim(), C = leerDiscreto(textoCod) || leerConjunto(textoCod, vari) || REALES;
    if (conParidad(L.arbol) && (D.finito || []).some(function (v) { return !v.q || v.q.d !== 1; })) errar("«par» e «impar» son para un dominio de números enteros");
    var subs = [];
    (porTramos ? L.arbol.ramas : [{ arbol: L.arbol, conj: REALES }]).forEach(function (q) {
      var K = interConj(D, q.conj), R;
      if (!K.length) return;
      R = analizar("", { arbol: q.arbol, vari: vari, conj: K });
      if (R.error && !/dominio queda vacío/.test(R.error)) errar(R.error);
      subs.push({ q: q, R: R.error ? null : R, tiene: function (v) { return D.tiene(v) && cumplePar(q, v) && enConj(q.conj, v); } });
    });
    var notables = [];
    subs.forEach(function (s) {
      if (s.R) s.R.piezas.forEach(function (p) { [p.I.a, p.I.b].forEach(function (v) { if (v) notables.push(v.n); }); });
    });
    var puntos = [], vistos = {}, contra = null;
    function subDe(v) { return subs.filter(function (s) { return s.tiene(v); })[0]; }
    // existencia: todos los elementos de D tienen imagen
    var E = elementosD(D, notables), sinIm = E.filter(function (x) { var s = subDe(x); return !s || !s.R || !enConj(s.R.dom, x); });
    sinIm.sort(function (a, b) { return Math.abs(a.n) - Math.abs(b.n); });
    if (sinIm.length) errar(nom + "(" + vTexto(sinIm[0]) + ") no existe: no es una función de " + D.etiqueta + " en " + textoConj(C) +
      (D.finito || D.sin.length || sinIm.length > 1 ? "" : " (probá con " + D.etiqueta + " − {" + vTexto(sinIm[0]) + "})"));
    E.forEach(function (x) {
      var s = subDe(x), y;
      try { y = s.R.valor(x); } catch (e) {
        if (!e.msjAnalisis || Math.abs(x.n) < 5) throw e;
        return;
      }
      // los numeros enormes pierden exactitud: no hace falta llegar tan lejos
      if (!isFinite(y.n) || Math.abs(y.n) > 1e12 || (y.q && y.q.d > 1e12)) return;
      puntos.push({ x: x, y: y, s: s });
    });
    if (!puntos.length) errar("Los valores de la función son demasiado grandes");
    function distancia(a, b) { return Math.abs(a.n) + Math.abs(b.n); }
    puntos.forEach(function (p) {
      var k = vTexto(p.y), L2 = vistos[k] = vistos[k] || [];
      L2.forEach(function (a) { if (!contra || distancia(a, p.x) < distancia(contra.x1, contra.x2)) contra = { x1: a, x2: p.x, y: p.y }; });
      L2.push(p.x);
    });
    function esRecta(S) { return S.F.ramas ? S.F.ramas.every(function (q) { return esRecta(q.S); }) : S.datos.tipo === "poli" && S.datos.P.length <= 2; }
    var lineales = subs.every(function (s) { return esRecta(s.R.S); });
    var uno = subs.length === 1 && !porTramos ? subs[0].R : null;

    // y es imagen: se resuelve la ecuacion en cada tramo
    function esImagen(y) {
      return !!vistos[vTexto(y)] || (!D.finito && subs.some(function (s) {
        var Fm = s.R.S.Fm, xs = y.q && Fm ? preimagenesSeguras(Fm, y.q) : [];
        return xs === "todos" || xs.some(s.tiene);
      }));
    }
    // hacia donde van los valores cuando n crece (o decrece) sin fin
    var sube = false, baja = false, tope = false;
    if (!D.finito) subs.forEach(function (s) {
      s.R.piezas.forEach(function (p) {
        [p.I.b ? 0 : 1, !p.I.a && D.desde === null ? -1 : 0].forEach(function (lado) {
          if (!lado || (p.dir === 0)) return;
          if (p.dir * lado > 0) { if (p.img[0].b) tope = true; else sube = true; }
          else if (p.img[0].a) tope = true; else baja = true;
        });
      });
    });
    var im = imagenD();

    var contenida = true, fuera = null;
    puntos.forEach(function (p) { if (!enConj(C, p.y) && (!fuera || Math.abs(p.x.n) < Math.abs(fuera.x.n))) { fuera = { x: p.x, y: p.y }; contenida = false; } });
    var falta = null, candidatos = C.finito || (C.tiene ? elementosD(C).slice().sort(function (a, b) { return Math.abs(a.n) - Math.abs(b.n) || b.n - a.n; })
      : CANDIDATOS.map(V).concat([Q(1, 3), Q(2, 3), Q(1, 7)].map(V), [].concat.apply([], C.map(function (I) { return esPunto(I) ? [I.a] : puntosEn(I, 30); }))));
    if (contenida) falta = candidatos.filter(function (y) { return enConj(C, y) && !esImagen(y); })[0] || null;
    var sobre = contenida && !falta;

    // inyectividad: demostrada si f es estrictamente monotona en ℝ, si es
    // cuadratica con eje que no es entero ni medio entero, o si son rectas
    var iny = !contra, dos = null, d = uno && uno.datos, avisos = [], razon = null;
    if (iny && d && d.tipo === "poli" && d.P.length === 3 && !uno.inyectiva) dos = qMul(Q(2), d.h);
    if (iny) {
      if (D.finito) razon = "No hay dos valores con la misma imagen";
      else if (uno && uno.inyectiva) razon = null;
      else if (dos) razon = "Si dos valores tienen la misma imagen, son iguales";
      else razon = porTramos ? "Los valores de cada tramo no se repiten" : "Los valores no se repiten";
      if (!D.finito && !(uno && uno.inyectiva) && !dos && !lineales) avisos.push("La inyectividad se comprobó con los valores de " + vari + " hasta " + vTexto(puntos[puntos.length - 1].x) + ": falta demostrarla");
    }
    if (sobre && !C.finito && !lineales) avisos.push("La sobreyectividad se comprobó con los primeros valores: falta demostrarla");

    var muestraT = D.finito ? puntos : puntos.filter(function (p) { return D.desde === null ? Math.abs(p.x.n) <= 2 : p.x.n < D.desde + (porTramos ? 6 : 5) + D.sin.length; });
    if (!muestraT.length) muestraT = puntos.slice(0, 5);
    function ramaD(q, tiene, S) {
      var K = interConj(D, q.conj);
      K.tiene = tiene;
      return { dom: K, cond: condicionRama(q, vari), formula: piezasArbol(q.arbol, vari), js: jsArbol(q.arbol), datos: S.datos, huecos: S.huecos, vari: vari,
        codominio: REALES, domNatural: false, ramas: null, formulaCon: function (x) { return piezasArbol(q.arbol, x); }, S: S, piezas: [] };
    }
    var ramas = porTramos ? subs.map(function (s) {
      var ys = puntos.filter(function (p) { return p.s === s; }).map(function (p) { return p.y; });
      return Object.assign(ramaD(s.q, s.tiene, s.R.S), { piezas: s.R.piezas, im: imagenD(s, ys) });
    }) : null;
    // |n − 2|: los casos del valor absoluto, para resolver ecuaciones (operar)
    var casosAbs = uno && uno.S.F.ramas ? uno.S.F.ramas.map(function (r) {
      return ramaD(r, function (v) { return D.tiene(v) && enConj(r.conj, v); }, r.S);
    }).filter(function (q) { return q.dom.length; }) : null;
    var base = uno || subs[0].R;
    return Object.assign({}, base, {
      discreta: true, familia: porTramos ? "por tramos" : base.familia, nombre: L.nombre, vari: vari, arbol: L.arbol,
      porTramos: porTramos, ramas: ramas, casosAbs: casosAbs, formula: porTramos ? piezasRamas(ramas) : piezasArbol(L.arbol, vari),
      datos: porTramos ? { tipo: "tramos" } : base.datos, dom: D, im: im, codominio: C, codominioDado: !!textoCod, restringido: true,
      domNatural: false, inyectiva: iny, contraejemplo: contra, contenida: contenida, fuera: fuera, sobreyectiva: sobre, falta: falta, biyectiva: iny && sobre,
      valores: muestraT.map(function (p) { return { x: p.x, y: p.y }; }), razonIny: razon, sumaIny: dos,
      lineal: !!uno && d.tipo === "poli" && d.P.length === 2, avisos: avisos, marcar: [], elementos: [], gauss: null,
      notas: { dom: null, im: "Los valores que toma " + nom + " en " + D.etiqueta }, js: porTramos ? null : base.js,
      esImagen: esImagen, preimagenes: function (y) { return puntos.length && preimagenD(y); },
      grafico: ventanaD().ejes, graficos: ventanaD().curvas,
      valor: function (x) { return subDe(x).R.valor(x); },
      formulaCon: function (x) {
        if (!porTramos) return piezasArbol(L.arbol, x);
        var s = typeof x === "string" ? null : subDe(x);
        return s ? piezasArbol(s.q.arbol, x) : null;
      },
    });

    // todos los x de D con f(x) = y
    function preimagenD(y) {
      var r = [];
      subs.forEach(function (s) {
        var xs = y.q && s.R.S.Fm ? preimagenesSeguras(s.R.S.Fm, y.q) : puntos.filter(function (p) { return p.s === s && vIgual(p.y, y); }).map(function (p) { return p.x; });
        if (xs === "todos") {
          if (!porTramos) { r = D; return; }
          if (!D.finito) errar("En un tramo " + nom + " es constante: la preimagen es infinita");
          xs = D.finito.filter(s.tiene);
        }
        r = r === D ? D : r.concat(xs.filter(s.tiene));
      });
      return r === D ? D : finitoD(r);
    }
    // la imagen, por extension: {3, 4, 5, …}, {…, −5, −2, 1, 4, 7, …}, ℤ
    // (o solo la de una rama, con sus valores ys)
    function imagenD(s, ys) {
      var arriba = sube, abajo = baja, lim = tope, vs = [];
      if (s) {
        arriba = abajo = lim = false;
        if (!D.finito) s.R.piezas.forEach(function (p) {
          if (!p.dir) return;
          if (!p.I.b) { if (p.dir > 0 ? p.img[0].b : p.img[0].a) lim = true; else if (p.dir > 0) arriba = true; else abajo = true; }
          if (!p.I.a && D.desde === null) { if (p.dir < 0 ? p.img[0].b : p.img[0].a) lim = true; else if (p.dir < 0) arriba = true; else abajo = true; }
        });
      }
      (ys || puntos.map(function (p) { return p.y; })).forEach(function (y) { if (!vs.some(function (z) { return vIgual(z, y); })) vs.push(y); });
      var P, A = [];
      if (lim) { // se acercan a un valor: en el orden de n
        P = D.desde === null || s || porTramos ? ["{", nom + "(" + vari + ") : ", vari + " ∈ " + D.etiqueta + "}"] : piezasLista(vs.slice(0, 4)).slice(0, -1).concat([", …}"]);
        if (s) P = ["{"].concat(piezasArbol(s.q.arbol, vari), [" : "], condicionRama(s.q, vari), ["}"]);
      } else {
        vs.sort(vCmp);
        var i0 = 0;
        vs.forEach(function (v, i) { if (Math.abs(v.n) < Math.abs(vs[i0].n)) i0 = i; });
        var enteros = vs.every(function (v) { return v.q && v.q.d === 1; }), tiene = {};
        vs.forEach(function (v) { tiene[v.n] = true; });
        var seguidos = function (a, b) { for (var n = a; n <= b; n++) if (!tiene[n]) return false; return true; };
        var pri = vs[0].n, ult = vs[vs.length - 1].n;
        if (arriba && abajo) {
          if (enteros && seguidos(-20, 20)) P = ["ℤ"];
          else P = ["{…, "].concat(piezasLista(vs.slice(Math.max(0, i0 - 2), i0 + 3)).slice(1, -1), [", …}"]);
        } else if (arriba) {
          var corr = enteros && seguidos(pri, pri + 20);
          P = corr && pri === 1 ? ["ℕ"] : corr && pri === 0 ? ["ℕ₀"] : piezasLista(vs.slice(0, corr ? 3 : 5)).slice(0, -1).concat([", …}"]);
        } else if (abajo) P = ["{…, "].concat(piezasLista(vs.slice(enteros && seguidos(ult - 20, ult) ? -3 : -5)).slice(1));
        else if (vs.length > 14) P = piezasLista(vs.slice(0, 5)).slice(0, -1).concat([", …, ", vs[vs.length - 1], "}"]);
        else P = piezasLista(vs);
      }
      A.piezas = P;
      A.etiqueta = textoPiezas(P);
      A.tiene = function (y) { return s ? ys.some(function (z) { return vIgual(z, y); }) : esImagen(y); };
      A.finito = arriba || abajo || lim ? null : vs;
      return A;
    }
    // grafico: puntos sueltos, una «curva» por formula
    function ventanaD() {
      var ps = puntos.filter(function (p) { return D.finito || (D.desde === null ? Math.abs(p.x.n) <= 5 : p.x.n <= D.desde + 8); });
      if (!D.finito) { // sin las potencias que aplastan el resto
        var corto = ps.filter(function (p) { return Math.abs(p.y.n) <= 60; });
        if (corto.length > 3) ps = corto;
      }
      var xs = ps.map(function (p) { return p.x.n; }).concat(0), ys = ps.map(function (p) { return p.y.n; }).concat(0);
      function lim(L, f, pad) { return Math[f].apply(null, L) + (f === "min" ? -pad : pad); }
      var ax = Math.floor(lim(xs, "min", 1)), bx = Math.ceil(lim(xs, "max", 1)), alto = lim(ys, "max", 0) - lim(ys, "min", 0), pad = Math.max(1, alto * 0.08);
      if (bx - ax < 6) bx = ax + 6;
      return { ejes: { xMin: ax, xMax: bx, yMin: Math.floor(lim(ys, "min", pad)), yMax: Math.ceil(lim(ys, "max", pad)), asintotas: [] },
        curvas: subs.map(function (s) {
          return { js: jsArbol(s.q.arbol), dom: ps.filter(function (p) { return p.s === s; }).map(function (p) { return punto(p.x); }) };
        }).filter(function (c) { return c.dom.length; }) };
    }
  }
  function textoConj(A) { return textoPiezas(piezasConj(A)); }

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
      try { return G ? preimagenes(G, y).filter(function (x) { return contiene(p.I, x); })[0] : null; } catch (e) {
        if (!e.msjAnalisis) throw e;
        return null; // numeros demasiado grandes: se prueba con otro y
      }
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

  // ===================================================== OPERACIONES CON FUNCIONES
  // operar(filas, texto): filas = [{ nombre, texto, dominio }]; en el texto, una
  // operacion por renglon (o separadas con «;»):
  //   f(2), (f ∘ g)(2), 3f(−1) + 5h(2)   cuentas con valores      → tipo "valor"
  //   f ∘ g, f(g(x))                     compuesta y su dominio   → tipo "comp"
  //   2f(x) + g(x), f(−x), f(x)/g(x)     cuentas con formulas     → tipo "formula"
  //   f⁻¹                                inversa y verificacion   → tipo "inversa"
  //   f⁻¹(3), f⁻¹({4, 5}), f(x) = 11     preimagen                → tipo "preimagen"
  // Los desarrollos son listas de renglones en piezas (ver textoPiezas).
  function num(q) { // numero como nodo (los negativos se escriben entre parentesis)
    return q.n < 0 ? { k: "val", q: q } : { k: "num", q: q };
  }
  function cambiarX(n, por) {
    if (n.k === "x") return por;
    var c = Object.assign({}, n);
    if (n.a && n.a.k) c.a = cambiarX(n.a, por);
    if (n.b && n.b.k) c.b = cambiarX(n.b, por);
    return c;
  }
  function sinParN(n) { return n.k === "par" ? sinParN(n.a) : n; }
  // piezas de la formula F(x) de una forma, simplificada (null: no hay otra)
  function piezasForma(Fm, vari) {
    if (!Fm) return null;
    if (Fm.t === "rac") {
      // coeficientes fraccionarios: un solo denominador, (−x + 3)/4
      var m = Fm.num.reduce(function (a, c) { return a * c.d / mcd(a, c.d); }, 1);
      if (pGrado(Fm.den) === 0 && m > 1 && pGrado(Fm.num) > 0) return [{ frac: [[textoPoli(pEsc(Fm.num, Q(m)), vari)], [String(m)]] }];
      return piezasArbol(leerFormula(textoRac(Fm, vari)).arbol, vari);
    }
    if (Fm.t !== "raiz") return null;
    var rz = { raiz: piezasForma(Fm.g, vari) }, k = qAbs(Fm.k), P;
    if (Fm.n !== 2) rz.indice = String(Fm.n);
    if (Fm.inv) P = [{ frac: [[String(k.n)], k.d === 1 ? [rz] : [k.d + "", rz]] }];
    else P = k.n === 1 && k.d === 1 ? [rz] : k.d === 1 ? [String(k.n), rz] : [{ frac: [[String(k.n)], [String(k.d)]] }, rz];
    if (Fm.k.n < 0) P.unshift("−");
    if (!qCero(Fm.v)) P.push((Fm.v.n < 0 ? " − " : " + ") + qTexto(qAbs(Fm.v)));
    return P;
  }

  // ---- evaluar paso a paso: cada renglon resuelve todo lo que ya se puede
  function pasosValor(arbol) {
    var R = [piezasArbol(arbol, "x")], guarda = 0;
    function valorDe(n) { n = sinParN(n); return n.k === "num" || n.k === "val" ? n.q : n.k === "neg" && sinParN(n.a).k === "num" ? qNeg(sinParN(n.a).q) : null; }
    var exacto = true;
    function reducir(n) {
      n = sinParN(n);
      if (!n.a || valorDe(n)) return n;
      var a = valorDe(n.a), b = n.b ? valorDe(n.b) : null, r = null;
      if (a && (!n.b || b)) {
        if (n.k === "suma") r = qSum(a, b);
        else if (n.k === "resta") r = qRes(a, b);
        else if (n.k === "mul") r = qMul(a, b);
        else if (n.k === "div") r = qDiv(a, b);
        else if (n.k === "neg") r = qNeg(a);
        else if (n.k === "abs") r = qAbs(a);
        else if (n.k === "pot" && qEntero(b) && Math.abs(b.n) < 30) r = qPot(a, b.n);
        else {
          var v = n.k === "pot" ? (a.n > 0 ? potencia(a, b) : null) : n.k === "raiz" ? (a.n >= 0 || n.n % 2 ? raizN(V(a), n.n) : null)
            : n.k === "log" ? (a.n > 0 ? logaritmo(n.base, a) : null) : null;
          if (v && v.q) r = v.q;
        }
        if (!r) { exacto = false; return n; }
        return num(r);
      }
      var c = Object.assign({}, n);
      c.a = reducir(n.a);
      if (n.b) c.b = reducir(n.b);
      return c;
    }
    var n = arbol;
    while (!valorDe(n) && guarda++ < 20) {
      var antes = textoPlano(piezasArbol(n, "x"));
      n = reducir(n);
      var P = piezasArbol(n, "x");
      if (textoPlano(P) === antes) { if (!valorDe(n)) exacto = false; break; }
      R.push(P);
    }
    var v = valorDe(n);
    return { pasos: R, valor: exacto && v ? V(v) : null };
  }

  // ---- formulas: sacar parentesis y multiplicar, termino por termino
  function desarrollar(arbol, vari) {
    var T = [];
    (function ver(n, sg) {
      n = sinParN(n);
      if (n.k === "suma") { ver(n.a, sg); ver(n.b, sg); return; }
      if (n.k === "resta") { ver(n.a, sg); ver(n.b, -sg); return; }
      if (n.k === "neg") { ver(n.a, -sg); return; }
      var F = null, antes = condiciones;
      condiciones = [];
      if (n.k !== "raiz" && n.k !== "abs") {
        try { F = forma(n); } catch (e) { if (!e.msjAnalisis) throw e; }
      }
      condiciones = antes;
      if (!F || F.t !== "rac" || pGrado(F.den) > 0) { T.push({ sg: sg, P: piezasArbol(n, vari) }); return; }
      var P = pEsc(F.num, qDiv(Q(sg), F.den[0]));
      for (var g = P.length - 1; g >= 0; g--) if (!qCero(P[g]))
        T.push({ sg: qSigno(P[g]), P: [textoPoli(P.map(function (c, i) { return i === g ? qAbs(c) : Q(0); }), vari)] });
    })(arbol, 1);
    var R = [];
    T.forEach(function (t, i) { R = R.concat([i ? (t.sg < 0 ? " − " : " + ") : t.sg < 0 ? "−" : ""], t.P); });
    return R.filter(function (p) { return p !== ""; });
  }
  // renglones de la cuenta con formulas: reemplazada, desarrollada, simplificada
  function pasosFormula(arbol, vari, S) {
    var R = [piezasArbol(arbol, vari)], nota = [null];
    function poner(P, t) {
      if (!P || !P.length) return;
      var u = textoPlano(P).replace(/[\s()·]/g, "");
      if (R.some(function (q) { return textoPlano(q).replace(/[\s()·]/g, "") === u; })) return;
      R.push(P); nota.push(t);
    }
    if (arbol.k === "tramos") return null;
    var fin = S && piezasForma(S.Fm, vari);
    if (!fin && S && S.F.ramas) fin = null;
    var des = desarrollar(arbol, vari);
    var especial = S && S.condicionada ? "La potencia cancela la raíz (solo vale en el dominio)" : S && S.huecos.length ? "Simplificar (vale en el dominio)" : null;
    var igual = fin && textoPlano(fin).replace(/[\s()·]/g, "") === textoPlano(des).replace(/[\s()·]/g, "");
    if ((fin || !S) && !(igual && especial)) poner(des, "Hacer los productos y quitar los paréntesis");
    poner(fin, especial || (R.length > 1 ? "Sumar los términos semejantes" : "Operar"));
    return R.map(function (P, i) { return { P: P, nota: nota[i] }; });
  }

  // ---- preimagen exacta de un conjunto B: tramo por tramo de monotonia
  function preimagenConj(R, B) {
    var r = [];
    R.piezas.forEach(function (p) {
      interConj(p.img, B).forEach(function (K) {
        if (p.dir === 0) { r.push(p.I); return; }
        var M = p.img[0];
        function x(y, cual) { // el x del extremo y (cual: "a" de abajo o "b" de arriba)
          var lado = (cual === "a") === p.dir > 0 ? "a" : "b", cer = cual === "a" ? "ca" : "cb";
          if (!y || (M[cual] && vIgual(y, M[cual]) && !(K[cer] && !M[cer]))) return { v: p.I[lado], c: !!(p.I[lado] && y && K[cer]) };
          return { v: unaPreimagen(R, p, y), c: K[cer] };
        }
        var lo = x(K.a, "a"), hi = x(K.b, "b");
        if (p.dir < 0) { var t = lo; lo = hi; hi = t; }
        r.push(iv(lo.v, hi.v, lo.c, hi.c));
      });
    });
    return normalizar(r);
  }
  function formaEn(R, p) {
    var S = p.rama ? p.rama.S : R.S;
    while (S && S.F.ramas) { // valor absoluto dentro de un tramo
      var q = S.F.ramaDe(muestraV(p.I));
      S = q && q.S;
    }
    return S && S.Fm;
  }
  function muestraV(I) { return esPunto(I) ? I.a : { n: muestra(I) }; }
  function unaPreimagen(R, p, y) {
    var Fm = formaEn(R, p);
    if (y.q && Fm) {
      var c = preimagenes(Fm, y.q).filter(function (v) { return contiene(iv(p.I.a, p.I.b, true, true), v); })[0];
      if (c) return c;
    }
    // sin valor exacto: biseccion
    var m = muestra(p.I), a = p.I.a ? p.I.a.n : null, b = p.I.b ? p.I.b.n : null, f = R.S.F.f, k;
    if (esPunto(p.I)) return p.I.a;
    if (a === null) for (a = m - 1, k = 0; k < 60 && (f(a) - y.n) * p.dir > 0; k++) a = m - (m - a) * 2;
    if (b === null) for (b = m + 1, k = 0; k < 60 && (f(b) - y.n) * p.dir < 0; k++) b = m + (b - m) * 2;
    for (k = 0; k < 200; k++) { var c0 = (a + b) / 2; if ((f(c0) - y.n) * p.dir > 0) b = c0; else a = c0; }
    return aprox((a + b) / 2);
  }

  // ---- compuesta F ∘ G (cada una { arbol, R }): el arbol, con sus tramos
  function ramasArbol(X) { return X.arbol.k === "tramos" ? X.arbol.ramas : [{ arbol: X.arbol, conj: REALES }]; }
  // los x de Dom G (discreto) con G(x) en Dom F
  function dominioCompD(F, G) {
    var D = G.R.dom, A = [];
    A.tiene = function (x) { return D.tiene(x) && enConj(F.R.dom, G.R.valor(V(Q(Math.round(x.n * 1e6), 1e6)))); };
    return restringirD(D, A);
  }
  function componer(F, G) {
    var ramas = [], dom;
    if (F.R.discreta && !G.R.discreta) errar("Como Dom " + (F.nombre || "f") + " = " + F.R.dom.etiqueta + ", la función de adentro también tiene que tener dominio ℕ, ℤ o finito");
    if (conParidad(F.arbol) || conParidad(G.arbol)) errar("La fórmula de una compuesta con tramos «par» e «impar» no se escribe: calculá valores, como (f ∘ g)(2)");
    if (G.R.discreta) dom = dominioCompD(F, G); else
      dom = preimagenConj(G.R, F.R.dom);
    if (F.arbol.k !== "tramos" && G.arbol.k !== "tramos") return { arbol: cambiarX(F.arbol, { k: "par", a: G.arbol }), dom: dom };
    ramasArbol(G).forEach(function (g) {
      ramasArbol(F).forEach(function (f) {
        var C = interConj(interConj(dom, g.conj), preimagenConj(G.R, f.conj));
        if (C.length) ramas.push({ arbol: cambiarX(f.arbol, { k: "par", a: g.arbol }), conj: C });
      });
    });
    if (!ramas.length) return { arbol: F.arbol, dom: [] };
    return { arbol: ramas.length === 1 ? ramas[0].arbol : { k: "tramos", ramas: ramas }, dom: dom };
  }
  function funcionDe(arbol, vari, dom, nombre) {
    if (!dom.length) return null;
    var R = analizar("", { arbol: arbol, vari: vari, nombre: nombre, conj: dom });
    return R.error ? { error: R.error } : R;
  }

  // ---- la funcion como cadena de pasos (los mismos que usan las
  // demostraciones del dibujo) y cada paso aplicado o deshecho en un arbol
  function cadenaDe(D) {
    function poli(G) {
      var P = G.P, g = P.length - 1;
      if (g === 1) return [{ t: "mul", q: P[1] }, { t: "sum", q: P[0] }];
      if (g === 2) return [{ t: "sum", q: qNeg(G.h) }, { t: "sq" }, { t: "mul", q: P[2] }, { t: "sum", q: G.k }];
      if (g >= 3 && g <= 9 && P.slice(1, g).every(qCero)) return [{ t: "pot", n: g }, { t: "mul", q: P[g] }, { t: "sum", q: P[0] }];
      return null;
    }
    function homo(G) { return [{ t: "sum", q: qNeg(G.h) }, { t: "inv", K: G.K }, { t: "sum", q: G.yh }]; }
    var r = null;
    if (D.tipo === "poli") r = poli(D);
    else if (D.tipo === "racG" && pGrado(D.D) === 0) r = poli({ P: D.N });
    else if (D.tipo === "homo") r = homo(D);
    else if (D.tipo === "exp" || D.tipo === "log")
      r = [{ t: "mul", q: D.al }, { t: "sum", q: D.be }, { t: D.tipo, b: D.b }, { t: "mul", q: D.k }, { t: "sum", q: D.v }];
    else if (D.tipo === "raiz") {
      r = D.g.tipo === "homo" ? homo(D.g) : D.g.tipo === "poli" || D.g.tipo === "racG" ? (D.g.D && pGrado(D.g.D) > 0 ? null : poli(D.g.P ? D.g : { P: D.g.N })) : null;
      if (r) r = r.concat([{ t: "raiz", n: D.n }, D.inv ? { t: "inv", K: D.k } : { t: "mul", q: D.k }, { t: "sum", q: D.v }]);
    }
    return r && r.filter(function (p) { return !(p.t === "sum" && qCero(p.q)) && !(p.t === "mul" && p.q.n === 1 && p.q.d === 1); });
  }
  function porQ(q, t) {
    var a = qAbs(q), r = a.n === 1 && a.d === 1 ? t : a.n === 1 ? { k: "div", a: t, b: num(Q(a.d)) }
      : a.d === 1 ? { k: "mul", a: q.n < 0 ? { k: "neg", a: num(a) } : num(a), b: t } : { k: "div", a: { k: "mul", a: num(Q(a.n)), b: t }, b: num(Q(a.d)) };
    return q.n < 0 && !(a.d === 1 && a.n !== 1) ? { k: "neg", a: r } : r;
  }
  function masQ(q, t) { return q.n < 0 ? { k: "resta", a: t, b: num(qAbs(q)) } : { k: "suma", a: t, b: num(q) }; }
  function inversoQ(K, t) {
    var r = { k: "div", a: num(Q(Math.abs(K.n))), b: K.d === 1 ? t : { k: "mul", a: num(Q(K.d)), b: t } };
    return K.n < 0 ? { k: "neg", a: r } : r;
  }
  function baseN(b) { return b === "e" ? { k: "e" } : num(b); }
  function aplicar(p, t) {
    t = { k: "par", a: t };
    return p.t === "sum" ? masQ(p.q, t) : p.t === "mul" ? porQ(p.q, t) : p.t === "sq" ? { k: "pot", a: t, b: num(Q(2)) }
      : p.t === "pot" ? { k: "pot", a: t, b: num(Q(p.n)) } : p.t === "raiz" ? { k: "raiz", n: p.n, a: t }
        : p.t === "exp" ? { k: "pot", a: baseN(p.b), b: t } : p.t === "log" ? { k: "log", base: p.b, a: t } : inversoQ(p.K, t);
  }
  // lado: de que lado de h queda x al deshacer un cuadrado (−1: la raiz negativa)
  function deshacer(p, t, lado) {
    t = { k: "par", a: t };
    if (p.t === "sum") return masQ(qNeg(p.q), t);
    if (p.t === "mul") return porQ(qDiv(Q(1), p.q), t);
    if (p.t === "sq") { var r = { k: "raiz", n: 2, a: t }; return lado < 0 ? { k: "neg", a: r } : r; }
    return p.t === "pot" ? { k: "raiz", n: p.n, a: t } : p.t === "raiz" ? { k: "pot", a: t, b: num(Q(p.n)) }
      : p.t === "exp" ? { k: "log", base: p.b, a: t } : p.t === "log" ? { k: "pot", a: baseN(p.b), b: t } : inversoQ(p.K, t);
  }
  var X = { k: "x" };
  function notaCancela(p, lado) {
    return p.t === "sum" ? "Cancelar " + (p.q.n < 0 ? "−" : "+") + qTexto(qAbs(p.q)) + " y " + (p.q.n < 0 ? "+" : "−") + qTexto(qAbs(p.q))
      : p.t === "mul" ? "Simplificar el factor " + qTexto(p.q)
        : p.t === "inv" ? "Simplificar la división"
          : p.t === "exp" || p.t === "log" ? "El logaritmo y la potencia de la misma base se cancelan"
            : lado ? "√(a²) = |a|, y en el dominio es " + (lado < 0 ? "−a" : "a") : "La raíz y la potencia se cancelan";
  }

  // la inversa de una funcion (o de un tramo): { pasos, arbol, ida, vuelta } o null
  function inversaCadena(datos, dom) {
    var P = cadenaDe(datos), lado = 0;
    if (!P) return null;
    if (P.some(function (p) { return p.t === "sq"; })) {
      var h = datos.h;
      if (dom.every(function (I) { return I.a && I.a.n >= qVal(h) - 1e-12; })) lado = 1;
      else if (dom.every(function (I) { return I.b && I.b.n <= qVal(h) + 1e-12; })) lado = -1;
      else return null;
    }
    // una raiz par es ≥ 0: su cuadrado deshecho es ella misma
    var n = P.length, inv = [X], i;
    for (i = n; i > 0; i--) inv.push(deshacer(P[i - 1], inv[inv.length - 1], lado)); // inv[j]: deshechos los ultimos j
    var dir = [X];
    P.forEach(function (p) { dir.push(aplicar(p, dir[dir.length - 1])); }); // dir[j]: aplicados los primeros j
    function pinta(t) { return piezasArbol(t, "x"); }
    function notaPar(p, vuelta) { return p.t === "sq" && vuelta ? lado : p.t === "raiz" && p.n === 2 && !vuelta ? 1 : 0; }
    var ida = [{ P: pinta(P.reduce(function (t, p) { return aplicar(p, t); }, inv[n])) }], vuelta = [];
    for (i = 1; i <= n; i++)
      ida.push({ P: pinta(P.slice(i).reduce(function (t, p) { return aplicar(p, t); }, inv[n - i])), nota: notaCancela(P[i - 1], notaPar(P[i - 1], false)) });
    function atras(t, j) { for (; j > 0; j--) t = deshacer(P[j - 1], t, lado); return t; }
    vuelta.push({ P: pinta(atras(dir[n], n)) });
    for (i = n - 1; i >= 0; i--) vuelta.push({ P: pinta(atras(dir[i], i)), nota: notaCancela(P[i], notaPar(P[i], true)) });
    return { pasos: P, lado: lado, arbol: inv[n], ida: ida, vuelta: vuelta, canonica: dir[n] };
  }

  // Deshace los pasos P de f(letra) = r, del ultimo al primero, con una operacion por
  // renglon en los dos miembros. r: arbol del otro miembro; vals: lo que vale ese
  // miembro despues de deshacer cada paso (ecuacion con numeros) o null (inversa).
  // lado: de que lado del vertice esta el dominio (0: quedan las dos raices, |…|).
  // Devuelve renglones { a, b, nota, t } (a = b, en piezas; t: tipo de paso).
  function filasDeshacer(P, letra, r, vals, lado) {
    var R = [], dir = [X], SI = "Simplificar";
    P.forEach(function (p) { dir.push(aplicar(p, dir[dir.length - 1])); });
    function valN(v) { return v.q ? num(v.q) : { k: "vv", v: v }; }
    function pone(a, b, nota, t) { R.push({ a: piezasArbol(a, letra), b: piezasArbol(b, "x"), nota: nota, t: t }); }
    for (var i = P.length; i > 0; i--) {
      var p = P[i - 1], a = dir[i - 1], A = { k: "par", a: dir[i] }, B = { k: "par", a: r };
      var par = p.t === "sq" || (p.t === "pot" && p.n % 2 === 0);
      var sig = vals ? (vals[P.length - i] && valN(vals[P.length - i])) : deshacer(p, r, lado || 1);
      if (!sig) break;
      if (p.t === "sum") {
        pone(masQ(qNeg(p.q), A), masQ(qNeg(p.q), B), (p.q.n > 0 ? "Restar " : "Sumar ") + qTexto(qAbs(p.q)) + " en los dos miembros", "sum");
        pone(a, sig, SI, "");
      } else if (p.t === "mul") {
        var inv = qDiv(Q(1), p.q);
        if (p.q.d === 1 && p.q.n !== -1) pone({ k: "div", a: A, b: num(p.q) }, { k: "div", a: B, b: num(p.q) }, "Dividir por " + qTexto(p.q) + " en los dos miembros", "mul");
        else pone({ k: "mul", a: num(inv), b: A }, { k: "mul", a: num(inv), b: B }, "Multiplicar por " + (inv.n < 0 && inv.d > 1 ? "(" + qTexto(inv) + ")" : qTexto(inv)) + " en los dos miembros", "mul");
        pone(a, sig, SI, "");
      } else if (p.t === "inv") {
        // K/A = r: multiplicar por A y dividir por r
        var K = num(p.K);
        pone(K, vals && r.q && r.q.n === r.q.d ? cambiarX(a, { k: "letra", t: letra }) : { k: "mul", a: B, b: { k: "par", a: cambiarX(a, { k: "letra", t: letra }) } }, "Multiplicar por " + textoPlano(piezasArbol(a, letra)) + " en los dos miembros (no es 0)", "mul");
        if (!(vals && r.q && r.q.n === r.q.d)) pone({ k: "div", a: K, b: cambiarX(B, { k: "letra", t: "x" }) }, cambiarX(a, { k: "letra", t: letra }), "Dividir por " + textoPlano(piezasArbol(r, "x")) + " en los dos miembros" + (vals ? "" : " (no es 0)"), "mul");
        R[R.length - 1].vuelta = true;
        pone(a, sig, vals ? SI : "Intercambiar los miembros", "");
        if (vals && textoPlano(R[R.length - 1].b) === textoPlano(R[R.length - 2].a)) R[R.length - 1].nota = "Intercambiar los miembros";
      } else {
        var nom = par ? (p.t === "sq" || p.n === 2 ? "Raíz cuadrada" : "Raíz de índice " + p.n) : p.t === "pot" ? (p.n === 3 ? "Raíz cúbica" : "Raíz de índice " + p.n)
          : p.t === "raiz" ? (p.n === 2 ? "Elevar al cuadrado" : p.n === 3 ? "Elevar al cubo" : "Elevar a la " + p.n)
            : p.t === "exp" ? "Aplicar " + textoBaseLog(p.b) : "Elevar: potencias de base " + textoBaseN(p.b);
        var da = deshacer(p, dir[i], 1), db = deshacer(p, r, 1);
        pone(da, db, nom + " en los dos miembros", p.t === "exp" || p.t === "log" ? "log" : "mul");
        if (par) {
          pone({ k: "abs", a: { k: "par", a: a } }, vals ? sig : db, "La raíz de una potencia par es el valor absoluto", "");
          if (!vals && lado < 0) {
            pone({ k: "neg", a: { k: "par", a: a } }, db, "En el dominio de f, " + textoPlano(piezasArbol(a, letra)) + " ≤ 0", "cond");
            pone(a, sig, "Multiplicar por −1 en los dos miembros", "mul");
          } else if (!vals) pone(a, sig, "En el dominio de f, " + textoPlano(piezasArbol(a, letra)) + " ≥ 0", "cond");
        } else pone(a, sig, p.t === "exp" || p.t === "log" ? "El logaritmo y la potencia de la misma base se cancelan" : "La raíz y la potencia se cancelan", p.t === "exp" || p.t === "log" ? "log" : "");
      }
      r = sig;
    }
    return R;
  }
  function sinEspacios(P) { return textoPlano(P).replace(/[()\s·]/g, ""); }

  // Ecuacion f(x) = y en una funcion sin tramos: como se resuelve.
  //   { modo: "cadena", pasos, valores: [valor despues de deshacer...], imposible }
  //   { modo: "cuadratica", ... } | { modo: "raices", ... } | { modo: "constante" }
  function ecuacion(S, y, vari) {
    var Fm = S.Fm, D = S.datos;
    var sol = preimagenesSeguras(Fm, y);
    if (sol === "todos" || (Fm.t === "rac" && esConst(Fm))) return { modo: "constante", soluciones: sol === "todos" ? "todos" : [] };
    var P = cadenaDe(D), conCuad = P && P.some(function (p) { return p.t === "sq"; });
    if (P && (!conCuad || (D.tipo === "poli" && qCero(D.h)))) {
      var dir = [X], vals = [], mal = null, yy = y;
      P.forEach(function (p) { dir.push(aplicar(p, dir[dir.length - 1])); });
      for (var i = P.length; i > 0; i--) {
        var p = P[i - 1], w = vals.length ? vals[vals.length - 1] : V(y);
        if (p.t === "exp" && w.n <= 0) mal = "una potencia de base positiva es siempre > 0";
        else if (p.t === "sq" && w.n < 0) mal = "un cuadrado nunca es negativo";
        else if (p.t === "pot" && p.n % 2 === 0 && w.n < 0) mal = "una potencia par nunca es negativa";
        else if (p.t === "raiz" && p.n % 2 === 0 && w.n < 0) mal = "una raíz de índice par nunca es negativa";
        else if (p.t === "inv" && Math.abs(w.n) < 1e-12) mal = "una fracción con numerador no nulo nunca es 0";
        if (mal) break;
        if (w.q) vals.push(p.t === "sum" ? V(qRes(w.q, p.q)) : p.t === "mul" ? V(qDiv(w.q, p.q)) : p.t === "inv" ? V(qDiv(p.K, w.q))
          : p.t === "exp" ? logaritmo(p.b, w.q) : p.t === "log" ? potencia(p.b, w.q) : p.t === "raiz" ? V(qPot(w.q, p.n)) : raizN(w, p.t === "sq" ? 2 : p.n));
        else if (i === 1) vals.push(sol[sol.length - 1]);
        else {
          var Si = familiaDe(dir[i - 1], vari);
          vals.push(sol.length ? Si.F.valor(sol[sol.length - 1]) : V(yy));
        }
      }
      var can = dir[P.length], rv = { modo: "cadena", valores: vals, imposible: mal, soluciones: sol };
      rv.canonica = piezasArbol(can, vari);
      rv.filas = filasDeshacer(P, vari, num(y), vals, 0);
      // |A| = w: las dos soluciones
      rv.doble = P.length && !mal && sol.length === 2;
      return rv;
    }
    if (Fm.t !== "rac") return { modo: "raices", soluciones: sol };
    var N = pSum(Fm.num, pNeg(pEsc(Fm.den, y))), r = { modo: "raices", P: N, polinomio: textoPoli(N, vari) + " = 0", soluciones: sol, conDen: pGrado(Fm.den) > 0 };
    if (r.conDen) { r.num = textoPoli(Fm.num, vari); r.den = textoPoli(Fm.den, vari); }
    if (pGrado(N) === 2) {
      var m = N.reduce(function (a, c) { return a * c.d / mcd(a, c.d); }, 1), E = N.map(function (c) { return c.n * m / c.d; });
      var del = E[1] * E[1] - 4 * E[2] * E[0];
      r.modo = "cuadratica";
      if (m !== 1) r.entero = textoPoli(E.map(function (n) { return Q(n); }), vari) + " = 0";
      r.a = E[2]; r.b = E[1]; r.c = E[0]; r.delta = del;
    }
    return r;
  }
  function preimagenesSeguras(Fm, y) {
    if (Fm.t === "rac" && pGrado(pSum(Fm.num, pNeg(pEsc(Fm.den, y)))) < 0) return "todos";
    return preimagenes(Fm, y);
  }

  function leerOperacion(texto, nombres) {
    var s = texto.trim().replace(/\s+o\s+/g, " ∘ ").replace(/[°○◦]/g, "∘").replace(/\^\s*\(?\s*[-−–]\s*1\s*\)?/g, "⁻¹");
    var N = nombres.slice().sort(function (a, b) { return b.length - a.length; }).map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|");
    var C = "(?:" + N + ")(?:\\s*∘\\s*(?:" + N + "))*", m;
    function lista(t) { return t.split("∘").map(function (x) { return x.trim(); }); }
    if ((m = new RegExp("^\\(?\\s*(" + C + ")\\s*\\)?\\s*⁻¹\\s*(?:\\(\\s*[a-z]\\s*\\))?$").exec(s))) return { tipo: "inversa", nombres: lista(m[1]) };
    if ((m = new RegExp("^\\(?\\s*(" + C + ")\\s*\\)?\\s*⁻¹\\s*(.+)$").exec(s))) {
      var t = m[2].trim(), dentro = /^\((.*)\)$/.exec(t), B = null;
      // f⁻¹((0, 4]), f⁻¹([0, 1)), f⁻¹({4, 5}), f⁻¹(3), f⁻¹[0, 1]
      if (dentro && leerNumero(dentro[1])) B = [punto(V(leerNumero(dentro[1])))];
      else {
        try { B = leerConjunto(dentro ? dentro[1].replace(/\]\s*(?=[-−\d])/, function (x) { return x; }) : t, "y"); } catch (e) {
          if (!dentro || !e.msjAnalisis) throw e;
          B = leerConjunto(t, "y"); // f⁻¹(0, 4]
        }
      }
      if (!B) errar("Falta el conjunto: f⁻¹({4, 5}) o f⁻¹((0, 4])");
      return { tipo: "preimagen", nombres: lista(m[1]), B: B, ecuacion: B.length === 1 && esPunto(B[0]) && !/[{]/.test(t) };
    }
    if ((m = new RegExp("^\\(?\\s*(" + C + ")\\s*\\)?\\s*\\(\\s*([a-z])\\s*\\)\\s*=\\s*(.+)$").exec(s)) && leerNumero(m[3].trim()))
      return { tipo: "preimagen", nombres: lista(m[1]), B: [punto(V(leerNumero(m[3].trim())))], ecuacion: true, igual: true };
    if ((m = new RegExp("^\\(?\\s*(" + C + ")\\s*\\)?$").exec(s)) && /∘/.test(m[1])) return { tipo: "comp", nombres: lista(m[1]) };
    if (/=/.test(s)) errar("Escribí la operación sin igualar, o una ecuación como f(x) = 11");
    var L = leerFormula(s, N), usa = false;
    (function ver(n) { if (n.k === "ap") usa = true; if (n.a && n.a.k) ver(n.a); if (n.b && n.b.k) ver(n.b); })(L.arbol);
    if (!usa) errar("Usá las funciones de arriba: f(2), f ∘ g, 2f(x) + g(x), f⁻¹…");
    if (!L.conX) return { tipo: "valor", arbol: L.arbol };
    // f(g(x)) y (f ∘ g)(x) son la compuesta
    var cad = [], n = sinParN(L.arbol);
    while (n.k === "ap") { cad = cad.concat(n.nombres); n = sinParN(n.a); }
    if (cad.length > 1 && n.k === "x") return { tipo: "comp", nombres: cad, vari: L.vari };
    return { tipo: "formula", arbol: L.arbol, vari: L.vari };
  }

  function operar(filas, texto) {
    var F = {}, orden = [], res = { funciones: [], ops: [], errores: [] };
    (filas || []).forEach(function (f, i) {
      if (!String(f.texto || "").trim()) return;
      var R = analizar(f.texto, { dominio: f.dominio });
      var nom = R.nombre || String(f.nombre || "").trim().replace(/\s*\(.*$/, "") || "fghpqr"[i] || "f" + i;
      if (R.error) { res.errores.push(nom + ": " + R.error); return; }
      if (F[nom]) { res.errores.push("Hay dos funciones con el nombre " + nom); return; }
      F[nom] = { nombre: nom, R: R, arbol: R.arbol };
      orden.push(nom);
      res.funciones.push(F[nom]);
    });
    String(texto || "").split(/[;\n]/).forEach(function (t) {
      if (!t.trim()) return;
      var o;
      try {
        if (!orden.length) errar("Escribí antes alguna función");
        o = leerOperacion(t, orden);
        (o.nombres || []).forEach(existe);
        ({ valor: opValor, comp: opComp, formula: opFormula, inversa: opInversa, preimagen: opPreimagen })[o.tipo](o);
      } catch (e) {
        if (!e || !e.msjAnalisis) throw e;
        o = { error: t.trim() + ": " + e.msjAnalisis };
        res.errores.push(o.error);
      }
      o.texto = t.trim();
      res.ops.push(o);
    });
    return res;

    function existe(n) { if (!F[n]) errar("No hay una función " + n); return F[n]; }
    function nombreComp(L) { return L.length === 1 ? L[0] : "(" + L.join(" ∘ ") + ")"; }
    // la funcion de una lista [f, g, h]: f ∘ (g ∘ h)
    function funcion(L) {
      if (L.length === 1) return existe(L[0]);
      var G = funcion(L.slice(1)), C = componer(existe(L[0]), G), nom = nombreComp(L);
      if (!C.dom.length) errar("La compuesta no existe: ninguna imagen de " + nombreComp(L.slice(1)) + " está en el dominio de " + L[0]);
      var R = funcionDe(C.arbol, G.R.vari, C.dom, nom);
      if (R.error) errar(R.error);
      return { nombre: nom, R: R, arbol: C.arbol };
    }

    function opValor(o) {
      // cada f(a) por separado; despues la cuenta con esos valores
      var cuentas = [], irr = false;
      function evalua(G, v) {
        var ya = cuentas.filter(function (c) { return c.nombre === G.nombre && vIgual(c.x, v); })[0];
        if (ya) return ya.valor;
        if (!enConj(G.R.dom, v)) errar(G.nombre + "(" + vTexto(v) + ") no existe: " + vTexto(v) + " no está en Dom " + G.nombre + " = " + textoPiezas(piezasConj(G.R.dom)));
        var rama = G.arbol.k === "tramos" ? ramaEn(G.arbol, v) : null;
        var val = G.R.valor(v), c = { nombre: G.nombre, vari: G.R.vari, x: v, valor: val, formula: G.R.formulaCon(G.R.vari) };
        if (rama) { c.formula = piezasArbol(rama.arbol, G.R.vari); c.cond = condicionRama(rama, "§"); }
        if (v.q) {
          var P = pasosValor(cambiarX(rama ? rama.arbol : G.arbol, num(v.q)));
          c.pasos = P.pasos;
          if (!P.valor) c.pasos = c.pasos.concat(textoPlano(c.pasos[c.pasos.length - 1]) === vTexto(val) ? [] : [[val]]);
        } else c.pasos = [G.R.formulaCon(v), [val]];
        cuentas.push(c);
        return val;
      }
      function ver(n, enCuenta) {
        n = sinParN(n);
        if (n.k === "ap") {
          var v = valorDe(n.a);
          for (var i = n.nombres.length - 1; i >= 0; i--) v = evalua(existe(n.nombres[i]), v);
          return v;
        }
        return null;
      }
      function valorDe(n) { // el valor de una expresion, con las funciones calculadas
        var t = poner(n), P = pasosValor(t);
        if (P.valor) return P.valor;
        if (sinParN(t).k === "vv") return sinParN(t).v;
        irr = true;
        return aprox(evalN(t));
      }
      function evalN(n) {
        n = sinParN(n);
        var a = n.a && evalN(n.a), b = n.b && evalN(n.b);
        return n.k === "vv" ? n.v.n : n.q ? qVal(n.q) : n.k === "e" ? Math.E : n.k === "suma" ? a + b : n.k === "resta" ? a - b : n.k === "mul" ? a * b : n.k === "div" ? a / b
          : n.k === "neg" ? -a : n.k === "abs" ? Math.abs(a) : n.k === "pot" ? Math.pow(a, b) : n.k === "exp" ? Math.exp(a)
            : n.k === "raiz" ? (a < 0 ? -1 : 1) * Math.pow(Math.abs(a), 1 / n.n) : Math.log(a) / (n.base === "e" ? 1 : Math.log(qVal(n.base)));
      }
      function poner(n) { // las llamadas, cambiadas por su valor
        if (n.k === "ap") { var v = ver(n); return v.q ? num(v.q) : { k: "vv", v: v }; }
        var c = Object.assign({}, n);
        if (n.a && n.a.k) c.a = poner(n.a);
        if (n.b && n.b.k) c.b = poner(n.b);
        return c;
      }
      var raiz = sinParN(o.arbol), t = poner(o.arbol);
      o.expr = piezasArbol(o.arbol, "x");
      o.cuentas = cuentas;
      if (raiz.k === "ap") {
        o.valor = sinParN(t).k === "vv" ? sinParN(t).v : V(sinParN(t).q);
        // (f ∘ g)(2) = f(g(2)) = f(−9)
        var cad = [], m = raiz;
        while (m.k === "ap") { cad = cad.concat(m.nombres); m = sinParN(m.a); }
        o.cadena = cad.length > 1 ? cad : null;
        o.escrita = raiz.nombres.length > 1;
        o.arg = piezasArbol(m, "x");
      } else {
        var P = pasosValor(t);
        o.pasos = P.pasos;
        o.valor = P.valor || aprox(evalN(t));
        if (!P.valor) o.pasos = [P.pasos[0], [o.valor]];
      }
    }

    function opComp(o) {
      var L = o.nombres, G = funcion(L.slice(1)), Fo = existe(L[0]), v = G.R.vari;
      var C = componer(Fo, G);
      o.f = Fo; o.g = G; o.vari = v; o.nombre = nombreComp(L); o.gNombre = nombreComp(L.slice(1));
      o.dom = C.dom; o.arbol = C.arbol;
      o.condicion = igualConj(Fo.R.dom, REALES) ? null : piezasCondicion(Fo.R.dom, "§");
      o.siempre = igualConj(C.dom, G.R.dom);
      if (!C.dom.length) { o.vacia = true; return; }
      o.porTramos = C.arbol.k === "tramos";
      // por tramos: primero las formulas reemplazadas y despues simplificadas
      if (o.porTramos) {
        o.ramasCrudas = C.arbol.ramas.map(function (q) { return { formula: piezasArbol(q.arbol, v), cond: piezasCondicion(q.conj, v) }; });
        var simp = [];
        C.arbol.ramas.forEach(function (q) {
          var Sq = familiaDe(q.arbol, v), P = Sq.Fm && Sq.Fm.t === "rac" && !Sq.huecos.length ? textoRac(Sq.Fm, v) : null;
          var a = P ? leerFormula(P).arbol : q.arbol, t = textoPlano(piezasArbol(a, v));
          var ya = simp.filter(function (z) { return z.t === t; })[0];
          if (ya) ya.conj = normalizar(ya.conj.concat(q.conj)); else simp.push({ arbol: a, conj: q.conj, t: t });
        });
        C.arbol = { k: "tramos", ramas: simp };
      }
      var S = null;
      try { S = familiaDe(C.arbol, v); } catch (e) { if (!e.msjAnalisis) throw e; }
      o.pasos = pasosFormula(C.arbol, v, S);
      if (S) { var R = funcionDe(C.arbol, v, C.dom, o.nombre); if (!R.error) o.R = R; }
      // la formula simplificada se puede calcular en mas valores que la compuesta
      if (S && S.Fm && S.Fm.t === "rac") {
        var nat = familiaDeRac(S.Fm, v);
        o.masGrande = !igualConj(quitarPuntos(nat.F.dom, nat.huecos), C.dom);
      }
    }

    function opFormula(o) {
      var dom = REALES, v = o.vari;
      function poner(n) {
        if (n.k !== "ap") {
          var c = Object.assign({}, n);
          if (n.a && n.a.k) c.a = poner(n.a);
          if (n.b && n.b.k) c.b = poner(n.b);
          return c;
        }
        var G = funcion(n.nombres), a = sinParN(poner(n.a)), d;
        if (G.arbol.k === "tramos") errar("Las cuentas con una función por tramos se hacen evaluando o componiendo");
        if (a.k === "x") d = G.R.dom;
        else if (G.R.discreta) errar("Con Dom " + G.nombre + " = " + G.R.dom.etiqueta + " se puede usar " + G.nombre + "(" + v + "), pero no " + G.nombre + " de otra expresión");
        else {
          var Ra = analizar("", { arbol: a, vari: v });
          if (Ra.error) errar(Ra.error);
          d = preimagenConj(Ra, G.R.dom);
        }
        dom = dom.tiene || d.tiene ? restringirD(dom, d) : interConj(dom, d);
        return { k: "par", a: cambiarX(G.arbol, a.k === "x" ? a : { k: "par", a: a }) };
      }
      var arbol = poner(o.arbol), S = null;
      o.expr = piezasArbol(o.arbol, v);
      try { S = familiaDe(arbol, v); } catch (e) { if (!e.msjAnalisis) throw e; }
      if (S) dom = dom.tiene ? restringirD(dom, S.dom) : interConj(dom, S.dom);
      if (!S && /"k":"div"/.test(JSON.stringify(o.arbol))) errar("No se puede hallar el dominio de ese cociente");
      o.arbolFinal = arbol;
      o.dom = dom;
      o.pasos = pasosFormula(arbol, v, S);
      if (!dom.length) o.vacia = true;
    }

    function opInversa(o) {
      var G = funcion(o.nombres), R = G.R;
      o.f = G; o.nombre = G.nombre;
      if (!R.inyectiva) return;
      o.dom = R.im; o.im = R.dom;
      if (R.discreta && (R.ramas || R.casosAbs)) { o.sinFormula = true; return; }
      var partes = R.ramas ? R.ramas.map(function (q) {
        return { q: q, dom: q.dom, datos: q.datos, img: normalizar([].concat.apply([], q.piezas.map(function (p) { return p.img; }))) };
      }) : [{ q: R, dom: R.dom, datos: R.datos, img: R.im }];
      partes.forEach(function (p) {
        p.inv = inversaCadena(p.datos, p.dom);
        if (!p.inv) return;
        p.enY = p.q.formulaCon("y");
        var can = piezasArbol(p.inv.canonica, "y");
        p.canonica = sinEspacios(can) === sinEspacios(p.enY) ? null : can;
        p.pasos = filasDeshacer(p.inv.pasos, "y", X, null, p.inv.lado);
      });
      if (partes.some(function (p) { return !p.inv; })) { o.sinFormula = true; return; }
      o.partes = partes;
      partes.forEach(function (p) {
        p.formula = piezasArbol(p.inv.arbol, "x");
        var S = null;
        try { S = familiaDe(p.inv.arbol, "x"); } catch (e) { if (!e.msjAnalisis) throw e; }
        p.simple = S && S.Fm && S.Fm.t === "rac" ? piezasForma(S.Fm, "x") : null;
        if (p.simple && textoPlano(p.simple).replace(/[()\s·]/g, "") === textoPlano(p.formula).replace(/[()\s·]/g, "")) p.simple = null;
        p.js = jsArbol(p.inv.arbol);
        p.cond = piezasCondicion(p.img, "x");
      });
    }

    function opPreimagen(o) {
      var G = funcion(o.nombres), R = G.R, v = R.vari;
      o.f = G; o.nombre = G.nombre; o.vari = v;
      if (R.discreta) {
        if (!o.B.every(esPunto)) errar("Con Dom " + G.nombre + " = " + R.dom.etiqueta + " escribí los valores uno por uno: " + G.nombre + "⁻¹({4, 5})");
        var Rd = o.B.map(function (I) { return R.preimagenes(I.a); });
        o.resultado = Rd.filter(function (X) { return X === R.dom; })[0] || finitoD([].concat.apply([], Rd.map(function (X) { return X.finito; })));
      } else o.resultado = preimagenConj(R, o.B);
      var puntos = o.B.filter(esPunto).map(function (I) { return I.a; });
      // con intervalos, o muchos valores, se mira la imagen de cada tramo de monotonia
      o.soloPuntos = puntos.length === o.B.length;
      var ramas = R.discreta && (R.ramas || R.casosAbs) ? (R.ramas || R.casosAbs).map(function (q) { return { q: q, S: q.S }; }) : R.S.F.ramas ? R.ramas.map(function (q, i) { return { q: q, S: R.S.F.ramas.filter(function (r) { return piezasIguales(r, q); })[0].S }; }) : [{ q: R, S: R.S }];
      o.ramas = ramas.map(function (r) {
        var t = { formula: r.q.formulaCon(v), cond: r.q.cond || null, dom: r.q.dom, datos: r.S.datos, q: r.q, img: normalizar([].concat.apply([], r.q.piezas.map(function (p) { return p.img; }))) };
        if (o.soloPuntos) t.ecuaciones = puntos.map(function (y) {
          if (!y.q || !r.S.Fm) errar("No se puede resolver esa ecuación");
          var e = ecuacion(r.S, y.q, v);
          e.y = y;
          if (e.canonica && sinEspacios(e.canonica) === sinEspacios(t.formula)) e.canonica = null;
          e.dentro = e.soluciones === "todos" ? "todos" : e.soluciones.map(function (x) { return enConj(r.q.dom, x); });
          return e;
        });
        else t.partes = r.q.piezas.map(function (p) {
          var K = interConj(p.img, o.B);
          return { I: p.I, dir: p.dir, img: p.img, comun: K, pre: preimagenConj({ piezas: [p], S: R.S }, o.B) };
        });
        return t;
      });
      function piezasIguales(r, q) { return q.piezas.some(function (p) { return p.rama === r; }); }
    }
  }

  var API = {
    analizar: analizar, operar: operar, piezasCondicion: piezasCondicion, leerConjunto: leerConjunto, piezasConj: piezasConj, textoPiezas: textoPiezas,
    vTexto: vTexto, qTexto: qTexto, vNeg: vNeg, vCmp: vCmp, ceros: function (P) { return raicesTodas(P); }, enConj: enConj, interConj: interConj, intervalo: iv, vIgual: vIgual, puntosEn: puntosEn, V: V, Q: Q, textoPoli: textoPoli, piezasFactor: piezasFactor, textoConj: textoConj,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (raiz) raiz.__pizarraAnalisis = API;
})(typeof window !== "undefined" ? window : null);
