// Formato de una parte del texto: mientras se edita un texto, si se selecciona una
// parte y se cambia el color, la fuente o el tamaño con el panel de siempre, el
// cambio queda solo en lo seleccionado.
//
// Excalidraw no admite texto enriquecido (cada texto tiene un solo color, fuente y
// tamaño), asi que el texto se parte en varios textos agrupados: cada renglón en
// pedazos del mismo formato, uno a continuación del otro y alineados por la línea
// de base. Los pedazos de un texto son los de su grupo de Excalidraw (el más
// interno), así una copia (que recibe un grupo nuevo) es otro texto. Cada pedazo
// guarda en customData.pizarraFormato el grupo en que se creó (g, informativo), su
// renglón (l), su orden en el renglón (o), la alineación del texto original (a) y
// el punto de referencia del grupo (rx, ry, con la posición y el tamaño del pedazo
// en ese momento: px, py, pf), para saber dónde va el texto aunque se lo mueva.
//
// Después, si se edita un pedazo (se escribe más, se le cambia el tamaño o la
// fuente), los demás se corren solos. Si se escribe un Enter dentro de un pedazo,
// al terminar de editar el renglón se parte en dos.
//
// Funciona así: el bundle ya guarda la selección del cuadro de edición al cambiar
// un estilo; acá se escucha api.onChange y, si mientras se edita cambia el estilo
// del texto y hay una parte (no todo) seleccionada, se termina la edición (Escape)
// y se parte el texto. Ctrl+Z deshace la partición (y otro Ctrl+Z, el cambio de
// estilo). No se aplica a textos dentro de una figura ni a textos girados.
// Usa window.__pizarraAPI (expuesta por el bundle).
(function () {
  "use strict";

  function api() { return window.__pizarraAPI; }
  var CLAVE = "pizarraFormato";

  // métricas de las fuentes (del bundle): unitsPerEm, ascender, descender,
  // interlineado, nombre y genérica de respaldo
  var METRICAS = {
    1: [1000, 886, -374, 1.25, "Virgil", "sans-serif"],
    2: [2048, 1577, -471, 1.15, "Helvetica", "sans-serif"],
    3: [2048, 1900, -480, 1.2, "Cascadia", "monospace"],
    5: [1000, 886, -374, 1.25, "Excalifont", "sans-serif"],
    6: [1000, 1011, -353, 1.25, "Nunito", "sans-serif"],
    7: [1000, 923, -220, 1.15, "Lilita One", "sans-serif"],
    8: [1000, 750, -250, 1.25, "Comic Shanns", "monospace"],
    9: [2048, 1854, -434, 1.15, "Liberation Sans", "sans-serif"],
    10: [2048, 1021, -287, 1.25, "Assistant", "sans-serif"],
  };
  function metr(f) { return METRICAS[f] || METRICAS[5]; }
  function interlineado(f) { return metr(f)[3]; }
  // la misma cadena de fuente con la que mide Excalidraw
  function cadenaFuente(tam, f) {
    var m = metr(f);
    return tam + "px " + m[4] + (f === 5 ? ", Xiaolai" : "") + ", " + m[5] + ", Segoe UI Emoji";
  }
  // donde cae la línea de base dentro de un renglón (igual que el bundle)
  function baseDe(tam, f) {
    var m = metr(f), o = tam / m[0], lh = tam * m[3];
    return o * m[1] + (lh - o * m[1] + o * m[2]) / 2;
  }
  var lienzo = document.createElement("canvas").getContext("2d");
  function ancho(texto, tam, f) {
    lienzo.font = cadenaFuente(tam, f);
    var w = 0;
    String(texto).split("\n").forEach(function (r) { w = Math.max(w, lienzo.measureText(r).width); });
    return w;
  }

  function rnd() { return Math.floor(Math.random() * 2147483647); }
  function nuevoId() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
  function estiloDe(e) { return { c: e.strokeColor, f: e.fontFamily, s: e.fontSize }; }
  function mismoEstilo(a, b) { return a.c === b.c && a.f === b.f && a.s === b.s; }
  function datos(e) { return (e && e.customData && e.customData[CLAVE]) || null; }
  // grupo de un pedazo: el grupo de Excalidraw más interno (no d.g, que se copia
  // igual al copiar y pegar o duplicar, mientras que el grupo se renueva); un
  // pedazo sacado del grupo queda suelto
  function grupoDe(e) {
    return datos(e) && e.groupIds && e.groupIds.length ? e.groupIds[0] : null;
  }
  function partible(e) {
    return e && e.type === "text" && !e.isDeleted && !e.containerId && !e.angle;
  }

  // ---------------------------------------------------------------- modelo
  // El texto con formato es una lista de caracteres { c, st }; los renglones se
  // separan con "\n".
  function caracteres(texto, st) {
    return Array.from(texto).map(function (c) { return { c: c, st: st }; });
  }

  function porRenglon(a, b) {
    var da = datos(a), db = datos(b);
    return da.l - db.l || da.o - db.o;
  }
  function esPedazo(e) { return !e.isDeleted && e.type === "text" && !!grupoDe(e); }
  // pedazos de un grupo, ordenados por renglón y orden
  function miembros(g, elementos) {
    return elementos.filter(function (e) { return esPedazo(e) && grupoDe(e) === g; }).sort(porRenglon);
  }

  // modelo de un grupo y en qué posición empieza cada pedazo
  function modeloDeGrupo(ms) {
    var cs = [], desde = {}, renglon = null;
    ms.forEach(function (e) {
      var d = datos(e), st = estiloDe(e);
      if (renglon !== null) {
        for (var k = renglon; k < d.l; k++) cs.push({ c: "\n", st: cs.length ? cs[cs.length - 1].st : st });
      }
      renglon = d.l;
      desde[e.id] = cs.length;
      cs = cs.concat(caracteres(e.text, st));
    });
    return { cs: cs, desde: desde };
  }

  // renglones de pedazos: [{ texto, st }] por renglón (un renglón vacío no tiene pedazos)
  function renglones(cs) {
    var rs = [[]];
    cs.forEach(function (x) {
      if (x.c === "\n") { rs.push([]); return; }
      var r = rs[rs.length - 1], u = r[r.length - 1];
      if (u && mismoEstilo(u.st, x.st)) u.texto += x.c;
      else r.push({ texto: x.c, st: x.st });
    });
    // estilo de los renglones vacíos (para su alto): el del salto anterior
    var i = 0, ultimo = cs.length ? cs[0].st : null;
    rs.forEach(function (r, k) {
      if (r.length) ultimo = r[r.length - 1].st;
      r.vacio = ultimo;
      if (k < rs.length - 1) {
        while (i < cs.length && cs[i].c !== "\n") i++;
        if (i < cs.length) ultimo = cs[i].st;
        i++;
      }
    });
    return rs;
  }

  // ------------------------------------------------------------- acomodar
  // posición de cada pedazo: piezas = [[{ texto, st, ... }]] por renglón
  // ref: { x, y, a } (x es el borde izquierdo, el centro o el borde derecho)
  function acomodar(filas, ref) {
    var y = ref.y, out = [];
    filas.forEach(function (fila) {
      var arriba = 0, abajo = 0, w = 0;
      var ps = fila.map(function (p) {
        var lh = interlineado(p.st.f), b = baseDe(p.st.s, p.st.f);
        var n = String(p.texto).split("\n").length;
        var alto = p.st.s * lh * n, an = ancho(p.texto, p.st.s, p.st.f);
        arriba = Math.max(arriba, b); abajo = Math.max(abajo, alto - b);
        w += an;
        return { p: p, b: b, alto: alto, w: an };
      });
      if (!fila.length && fila.vacio) {
        arriba = baseDe(fila.vacio.s, fila.vacio.f);
        abajo = fila.vacio.s * interlineado(fila.vacio.f) - arriba;
      }
      var x = ref.a === "center" ? ref.x - w / 2 : ref.a === "right" ? ref.x - w : ref.x;
      ps.forEach(function (q) {
        out.push({ p: q.p, x: x, y: y + arriba - q.b, w: q.w, h: q.alto });
        x += q.w;
      });
      y += arriba + abajo;
    });
    return out;
  }

  // punto de referencia de un grupo ya partido
  function refDe(ms) {
    var a = datos(ms[0]).a || "left";
    for (var i = 0; i < ms.length; i++) {
      var d = datos(ms[i]);
      if (typeof d.rx === "number" && ms[i].fontSize === d.pf) {
        return { x: d.rx + (ms[i].x - d.px), y: d.ry + (ms[i].y - d.py), a: a };
      }
    }
    // se cambió el tamaño de todo (con las manijas): se usa la caja
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity;
    ms.forEach(function (e) { x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x + e.width); y0 = Math.min(y0, e.y); });
    return { x: a === "center" ? (x0 + x1) / 2 : a === "right" ? x1 : x0, y: y0, a: a };
  }

  function datosPedazo(g, l, o, ref, x, y, tam) {
    return { g: g, l: l, o: o, a: ref.a, rx: ref.x, ry: ref.y, px: x, py: y, pf: tam };
  }

  // --------------------------------------------------------------- partir
  // reemplaza los pedazos viejos (ms) por los del modelo cs
  function materializar(cs, ms, ref, g, molde, todos) {
    var filas = renglones(cs), lista = [];
    filas.forEach(function (f, l) { f.forEach(function (p, o) { p.l = l; p.o = o; lista.push(p); }); });
    var pos = acomodar(filas, ref), ahora = Date.now();
    var grupos = [g].concat((molde.groupIds || []).filter(function (x) { return x !== g; }));
    var viejos = ms.slice(), nuevos = [], cambiados = {};
    pos.forEach(function (q) {
      var p = q.p, previo = viejos.shift(), e = {};
      var fuente = previo || molde;
      for (var k in fuente) e[k] = fuente[k];
      if (!previo) {
        e.id = nuevoId(); e.seed = rnd(); e.version = 1; e.index = null;
        e.boundElements = null; e.created = ahora;
      } else e.version = previo.version + 1;
      e.versionNonce = rnd(); e.updated = ahora; e.isDeleted = false;
      e.x = q.x; e.y = q.y; e.width = q.w; e.height = q.h;
      e.text = p.texto; e.originalText = p.texto;
      e.strokeColor = p.st.c; e.fontFamily = p.st.f; e.fontSize = p.st.s;
      e.lineHeight = interlineado(p.st.f);
      e.textAlign = "left"; e.verticalAlign = "top"; e.autoResize = true; e.containerId = null;
      e.angle = 0; e.groupIds = grupos.slice(); e.frameId = molde.frameId || null;
      var cd = {};
      for (var c in (fuente.customData || {})) cd[c] = fuente.customData[c];
      cd[CLAVE] = datosPedazo(g, p.l, p.o, ref, q.x, q.y, p.st.s);
      e.customData = cd;
      if (previo) cambiados[e.id] = e; else nuevos.push(e);
    });
    viejos.forEach(function (v) {
      var d = {};
      for (var k in v) d[k] = v[k];
      d.isDeleted = true; d.version = v.version + 1; d.versionNonce = rnd(); d.updated = ahora;
      cambiados[d.id] = d;
    });
    // los nuevos van justo después del último pedazo (mismo orden de capas)
    var idx = {}, ultimo = -1;
    ms.forEach(function (m) { idx[m.id] = true; });
    var res = todos.map(function (e, i) { if (idx[e.id]) ultimo = i; return cambiados[e.id] || e; });
    res.splice(ultimo + 1, 0, ...nuevos);
    var sel = {};
    pos.forEach(function (q, i) { sel[(i < ms.length ? ms[i].id : nuevos[i - ms.length].id)] = true; });
    return { elementos: res, sel: sel };
  }

  // en un texto con renglones cortados por el ancho (autoResize falso), dónde
  // cae cada carácter del texto escrito (originalText) en el texto mostrado
  function mapear(orig, vis) {
    var m = [], i = 0, j = 0;
    while (i < orig.length) {
      if (j >= vis.length) { m.push(-1); i++; continue; }
      if (orig[i] === vis[j]) { m.push(j); i++; j++; }
      else if (vis[j] === "\n" && /\s/.test(orig[i])) { m.push(j); i++; j++; }
      else if (vis[j] === "\n") j++;
      else if (/\s/.test(orig[i])) { m.push(-1); i++; }
      else { m.push(j); i++; j++; }
    }
    return m;
  }

  // aplica el estilo nuevo solo a [ini, fin) del texto del elemento id (en su
  // originalText); el resto queda con el estilo viejo
  function formatear(id, ini, fin, viejo, nuevo) {
    var A = api(); if (!A) return;
    var todos = A.getSceneElementsIncludingDeleted();
    var el = todos.filter(function (e) { return e.id === id; })[0];
    if (!partible(el)) return;
    var d = datos(el), ms, cs, off, ref, g, texto = el.text;
    if (el.originalText !== el.text) {
      // renglones cortados por el ancho: pasan a ser saltos de verdad
      var m = mapear(el.originalText, el.text), a = -1, b = -1;
      for (var i = ini; i < fin; i++) if (m[i] >= 0) { if (a < 0) a = m[i]; b = m[i] + 1; }
      if (a < 0) return;
      ini = a; fin = b;
    }
    if (grupoDe(el)) {
      g = grupoDe(el); ms = miembros(g, todos);
      var mod = modeloDeGrupo(ms);
      cs = mod.cs; off = mod.desde[el.id]; ref = refDe(ms);
      // la parte del pedazo que no estaba seleccionada vuelve al estilo viejo
      for (var k = 0; k < Array.from(el.text).length; k++) cs[off + k].st = viejo;
    } else {
      g = nuevoId(); ms = [el]; off = 0;
      cs = caracteres(texto, viejo);
      var al = el.textAlign || "left";
      ref = { x: al === "center" ? el.x + el.width / 2 : al === "right" ? el.x + el.width : el.x, y: el.y, a: al };
    }
    // posiciones en caracteres (Array.from) y no en unidades de UTF-16
    var antes = Array.from(texto.slice(0, ini)).length, dentro = Array.from(texto.slice(ini, fin)).length;
    for (var j = antes; j < antes + dentro; j++) if (cs[off + j].c !== "\n") cs[off + j].st = nuevo;
    var r = materializar(cs, ms, ref, g, el, todos);
    var grupos = {}; grupos[g] = true;
    A.updateScene({
      elements: r.elementos,
      appState: { selectedElementIds: r.sel, selectedGroupIds: grupos, editingGroupId: null },
      captureUpdate: "IMMEDIATELY",
    });
  }

  // un pedazo con Enter adentro: el grupo se arma de nuevo (con renglones)
  function normalizar(g) {
    var A = api(); if (!A) return;
    var todos = A.getSceneElementsIncludingDeleted(), ms = miembros(g, todos);
    if (!ms.length || !ms.some(function (e) { return e.text.indexOf("\n") >= 0; })) return;
    if (ms.some(function (e) { return e.angle; })) return;
    var r = materializar(modeloDeGrupo(ms).cs, ms, refDe(ms), g, ms[0], todos);
    A.updateScene({ elements: r.elementos, captureUpdate: "IMMEDIATELY" });
  }

  // onChange avisa también al desplazar, hacer zoom, dibujar o mover el puntero:
  // se recuerdan los pedazos que ya estaban en su lugar, para no volver a medirlos
  // si ninguno cambió. Se miran las versiones y no solo los objetos, porque
  // Excalidraw a veces modifica un elemento sin reemplazarlo.
  var revisado = null; // { editando, pedazos, marcas: [version, versionNonce, ...] }
  function yaRevisado(pedazos, editando) {
    var r = revisado;
    if (!r || r.editando !== editando || r.pedazos.length !== pedazos.length) return false;
    for (var i = 0; i < pedazos.length; i++) {
      var e = pedazos[i];
      if (e !== r.pedazos[i] || e.version !== r.marcas[2 * i] || e.versionNonce !== r.marcas[2 * i + 1]) return false;
    }
    return true;
  }
  function recordar(pedazos, editando) {
    var marcas = [];
    pedazos.forEach(function (e) { marcas.push(e.version, e.versionNonce); });
    revisado = { editando: editando, pedazos: pedazos, marcas: marcas };
  }
  // al cargar una fuente cambian las medidas: se revisa de nuevo
  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener("loadingdone", function () { revisado = null; });
  }

  // corre los pedazos de cada grupo a su lugar (sin entrar en el historial)
  var reacomodando = false;
  function reacomodar(elementos, st) {
    if (reacomodando) return;
    if (st.isResizing || st.isRotating || st.selectedElementsAreBeingDragged) return;
    var editando = st.editingTextElement && st.editingTextElement.id;
    var pedazos = elementos.filter(esPedazo);
    if (yaRevisado(pedazos, editando)) return;
    var grupos = {};
    pedazos.forEach(function (e) { var g = grupoDe(e); (grupos[g] || (grupos[g] = [])).push(e); });
    var cambios = {}, hay = false;
    Object.keys(grupos).forEach(function (g) {
      var ms = grupos[g].sort(porRenglon);
      if (ms.some(function (e) { return e.angle || e.containerId; })) return;
      var ref = refDe(ms), filas = [];
      ms.forEach(function (e) {
        var d = datos(e), f = filas[d.l] || (filas[d.l] = []);
        f.push({ texto: e.text, st: estiloDe(e), e: e });
      });
      for (var i = 0; i < filas.length; i++) if (!filas[i]) { filas[i] = []; filas[i].vacio = estiloDe(ms[0]); }
      acomodar(filas, ref).forEach(function (q) {
        var e = q.p.e, d = datos(e);
        if (e.id === editando) return;
        if (Math.abs(e.x - q.x) < 0.5 && Math.abs(e.y - q.y) < 0.5 &&
            Math.abs(e.width - q.w) < 0.5 && d.rx !== undefined &&
            Math.abs(d.rx - ref.x) < 0.5 && Math.abs(d.ry - ref.y) < 0.5) return;
        var n = {};
        for (var k in e) n[k] = e[k];
        n.x = q.x; n.y = q.y; n.width = q.w; n.height = q.h;
        n.version = e.version + 1; n.versionNonce = rnd(); n.updated = Date.now();
        var cd = {};
        for (var c in e.customData) cd[c] = e.customData[c];
        cd[CLAVE] = datosPedazo(g, d.l, d.o, ref, q.x, q.y, e.fontSize);
        n.customData = cd;
        cambios[e.id] = n; hay = true;
      });
    });
    if (!hay) { recordar(pedazos, editando); return; }
    var A = api();
    reacomodando = true;
    try {
      A.updateScene({
        elements: A.getSceneElementsIncludingDeleted().map(function (e) { return cambios[e.id] || e; }),
        captureUpdate: "NEVER",
      });
    } finally { reacomodando = false; }
  }

  // ------------------------------------------------- escuchar la edición
  var editado = null;     // { id, st } del texto que se está editando
  var pendiente = false;  // ya se está partiendo
  function cuadro() { return document.querySelector(".excalidraw-wysiwyg"); }

  function alCambiar(elementos, st) {
    var ed = st.editingTextElement;
    if (!ed) {
      if (editado && !pendiente) {
        // se terminó de editar un pedazo: si tiene un Enter, se arma de nuevo
        var fin = elementos.filter(function (e) { return e.id === editado.id; })[0], gf = fin && grupoDe(fin);
        editado = null;
        if (gf && fin.text.indexOf("\n") >= 0) { setTimeout(function () { normalizar(gf); }, 0); return; }
      }
      if (!pendiente) reacomodar(elementos, st);
      return;
    }
    var el = elementos.filter(function (e) { return e.id === ed.id; })[0];
    if (!el) return;
    if (!editado || editado.id !== el.id) { editado = { id: el.id, st: estiloDe(el) }; }
    var ahora = estiloDe(el);
    if (!pendiente && !mismoEstilo(ahora, editado.st)) {
      var ta = cuadro(), ini = ta ? ta.selectionStart : 0, fin2 = ta ? ta.selectionEnd : 0;
      var largo = ta ? ta.value.length : 0, viejo = editado.st;
      editado.st = ahora;
      if (partible(el) && ta && fin2 > ini && !(ini === 0 && fin2 === largo)) {
        pendiente = true;
        // se deja que el panel termine (devuelve el foco al cuadro) y se cierra la edición
        setTimeout(function () {
          var t = cuadro();
          if (t) t.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
          esperarFin(function () {
            pendiente = false; editado = null;
            formatear(el.id, ini, fin2, viejo, ahora);
          });
        }, 30);
        return;
      }
    }
    if (!pendiente) reacomodar(elementos, st);
  }

  function esperarFin(listo) {
    var vueltas = 0;
    (function mirar() {
      var A = api();
      if (A && !A.getAppState().editingTextElement && !cuadro()) return setTimeout(listo, 0);
      if (++vueltas > 120) { pendiente = false; return; }
      requestAnimationFrame(mirar);
    })();
  }

  // engancharse a la API (y volver a engancharse si se monta de nuevo)
  var enganchada = null, soltar = null;
  setInterval(function () {
    var A = api();
    if (!A || A === enganchada || A.isDestroyed) return;
    if (soltar) try { soltar(); } catch (e) {}
    enganchada = A;
    soltar = A.onChange(function (els, st) { try { alCambiar(els, st); } catch (e) { console.error("formato:", e); } });
  }, 500);

  window.__pizarraFormato = { formatear: formatear, reacomodar: function () {
    revisado = null;
    var A = api(); if (A) reacomodar(A.getSceneElements(), A.getAppState());
  } };
})();
