# unzip.mat: documentación técnica

Cómo está hecha la pizarra, qué cambia respecto de Excalidraw y cómo correrla, compilarla y
publicarla. Para saber qué hace y empezar a usarla, ver el [README](README.md).

## Cambios respecto del original

- La colaboración usa un servidor local (`servidor.js`, Socket.IO) en vez del servidor de Excalidraw.
- No se guarda la escena en Firebase; las imágenes pegadas se guardan (cifradas) en memoria del servidor local.
- El service worker se autodestruye para no cachear versiones viejas.
- Rutas relativas para poder publicarlo en una subcarpeta (GitHub Pages). Además del
  parche, se editó el build: `index.html` (rutas y `EXCALIDRAW_ASSET_PATH` calculado
  desde la URL), el registro de `sw.js` en `assets/index-*.js`, el `url()` de la
  fuente Assistant en `assets/index-*.css` y el helper de precarga en
  `assets/mermaid-to-excalidraw-*.js`. Si se recompila, hay que compilar con
  `base: "./"` y conservar estos cambios.
- Español por defecto: Excalidraw solo tiene `es-ES`, así que con el navegador en `es-AR`,
  `es-MX`, etc. abría en inglés. Un script de `index.html` fija `i18nextLng` en `es-ES` si no
  hay un idioma guardado y, una sola vez (`pizarra-idioma`), si quedó guardado inglés con el
  navegador en español. El idioma se sigue pudiendo cambiar desde el menú.
- Paleta de colores ampliada: además de las 15 de Excalidraw, el selector de color
  tiene una cuarta fila con índigo y lima (de Open Color, tonos 0, 2, 4, 6 y 8 como las
  demás), azul marino, marrón y bordó, cada una con sus 5 tonos. Cambios en el build
  (`assets/index-*.js`): las familias nuevas al final de `COLOR_PALETTE` (`Xe`) y en la
  lista que se agrega a las paletas de trazo y fondo (`IF`); sus nombres en inglés en el
  bundle y en español en `locales/es-ES.json-*.js`; y como solo hay 15 atajos
  (`qwert asdfg zxcvb`), el botón usa `ew[p]||""` y el título omite « — atajo» si no
  tiene. El selector de los generadores (`PALETA_EXC` en `app/generadores.js`) tiene
  las mismas familias.
- Símbolos matemáticos con la fuente «Código» (Cascadia): Cascadia Code no tiene ⇒, ⇔,
  ∧, ∨, ∼, ∀, ∃, ∈, ℝ, ∪ ni ⊆, y cada navegador los completaba con la fuente que tuviera
  (en algunas PC, flechas chiquitas). La familia Cascadia tiene una segunda cara,
  `app/fonts/DejaVuSans/DejaVuSans-simbolos.woff2` (DejaVu Sans 2.37 recortada a los
  símbolos de letras, las flechas y los operadores matemáticos, 27 KB), con un
  `unicode-range` que cubre los caracteres que Cascadia no tiene, todas las flechas (la →
  de Cascadia es muy chica) y ∩ (para que haga juego con ∪). Lo demás (−, ≤, ≥, ≠, √, ≡,
  letras y números) sigue en Cascadia. Como es una cara de la misma familia, también se
  usa en la exportación a SVG y en «Imprimir / PDF». Cambio en el build
  (`assets/index-*.js`): `K6e=[{uri:j6e}]` (las caras de Cascadia) pasa a tener también
  `{uri:"/fonts/DejaVuSans/DejaVuSans-simbolos.woff2",descriptors:{unicodeRange:"…"}}`.
- Menú principal → Preferencias → «Ocultar cursores de colaboradores» (activada por
  defecto) oculta el puntero de los demás (útil para grabar con OBS).
- Compresión de PNG (`app/compresion.js`): al exportar como PNG o copiar como PNG, la
  imagen se guarda con paleta de colores (PNG indexado). Como pngquant / iLoveIMG, se usa
  la paleta más chica (desde 4 colores) cuyo error medio no pase `RMSE_OBJETIVO`, sin
  que ningún color visible cambie más de `ERROR_COLOR_MAX`. Si ni con 256 colores
  alcanza (por ejemplo, con fotos pegadas), se usa el PNG original. Se activa o
  desactiva en menú principal → Preferencias → «Comprimir imágenes PNG» (activada por
  defecto). Requiere dos cambios en el build (`assets/index-*.js`): en la exportación
  a PNG y a portapapeles, `u5(d)` pasa a ser
  `window.__pizarraPng?window.__pizarraPng(d,u5):u5(d)`, y el interruptor se agrega
  como otro `OPS` en el submenú Preferencias.
  Como el navegador vuelve a codificar lo que copia al portapapeles (y se pierde la
  compresión), con el servidor local en Windows «Copiar como PNG» manda el PNG comprimido
  a `servidor.js` (`POST /portapapeles`), que lo guarda en `%TEMP%\unzip.mat` (se borra a
  las 24 h) y con PowerShell lo pone en el portapapeles a la vez como archivo, como
  formato `PNG` (los bytes comprimidos) y como imagen común (sobre fondo blanco). Para eso
  la rama de portapapeles del build empieza con
  `if(window.__pizarraCopiarPng&&await window.__pizarraCopiarPng(d,u5))return;`. Si el
  servidor no responde, o en la versión online, se copia como siempre.
- Comprimir las imágenes del archivo (menú principal → «Comprimir imágenes», también en
  `app/compresion.js`): comprime las imágenes pegadas en la pizarra (las seleccionadas,
  o todas si no hay ninguna seleccionada). Si una imagen se muestra a menos de la mitad
  de su tamaño real (y no está recortada), se achica al doble de lo que se ve; después
  se prueba el PNG con paleta y, si no alcanza (fotos), JPEG (o WebP si tiene
  transparencia) con calidad 0,85. Solo se reemplaza si queda al menos un 10 % más
  chica. La imagen nueva entra como archivo nuevo y se sincroniza con la sala; Ctrl+Z
  la deshace. Requiere un ítem en el menú principal del build (`assets/index-*.js`),
  después de `Bt.DefaultItems.SaveAsImage`, que llama a
  `window.__pizarraComprimirImagenes()`.
- Al pegar, arrastrar o insertar una imagen (PNG, JPEG, WebP o BMP), se achica a 1440 px
  de lado como máximo (lo mismo que ya hacía Excalidraw) y se comprime igual que arriba,
  antes de calcular su id; si no queda al menos un 10 % más chica, se usa la original.
  Se activa o desactiva en Preferencias → «Comprimir imágenes al pegar» (activada por
  defecto). Cambios en el build (`assets/index-*.js`): al empezar `initializeImage`, antes
  de `const s=i.type`, se agrega
  `window.__pizarraComprimirAlPegar&&(i=await window.__pizarraComprimirAlPegar(i));`, y
  el interruptor es otro `OPS` en el submenú Preferencias.
- Opciones de la imagen seleccionada (`app/imagenes.js`): al seleccionar una imagen (o
  varias copias de la misma) aparece una barra debajo de la selección con «Ver copias»
  (une con líneas punteadas todas las copias, es decir los elementos que usan el mismo
  archivo; las líneas se dibujan en una capa encima del lienzo y no se guardan ni se
  sincronizan), «Información» (peso del archivo, cuánto ocupa en el archivo guardado,
  tamaño original, copias) y «Comprimir» (comprime el archivo y pasa todas sus copias
  al comprimido, con `window.__pizarraComprimirArchivo(fileId)` de `compresion.js`;
  Ctrl+Z lo deshace). La barra se esconde mientras se arrastra, se recorta o se cambia
  el tamaño. No requiere cambios en el bundle, solo el `<script>` en `index.html`.
- Calcar una imagen (`app/calcado.js`, botón «Calcar» en la barra de la imagen
  seleccionada): convierte la imagen en trazos de la pizarra, sin internet. Toma como
  fondo el color más frecuente de la imagen (no el del borde: puede tener un marco) y como
  tinta lo que se aleja de él (sirve para tinta sobre hoja blanca, tiza sobre pizarrón o
  tinta de color), la afina hasta su línea central (Zhang-Suen) y cada trazo pasa a ser una
  línea con el grosor y el color medidos (los puntos sueltos, un círculo relleno). Muestra
  una vista previa con «Sensibilidad», «Detalle» y «Suavizado», «Mantener los colores» y
  «Reemplazar la imagen». El calco va agrupado al lado de la imagen (o en su lugar), con
  `customData.pizarra.tipo = "calcado"`; Ctrl+Z lo deshace. Pensado para dibujos, esquemas
  y textos; con fotos el resultado es pobre. Solo requiere los `<script>` en `index.html`
  (antes de `imagenes.js`).
- Pasar a texto al calcar (`app/glifos.js`, opción «Pasar a texto lo que reconozca» del
  panel de Calcar, activada por defecto): reconocimiento liviano por plantillas, sin
  modelos entrenados ni descargas. Conoce letras de imprenta (con tildes, ñ y ü), dígitos,
  `+ = ( ) [ ] < > / ∪ ∩ ¿ ? ¡ ! ; :`, y por su forma y su lugar en el renglón el punto, la
  coma, el apóstrofo y el signo menos. Las plantillas se dibujan al usarlo por primera vez
  en unas 20 fuentes (las de la pizarra, Liberation Sans y las comunes de Windows; las que
  no están instaladas se saltean). El texto se lee sin desenfocar y a más resolución que
  el calco (`LADO_TEXTO`). Pasos: las piezas chicas se pegan a la letra que tienen justo
  arriba o abajo (punto de la i, tildes, ¿?¡!, dos puntos); cada renglón mide su línea de
  base y la altura de mayúsculas (separando las alturas en minúsculas y altas); cada letra
  se compara con las plantillas penalizando la diferencia de proporción, de lugar en el
  renglón (o/O, p/P) y de cantidad de piezas (i/l); las manchas que no se parecen a nada se
  prueban cortar en dos o tres letras pegadas (rt, ti); en una segunda pasada tienen una
  pequeña ventaja las fuentes que más ganaron. Después, por el contexto de la palabra, se
  corrigen l/I/1, o/O/0, S/5, U/∪, n/∩ e i/¡. Las letras chicas y altas pasan a
  superíndice (x², n³), una raya con algo arriba y abajo es raya de fracción y se calca, y
  una letra suelta tiene que tener el grosor de una letra (así una circunferencia no pasa
  por «O»). Lo reconocido sale como texto (letra Normal o A mano) y lo demás se calca.
  Anda bien con texto impreso o de captura de 18 px o más; con letra manuscrita casi no
  reconoce nada, y la raíz cuadrada siempre queda dibujada.
- Cámara remota (`app/camara.js`): la ventana marcada como proyección (botón agregado al
  final de la barra de herramientas, o `?proyeccion`) informa su vista por el servidor
  local, y las demás ventanas de la sala muestran un marco que la representa y permite
  moverla, hacer zoom y volver al 100%. Un candado junto al zoom fija la cámara: la
  proyección ignora los movimientos y vuelve sola a su vista si se la toca (el pedido
  viaja como `camara-mover` con `fijar`). Solo una proyección por sala. `?sincamara`
  desactiva todo.
  Requiere que el bundle exponga la API como `window.__pizarraAPI` (una línea agregada
  antes de `editorLifecycleEvents.emit("editor:mount", …)` en `App.tsx`).
- Formato de una parte del texto (`app/formato.js`): mientras se edita un texto, si se
  selecciona una parte y se cambia el color, la fuente o el tamaño con el panel de
  siempre, el cambio queda solo en lo seleccionado. Como en Excalidraw cada texto tiene
  un solo formato, el texto se parte en varios textos agrupados (cada renglón en pedazos
  del mismo formato, uno a continuación del otro y alineados por la línea de base,
  respetando la alineación izquierda, centrada o derecha del original). Cada pedazo
  guarda en `customData.pizarraFormato` su grupo, renglón y orden. Después, al editar un
  pedazo (escribir más, cambiarle el tamaño o la fuente) los demás se corren solos, y un
  Enter dentro de un pedazo parte el renglón al terminar de editar. Ctrl+Z deshace la
  partición (y otro Ctrl+Z, el cambio de estilo). Un texto con renglones cortados por el
  ancho pasa a tener esos saltos fijos. No se aplica a textos dentro de una figura ni a
  textos girados (ahí el cambio va a todo el texto, como siempre). No toca el bundle:
  usa `api.onChange` y la selección del cuadro de edición, que el bundle conserva al
  cambiar un estilo.
- Generadores (`app/generadores.js`, prototipo): botón al final de la barra de
  herramientas que abre un menú desplegable (con las clases del menú «Más
  herramientas», así hereda el estilo y el tema) con un ítem por generador,
  ordenados en secciones con la unidad del programa de la materia
  (`MENU_ORDEN`): Plantillas suelta; «Lógica proposicional (Unidad 1)»
  (Tablas de verdad, Simplificación paso a paso, Razonamiento deductivo, Cuantificadores, Demostraciones con ∀ y ∃); «Teoría de conjuntos (Unidad 2)» (Conjuntos, Diagramas de Venn, Relaciones
  binarias, Estructuras algebraicas, Simplificación paso a paso); «Álgebra de
  Boole (Unidad 3)» (Funciones booleanas, Simplificación paso a paso); «Sistemas numéricos (Unidad 5)» (Recta real, Combinatoria, Expresiones combinatorias, MCM y
  MCD, Identidad de Bézout, Factorización de polinomios, División de polinomios, Explorar paso a paso, la sección «Inecuaciones», que se despliega ahí mismo (un objeto `{ grupo, icono, items }` entre los `items`; la arma `seccionSub`), con Inecuaciones generales, Inecuaciones de segundo grado, Inecuaciones racionales, Inecuaciones exponenciales y Expresiones con valor absoluto, y después Sucesiones aritméticas y geométricas e Inducción matemática); «Funciones (Unidad 6)» (Gráfico de funciones, Análisis de funciones, Recta horizontal (inyectividad) y Operaciones con funciones); «Números complejos
  (Unidad 7)» (Formas y operaciones, Raíces n-ésimas) y «Geometría analítica (Unidad 8)» (Espacio euclidiano y normado, la sección «Vectores», Ecuaciones de una recta, Posición relativa de dos rectas, Ecuación del plano, Cónicas y Cuádricas; los vectores, las rectas y el plano son los mismos generadores de Matemática 2). Al elegir uno se abre el panel
  con ese generador. Arriba del menú, un botón muestra la materia («Matemática 1», con una leyenda de sus temas: `temas` en `MATERIAS`) y
  pasa a la siguiente («Matemática 2», «Matemática 3», «Matemática 4», «Matemática 5» y vuelta a empezar); cada materia tiene sus secciones (en
  Matemática 2, cada una con su unidad del programa (`unidad`, un número o un texto como "2 y 3"; ver `textoUnidad`), «Matrices» → Operaciones con matrices, Matrices especiales, Menor complementario y cofactor, Determinantes, Propiedades de los determinantes, Rango de una matriz, Operar filas paso a paso, Matrices invertibles con parámetro, Igualdad con incógnitas y Ecuaciones matriciales; «Sistemas de ecuaciones» → Gauss y Gauss-Jordan, Resolver un sistema paso a paso, Teorema de Rouché-Frobenius y Regla de Cramer; «Vectores» → Operaciones con vectores, Módulo, versor y ángulos, Hallar un vector o una componente, y Puntos y vectores (gráfico); «Rectas y planos» → Ecuaciones de una recta, Posición relativa de dos rectas y Ecuación del plano; «Espacios vectoriales» → ¿Es un espacio vectorial?, Propiedades, Subespacios vectoriales, Combinación lineal, Dependencia lineal, Subespacio generado, Base y dimensión y Coordenadas y cambio de base; «Aplicaciones lineales» → ¿Es una aplicación lineal?, Núcleo, imagen y clasificación, Operaciones y composición, El espacio L(E; F), Hallar f a partir de imágenes, Matriz asociada, Transformaciones (gráfico) y Dibujar y transformar; «Diagonalización y formas» → Autovalores y autovectores, Diagonalización, Teorema de Cayley-Hamilton y Formas cuadráticas; «Teoría de grafos» → Representación y grados, Matrices de adyacencia e incidencia, Grafo completo y complemento, Caminos, ciclos y circuitos, Grafo conexo y camino euleriano y Cantidad de caminos de una longitud; en Matemática 3 (`MENU_CALCULO`), las siete unidades del programa: «Límite y continuidad», «Derivada y aplicaciones», «Integrales y aplicaciones», «Sucesiones y series», «Ecuaciones diferenciales», «Funciones vectoriales» (con Funciones de varias variables y Multiplicadores de Lagrange, que son los mismos generadores de Matemática 5) e «Integrales múltiples»; en Matemática 5, en el orden del programa, «Introducción a la optimización» → Funciones de una variable, Funciones de varias variables y Multiplicadores de Lagrange, «Programación no lineal» → Métodos numéricos (una y varias variables), Condiciones de KKT y Métodos con restricciones, «Programación lineal» → Conjuntos convexos, Método gráfico, Soluciones básicas, Método simplex, Simplex dual y revisado, Problema dual, Problema de transporte, Problema de asignación, Análisis de sensibilidad, Método de Karmarkar y Programación cuadrática, «Geométrica, dinámica, entera» → Programación geométrica, Programación dinámica, Programación dinámica continua, Programación lineal entera y Heurísticas (problema del viajero), «Análisis de redes» → Modelos de redes y Ruta crítica (CPM y PERT), y «Teoría de inventarios» → Modelos de inventario) y «Otros» está en
  todas. La materia elegida se recuerda (`localStorage`, `pizarra-materia`).
  **Raíces en los datos** (todos los de álgebra lineal con números: matrices, sistemas, espacios vectoriales,
  aplicaciones lineales, autovalores y formas cuadráticas): √2, 2√3/3, (1 + √2)/2, √(3/2), ∛2, ∜2. No hay opción: si los datos no tienen raíces, todo
  sigue igual. Los números son los `fr` de siempre; uno irracional es `{ n: decimal, d: 1, x: SumaC }`, y `frSuma`,
  `frMul`, `frDiv`, `frNeg` y `frIgual` operan con `x`. **Nunca hacer cuentas a mano con `n` y `d`**: se perdería la raíz
  (mirar el signo o el 0 en `n` sí vale). Se dibujan con `itsRac` (solo) o `itemRac` (como factor: 1 + √2 va entre
  paréntesis); `P.num(v, color, par)` pone los paréntesis de una suma si se le pasa `par`, aunque sea `false`. Una raíz
  adentro de otra (√(1 + √2)) da un aviso. Con parámetro, si el determinante tiene coeficientes irracionales las raíces
  se dan exactas cuando se reconocen y se comprueban (`raizExacta`), y si no, con ≈.
  También en valor absoluto, inecuaciones (2.º grado y racionales), factorización, división de polinomios, sucesiones e
  inducción. En los de polinomios la lee `leerLineal` (√2x es (√2)x; una raíz con la variable da error) y `raizDeF` busca
  √Δ: si queda anidada prueba con `raizSumaF` (otra suma de raíces, comprobada al cuadrado); si no se puede,
  factorización muestra las raíces con ≈ y las inecuaciones avisan. Sucesiones usa su propia forma, `{ n: ±1n, d: 1n, x }`
  (`rEx`), y si la razón entre dos términos es una raíz sigue con ella; con una razón como 1 + √2 el exponente llega hasta
  `MAX_POT_SUMA_SUC`. En inducción sirven sumas y productorias; la divisibilidad y las desigualdades avisan que no llevan
  raíces. Los errores de raíz salen de `fallaRaiz`, que lleva la marca de todos (`errorM`, `msjAbs`, `msjInd`, `msjSuc`).
  **Operaciones con matrices**: cada fila es una matriz con su nombre (`1 0; 2 −1`: filas
  con «;», elementos con espacios; enteros, fracciones o decimales) o una operación con
  las de arriba (`A − 2C`, `C · (A + B)`, `C.(A+B)`, `Aᵗ`, `A²`, `−A`, `A⁻¹`). La inversa
  se calcula aparte por Gauss-Jordan: (A | I) ~ … ~ (I | A⁻¹), con la operación de filas
  de cada paso como nota (F₂ → F₂ − 2F₁, en un color por paso, y en ese color las filas
  que cambian); si no es invertible, se muestra hasta la columna sin pivote. El método se
  elige en el panel («Inversa»): Gauss-Jordan o «Determinante y adjunta» (hasta 3×3:
  A⁻¹ = (1/|A|) · Adj(A), con el determinante desarrollado por la primera fila, los
  cofactores Aᵢⱼ = (−1)ⁱ⁺ʲ · |Mᵢⱼ| con los menores dibujados, la traspuesta y el producto
  por 1/|A|; si |A| = 0, no es invertible). El método para hallar la adjunta
  se elige en «Adj(A) =»: Cof(A)ᵗ (los cofactores y después trasponer), Cof(Aᵗ) (trasponer y después los
  cofactores; da la misma matriz) o Cof(A), para quien llama adjunta a la matriz de cofactores: la
  fórmula lleva Adj(A)ᵗ. Si solo se piden inversas,
  el enunciado nombra el método («Encontrar la inversa por la adjunta: a) A⁻¹ …»). La adjunta
  va también como operación, `Adj(A)` (2×2 y 3×3), y la identidad es `I` (del orden de las matrices de
  la fila) o `I2`, `I3`… Con «=» se verifica una igualdad de dos o más miembros
  (`Adj(A) · A = A · Adj(A) = |A| · I`): se desarrolla cada uno y se concluye si se cumple; una
  adjunta ya calculada arriba no se repite. El determinante (`|A|`, `det(A)` o
  `d(A)`) va solo o en una operación (`|A · B|`, `2 · |A|`, `|A| · A⁻¹`), con el método que se
  elija: cofactores por la primera fila (hasta 4×4), Sarrus (3×3, con las diagonales dibujadas) o
  triangulación; donde el método no llega, se triangula. Vale también para la inversa por
  adjunta. Se resuelve una operación por vez (paréntesis, productos, sumas y restas), con la cuenta de cada
  elemento antes del resultado (elemento a elemento, por el escalar o fila por columna) y
  la nota de cada paso en el color de lo aplicado; si los órdenes no lo permiten, la fila
  lo avisa y en el dibujo se escribe por qué no se puede. Tiene ejemplos (operaciones
  combinadas, órdenes distintos, traspuesta y potencia, fracciones, la inversa por cada método, la propiedad de la adjunta, una operación
  imposible) y «Practicar»: fácil (sumas, restas y escalar con dos matrices de 2×2),
  media (tres de 2×2, producto y paréntesis) y difícil (2×3 y 3×2, producto en los dos
  sentidos, traspuesta y potencia); los tres terminan con un determinante (2×2, 2×2 combinado
  y 3×3). El enunciado de la práctica lo dibuja el generador,
  con las matrices escritas («Dadas las matrices: … Calcular: a) … b) …»). Las matrices se dibujan con el item `matriz` de los renglones (paréntesis
  trazados del alto de la matriz, columnas centradas).
  **Menor complementario y cofactor**: cada fila es una matriz cuadrada o un pedido: `M31` (la
  matriz menor complementaria de a₃₁) o `C13` (el cofactor de a₁₃); también `menor a31`,
  `cofactor b13` o `M31 de B` si hay varias matrices. Se tachan la fila y la columna del
  elemento, se escribe la matriz que queda y, para el cofactor, la fórmula
  Aᵢⱼ = (−1)ⁱ⁺ʲ · |Mᵢⱼ| con el determinante desarrollado (hasta 4×4; el de 3×3, por la primera
  fila). El cofactor se nombra con la letra de la matriz (A₁₃) o con C₁₃. Con «Redactar el
  enunciado» se escribe antes la consigna («Dada la matriz: … Determinar: a) …»). «Practicar»: fácil (un
  menor y un cofactor), media (dos y dos, de 3×3) y difícil (de 4×4).
  **Determinantes**: cada fila es una matriz cuadrada (de 2×2 a 4×4) o la línea por la que se
  desarrolla: `fila 2`, `columna 3` (también `F2`, `C3`, `tercera columna` o `fila 2 de B`). Se
  escribe la suma de cada elemento por su cofactor (|A| = a₂₁ · A₂₁ + a₂₂ · A₂₂ + …), se calculan
  los cofactores (con los elementos nulos no hace falta) y se reemplaza. Se puede desmarcar el tachado de la fila
  y la columna de cada cofactor. «Practicar»: fácil (2×2, o 3×3 con un 0), media (3×3, por una
  fila y por una columna) y difícil (4×4, con dos ceros en la línea).
  **Propiedades de los determinantes**: «sabiendo que |a b c; d e f; g h i| = 5, calcular…», sin
  conocer los elementos. Una fila lleva la matriz dada y el valor (`a b c; d e f; g h i = 5`) y
  las otras, las matrices a calcular (`a+d b+e c+f; d e f; g h i`). Se buscan las operaciones de
  filas o de columnas que llevan a la matriz dada (T = P · B, B · Q o P · B · Q, también con Bᵗ) y
  se usa una propiedad por vez: factor común, sumar un múltiplo de otra línea, intercambiar dos,
  trasponer, o líneas nulas, iguales, proporcionales o que dependen de otras. La matriz dada puede
  tener números. Si con el dato no alcanza lo avisa y, si se podría cambiando un solo elemento, dice
  cuál (suele ser un error al copiar). «Practicar»: fácil (una propiedad por inciso), media (dos) y
  difícil (también columnas, traspuesta y determinantes nulos).
  **Rango de una matriz**: cada fila es una matriz de cualquier orden (hasta 6×6) y se calcula su
  rango con el método elegido: Gauss (se escalona, con la operación de filas de cada paso, y se
  cuentan las filas no nulas), Gauss-Jordan (hasta la escalonada reducida) o menores (los
  determinantes de mayor a menor orden hasta encontrar uno distinto de 0). En los menores, una
  línea nula o dos proporcionales (F₂ = 2F₁) alcanzan para ver que el determinante es 0; se puede
  desmarcar para calcularlos todos. Si habría que mostrar más de 12 menores nulos, se escalona.
  Con un parámetro (`1 a 1; 2 2 2`, hasta 4×4; también `a−1`, `2a` o `a²`) se discute el rango según
  sus valores: se escalona sin dividir por nada que dependa de él (o se calcula el determinante), se
  buscan los valores que anulan los pivotes o el menor, se reemplaza cada uno y se concluye con una
  llave (rg(A) = 3 si a ≠ 1; 1 si a = 1).
  «Practicar»: fácil (una de 3×3), media (una de 3×3 y una de 3×4) y difícil (una de 4×4 y una de
  3×3 con un parámetro).
  **Matrices invertibles con parámetro**: «encontrar los valores de λ para los cuales la matriz
  es invertible». Cada fila es una matriz de 2×2 a 4×4 con un parámetro (`λ−1 −4; −2 λ+1`; sirve
  λ, `lambda` u otra minúscula, y elementos como `2λ`, `λ²`, `λ/2`). Se calcula el determinante
  como polinomio (producto de la diagonal si es triangular, por la línea con más ceros o, en 3×3,
  con Sarrus), se resuelve |A| = 0 (despeje, factor común, resolvente o Ruffini) y se concluye
  λ ∈ ℝ − {…}. Si queda un factor de grado 3 o más sin raíces racionales lo avisa y da los valores
  aproximados. «Practicar»: fácil (2×2 y triangular), media (resolvente y 3×3 con una fila casi
  nula) y difícil (3×3 con Ruffini).
  **Igualdad con incógnitas**: matrices con incógnitas en los elementos («calcular x, y, z en
  la siguiente suma»). Cada matriz va en su fila (`x−y −1 2; 1 y −x; 0 z 2`) y la ecuación en
  otra (`A + B = C`, `2A − B = C`, `A · B = C`, `A = Aᵗ`, `x · A + y · B = C`), o todo junto:
  `(x 1; 0 y) + (2 3; 1 1) = (4 4; 1 5)`. Las incógnitas van en minúscula y de primer grado.
  Se opera en cada miembro, se igualan los elementos que ocupan el mismo lugar y se despeja
  una incógnita por vez (primero las igualdades más simples), reemplazando lo que ya se sabe;
  las igualdades que no se usaron se comprueban. Avisa si no hay solución o si hay
  infinitas. Opcional: verificación en la ecuación. «Practicar»: fácil (2×2 con x, y), media
  (3×3 con x, y, z) y difícil (escalar, producto o combinación lineal); la solución es entera.
  **Ecuaciones matriciales**: cada matriz va en su fila (A, B) y la ecuación en otra,
  `A · X = B` o `X · A = B`; la incógnita es la letra sin matriz. Dos métodos: con la
  inversa (A⁻¹ multiplicando del mismo lado en ambos miembros, con A⁻¹ · A tachado; la
  inversa, por Gauss-Jordan o adjunta) o Gauss-Jordan sobre (A | B) (`X · A = B` se
  traspone antes). Si A no es cuadrada o no es invertible, se sigue con Gauss-Jordan: no
  hay solución (queda 0 = k) o hay infinitas (con parámetros t, s...). Opcional:
  verificación. «Practicar»: fácil (2×2 y B columna), media (2×2, X a un lado u otro) y
  difícil (3×3, o A no invertible); cuando hay solución única, es entera.
  **Operar filas paso a paso** (`filasPaso`, una matriz) y **Resolver un sistema paso a paso** (`filasSistema`); las funciones
  terminan en `EM` y los dos salen de `genFilasEM`: cambian el inicio, la ayuda y las opciones, y leen las mismas escrituras. Es la versión de «Explorar» para matrices,
  quien lo usa elige cada operación. La fila es una matriz (`1 2; 3 4`), una ampliada (`1 2 | 5; 3 4 | 6`; con una sola
  columna a la derecha es un sistema en x, y, z, y con la identidad, la búsqueda de A⁻¹) o un sistema (lo lee
  `leerSistema`). `op.acciones` es la lista `{ a, d }`: `filas` (la operación escrita, `F2 → F2 − 2F1`; varias con «;»),
  `rango` (la respuesta, que se comprueba; solo con una matriz sola), `sistema` (volver a las ecuaciones) y `solucion` (lo que escribió quien resuelve); `desarrollarEM` rehace todo desde la
  fila. Los formularios del panel (`zonaFilasEM`) arman esa misma escritura, así que `leerOpEM` es el único que valida:
  rechaza lo que no da una matriz equivalente (multiplicar por 0, que falte la propia fila, usar una fila que cambia en el
  mismo paso). `combinarEM` hace las cuentas con BigInt y corta si un número pasa de `MAX_NUM_EM`. `formaEM` dice si la
  parte A está escalonada (el pivote no tiene por qué ser 1) o reducida, o qué le falta. `comprobarSolEM` prueba la
  solución en el sistema original y mira que tenga tantos parámetros como n − rg(A). La «Pista» es el primer paso de
  `escalonarM` desde la matriz actual, y no se aplica sola.
  **Matrices especiales** (`tiposMatriz`): cada fila es una matriz (`1 2; 2 5`), y se dice de qué tipo es o, después de
  una flecha, si es lo que se pregunta (`→ simétrica, idempotente`). `TIPOS_MAT` tiene los tipos y cómo se leen,
  `tiposDeMat` dice cuáles cumple y `desarrolloTipos` lo justifica: la posición de los ceros, la traspuesta, las potencias
  o A · Aᵗ. Sin flecha, los grupos que se miran se marcan en el panel (`g_forma`, `g_escalon`, `g_tras`, `g_pot`).
  **Sistemas de ecuaciones (Gauss y Gauss-Jordan)**: cada fila es un sistema, con las ecuaciones
  separadas con «;» (`x + y − z = 7; 4x − y + 5z = 4`; las incógnitas, x, y, z, w... o x1, x2,
  x3; hasta 6 × 6). Si hay incógnitas de los dos lados o desordenadas, primero se ordena. Se
  escribe la matriz ampliada (A | B), se la reduce con la operación de filas de cada paso y se
  vuelve al sistema; con infinitas soluciones se despeja y las incógnitas sin pivote pasan a
  ser parámetros (t, s... o quedan como incógnitas libres), y si queda 0 = k no hay solución.
  Las incógnitas se ordenan alfabéticamente (w, x, y, z); si se desmarca esa opción, van
  primero x, y, z y después las demás como aparecen. Opcional: intercambiar filas para tener un 1 de pivote, clasificar con los rangos y verificar
  en cada ecuación. Con `metodoSis: "gauss"` la ampliada queda solo escalonada (`escalonadaSis`) y se despeja de la
  última ecuación a la primera (`sustitucionAtras`). Tiene ejemplos de cada caso. «Practicar»: fácil (2×2),
  media (3×3) y difícil (infinitas soluciones, sin solución o 4×3); los datos de la solución
  son enteros.
  **Teorema de Rouché-Frobenius** (`rouche`): escalona la ampliada, cuenta las filas para rg(A) y rg(A | B) y clasifica
  (SCD, SCI o SI). Puede haber un parámetro (`x + y = 1; ax + ay = 2`): es la letra que no es x, y, z, w, t, u, v ni
  lleva subíndice (`parametrosSis`). `leerSistemaPar` saca los coeficientes, que son POLI, `eliminarPoliM` escalona sin
  dividir por el parámetro y cada valor que anula un pivote se reemplaza y se clasifica aparte. Opcional: el enunciado
  del teorema y las soluciones (con parámetro, solo las de esos valores). El texto de la clasificación, acá y en los
  otros generadores de sistemas, es `textoRouche`.
  **Regla de Cramer**: los sistemas se escriben igual (hasta 4 × 4). Se arman A y B, se calcula
  |A| y se dice si la regla permite obtener una solución única; si |A| ≠ 0, para cada incógnita
  se calcula |Aₓ| (A con B en la columna de x, en color) y x = |Aₓ| / |A|. Si |A| = 0 o A no es
  cuadrada, se avisa que no se puede aplicar y, si está marcado, se sigue con Gauss-Jordan. Se
  elige el método del determinante (cofactores, Sarrus o triangulación; los de 4×4 se triangulan) y
  la notación (|A|, |Aₓ| o Δ, Δₓ). Opcional: clasificar y verificar. «Practicar»: fácil
  (2×2) y media (3×3), con solución entera, y difícil (3×3 con fracciones en la solución o con |A| = 0).
  **Gráfico de un sistema** (en Gauss-Jordan y en Cramer, `graficosSis`): debajo de la solución se
  dibuja cada ecuación, una recta si hay 2 incógnitas o un plano si hay 3, y se marca la solución (un
  punto, una recta, un plano o nada), con una frase que dice qué se ve. Usa los ejes, las perspectivas y la
  cámara libre de «Puntos y vectores» (`dibujarGraficoV`); si hay varios sistemas en el espacio, cada uno
  tiene su cámara (`opciones.vistas`). Los planos son translúcidos: se parten por donde se cortan y los
  pedazos se dibujan de atrás para adelante (`dibujarSis`). Al exportar la animación, cada recta o plano
  aparece en su paso. Los sistemas insertados antes de esta opción quedan sin gráfico al editarlos.
  **Operaciones con vectores**: cada fila es un dato o una operación. El nombre (en su casilla o en
  la misma fila) dice qué es: minúscula, un vector, por componentes (`u = (−1; 0; 3)`) o con los
  versores (`−2i + 9j`); mayúscula, un punto (`P(2; 1; 4)`); un número, un escalar (`k = −3`). Las
  componentes son exactas: enteros, fracciones y raíces (`√2/2`, `1 + √2`; `nuV` y compañía: sumas
  de racionales por raíces). Operaciones: `−4v + w − 1/2u`, `k · u`, `−(w + u)`, producto escalar
  `u · v`, vectorial `u × v` (determinante con i, j, k desarrollado por la primera fila, y la
  verificación de que es ortogonal a los dos) y `PQ`, el vector de P a Q (`OP`, desde el origen).
  Con «=» se verifica una igualdad (`2(u + v) = 2u + 2v`). Primero se hacen todos los productos que
  ya se pueden y después las sumas, componente a componente, con denominador común si hay fracciones. Un vector del plano
  escrito con i, j que se opera con uno del espacio se completa con 0 en k, y se aclara; si no,
  se escribe por qué no se puede. «Practicar»: fácil (plano), media (espacio y puntos) y difícil
  (fracciones, producto vectorial y una propiedad). La flecha de un nombre (u, PQ) se escribe con
  U+20D7 después de cada letra y se dibuja como un trazo (`expandirFlechas`), en cualquier texto generado.
  **Módulo, versor y ángulos**: los mismos datos, y en cada fila sin nombre un pedido: `|u|` (con la
  raíz simplificada y su valor aproximado), `versor de u` (se escribe con un sombrero, U+0302),
  `unitario u` (si no lo es, un versor paralelo), `cosenos de u` (con sus ángulos y la verificación
  de que los cuadrados suman 1), `ángulo u, v` (producto escalar, los dos módulos, coseno y arccos;
  los ángulos notables, exactos) y `posición u, v` (o solo `u, v`: componentes homólogas
  proporcionales, y si no, producto escalar 0). En lugar de un vector puede ir una operación o dos
  puntos (`|PQ|`, `ángulo PQ, PR`): primero se calcula, y lo ya calculado no se repite. Usa la
  lectura y el dibujo de «Operaciones con vectores» (`analizarVectores` con `leerPedidoV`,
  `piezasV`, `dibujarPedidosV`). Racionalizar los denominadores es opcional.
  Los ángulos se escriben en el sistema sexagesimal, en el circular o en los dos (`sistemaAng`).
  «Dibujar el gráfico» (`graficosModulo`) representa antes de las cuentas los vectores de los pedidos con
  `dibujarGraficoV`: los versores en trazo grueso, θ con su arco (o la escuadra si es recto) y α, β, γ en los
  cosenos directores. Si hay vectores del plano y del espacio, son dos gráficos. El del espacio también admite la cámara libre.
  **Hallar un vector o una componente**: los datos pueden tener una incógnita, `v = (4; r)` o
  `P(x + 1; 2)` (cada componente es un polinomio con coeficientes exactos, `polSumaH` y compañía), y
  cada fila sin nombre es una condición que se resuelve por separado: `u ⊥ v`, `u ∥ v`, `u · v = 5`,
  `|v| = 3`, `unitario v`, `|PQ| = 5` y `ángulo u, v = π/4` (ángulos notables; se eleva al cuadrado y
  se verifica el signo para descartar las soluciones de más). Con `|w| = 3, θ = π/3` se halla el
  vector del plano por su módulo y su dirección. Los ángulos quedan como se escribieron o se pasan al
  sistema sexagesimal o al circular (`sistemaAng`, `anguloEnH`, siempre exactos). Las ecuaciones se despejan con las operaciones en
  ambos miembros y lo que se cancela tachado; las cuadráticas completas usan `metodoFormula`. Si no
  hay solución o sirve cualquier valor, lo dice.
  **Puntos y vectores (gráfico)**: con los mismos datos, dibuja en el plano (dos componentes) o en el
  espacio (tres). Los puntos llevan guías punteadas (en el espacio, la caja completa o solo el camino
  x, y, z) y, si se pide, en qué cuadrante u octante están (del primero al cuarto, sobre el plano xy
  y en el orden de los cuadrantes; del quinto al octavo, debajo). Los vectores van desde el origen,
  y cada fila sin nombre es una operación que se dibuja y se calcula: `PQ` (de P a Q), `2u`, `u + v`
  (con el paralelogramo o la poligonal), `u desde P` (calcula el extremo) y `u hasta B` (calcula el
  origen); con «representantes fijos» se agrega el que parte de O. El espacio se ve en perspectiva
  caballera (x hacia adelante, y a la derecha, z arriba), axonométrica o con **cámara libre**: al
  seleccionar el gráfico aparece la barra de la mano (la misma del gráfico de funciones, `mano`);
  arrastrar gira la cámara, la rueda, los botones − y + o dos dedos acercan y alejan, y arrastrar con
  Mayús o el botón derecho desplaza. Es una proyección paralela (las paralelas se ven paralelas),
  dentro de un cuadrado fijo que marca un rectángulo invisible: lo que se sale se recorta y lo de
  abajo no se corre. La cámara se guarda en `opciones.vista` (`giro`, `alto`, `zoom`, `centro`; ver
  `camaraDe`) y se ve en vivo en la sala. Las etiquetas se acomodan
  solas donde tapan menos (`acomodar`). Sin las coordenadas escritas, sirve para leerlas del gráfico.
  **Ecuaciones de una recta**: cada fila es una recta, del plano o del espacio, dada por un punto y un
  vector (`M(−2; 3), v = (−1; 5)`), dos puntos (`Q(−1; 4), R(3; 1)`; `O` es el origen), un punto y el
  ángulo con el semieje x (`O, 60°`, ángulos notables), un punto y la pendiente, un punto y una recta
  paralela o perpendicular (`A(1; 5) ∥ 2x + y + 2 = 0`; perpendicular, solo en el plano), un punto y un plano
  perpendicular (`P(5; 4; 0) ⊥ 2x + y − z = 2`: el director es la normal del plano, `r.plano`), o una ecuación
  en cualquiera de sus formas: vectorial, paramétrica (`x = 2 − 3t; y = 2t`), simétrica
  (`(x + 1)/3 = (y − 1)/(−1); z = 3`), general o explícita. De cada una se escriben las formas marcadas en
  las opciones o, si la fila lleva flecha, lo que pide: `→ explícita, general` (también `pendiente`,
  `punto`, `directores`, `todas` o, con un plano, `corte`, el punto donde la recta lo corta). Con una letra en los coeficientes se halla su valor para que la recta
  tenga una pendiente o pase por un punto: `4x − ky − 7 = 0, pendiente 3`. Todo se lleva a un punto y un
  director exactos (`leerRectaR`, `leerEcuacionR`) y `piezasRectas` escribe el pasaje de una forma a otra;
  si una componente del director es 0, la coordenada queda constante, y si la recta es vertical dice que no
  tiene pendiente. Al lado de las cuentas de cada recta (debajo, en una hoja A4) va su gráfico
  (`graficoRecta`, con `dibujarGraficoV`): el punto, el director sobre la recta y desde el origen, los
  puntos con t = −1, 1 y 2, el triángulo de la pendiente, el ángulo, la otra recta y, en el espacio, la
  proyección sobre el plano xy. Admite la cámara libre, una por gráfico (`opciones.vistas`, `variasCamaras`).
  **Posición relativa de dos rectas**: cada fila compara dos rectas, del plano o del espacio, separadas con
  `|` (`P₁(1; 2; 3), v = (2; −1; 4) | P₂(3; 0; 11), w = (4; −2; 8)`); cada una se da con un punto y un vector,
  dos puntos o su ecuación en cualquier forma. Busca k con w = k · v; si son paralelas, reemplaza un punto de
  una en la otra (coincidentes o distintas); si no, calcula v · w e iguala las paramétricas con parámetros t y
  s: despeja con dos ecuaciones y la tercera dice si son secantes (y en qué punto) o alabeadas
  (`clasificarPR`, `piezasPosRectas`). Con una flecha se pide solo una parte: `→ paralelas`, `→ ortogonales`,
  `→ intersección`. El gráfico (`graficoPosRectas`) muestra las dos rectas con sus directores, el punto común
  con la escuadra si son perpendiculares y, en las alabeadas, el segmento más corto entre las dos. Los
  generadores con un gráfico por fila se anotan en `GRAFICOS_FILA`, de donde los toma la cámara libre.
  **Ecuación del plano**: cada fila es un plano, dado por tres puntos (`A(2; 0; 0), B(0; −1; 0), C(0; 0; 7)`),
  un punto y un vector normal (`P(3; −4; 2), n = (1; 1; 1)`), un punto y dos vectores, un punto y un plano
  paralelo (`P(1; 2; 3) ∥ 2x + y − z = 4`) o una recta perpendicular (`⊥`, con la recta en cualquiera de sus
  formas), o una ecuación. Se escriben las formas marcadas (cartesiana, segmentaria, vectorial,
  paramétricas), un vector normal, los cortes con los ejes u otro punto del plano; o, con una flecha, lo que
  pide la fila. Después de la flecha también van puntos: `A(−5; 3; n)` halla n para que pertenezca al plano y
  `M(2; −6; −1)` verifica si pertenece. Por tres puntos P, Q, R la normal es PQ × QR, desarrollado, y se
  simplifica si tiene un factor común; la ecuación sale de n · PX = 0, y termina como ax + by + cz = d o
  igualada a 0 (`forma`). El gráfico (`graficoPlano`) usa los planos translúcidos de los sistemas
  (`dibujarSis`) con la normal y su escuadra (si es muy larga, n/2, n/3...), los vectores, los cortes con los
  ejes y, para un punto que no pertenece, la perpendicular hasta el plano. Con la cámara libre, la primera
  vista se elige para que el plano no se vea de canto (`vistaPlano`).
  **¿Es un espacio vectorial?**: cada fila es una cuaterna de conjuntos de números, `(ℝ, +, ℚ, ·)`, o un conjunto con
  sus operaciones: `(x₁; x₂) + (y₁; y₂) = (x₁ + y₁ + 2; x₂ + y₂ − 3), α · (x₁; x₂) = (αx₁; αx₂)`, con el conjunto
  adelante si hace falta (`ℝ⁺: x + y = x · y, α · x = x^α`). La operación que no se escribe es la usual; también van
  solos `ℝ³`, `M₂ₓ₂`, `P₂`, `F(A; ℝ)` y `{a}`. En una cuaterna se mira si los escalares son un cuerpo, si el conjunto con la
  suma es un grupo conmutativo y si el producto es cerrado. Con operaciones escritas se prueban los diez axiomas de la
  teoría (`axiomasAX`): los dos miembros se desarrollan con letras y, si no son iguales, se da un ejemplo con números;
  el neutro y el opuesto salen de un sistema (`resolverAX`). Con `axiomas: "fallan"` solo se desarrollan los que no se
  cumplen, y con `signos: "circulos"` las operaciones se escriben ⊕ y ⊙. Lo que no se puede decidir se avisa en la fila.
  **Propiedades de los espacios vectoriales**: demuestra diez propiedades (`PROPS_EV`: 0 · v = 0, (−1) · v = −v,
  α · v = 0 ⇒ α = 0 ∨ v = 0...) en cadena, con el axioma o la propiedad que se usa en cada paso. Se escriben con cualquier
  letra, con los botones numerados o con su número. Opcionalmente demuestra antes las propiedades que se usan
  (`previas`) y escribe los axiomas al principio.
  **Espacios vectoriales**: los otros cinco generadores de la sección tienen el mismo motor (`piezasEV`, `generarEV`). Los vectores se
  separan con comas y pueden ser de ℝ² a ℝ⁶ (`(1; 1; 2)`), matrices (`[1 3; 8 1]`) o polinomios
  (`1 − x + 2x²`), con nombre si se quiere (`u = (3; 1)`); todos los de una fila tienen que ser del mismo
  espacio. Las matrices y los polinomios se pasan a sus coordenadas (`coordsEV`) y el sistema se resuelve
  con el desarrollo de Gauss-Jordan (`desarrolloSistema`, con `sinSol`).
  **Combinación lineal**: después de una flecha van los vectores que se quieren escribir con los otros
  (`u = (4; 2), v = (−3; 1) → w = (3; 9), (11; 3)`). Plantea w = α₁ · u + α₂ · v, iguala componente a
  componente, resuelve y verifica la combinación hallada; si el sistema es incompatible, no es combinación
  lineal, y si tiene infinitas soluciones da una como ejemplo.
  **Dependencia e independencia lineal**: iguala la combinación al vector nulo. Si la única solución es la
  trivial, el conjunto es L.I.; si no, es L.D. y escribe uno de los vectores con los otros. Al final dice si
  se podía ver con una propiedad (está el vector nulo, hay más vectores que componentes...).
  **Subespacio generado**: plantea el sistema con un vector genérico ((x; y; z), o x₁, x₂...), escalona y, de las
  filas de ceros, saca las ecuaciones que cumplen los vectores de Gen(A) (`condicionesEV`); da también la
  forma de los vectores y la interpretación geométrica. Con una flecha averigua si un vector pertenece:
  `(1; 2; 3) → (2; 4; 6)`.
  **Base y dimensión**: con un conjunto de vectores dice si es base del espacio (comparando con la dimensión o,
  con `criterio`, por la definición: si genera y si es L.I.) y halla una base de Gen(A) quitando los vectores
  de las incógnitas libres, con su dimensión; con una flecha, las coordenadas de un vector en la base:
  `(1; 1), (3; 1) → (5; 3)`. Con un subespacio dado por condiciones (`(x; y; z) / x + y = 0, y − z = 0`) o por la
  forma de sus vectores (`(a; a + b; b)`, `[0 a; b 0]`) despeja, separa lo que tiene cada letra y la saca como
  factor (`baseSubEV`, `baseDeSub`).
  **Subespacios vectoriales**: cada fila es un conjunto, con la forma de sus vectores y, después de una barra entre
  espacios, las condiciones (`(x₁; x₂; x₃) / x₁ · x₂ = 0`; en ℝ² y ℝ³ alcanza con `y = 2x` o `y ≥ 0`). Se lee en
  `leerSubEV`, con expresiones en varias letras (POL), y `decidirEV` dice si es subespacio: lo es si las condiciones
  son ecuaciones lineales homogéneas. Si lo es, se demuestra con el vector nulo, la suma y el producto por un
  escalar, o con α · u + β · v (`metodoSub`); si no, se muestra que falta el vector nulo o se busca un contraejemplo
  con números enteros chicos (`contraejemploEV`); si no aparece ninguno, la fila lo avisa en lugar de decidir.
  Opcionalmente halla también una base y la dimensión. El gráfico (`graficoSE`) muestra la recta, el plano, la
  región o la curva, y los vectores del contraejemplo.
  También puede ser un conjunto de funciones de ℝ en ℝ (`esFunEV`, `leerFunEV`, `decidirFun`; `r.que = "fun"`, sin
  gráfico): condiciones sobre f (`f(−x) = f(x)`, `f(0) = 0`, `f(x) ≤ 0`, `f′(x) = 2f(x)`), palabras (`f continua`,
  derivable, par, impar, constante, creciente) o la forma, `f(x) = ax + b`. Cada f(...) se reemplaza por una letra ω₁,
  ω₂..., y las condiciones quedan como las otras. Los contraejemplos son polinomios, y una desigualdad para todo x se
  decide hasta grado 2; si no aparece ninguno, la fila lo avisa. La base y la dimensión, solo con la forma.
  En ℝ² y ℝ³ los otros cuatro dibujan el gráfico al lado (`graficoEV`): los vectores, la recta o el plano que
  generan y los sumandos de la combinación lineal. En el espacio admite la cámara libre y la primera vista
  evita que el plano se vea de canto (`vistaEV`).
  **Coordenadas y cambio de base** (`cambioBase`): cada fila son dos bases y un vector, `A = {(2; 0), (1; 2)},
  B = {(1; 1), (1; −1)} → (3; 4)`, o sus coordenadas, `→ [v]A = (1; 2)`; con una sola base, la otra es la canónica.
  Las bases pueden ser de ℝ² a ℝ⁴, de matrices o de polinomios. Es la matriz asociada a la identidad, y por eso usa el motor
  de las aplicaciones lineales (`leerCambioAL`, tipo de `TIPOS_AL`): las columnas de P_AB son las coordenadas en B de los
  vectores de A, [v]_B = P_AB · [v]_A, y P_BA es su inversa. En ℝ² y ℝ³ dibuja el vector en cada base, con la malla de
  coordenadas en el plano (`graficoCambioAL`).
  **Aplicaciones lineales**: siete generadores con el mismo motor (`piezasAL`, `generarAL`, que usa las piezas de
  `piezasEV`). Cada fila es una función, `f(x₁; x₂) = (x₁ + 2x₂; −x₂; x₁ − x₂)`, con `f: ℝ² → ℝ³ /` adelante si se quiere.
  En *¿Es una aplicación lineal?*, *Núcleo, imagen y clasificación*, *Matriz asociada* y *Operaciones y composición* el dominio y el
  codominio también pueden ser de matrices o de polinomios: `L[a b; c d] = [0 a − d; −a a + 2c]`, `D(a + bx + cx²) = b + 2cx`
  (con `D: P₂ → P₂ /` si el codominio es más grande que lo que se ve). Cada fila tiene sus espacios en `r.D` y `r.C`
  (`{ que, m, filas }`, como en los espacios vectoriales) y las piezas `vec`, `lins`, `cel` y `fDe` escriben según el espacio.
  Un polinomio se reconoce por la x, si x no es una variable de la función. Sin gráfico: se dibuja solo de ℝⁿ en ℝᵐ.
  *¿Es una aplicación lineal?*: la demostración, con la suma y el producto por un escalar o con α · u + β · v, o
  por qué no lo es: no lleva el vector nulo al nulo, o un contraejemplo con números enteros (`contraejemploAL`).
  *Núcleo, imagen y clasificación*: N(f) e I(f) (la imagen, con un sistema o con las imágenes de la base canónica),
  una base y la dimensión de cada uno y si es mono, epi, iso, endo o automorfismo; opcionalmente, la demostración de
  que son subespacios. Después de una flecha, un conjunto para ver si genera y si es base: `→ N: (0; −1; 1)`,
  `→ I: (1; 2), (−2; 1)`, o `→ f:` si lo que importa son sus imágenes.
  *Operaciones y composición* (`operAL`): `f(x; y) = (y; x), g(x; y) = (0; x) → f + g, 2f − 3g, g ∘ f, f², (g ∘ f)(1; 2)`. Lo que va
  después de la flecha se lee como un árbol (`leerNodoAL`) y `calcularOpAL` halla la función que resulta, o por qué no está
  definida (se explica en el dibujo, no es un error de la fila). Se verifica con las matrices asociadas, y si se piden
  g ∘ f y f ∘ g se las compara. El gráfico muestra la primera composición pasando por los espacios intermedios (`panelesAL`)
  o, si no hay, la suma de las imágenes de un vector (`graficoOperAL`).
  *El espacio L(E; F)* (`propAL`, `piezasLAL`): las demostraciones de que la suma, el producto por un escalar y la
  composición son lineales, de las propiedades de un espacio vectorial y de las de la composición. Están en `PROPS_LAL`, con el
  mismo formato que `PROPS_EV`; se eligen por número o escribiéndolas con cualquier letra (`claveLAL`).
  *Hallar f a partir de imágenes*: con `f(1; 2) = 3, f(2; 2) = −1` halla la regla (teorema fundamental); si hay
  condiciones de más ve si existe, y si faltan avisa que hay infinitas. `→ (3; 3)` pide la imagen de un vector.
  *Matriz asociada*: `f(...) = (...), A = {(2; 0), (1; 2)}, B = {...} → (2; 2)`; la base que no se escribe es la
  canónica, y con la flecha se calcula la imagen de un vector con la matriz.
  *Transformaciones (gráfico)*: en qué se transforman la cuadrícula y una figura (el cuadrado o el cubo unitario, una
  letra F o los vértices que se den después de una flecha), qué es geométricamente (`geometriaAL`) y qué pasa con las
  áreas. El deslizador «Transformación» (`avance`) muestra las posiciones intermedias, (1 − t) · I + t · M, en vivo mientras se arrastra (como ε y δ en el límite: `ui.desliz` usa `panel.parametroCambio`, y todo el arrastre es un solo Ctrl+Z).
  De ℝ² en ℝ², con el gráfico seleccionado, también se mueve con dos manijas (`manijas`) en las puntas de las
  imágenes de e₁ y e₂: cada una va por el camino recto de e_i (0 %) a f(e_i) (100 %), que se ve punteado mientras
  se arrastra, y el punto del camino más cercano al puntero da el avance. El marco del codominio, invisible, guarda
  los caminos en fracciones del marco (`customData.pizarra.manija.avance`); si f(e_i) = e_i, esa manija no está.
  Con dimensiones hasta 3, los cinco dibujan el dominio y el codominio uno al lado del otro (`graficoAL`), con cada
  vector y su imagen del mismo color; en el espacio, cada gráfico tiene su cámara (`camarasAL`).
  *Dibujar y transformar* (`dibujoAL`): se define una aplicación lineal de ℝ² en ℝ, ℝ² o ℝ³ y lo que se dibuja a mano
  dentro del marco del dominio (lápiz, líneas, flechas, rectángulos, rombos, elipses y textos) aparece
  transformado en el codominio a medida que se lo dibuja; si se mueve, se cambia o se borra, la imagen también, y al mover
  el gráfico o cambiar la función o la escala, lo dibujado va con él. Lo hace `espejo`: cada marco guarda en
  `customData.pizarra.espejo` dónde están el origen y los vectores de la base, y las imágenes son elementos bloqueados con
  id «al-…» que entran en el mismo Ctrl+Z que el trazo original. Lo que se sale del marco del codominio se recorta.
  Los textos se transforman letra por letra (`imagenTexto`, con los contornos sacados de un lienzo) o, con «Textos: Se
  copian», quedan derechos y los nombres llevan prima (A → A′).
  **Diagonalización y formas cuadráticas** (`piezasAV`, `piezasFC`, `generarAV`). Cada fila de los tres primeros es una
  matriz de 2×2 a 4×4 o una función de ℝⁿ en ℝⁿ. `calcularAV` halla los autovalores con las piezas de «Matrices
  invertibles con parámetro» (`piezasParametro`, con `numeroPrimero` para que se escriba 2 − λ), la multiplicidad de
  cada uno y su subespacio propio, que es un `subAL`, como el núcleo. Si las raíces no se pueden escribir en forma
  exacta (`r.aprox`), van aproximadas y no se hallan los autovectores.
  *Autovalores y autovectores*: |A − λI| (o |λI − A|), las raíces y, para cada una, S(λ), una base y la dimensión. En ℝ² y
  ℝ³ dibuja las rectas o planos S(λ), cada autovector y su imagen (`graficoAV`).
  *Diagonalización* (`diagonalizar`): compara multiplicidad y dimensión en una tabla; si es diagonalizable, P y D,
  comprobadas con A · P = P · D o con la inversa de P. Con `→ 5` calcula A⁵ = P · D⁵ · P⁻¹.
  *Teorema de Cayley-Hamilton* (`cayley`): p(A) = 0 con las potencias de A, y la inversa despejada de esa igualdad.
  *Formas cuadráticas* (`formasCuad`): de la expresión a la matriz simétrica o al revés; una forma con una x y una y en
  cada término (x₁y₁ + 2x₁y₂) se toma como bilineal. El tipo (`claseFC`) sale de todos los menores principales, y se
  justifica con los de las esquinas (si |A| = 0 y no alcanza, con todos) o con los signos de los autovalores. La forma
  canónica usa autovectores ortonormales (Gram-Schmidt si un autovalor se repite). Con dos variables dibuja z = Q(x; y)
  (`graficoFC`), en otro color lo que queda debajo del plano xy.
  El tipo `autovalores` es otro: los métodos numéricos de Matemática 4.
  **Teoría de grafos**: seis generadores con el mismo motor (`ESPEC_G` tiene lo que resuelve cada
  uno). El grafo (hasta 12 vértices, dirigido o no) se escribe con sus conjuntos (`V = {A, B, C}; E =
  {AB, {B, C}}`; con paréntesis, `(1, 2)`, las aristas tienen sentido), solo con las aristas
  (`e1: v1v2, e2: v2v2`), con los vecinos (`A: B, C; B: C`), con su matriz o como `K5`. Los vértices
  se ubican solos buscando la menor cantidad de cruces (o en círculo, en dos filas o con uno en el
  centro), o donde se indique (`A (0, 0); B (2, 1)`), para copiar una figura; las aristas paralelas
  se curvan y los nombres se ponen donde no tapen nada. El enunciado da los conjuntos o el dibujo.
  *Representación y grados*: V y E, una a tres representaciones, vértices aislados, lazos, paralelas,
  grados (de entrada y de salida si es dirigido), suma de los grados y vértice de mayor grado.
  *Matrices*: de adyacencia y de incidencia, y el grafo a partir de una de ellas (si la de adyacencia no
  es simétrica, es dirigido). *Completo y complemento*: Kₙ, n(n − 1)/2 y las aristas que faltan.
  *Caminos, ciclos y circuitos*: después del grafo, una fila por pedido (`camino simple de A a F de
  longitud 5`, `ciclo que pase por A y C`, `circuito de longitud 9`, `todos los ciclos`); cada uno se
  marca y se numera en un dibujo, y si no existe lo dice. *Conexo y euleriano*: componentes, vértices
  de grado impar y un camino. *Cantidad de caminos*: potencias de la matriz de adyacencia y cuáles son
  los caminos entre los pares que se indiquen. Siguen la teoría de la materia: un lazo suma 1 al grado
  y las aristas paralelas son un solo 1 en la matriz de adyacencia (se cambia en las opciones), y un
  camino euleriano tiene que pasar por todos los vértices. Todos tienen «Practicar».
  **Matemática 3 → Cálculo de límites paso a paso** (`calcLimite`, `generarCalcLimite`; las funciones terminan en `Lm`):
  cada fila es una función (`texto`) y a qué tiende la variable (`punto`: un número, ∞, −∞, o con + o − al final
  para un lateral); también «lím x→2 f(x)» todo junto y funciones por tramos («x + 1 si x < 1; x² si x ≥ 1»).
  `leerExprLm` arma un árbol `{ k: "n" | "c" | "x" | "+" | "*" | "/" | "^" | "r" | "f" }` con números `fr` exactos.
  `desarrollarLm` repite: `formaLm` dice a qué tiende (un número, ±∞, una indeterminación, o que hay que mirar cada
  lado) y, si es indeterminado, `reglaLm` elige una técnica y agrega sus renglones: factorizar y simplificar
  (`ceroSobreCeroLm`, con Ruffini al pie), conjugado o el factor que completa los cubos (`racionalizarLm`),
  denominador común (`sumarFraccionesLm`), límites notables (`notablesLm`), dividir por la mayor potencia
  (`infSobreInfLm`) o por la mayor exponencial (`expSobreExpLm`), número e (`unoALaInfLm`), 0^0 e ∞^0 con
  e^(b · ln a) (`expLogLm`) y L'Hôpital (`hopitalLm`). Con «Regla de L'Hôpital» en «Si hace falta», esa va al
  final; en «Siempre», primero (salvo con raíces en el infinito, donde da vueltas); en «Nunca», no se usa. Si la
  indeterminación está adentro de una raíz, una función, una potencia o una suma, se resuelve ahí (`parteLm`, y
  `W.env` escribe lo que la rodea). Los laterales (`lateralesLm`) se calculan solo cuando hacen falta.
  **Control**: `controlLm` compara el resultado con valores de la función cerca del punto; si no coinciden, la fila
  da error en vez de dibujar un resultado dudoso. El «lím» con «x → a» debajo es el item `{ lim: items }` de
  `dibujarBloqueF`; para la distributiva y el factor común corta como un «=».
  **Matemática 3 → Definición de límite (ε–δ)** (`limite`, `generarLimite`): una función (con la sintaxis de
  `analisis.js`; lo que no lee, como `sen(x)/x`, se traduce directo a JavaScript con `jsMatematico`), el punto a,
  el límite L (vacío: se calcula con valores de x cada vez más cerca de a, `lateralL`) y si es bilateral o
  lateral. Se grafica f con las rectas x = a ± δ (azul) y y = L ± ε (rojo) y sus bandas, y el tramo de la curva con
  0 < |x − a| < δ queda verde donde |f(x) − L| < ε y rojo donde no; debajo, la definición con los valores, si el δ
  sirve y el mayor δ que sirve (`deltaMaxL`, por bisección: numérico, se marca «aproximado» si no es una fracción
  simple). Si los límites laterales son distintos lo dice. **ε y δ son parámetros que se arrastran**: con los
  deslizadores del panel (`ui.parametro`) o con las manijas que aparecen sobre el gráfico seleccionado (`manijas`:
  dos azules al pie de x = a ± δ y dos rojas a la derecha de y = L ± ε), y todo el dibujo se recalcula en vivo. El
  dibujo marca su zona con un rectángulo invisible (`customData.pizarra.manija.plano`, con la ventana), así las
  manijas siguen al gráfico aunque se mueva o se achique. Mientras se arrastra, los redibujos van con
  `captureUpdate: "NEVER"`; al soltar, `aplicar` repone el dibujo de antes del arrastre (`reponer`) y redibuja desde
  él con IMMEDIATELY, así todo el arrastre es un solo paso de Ctrl+Z (con EVENTUALLY, Excalidraw deshace mal un
  reemplazo de elementos). La ventana no depende de ε ni de δ, para que el dibujo no salte al moverlos.
  Con una manija agarrada, el marco del gráfico queda quieto en la pantalla aunque lo de arriba cambie de alto
  (`fijar`, en `aplicar`; vale para todos los generadores con manijas): durante el arrastre se corre el dibujo sin
  tocar su `origen`, y al soltar vuelve a su lugar y se corre la vista.
  Con «δ automático» (`deltaAuto`), δ es el mayor que sirve para ε, escrito como en el texto (`deltaLindoL`: una
  fracción chica, o hacia abajo con 3 decimales, así sigue sirviendo); si ninguno sirve, el más chico, y si sirve
  cualquiera, el que llena la ventana. El deslizador de δ queda desactivado mostrando el calculado (`ui.parametro`
  con `auto`, que se vuelve a leer cuando cambia ε: `panel.refrescarAutomaticos`) y las manijas de δ no están; al
  desactivarlo, δ se queda con el último automático.
  **Matemática 3 → Derivada por definición** (`derivadaDef`, `generarDerivadaDef`; las funciones terminan en
  `Dd` y usan los árboles y renglones de los límites, `Lm`): cada fila es una función (`texto`, `nombre`) y,
  optativo, el punto (`punto`); vacío, se calcula f′(x). `desarrollarDd` escribe la definición, f(x + h), el cociente
  y su límite. La variable del límite es h; la x de f queda fija como `{ k: "c", c: "x", ref }`, con `ref.v` el valor
  con que `numLm` la evalúa. Polinomios (`poliDd`), cocientes (`fraccionDd`) y raíces (`raizDd`) trabajan con listas
  de términos `{ c, i, j }` = c · Xⁱ · hʲ: se tachan los opuestos (`cancelarDd`) y se saca factor común h (`sacarHDd`).
  c · g(mx + n) + k (`familiaDd`) va por `expDd`, `logDd` o `trigoDd`, con su límite notable. Con punto, lo demás
  (valor absoluto, por tramos, x → a) lo resuelve `desarrollarLm` con L'Hôpital en «nunca», porque usaría la
  derivada que se busca; si los lados difieren, `lateralesLm`. El resultado se compara con la derivada numérica
  (`derNumDd`, en varios valores de x si es f′(x)) y, si no coincide, la fila da error.
  **Matemática 3 → Reglas de derivación paso a paso** (`reglasDer`, `generarReglasDr`; las funciones terminan en
  `Dr` y usan los árboles y renglones de los límites, `Lm`, con `W.sinLim` para que no escriban «lím»): el nodo
  `{ k: "d", a: u }` es (u)′, una derivada pendiente. `expandirDr` hace un paso: `reglaDr` aplica una sola regla a cada
  derivada pendiente y cada regla lleva su nota y su color. Un polinomio de adentro (el argumento de una cadena, un
  factor) se deriva de una vez; si es la función entera, término a término. 1/xⁿ y las raíces de índice mayor que 2 se
  escriben antes como potencias. Sin derivadas pendientes, `terminarDr` simplifica: junta factores con exponentes
  racionales (`facDr`, `armarDr`), saca factor común (`comunDr`), distribuye (`distDr`) y usa sen² + cos² = 1
  (`pitagorasDr`). El resultado se compara con la derivada numérica y, si no coincide, la fila da error. Valor absoluto
  y funciones por tramos no: van por la definición. `aleatorioReglas` arma la práctica según `reglaPractica` y `cantidad`.
  **Matemática 3 → Regla de L'Hôpital paso a paso** (`lhopital`, `generarLh`; las funciones terminan en `Lh`): cada fila es un
  límite (`texto`, `punto`) y lo resuelve `resolverLimiteLm`, el de los límites, con `op.lh`: en cada indeterminación
  `reglaLm` llama primero a `reglaLh`. 0/0 e ∞/∞ van a `hopitalLh`, que deriva el numerador y el denominador con
  `derivarLh` (las reglas de derivación, `expandirDr` y `terminarDr`); `op.derivadas` dice si van en el renglón del límite
  («directo»), aparte («aparte») o con sus reglas («reglas»). 0 · ∞ pasa a cociente en `productoLh`, que prueba los dos
  (bajar lo que tiende a 0 o lo que tiende a ∞) con `largoLh` y elige el desarrollo más corto. ∞ − ∞ usa el denominador
  común, el conjugado o la resta de logaritmos de siempre y, si no alcanzan, `comunLh` (x − ln(x) = x · (1 − ln(x)/x), con el
  límite del cociente aparte). 1^∞, 0^0 e ∞^0 van por `expLogLm`. Si lím f′/g′ oscila o vuelve un límite anterior
  (`C.vistosLh`), `sinReglaLh` lo dice y sigue con las otras técnicas; `partidoLh` divide cada término por el mayor del
  denominador. Si no hay indeterminación, `avisoLh` lo escribe. Por tramos no: va en «Cálculo de límites». `aleatorioLh` arma
  la práctica según `formaPractica` («decidir» mezcla límites donde la regla no se puede aplicar) y `cantidad`.
  **Matemática 3 → Definición de derivada (h → 0)** (`derivada`, `generarDerivada`): una función (como en el límite:
  `funcionLimite`) y el punto x₀. Se grafican f, la secante por P = (x₀; f(x₀)) y Q = (x₀ + h; f(x₀ + h)) (violeta),
  la tangente en P (verde, de trazos, encima de la secante para que se vea cómo se juntan) y los incrementos h y
  f(x₀ + h) − f(x₀); debajo, f′(x₀) = lím (f(x₀ + h) − f(x₀))/h, la pendiente de la secante con los valores, la de la
  tangente con su ecuación, la diferencia entre las dos y, opcional, una tabla del cociente con h = ±1, ±0,1, … ±0,0001.
  f′(x₀) es el límite numérico del cociente (`lateralL` por cada lado); si no es derivable dice por qué: derivadas
  laterales distintas (|x| en 0), cociente que tiende a infinito (∛x en 0: tangente vertical) o f no continua; en un
  borde del dominio cuenta el único lado que hay (√x en 0: tangente vertical por derecha). En `op.h` va |h| y en
  `op.signo` el lado de Q («h > 0» / «h < 0»). h se cambia con el deslizador, con la manija violeta «Q», que va
  sobre la curva (`manijas`, marco con `customData.pizarra.manija.derivada`), o con **«▶ Hacer tender h a 0»**
  (`ui.animar`): h baja de forma geométrica hasta casi 0 en unos 4,5 s, redibujando en vivo como un arrastre
  (`panel.parametroCambio`), y toda la animación es un solo Ctrl+Z; otro clic la detiene donde esté.
  **Matemática 3 → Teorema del valor medio** (`valorMedio`, `generarValorMedio`): una función (`funcionLimite`) y dos
  puntos a < b. Se grafican f, la secante por A = (a; f(a)) y B = (b; f(b)) (violeta), las tangentes paralelas a ella
  (verdes) en cada c ∈ (a; b) con f′(c) = (f(b) − f(a))/(b − a), y una tangente móvil (naranja; verde cuando queda
  paralela: a menos del 0,6 % de un c se pone en c). Debajo: el teorema, la pendiente de la secante (si f(a) = f(b), dice
  que es el de Rolle), si se cumplen las hipótesis, la pendiente de la tangente móvil comparada con m y los valores de
  c. Los c salen de `cortesRH` aplicada a f′ (`derivadaVM`, cinco puntos sin salirse de (a; b)); si f′ = m en todo un
  tramo (una recta), son infinitos. `malosVM` busca dónde f no está definida, no es continua o no es derivable, viendo
  si el cambio de pendiente no tiende a 0 al achicar el intervalo: ahí el teorema no asegura nada (|x| en [−1; 2]), en
  los extremos alcanza con la continuidad (√x en 0). La tangente móvil va en `op.t`, como porcentaje de [a; b]: se mueve
  con el deslizador, con la manija «T» o con **«▶ Recorrer la curva»** (`ui.animar` con `lineal`, un solo Ctrl+Z; con `paradas` se
  detiene un momento en cada c); con
  «Mostrar cada c recién cuando la tangente lo encuentra» (`op.descubrir`) solo se ven los c que ya pasó. A y B también
  se arrastran sobre la curva (marco con `customData.pizarra.manija.valorMedio`), sin cruzarse ni salir de la ventana;
  si el eje x era automático, al arrastrarlos queda fijo. Los campos del panel con `arrastra` se actualizan con la manija.
  **Matemática 3 → Cálculo de integrales paso a paso** (`integrales`; las funciones terminan en `Nt` y usan los árboles y
  renglones de los límites, `Lm`): el nodo `{ k: "I", a, v, plan }` es una integral pendiente y `{ k: "U", … }`, algo
  escrito en la variable nueva de una sustitución. Primero `planNt` busca el camino completo más corto (con memoria y
  hasta `PASOS_NT` pasos) entre `tablaNt`, `potenciaNt`, `repartirNt` (suma y constante), `trigoNt` (identidades),
  `sustituirNt`, `partesNt`, `racionalNt` (división, fracciones simples, completar el cuadrado) y `trigSustNt`; después `cadenaNt` lo
  escribe renglón por renglón, cada nota con el color de lo que aplica. Si por partes vuelve la integral del principio,
  `ciclicaNt` la despeja como una ecuación. La variable de la sustitución es t (luego w y z): u y v quedan para partes.
  En la sustitución trigonométrica la variable es θ (y adentro, w): el nodo `U` lleva `trig` (sen, cos, tg y θ en x) y
  `volverTrigNt` deshace antes los ángulos dobles.
  Con «Desde» y «Hasta», `definidaNt` busca con `singularesNt` dónde la función no está acotada: si no hay ninguno,
  `barrowNt` aplica la regla de Barrow a la primitiva; si los hay, o un límite es ±∞, separa la integral para que cada
  parte tenga un solo extremo impropio y `limiteNt` la resuelve con el motor de límites (`desarrollarLm`); si ese motor
  no puede, `limiteNumNt` reconoce el límite de cada término. El valor absoluto (`raizAbsNt` pasa antes √(x²) a |x|) y
  las funciones por tramos van por `piezasNt`, que corta donde cambia la fórmula: `defTramosNt` suma las partes e
  `indefTramosNt` arma una primitiva por tramos con las constantes que la hacen continua. `exactoNt` escribe un número en
  forma exacta. Sin primitiva, `aproximaNt` usa Simpson (o la integral de Gauss, si corresponde); `sinElementalNt` solo
  dice «está demostrado» en los casos conocidos. El resultado se controla derivándolo numéricamente (y la definida, con
  Simpson): si no coincide o no hay plan, la fila da error. La ∫ es el
  ítem `{ integral: true, alto, desde, hasta }` (`medidasIntF`); `entera` en un ítem tachado hace que una sola raya
  atraviese la ∫, los exponentes y las fracciones. En los enunciados, un párrafo con `its` se dibuja con esos ítems en
  lugar de su `texto`. `aleatorioIntegrales` arma la práctica según `tecnica`, `tipoIntegral` y `cantidad`
  («Todas» no incluye la sustitución trigonométrica ni el valor absoluto, para no cambiar los ejercicios de cada semilla).
  **Matemática 3 → Área entre curvas** (`areaCurvas`, `generarAc`; las funciones terminan en `Ac`): una función y el eje x, o
  dos. `datosAc` busca las intersecciones con `cerosNt` y las despeja con `ecIg` (el de las inecuaciones): valen los
  nodos exactos del despeje que coinciden con la búsqueda numérica, y los que no verifican la ecuación se descartan por
  escrito. Sin `op.a` y `op.b`, el intervalo va de la primera a la última. Después lo parte donde cambia la que está
  arriba o la fórmula (`tramosAc`, sobre `piezasNt`: valor absoluto y tramos). `resolverAc` escribe el desarrollo:
  intersecciones, cuál está arriba (con un valor de prueba), cada área como integral de «la de arriba menos la de abajo»
  y la suma. `integralAc` usa `primitivaNt` y `barrowNt`, y no repite la primitiva si la función es la misma o la
  opuesta de otra parte; si hay un extremo impropio o no hay primitiva, `definidaNt`. Cada valor se compara con Simpson.
  Si algún punto no tiene forma exacta, todo va aproximado. `dibujarAc` pinta las regiones (polígonos debajo de los ejes
  y las curvas) y ubica los nombres donde no se pisan. En la práctica, `aleatorioAc` fija también `a` y `b`.
  **Matemática 3 → Integral por definición** (`integralDef`, `generarRs`; las funciones terminan en `Rs`): la integral
  definida de un polinomio de grado 3 o menos como lím Sₙ con n → ∞. `leerRs` usa la lectura de las integrales y pide
  coeficientes y límites racionales, con a < b. `resolverRs` escribe Δx, xᵢ = a + i · Δx, f(xᵢ) (con el cuadrado y el cubo
  de un binomio si a ≠ 0), Sₙ y el límite. Con L = b − a, f(xᵢ) = Σ dⱼ iʲ/nʲ y Sₙ = Σ Kⱼ/nʲ⁺¹ · Σ iʲ: se reemplazan las
  fórmulas de Σ 1, Σ i, Σ i² y Σ i³, cada n del denominador se reparte con un factor de la fórmula y quedan 1 + 1/n y
  2 + 1/n. `op.extremo`: «der» (i de 1 a n) o «izq» (i de 0 a n − 1, con n − 1 y 2n − 1 en las fórmulas). El resultado se
  compara, en fracciones exactas, con la primitiva del polinomio; `op.barrow` agrega la verificación con `definidaNt`.
  `aleatorioRs` arma la práctica según `gradoRs` (lineal, cuadrática, cúbica) y `cantidad`. En todas las integrales, si
  un límite es una fracción la ∫ es más alta, para que los dos límites no se pisen.
  **Matemática 3 → Sumas de Riemann** (`riemann`, `generarRiemann`): una función y el intervalo [a; b] (con π, se escribe
  π: `textoPiR`). [a; b] se divide en n subintervalos de ancho Δx = (b − a)/n (escrito como fracción si no es un
  decimal corto) y sobre cada uno va un rectángulo de altura f(cᵢ), con cᵢ en el extremo izquierdo, el punto medio o
  el derecho, o el mínimo o el máximo de f en el subintervalo (sumas inferior y superior, muestreando: `sumaRiemannR`).
  Los rectángulos van encima de la cuadrícula y debajo de los ejes y la curva (amarillos; rojos los que quedan debajo
  del eje x, que restan) y, cuando son muy finos, sin borde. Debajo: Δx, Sₙ = Σ f(cᵢ) · Δx y la integral como su límite,
  la suma término a término (con más de 6, los tres primeros y el último), Sₙ comparada con la integral (Simpson con
  4000 subintervalos: `integralR`, escrita exacta si es un decimal corto o una fracción chica) y, opcional, una tabla
  con n = 1, 2, 5, … 1000. f tiene que estar definida en todo [a; b]. n (1 a 200) se cambia con el deslizador o con
  **«▶ Aumentar n»** (`ui.animar` con `entero`, que ahora también sube): n crece de forma geométrica hasta 200 en
  unos 6 s y toda la animación es un solo Ctrl+Z.
  **Matemática 3 → EDO de primer orden** (`ecDif`, `generarEd`; las funciones terminan en `Ed`): cada fila es y′ = f(x; y) o
  M dx + N dy = 0, con una condición inicial optativa (`cond`, «y(0) = 2»). `leerEd` la lee; `resolverEd` prueba los
  métodos de `METODOS_ED` (`sep`, `lin`, `hom`, `ber`, `exa`; el orden es ese, y en M dx + N dy = 0, si ya es exacta, va
  justo después de separables) y devuelve el desarrollo del primero que llega, o solo el pedido en `op.metodo`. Homogénea y Bernoulli
  terminan en `separablesEd` y `linealEd`; una no exacta busca μ(x) o μ(y). Las integrales las hace el motor de «Cálculo de
  integrales» (`…Nt`), con sus pasos y notas. x es la variable (la real, x o t, se pone al escribir); y, y′, dx, dy, C, K
  y ± son símbolos: nodos `{ k: "c", c, ref: { v, libre } }` que los constructores no evalúan (`libreLm`) y que
  `ordenLibreLm` ordena en los productos. Al dividir por algo que se anula, `singularesEd` agrega las soluciones
  constantes que se pierden. Antes de dibujar, `controlEd` deriva numéricamente la solución y la compara con la ecuación en varios puntos
  (con condición inicial, también y(x₀) = y₀): si no coincide, no se dibuja y la fila lo avisa. En las implícitas, el
  recuadro encierra toda la igualdad. `aleatorioEd` arma las ecuaciones de la práctica desde su solución o su tipo, y
  solo da las que `resolverEd` resuelve.
  **Matemática 3 → EDO de segundo orden** (`ecDif2`, `generarE2`; las funciones terminan en `E2` y usan las `…Ed`): cada fila es
  una ecuación con y″ y, optativas, dos condiciones (`cond`, «y(0) = 1, y′(0) = 2» o en dos puntos). `leerE2` la lee y,
  si es lineal, separa a(x), b(x), c(x) y g(x); `claseE2` dice si es de coeficientes constantes o de Cauchy-Euler
  (también si está multiplicada por algo). `homogeneaE2` propone e^(rx) o x^r, resuelve la característica
  (`raicesE2`, con `metodoFormula`) y devuelve y₁, y₂ y el wronskiano. Para la solución particular, `terminosE2` escribe g como suma de
  c · xᵖ · e^(αx) · cos o sen(βx): si se puede, `indeterminadosE2` (una propuesta por cada par α, β, multiplicada por xˢ si
  ya es solución de la homogénea; los coeficientes son formas lineales `{ A: 2, B: −1 }`); si no, `variacionE2`, con las
  integrales de `integralEd`. `sistemaE2` resuelve los sistemas de A, B… y de C₁ y C₂, de a una incógnita o de a dos por
  Cramer. Las que no tienen y van por `reducirE2`: w = y′, `resolverEd` con la ecuación ya leída (`fila.leida`) y otra
  integral; y″ = f(x) se integra dos veces. `op.metodo` puede pedir uno. `controlE2` deriva numéricamente la
  solución, la reemplaza en la ecuación con varios valores de C₁ y C₂ y comprueba las condiciones: si no cumple, no se
  dibuja y la fila lo avisa. No se resuelven las no lineales donde aparece y (y · y″ = (y′)²).
  **Matemática 3 → los demás temas del programa** (las funciones terminan en `C3`): cada uno se declara con
  `temaC3(tipo, {…})`, que arma el panel en `GEN_NM` a partir de los métodos (`mets`), los datos de cada método (`datos`), los campos,
  el lector (`leer`, que corta con `fallaIo`), el dibujo (`generar`), la práctica (`azar` y `enun`) y los ejemplos (`ej`). Usan los árboles y las
  sumas de términos `{ c, f }` de Cálculo de integrales (`aEx`, `masEx`, `porEx`).
  **Álgebra**: `normC3` deja la forma normal (junta potencias, sen² + cos² = 1, raíces exactas), `potC3` eleva (con `potC3.pos`, las letras
  que son ≥ 0, como r y ρ), `subC3(E, v, G)` reemplaza, `raicesC3` busca ceros en un intervalo, `nC3`/`xC3` reconocen y escriben valores exactos
  (fracciones, raíces, múltiplos de π y de e) y `exC` escribe una expresión.
  **Cuentas que se comparten**: `limC3` (usa el cálculo de límites), `integralC3` (una integral definida, con Cálculo de integrales),
  `primitivaC3` e `iterC3(H, f, V)`, que resuelve integrales iteradas de adentro hacia afuera; `V` es la lista `{ v, a, b }`. Si no hay primitiva, el
  resultado es numérico y se escribe con ≈.
  **Gráficos**: en el plano, `ejesNm` con `pintaC3` para rellenar; en el espacio, `ejes3C3(H, D, dibujar)`, que junta caras (`G.sup`), líneas
  y puntos y los dibuja de atrás para adelante según `op.giro` y `op.altura`. `marcoC3` y `quietoC3` dan ventanas que no se mueven mientras
  se arrastra un punto.
  **Varias variables**: `regionC3` lee una región tipo I, tipo II o polar; `invierteC3` la describe con el orden cambiado (despeja los bordes con
  `invC3` y los compara con cortes numéricos; puede dar varias partes). `limCaminoC3` calcula el límite por un camino; la decisión de que un límite doble
  existe se apoya, además, en valores de f sobre circunferencias cada vez más chicas.
  **Matemática 4** (cálculo numérico; todas las funciones terminan en `Nm`, los paneles están en `GEN_NM`). Usa la base de
  Matemática 5: `hojaIo`, `fallaIo`/`tratarIo`, `leerExIo` (se le agregaron tg, arctg, senh, cosh y erf) y `evNm` para evaluar. Cada
  tema tiene su lector (`leer…Nm`, que devuelve `{ error, fila }` o los datos ya resueltos) y su dibujo.
  **Gráficos**: `ejesNm(H, D, dibujar, manijas)` dibuja los ejes y registra las manijas; cada una dice qué opción cambia (`k`), su
  eje (`x`, `y`, `xy`), paso y límites, y `moverNm` escribe el valor nuevo en `op` o en la lista de puntos de la fila. Mientras
  se arrastra, `op.ventanaNm` deja fija la ventana. `logNm` es la curva en escala logarítmica (`marca`: la iteración que se
  mira, de `marcaNm`), `mapaNm` pinta regiones y `calorNm` los mapas de calor.
  **Valor inicial** (`edoNum`, `estabEdo`): `leerEcEdoNm` acepta una ecuación, un sistema o una de orden 2 (la pasa a
  sistema); `pasoEdoNm` da un paso de cada método de un paso y `resolverEdoNm` recorre, con los multipaso arrancados con Runge-Kutta 4. Sin
  solución exacta, la referencia es Runge-Kutta 4 con un paso mucho más chico.
  **Sistemas** (`sistIter`, `sistDirectos`): `leerSisNm` lee las filas; `matTNm` arma T y c, y `radioNm` el radio espectral.
  **Autovalores** (`autovalores`): `potenciaNm`, `qrNm` (Gram-Schmidt). **Aproximación** (`minCuad`, `aproxFun`): `legNm`, `chebNm`,
  `serieNm` y `familiaNm`; los coeficientes salen por integración numérica.
  **No lineales** (`sistNoLin`): `iteraSnlNm` hace las iteraciones; `raicesSnlNm` busca todas las raíces de la ventana desde una
  grilla y `llegaNm` pinta las cuencas. Como tardan (unos 0,5 s la primera vez), `memoNm` las guarda mientras no cambien las ecuaciones.
  **Contorno y derivadas parciales** (`contorno`, `edp`): los valores en la malla son siempre los del método elegido; no se
  corrige nada cuando es inestable, porque esa es la idea del deslizador de λ o σ.
  **Matemática 5** (investigación operativa; todas las funciones terminan en `Io`, los paneles están en `GEN_IO`, los
  ejemplos en `ejemplosIo` y `ejemplosIo2`, y los enunciados en `enunciadosIo2`). Los errores de lectura se lanzan con `fallaIo(mensaje, fila)` y `tratarIo` los convierte en
  `{ error, fila }`. `hojaIo` lleva lo que se escribe de arriba abajo (`H.t` título, `H.p` frase, `H.b` renglones, `H.g` tabla
  con `grillaIo`).
  **Programación lineal** (`plGrafico`, `simplex`, `dualPL`, `sensibPL`): `leerPLIo` lee el modelo (fila 0, el objetivo; las
  demás, restricciones) con fracciones exactas. `estandarIo` arma la forma estándar (sᵢ holgura, eᵢ exceso, aᵢ artificial,
  con el número de la restricción; una irrestricta es x′ − x″; con bᵢ < 0 se multiplica por −1) y `simplexIo(P, metodo, elige)`
  devuelve todas las tablas y el estado (`optimo`, `noacotado`, `infactible` o `espera`). La fila Z lleva −cⱼ y entra la más
  negativa; sus coeficientes son `{ m, c }`, m · M + c. Al minimizar se maximiza −Z (`op.minimo: "directo"` solo cambia los
  signos que se muestran, `vistaZIo`). Después de varias iteraciones degeneradas se usa la regla de Bland. `elige` es el paso a
  paso: `op.pivotes` guarda «x1>s2» y «fin», y `porQueNoIo` explica por qué un pivote no sirve (`zonaSimplexIo` en el panel).
  `sensibleIo` invierte B y da los precios sombra; `analizarIo`, los rangos de cada cⱼ y bᵢ (`rangoIo`: los Δ con u + Δ · v ≥ 0);
  `dualIo`, el dual según la tabla de conversión. `graficoPLIo` busca los vértices y `dibujarGrafIo` dibuja; `op.nivel` (0 a
  100) mueve la recta Z = k.
  **Transporte** (`transporte`): `inicialIo` (noroeste, costo mínimo, Vogel) y `mejorarIo` (uᵢ, vⱼ, Δᵢⱼ y el ciclo de
  `cicloIo`); el eslabón muestra los mismos Δ como suma de los costos de cada ciclo. Si faltan básicas se agregan ceros sin formar ciclos. Una ruta
  prohibida cuesta `M_IO` y se escribe «M» (`costoTxIo`); para maximizar se usa máx − p. **Asignación** (`asignacion`):
  `hungaroIo`, con las líneas de `lineasHunIo` (teorema de König). **Redes** (`cpm`): `leerRedIo` calcula los tiempos,
  `capasIo` ubica los nodos en capas (los arcos largos pasan por nodos de paso) y `probRedIo` da la probabilidad del plazo.
  Los modelos de práctica salen de `modeloAzIo`, que elige la solución y los precios sombra y de ahí arma b y c, y comprueba el
  tipo de solución con `simplexIo`.
  **Optimización no lineal** (`optUna`, `optVarias`, `lagrange`, `numUna`, `numVarias`, `kkt`, `penaliza`): una función se
  lee con `leerExIo` y pasa a una suma de términos (`aEx`: coeficiente y factores con su exponente), que se deriva
  (`derExIo`), se evalúa (`enEx`) y se escribe (`itsExIo`); `leerPNLIo` lee la función y las restricciones. Los puntos se
  buscan numéricamente desde muchos inicios fijos y `reconIo` reconoce después los enteros, las fracciones y a√b/c: lo que no
  reconoce se muestra con ≈. Los extremos se clasifican con los menores principales (`definidaIo`) o la hessiana orlada.
  `leerKktIo` prueba los casos de la holgura complementaria (hasta 6 desigualdades). Los métodos numéricos están en
  `MET_UNA_IO`, `MET_VAR_IO` y `MET_RES_IO`; `op.iter` (0 a 100) elige hasta qué iteración llega el gráfico.
  `recordarIo` guarda la última lectura de las que tardan más.
  **Más de programación lineal** (`convexos`, `basicas`, `simplexDual`, `karmarkar`, `cuadratica`): `leerConvexoIo` asegura que
  el conjunto es convexo si cada condición es g ≤ 0 con g lineal o cuadrática convexa; si no, busca dos puntos cuyo punto
  medio quede afuera, y si no los encuentra dice que no se pudo decidir. `cuadraticaIo` resuelve las condiciones de KKT con
  la fase 1 del simplex y entrada restringida; si la regla se traba, prueba otra entrada (búsqueda con retroceso).
  `karmarkarIo` hace Karmarkar (exige su forma: A · X = 0, suma 1, centro factible y óptimo 0) y el escalamiento afín.
  **Unidad 4** (`geometrica`, `dinamica`, `dinContinua`, `entera`, `viajero`): `geometricaIo` resuelve el sistema de
  ortogonalidad y normalidad y, si el grado de dificultad no es 0, maximiza la función dual. `dinamicaIo` arma las tablas de
  cada etapa hacia atrás (`MET_DIN_IO`). `leerEnteraIo` hace ramificación y poda o agrega cortes de Gomory con fracciones
  exactas (hasta 14). `viajeroIo` compara la heurística con el óptimo (todas las rutas, hasta 9 ciudades).
  **Redes e inventarios** (`redes`, `inventario`): `leerArcosIo` lee «1-2: 7; 1-3: 8», `ubicarIo` ubica los nodos en capas y
  `grafoIo` dibuja, con los arcos que pasarían sobre un nodo curvados. `redesIo` tiene Prim, Kruskal, Dijkstra, Floyd y Ford y
  Fulkerson. `inventarioIo` lee los datos como «D = 100; K = 100» (`MET_INV_IO`).
  En los paneles donde los datos dependen del método, `porMetodoIo` guarda los de cada uno en `op.otras`. Los ejercicios al
  azar pasan por `azarIo`, que repite hasta que el problema se pueda leer y el resultado sea razonable.
  **Matemática 3 → Serie de Taylor** (`taylor`, `generarTaylor`; las funciones terminan en `Ty`): f y, en naranja, su
  polinomio de Taylor en x₀. `op.n` (1 a `N_MAX_TY` = 15) cuenta los términos distintos de cero, no el grado, para que
  cada paso del deslizador agregue algo; si f es un polinomio y no quedan más, se dice que Pₙ = f. Los coeficientes no
  se calculan derivando: `serieTy` evalúa el árbol de f (`Lm`) con series truncadas (recurrencias para el cociente, la
  potencia, exp, ln, sen y cos, arctg) hasta el grado que haga falta (`GRADO_MAX_TY` = 60), con memoria por función y
  x₀ (`terminosTy`). Cada número es `{ v, x }`: el decimal y, si se puede, el exacto, una suma de `SumaC` por
  potencias de «átomos» (e, π, ln(2), sen(1)); si queda larga (`MONOS_TY`) o no es exacta, sigue con decimales y ≈. f sale de
  `funcionTy` (el árbol pasado a JavaScript por `jsTy`; por tramos, `funcionLimite`, y x₀ tiene que estar adentro de un
  tramo). Debajo: la fórmula, Pₙ con f⁽ᵏ⁾(x₀)/k! y simplificado (el último término, en naranja; un denominador de más
  de 9 cifras queda como factorial), f(x), Pₙ(x) y el error en `op.xe`, y, opcional, una tabla. n se cambia con el
  deslizador o con **«▶ Agregar términos»** (`ui.animar` con `entero` y `lineal`: el mismo tiempo para cada término;
  con `entero` solo se redibuja cuando cambia el valor); x₀ y x se arrastran sobre la curva (marco con
  `customData.pizarra.manija.taylor`). No se calcula el radio de convergencia.
  **Matemática 1 → Funciones → Recta horizontal (inyectividad)** (`rectaH`, `generarRectaH`): la prueba de
  la recta horizontal. Una función (`funcionLimite`) y, opcional, su dominio (`leerRestriccion`: `[0, ∞)`, `x ≥ 1`;
  se cruza con los tramos de la función: `cruzarTramosRH`). Se grafica f y la recta y = k; cada punto donde la recta
  corta el gráfico (`cortesRH`: cambios de signo de f − k con bisección, sin contar los saltos, y tangencias, como x²
  con k = 0) lleva una cruz y una guía de trazos hasta el eje x, con su nombre debajo (x₁, x₂...). La recta va verde
  si corta en un punto, roja si corta en dos o más y azul si no corta (los tres colores se eligen en «Color de la recta», `ui.colores`,
  con la paleta de las filas: `op.colorUno`, `op.colorVarios` y `op.colorNinguno`); si contiene un tramo del gráfico (f constante),
  ese tramo se resalta y son infinitos puntos. Debajo: la definición de inyectiva y de la prueba, los cortes con sus
  valores (exactos si son decimales cortos o fracciones chicas, si no ≈ con 3 decimales), f(x₁) = f(x₂) = k con
  x₁ ≠ x₂ y la conclusión: si alguna recta horizontal corta dos veces (`inyectivaRH` prueba primero k «lindos», para
  que el contraejemplo se escriba con números exactos; si la recta de ahora ya sirve, usa esa), f no es inyectiva.
  Con «Contraejemplo con tabla de verdad» (`op.tablaCE`), como en el análisis de funciones: «Para x₁ = a, x₂ = b,
  se tiene:» y los renglones de f(a) = f(b) → a = b (`tablaCERH`, `tablaRH`): con f, con la fórmula reemplazada
  (`sustituirRH`, solo si no es por tramos) y con los valores, y debajo V → F: F. Si la recta contiene un tramo, el
  contraejemplo son sus extremos. Es en tiempo real: si la recta de ahora corta dos o más veces, el contraejemplo
  son sus dos primeros cortes (x₁ y x₂) y cambia al moverla; si corta una vez o ninguna, es el de `inyectivaRH`. Con
  cortes aproximados («Para x₁ ≈ −0,581, x₂ ≈ 2,581») la tabla va con los nombres, f(x₁) = f(x₂) → x₁ = x₂, sin la
  fórmula reemplazada.
  Todo es numérico, en la ventana del gráfico. k se cambia con el deslizador (`ui.parametro` con `conSigno`: acepta 0
  y negativos), con la manija «k» a la derecha de la recta (`manijas`, marco con `customData.pizarra.manija.rectaH`)
  o con **«▶ Barrer el gráfico»** (`ui.animar` con `lineal`: de abajo hacia arriba a velocidad pareja, de a un paso,
  en 7 s; un solo Ctrl+Z).
  **«Valores exactos» en cálculo** (`op.exacto`, apagado por defecto; límite, derivada, valor medio, Riemann y recta
  horizontal). Lo numérico se calcula igual que siempre y después `exactarLimite`, `exactarDerivada`, `exactarValorMedio`,
  `exactarRiemann` o `exactarRectaH` cambia cada número por su valor exacto (con la aritmética de los complejos,
  `ARIT_EX_C`). `formulaExL` lee la fórmula y da su valor y su derivada exactos en un punto (y resuelve un 0/0 simple con
  las derivadas); un cero hallado por bisección pasa por `reconocerL`, que propone candidatos (racionales, soluciones de
  ecuaciones de segundo grado, también en x², y ⁿ√(a/b)) y **solo acepta uno si, reemplazado, da exactamente 0**: el
  parecido decimal no alcanza. La integral es exacta para polinomios de grado hasta 5 (regla de Boole). Lo demás
  (logaritmos, exponenciales, funciones por tramos, ángulos no notables, expresiones de más de 24 caracteres) queda con decimales
  y ≈ (`igualL`). Las tablas con h → 0 y n → ∞ van siempre en decimales. Los textos con raíces se miden con `medirL`.
  `funcionLimite` acepta coeficientes irracionales (√2·x), que `analisis.js` no lee.
  Los generadores con `reutilizar: true` (este, la derivada, el teorema del valor medio, las sumas de Riemann, la recta horizontal, «Dibujar y transformar», donde se cambia f con trazos encima, y «Transformaciones (gráfico)», donde se arrastra el avance) no
  tiran el dibujo entero en cada redibujo: `reutilizar`
  deja tal cual los elementos que no cambiaron (ejes, números, curva, cuadrícula: Excalidraw no los vuelve a pintar
  ni a mandar a la sala) y los que cambiaron toman el id de uno viejo del mismo estilo, con una versión más y sin su
  `index` (si conservara el del viejo, al deshacer quedaría a su altura: el tramo coloreado debajo de la curva). Así
  un arrastre deja unos pocos elementos borrados en vez de cientos y no se traba con escenas grandes. El ancla va
  siempre con id nuevo, porque el panel y la mano reconocen un redibujo cuando cambia el ancla.
  Uno de los generadores de Matemática 1 genera una recta real con intervalos (fracciones, π, √, ∞, uniones). Se inserta como elementos nativos agrupados
  (flecha, marcas, rayado, corchetes/paréntesis y textos), así que se sincroniza
  con la sala y se puede editar. Las opciones quedan en `customData` del grupo:
  al seleccionar la recta con el panel abierto, se regenera en vivo. Con el panel
  cerrado, al seleccionar un dibujo generado se abre su panel (solo cuando la
  selección pasa a otro dibujo; se desactiva en Preferencias → «Abrir la
  herramienta al seleccionar un dibujo», activada por defecto; el interruptor es
  otro `OPS` en el submenú Preferencias del build, `assets/index-*.js`). Escape
  cierra el panel de generadores y el de Hojas A4, salvo que haya algo encima
  (selector de color, menú, diálogo de Excalidraw, texto o línea a medio hacer).
  Los elementos se crean en orden de "dibujo" (útil para animar la escena, por
  ejemplo con excalidraw-animate): recta y graduación (más el marco de la
  referencia); luego, por cada conjunto, su línea en la referencia y, por cada
  intervalo, sus extremos escritos y el intervalo (signo izquierdo, rayado de
  izquierda a derecha, signo derecho); por último la operación y su resultado.
  La recta tiene un estilo alternativo, "Líneas": cada conjunto es una línea
  horizontal de su color por encima de la recta (una altura por conjunto), con
  puntos llenos/vacíos en los extremos y flecha hacia ∞.
  El mismo panel tiene un segundo generador, **Funciones**: cada fila es una
  función anónima de JavaScript (`x => x**2 - 3`, con `Math` disponible sin
  prefijo) que se grafica sobre ejes cartesianos con cuadrícula, dominio y rango
  configurables. Las curvas son elementos `line` (muestreo + Douglas-Peucker) que
  se cortan en asíntotas, saltos y puntos no definidos. Cada función puede
  tener un dominio propio (desigualdad o intervalos) donde se grafica, con los
  extremos marcados como punto lleno (incluido) o vacío (excluido). También puede
  tener valores de x a marcar: antes de su curva se dibujan, por cada valor,
  líneas de trazos grises desde los ejes y una cruz del color de la función en
  (x, f(x)), simulando el graficado manual con tabla de valores. El código de las
  funciones se ejecuta en la página y viaja dentro del dibujo (`customData`) a
  las otras ventanas de la sala.
  Con un gráfico seleccionado aparece debajo una barra con la **mano** (arrastrar lo
  desplaza; la rueda o dos dedos hacen zoom), alejar, acercar y volver a la vista
  original. Durante el gesto se dibuja en un lienzo propio encima de la pizarra y al
  terminar se redibuja una sola vez: es un solo paso de Ctrl+Z. Las otras ventanas de
  la sala lo ven moverse en vivo: por el canal de la cámara (`grafico-vista`) se les
  manda solo la vista, unas 15 veces por segundo, y cada una la dibuja encima del
  gráfico hasta que llega el definitivo. La vista se guarda en `opciones.vista`, sin tocar los ejes
  escritos en el panel (si se cambian, se descarta). El tamaño del dibujo no cambia.
  Un tercer generador, **Lógica proposicional**, arma tablas de verdad de expresiones
  de lógica proposicional: se elige la cantidad de variables (1 a 5) y sus
  nombres, y cada fila es una expresión (¬ ∧ ∨ ⊻ → ↔, con equivalentes en ASCII
  como `~ & | -> <->`). Agrega columnas intermedias en el orden en que se
  resuelve, puede clasificar cada expresión (tautología, contradicción,
  contingencia) o dejar vacías las columnas calculadas para completar.
  También simplifica cada expresión (Quine-McCluskey sobre la tabla: forma
  normal disyuntiva o conjuntiva mínima) y dibuja su circuito de
  interruptores (∧ en serie, ∨ en paralelo; →, ↔, ⊻ y las negaciones de
  expresiones compuestas se reescriben antes, con De Morgan), con interruptores
  abiertos/cerrados o con espacios en blanco con la variable escrita.
  **Demostraciones con ∀ y ∃** (`demoCuant`; las funciones terminan en `PQ`): lógica de predicados sin conjunto.
  La fila es A ⇒ B, A ⇔ B (dos partes) o premisas ∴ tesis; la lee `leerPQ` (predicados p(x) o r(x, y), proposiciones p,
  constantes a, b, c; «:» alcanza hasta ⇒ o el cierre del corchete). `contraejemploPQ` busca primero un universo de 1 a 4
  elementos con las premisas V y la tesis F: si existe, se dibuja con su tabla. Si no, `demostrarPQ` busca la demostración con
  profundidad creciente: `saturar` aplica P.U., P.E., M.P., M.T., S.H., S.D... a lo que se tiene y `armar` arma la meta de atrás
  para adelante (G.U., G.E., adición, conjunción); si no alcanza, `resolver` separa en casos una disyunción, toma una
  constante arbitraria, supone el antecedente o niega la tesis (absurdo). **G.U. solo vale con una constante de P.U.** que no
  esté en un supuesto abierto y de la que no dependa una de P.E. que quede en la fórmula (`libre`, `genericas`): no aflojar esas
  condiciones, porque se «demostrarían» cosas falsas. `limpiar` saca los renglones que no se usan y nombra las constantes en
  orden. Los casos van en columnas, cada una hasta la tesis; la opción «Dejar las justificaciones para completar» pone
  una línea en su lugar. Con cuantificadores que no usan su variable puede no encontrar la demostración: lo avisa.
  **Álgebra de Boole** usa las mismas variables en notación de Boole
  (`AB + A'C`, `⊕`, `⊙`) o por índices (`m(1, 3, 5)`, `M(0, 2)`): tabla de
  verdad, formas canónicas Σm y ΠM, mapa de Karnaugh (hasta 4 variables,
  agrupando unos o ceros, con los grupos de colores, partidos si dan la vuelta)
  y la simplificada. Dibuja el circuito lógico de la expresión escrita y/o de
  la simplificada con una sola entrada por variable: una línea vertical por
  variable (y por su negada, que sale de un NOT), puntos en las bifurcaciones
  y saltos donde dos cables se cruzan sin unirse.
  El cuarto, **Conjuntos**, hace cálculos de teoría de conjuntos sobre un
  universo finito (por extensión) o ℕ, ℤ, ℚ, ℝ. Cada fila es un conjunto por
  extensión (`{1, 2, ..., 10}`), por comprensión (una función de JavaScript
  que recibe cada elemento de U y devuelve verdadero o falso, `x => x % 2 == 0`;
  los conjuntos de filas anteriores se usan como funciones: `x => A(x) && !B(x)`)
  o una operación con las filas anteriores (∪ ∩ − Δ, complemento `A'`, ×,
  `P(A)`, paréntesis). Con la opción «Aplicar una función a los elementos»
  (apagada por defecto) cada fila tiene un campo «Elementos»: la función que se
  aplica a cada elemento, como función anónima (vacío = la identidad): con
  `x => 2*x` queda `{2x / x ∈ ℕ}`, con `x => x**2` y `x => x <= 6`, `{x² / x ∈ ℕ ∧ x ≤ 6}`; las
  imágenes de un conjunto infinito se calculan a medida que se recorre U.
  Cada conjunto se escribe por extensión con un límite de
  elementos y puntos suspensivos; los universos infinitos se recorren en orden
  (ℚ por altura |p| + q, hasta 20000 elementos), y en ℝ los conjuntos que no
  se pueden listar se escriben por comprensión.
  **Diagramas de Venn** (`GEN.venn`) dibuja 2, 3 o 4 conjuntos (círculos; con 4,
  elipses giradas) dentro de un rectángulo que es el universo, con el nombre de cada
  uno junto a su contorno. Cada fila es un dato `expresión = número`: cardinal de un
  conjunto (`|A| = 23`, también `n(A)`), de una intersección (`|A ∩ B| = 11`, que
  incluye la zona común), de cualquier expresión (`∪ ∩ − Δ '`, con `y`, `o`, `sin`,
  `pero no` como sinónimos; ∩ antes que ∪, − y Δ), de una zona (`solo A`,
  `solo A y B`, `A y B pero no C`, `los tres`, `ninguno`) o del universo (`U = 38`);
  `solo A = x` le pone nombre a una zona. Cada zona (máscara de bits de los conjuntos
  que la contienen) es una incógnita y cada dato una ecuación lineal; se resuelve por
  sustitución (ecuaciones con una sola incógnita, en el orden de las filas: son los
  pasos que se escriben, `|R| = 23 ⇒ y = 23 − 3 − 9 − 5 = 6`) y lo que queda por
  eliminación de Gauss. Avisa en la fila si un dato no cierra (zonas negativas, no
  enteras, sumas que no coinciden) y en la última si faltan datos; `GEN.venn.avisos(op)`
  devuelve esos avisos y el importador de soluciones los agrega a los suyos (cualquier
  generador puede definir `avisos`). «Planteo» escribe en cada zona su dato o su
  variable y «Resuelto» los valores. Para imprimir en blanco y negro, cada contorno
  tiene un trazo distinto (lleno, rayas, puntos, rayas grueso); los colores son
  opcionales. Los números de cada zona van en el punto más alejado de sus bordes
  (muestreo en una grilla). Opciones (`op`):
  `nombres` ("A, B, C", 2 a 4), `filas` ([{ texto }] o, desde un `solucion.json`,
  también strings), `variables` ("x, y, z, w, v, t": nombres para las zonas sin
  dato, primero las de un conjunto, después las de dos, tres..., la de afuera al
  final), `mostrar` ("planteo" | "resuelto"), `tamano` ("chico" | "medio" |
  "grande"), `tamTexto` (S, M, L, XL), `fuente` ("normal" | "mano" | "codigo"),
  `cardinales` ("no" | "datos" | "todos": `|A| = 23` en lugar del nombre),
  `trazos` ("distintos" | "iguales"), `colores`, `datos` (lista de datos),
  `referencias` (qué zona es cada variable), `ecuaciones` (las del planteo),
  `pasos` (la resolución, solo en «Resuelto»), `variableYValor` (`x = 6` en la zona),
  `textos` ("derecha" | "debajo": dónde van datos, referencias y ecuaciones; la
  resolución va siempre debajo) y `titulos` («Diagrama de Venn»).
  El quinto, **Relaciones**, define conjuntos finitos y relaciones binarias
  `R ⊆ A × B` por extensión (`{(1, a), (2, b)}`) o por comprensión
  (`(x, y) => x < y`, pudiendo usar conjuntos `A(x)` y relaciones `R(x, y)` de
  filas anteriores). Cada relación se dibuja como gráfico cartesiano, diagrama
  sagital y grafo dirigido (con lazos y flechas curvas si están los dos
  sentidos); opcionalmente escribe dominio, imagen y propiedades (reflexiva,
  simétrica, antisimétrica, transitiva, con contraejemplos). «¿Es función?» (`esFuncion`)
  revisa los pares que no están en A × B, la existencia y la unicidad y, si es función,
  dice si es inyectiva, sobreyectiva y biyectiva (`funcionTipo`).
  **Estructuras** define operaciones binarias por fila (`x * y = x + y - 3`,
  con el conjunto en «en»; el símbolo es lo que está entre las dos variables)
  y desarrolla ley de composición interna, asociatividad, conmutatividad,
  neutro, inverso y la distributividad de la primera sobre la segunda: título,
  definición general, la expresión original (sin cuantificadores) y los
  reemplazos con la definición, sin resolver. En
  cada paso se reemplazan todas las operaciones de más adentro (operandos
  compuestos entre paréntesis), hasta que no queda ninguna. Con «Resolver»
  (por defecto) cada propiedad sigue hasta decidir si se cumple: los miembros
  se desarrollan (distributiva, términos semejantes) y se comparan, con
  contraejemplo si no son iguales; en el neutro y el inverso se despeja e (o x',
  con e ya reemplazado) operando en ambos miembros con tachado, factor común y
  división (con la condición, x ≠ −1); con e elevado a una potencia se igualan
  los coeficientes de cada potencia de x. La L.C.I., el neutro y el inverso se
  controlan en el conjunto (ℕ desde 1, ℕ₀, ℤ, ℚ, ℝ, con ⁺ o sin elementos:
  ℝ − {−1}) con justificación o contraejemplo, y con las cinco propiedades
  marcadas cierra con la clasificación (semigrupo, monoide, grupo abeliano).
  Solo resuelve definiciones polinómicas (se puede dividir por números; `x/y`,
  `sin`, `|x|` quedan sin resolver, con un aviso). Es `analizarEst`. En
  «Practicar» (`aleatorioEstructuras`) los ejercicios están elegidos para que la
  resolución llegue a resultados variados (grupo en ℝ − {a} o ℚ − {0}, monoide,
  semigrupo sin neutro, sin L.C.I., no asociativa, terna con distributiva que se
  cumple o no), fijan la conmutativa y «Resolver», y el enunciado pide además
  indicar qué estructura es.
  **Combinatoria** resuelve un cálculo por fila (`6 V 2`, `6 C 2`, `P 5`,
  `3 VR 2`, `4 CR 2`, `PR 6; 3, 2`): nombre, fórmula general, reemplazo con
  factoriales y resolución paso a paso, simplificando
  (`6 · 5 · 4! / 4!`, tachando lo que se cancela) o desarrollando los
  factoriales completos; fracciones con barra o en una línea, pasos uno
  debajo de otro o en un renglón (cálculos exactos con BigInt, hasta 30!).
  **Expresiones combinatorias** resuelve por fila una expresión o una igualdad a
  verificar (`V^4_3 + 3V^4_2 = V^5_3`, `C(5, 2)`, `(5 2)`, `P_5`, `8!/6!`): definición
  de cada número combinatorio, cuentas dentro de los factoriales, propiedad
  `n! = n · (n − 1)!` tachando lo que se simplifica, `0! = 1`, desarrollo de los
  factoriales y las cuentas de a una (también con fracciones); en una igualdad
  resuelve cada miembro y los compara (✓ o ✗ dibujados). Notación `V⁴₃`, `V₄,₃` o
  `V(4, 3)` y, opcional, el número combinatorio (n sobre k).
  Con una incógnita (una letra minúscula: `V^x_2 = 30`, `C^x_{x-2} = 10`,
  `P_{x+1} = 6P_{x-1}`) resuelve la ecuación: condición (natural, k ≤ n...),
  simplificación de ambos miembros, división por lo que no puede ser 0,
  polinomio, resolvente con bifurcación o factor común (o probando valores),
  descarte de las raíces que no cumplen la condición, `S = {…}` y verificación.
  Una generalización como `V^k_3 + 3V^k_2 = V^{k+1}_3` queda como identidad (0 = 0).
  **MCM y MCD** toma una lista de números por fila (`12, 18, 30`), los
  descompone en factores primos con la tabla de divisiones sucesivas, escribe
  cada factorización y calcula el MCD (comunes con el menor exponente) y el
  MCM (comunes y no comunes con el mayor exponente).
  **Identidad de Bézout** toma dos números naturales por fila (`252, 198`), hace el
  algoritmo de Euclides y escribe el mcd como `a · s + b · t`: despejando los restos y
  sustituyendo hacia atrás (un paso por renglón: reemplazar, distributiva, agrupar, con la
  nota de cada paso en su color) y/o con la tabla del algoritmo extendido (q, r, s, t), con
  verificación.
  **División de polinomios** toma una división por fila (`(2k² + 13k + 18) : (k + 2)`) y la
  hace con el divisor en la caja y el cociente debajo, paso a paso hasta el resto; al final
  escribe dividendo = (divisor)(cociente) + resto.
  **Explorar paso a paso** (`explorar`): quien lo usa elige cada paso. El motor es `app/explorador.js`
  (`window.__pizarraExplorador`, también se puede usar con `require` en Node), sin nada de dibujo. Tiene su propio lector
  porque `leerExprLm` hace cuentas al leer, y acá no se puede: los árboles quedan como se escribieron, con racionales
  exactos (BigInt) y los paréntesis como sumas anidadas. `op.acciones` es la lista `{ a, d, en }` (qué, con qué, en qué
  lugar) y `desarrollar` rehace todo desde la fila. Hay tres clases de acciones: `REGLAS` (transforman un nodo; `sitios`
  busca dónde valen), `OPS` (propiedad uniforme; `leerOperacion` entiende «sumar 2 en ambos miembros») y `GLOBALES`
  (toda la relación: intercambiar, casos del valor absoluto, producto igual a 0). Para agregar una propiedad alcanza con
  sumarla a `REGLAS`. `probar` compara cada regla con números antes de ofrecerla: si no conserva el valor, no aparece.
  `signo` decide si cambia el sentido de una desigualdad; si no lo sabe, la operación se rechaza. `reescribir` acepta un
  renglón si los miembros valen lo mismo o si A′ − B′ = k · (A − B) con k constante (es numérico: no es una demostración).
  `OPS.funcion` aplica una función cualquiera: `estudiar` la evalúa en unos 1.300 puntos (solo de un lado del 0 si se
  sabe el signo de los miembros) para ver si es creciente, si repite valores y si hay lugares donde no existe.
  `cierre` arma el cartel final con lo que quedó pendiente. En el panel, `ui.zona` permite que un generador arme una parte
  propia, y `op.pasosPropios` evita que `dosPasosDistF` agregue el renglón del medio, que acá ya es un paso.
  `reserva` (`[ancho, alto]`) es para los dibujos que crecen con el uso: al insertarse buscan ese lugar libre y, en una
  hoja A4, al crecer bajan lo que tienen debajo.
  **Inecuaciones generales** (`inecGeneral`; las funciones terminan en `Ig`) toma cualquier inecuación en una variable.
  `motorIg` reconoce los tipos con método propio y los dibuja con su generador (`generarAbs`, `generarInecuaciones2`,
  `generarRacionales`, `generarExponenciales`, que devuelven la `y` final); el resto va a `desarrolloIg`, sobre los árboles
  de los límites (`…Lm`): `condsIg` y `dominioIg` (condiciones de existencia), `cerosIg`, el signo en cada intervalo
  (`signoEnIg`) y `barrerIg`, que arma el conjunto. `ecIg` despeja los ceros (polinomios, sustitución, logaritmos, raíces,
  módulos, trigonométricas) y siempre se compara con la búsqueda numérica de `cerosNumIg`: un candidato que no anula a f se
  descarta, y un cero que el despeje no encontró se agrega con ≈. El signo justo en un borde sale de `signoPtIg`, no de
  `numLm` (√ de −1e−16 da NaN). Con sen, cos y tg se trabaja en un período (`periodoIg`) y `enredarIg` junta los extremos.
  El mismo método se elige en los otros tipos con `op.metodo` (`"propio"` o `"tabla"`): `conTablaIg` decide fila por fila
  (las ecuaciones con valor absoluto y la plantilla no van por la tabla), `generarPorTablaIg` la dibuja y `erroresTablaIg`
  da sus avisos. En las exponenciales con n en ℕ se agrega el final de `resolverExponencial` (los naturales y la verificación).
  **Inecuaciones racionales** (`racionales`): una fracción lineal/lineal contra un número la resuelve
  `leerInecuacionRacional`; las demás (fracciones en los dos miembros o sumadas) van a `racionalVariasF`, que reduce a una
  sola fracción con los pasos de las generales (`restarMiembroIg`, `unaFraccionIg`). Si quedan dos factores lineales usa la
  regla de los signos (`A/B`, o `k/(A·B)`, siempre estricta); si no, o si se canceló un factor y quedó su restricción,
  devuelve `{ general: true }` y la dibuja `generarInecGeneral` con el método general. `motorIg` no toma esas últimas.
  **Inecuaciones exponenciales** (`exponenciales`; las funciones terminan en `Ex`) toma una inecuación por fila con la
  incógnita una sola vez y en un exponente (`1 − (1 − 0,01)^n ≥ 0,9`, `3 · 2^(2x − 1) − 5 < 91`, `5/2^n < 0,01`).
  `leerMiembroEx` arma un árbol; `plegarEx` hace las cuentas entre números, de adentro hacia afuera (un renglón por
  nivel); `despejarEx` saca de a una las operaciones que rodean a la incógnita y, en la potencia, `potenciaEx` iguala
  las bases si hay una común (`baseComunEx`: 4ˣ ≥ 8 → 2²ˣ ≥ 2³) o aplica logaritmo (log o ln); con el exponente sigue
  `despejarEx`. Los números son los racionales exactos de las sucesiones; después del logaritmo el otro miembro sigue
  exacto (`S.its`) y se aproxima una sola vez, al final. «Conjunto»: ℕ, ℕ₀ o ℝ («Auto»: ℕ con n, m o k; ℝ con otra
  letra). En los naturales, `naturalesEx` comprueba el borde con la cuenta exacta cuando no es muy larga, y la
  verificación usa los decimales que hagan falta para que se vea la diferencia. No van raíces, el número e ni la
  incógnita repetida.
  **Sucesiones aritméticas y geométricas** toma por fila los datos (`a0 = 200, r = 3`,
  `a2 = 10; a5 = 80`; `r` geométrica y `d` aritmética, como en Argentina) y, en
  «Calcular», lo que se pide: `a1`, `a6`, `an`, `S6`, `S∞`, inecuaciones como
  `an > 100000` o `Sn ≤ 5000` y ecuaciones como `an = 486`. Calcula la razón (con dos
  términos) y el primer término, y resuelve cada pedido paso a paso con la nota antes
  del paso (fórmula general en su renglón y después los reemplazos; la nota y lo
  aplicado en el mismo color; sumar y dividir en ambos miembros explícito, con
  lo que se cancela tachado); las inecuaciones con potencias con logaritmos (o igualando exponentes) y la
  suma de una aritmética con la resolvente, y termina en los naturales con verificación
  (racionales exactos con BigInt). Primer término a₁ o a₀ (opción).
  **Inducción matemática** toma por fila el término general de una sucesión
  (`5^(n − 1)`, `2n − 1`, `1/(n(n + 1))`; potencias con `^`, `²` o `ⁿ`, factorial
  con `!`) y, en «Suma», la fórmula de la suma de los n primeros términos
  (`1/4(5^n − 1)`, que se lee (1/4)·(5ⁿ − 1)). Escribe la igualdad a demostrar
  con los primeros términos (las potencias quedan como `5²`, opcional), el paso 1
  (n = 1, con las cuentas de a una y la marca dibujada), la hipótesis de
  inducción (n = k, en un recuadro) y el paso 3 (n = k + 1), con llaves sobre los
  k primeros términos y el término k + 1, y la flecha «Aplicar hipótesis de
  inducción» al renglón donde se reemplazan por S(k) (lo lineal en k se
  simplifica: `5^((k + 1) − 1)` pasa a `5^k`). Con «Resolver el paso 3»
  (activada por defecto) sigue trabajando el miembro izquierdo hasta llegar a
  S(k + 1), con el miembro derecho repetido sin tocar en cada renglón (tal como
  quedó al reemplazar n = k + 1: el izquierdo termina con «Escribir k + 2 =
  (k + 1) + 1» si hace falta), la nota antes de cada
  paso, la marca y «por inducción, vale para todo n ∈ ℕ». Estrategias
  (`resolverInd`): si S es c·(…) se reescribe a(k + 1) = c·(a(k + 1)/c) y se saca
  factor común c; si es (…)/d, se multiplica y divide a(k + 1) por d y se suman
  las fracciones; con potencias b^(k+m) (también con un polinomio en k delante,
  como (k − 1)·2^(k+1)) se llevan a la misma potencia, se saca factor común, se
  suma y las b del coeficiente pasan a la potencia (producto de potencias de igual
  base: 2·2^(k+1) = 2^(k+2)); con (−1)^k todo se lleva a la potencia de −1 de
  S(k + 1) ((−1)^(k+1) = −(−1)^(k+2)), se saca factor común y lo de adentro se
  resuelve como polinomio (los coeficientes quedan como están escritos, por
  ejemplo k(k + 1)/2, para poder sacar factor común (k + 1)); con potencias en el denominador (1/2^k, (k + 2)/2^k)
  se llevan al denominador más grande, se suman las fracciones y se simplifica; con
  polinomios, factor común (lo que queda se factoriza según S(k + 1)) o
  desarrollar y sumar los términos semejantes; con k en el denominador, común
  denominador, sumar, factorizar el numerador y simplificar; con potencias por
  una fracción con k en el denominador (sumas telescópicas como
  Σ k·2^k/((k + 1)(k + 2)) = 2^(n+1)/(n + 2) − 1), común denominador, sumar, el
  numerador se resuelve con las potencias y se simplifica; con factoriales,
  factor común (k + 1)! y m·(m − 1)! = m!. Cada renglón se controla con números
  (k = 1…9, fracciones exactas): si alguno no da lo mismo, o no hay estrategia
  (por ejemplo con dos potencias con k en un mismo término, como 2ⁿ·3ⁿ), se corta y queda «(El resto queda para completar a
  mano)». Si la
  fórmula no vale para algún n de 1 a 8, lo avisa debajo de la fila.
  También demuestra divisibilidad (`pasosDivInd`): la expresión en el término y
  `divisible por 3` en «Suma» (o `4^n − 1 divisible por 3`, `3 | 4^n − 1` en el
  término). Por defecto («Divisibilidad: P(k) ⟶ P(k + 1)», `pasosDivPropInd`) se
  escribe la proposición abierta P(n): ∃k ∈ ℤ / f(n) = d·k; el paso 1 reemplaza
  P(1), hace las cuentas en el miembro izquierdo, divide por d en ambos miembros
  (tachado) y verifica k entero; el paso 2 (P(k) ⟶ P(k + 1), con flecha dibujada)
  escribe la hipótesis P(k): ∃p ∈ ℤ / f(k) = d·p (recuadro) y la tesis
  P(k + 1): ∃q ∈ ℤ / f(k + 1) = d·q, y la demostración parte de la hipótesis:
  multiplica ambos miembros por bᵅ (la potencia que más crece), distributiva,
  producto de potencias de igual base, exponente como en P(k + 1), suma o resta
  en ambos miembros lo que falta, semejantes, escribe el izquierdo como en
  P(k + 1), factor común d y «= d(entero)» (sin potencias, suma f(k + 1) − f(k)).
  Desigualdades (`pasosDesInd`): en el término `2^n > n^2` (o `2^n > n^2, n ≥ 5`,
  `n! > 2^n para n ≥ 4`; el n inicial también en «Suma»: `n ≥ 5`). El lado que
  crece más (n! o una potencia c·b^(αn + β)) va a la izquierda (si hace falta se
  da vuelta la desigualdad); el otro es un polinomio o una potencia. P(n) con
  la desigualdad; paso 1 con P(n₀) y las cuentas en los dos miembros; paso 2
  P(k) ⟶ P(k + 1): desde la hipótesis multiplica ambos miembros por bᵅ (o por
  k + 1, definición de factorial) y queda f(k + 1) > M·g(k); «Falta ver que
  M·g(k) ≥ g(k + 1)»: la diferencia (polinomio) se desarrolla, se escribe con
  factor común k (Horner: k(k − 2) − 1) y se acota de a una operación desde
  k ≥ n₀; se suma g(k + 1) en ambos miembros (tachado) y por transitividad
  queda la tesis. Con g potencia se compara M con Bᵞ. Si alguna cota da
  negativa (3ⁿ > n² desde n = 1) o los dos lados son polinomios, queda para
  completar a mano.
  La otra forma de divisibilidad («Desarrollar f(k + 1)», `pasosDivInd`): paso 1 con las cuentas y «= 3·1»; hipótesis f(k) = 3q, q ∈ ℤ (en un
  recuadro) con la potencia de mayor crecimiento despejada (sumar/restar el
  resto en ambos miembros, tachado); paso 3 con potencias de igual base
  (4^(k+1) = 4·4^k), la hipótesis reemplazada, la distributiva, los semejantes y
  el factor común d (sirve con varias potencias, como 11^(n+2) + 12^(2n+1) por
  133, y con un polinomio, como 3^(2n+2) − 8n − 9 por 64). Sin potencias
  (n³ + 2n) se desarrolla f(k + 1) y se agrupa f(k). Cada renglón se controla
  con BigInt (q = f(k)/d); si lo que sobra no es múltiplo de d (n³ − n por 6),
  queda para completar a mano. Los
  exponentes son un ítem propio de `dibujarBloqueF` (`{ sup: [...] }`, más chico
  y subido), que también admite el miembro izquierdo como ítems y llaves por
  encima de los términos (`arriba`).
  **Números complejos** define un número por fila en forma binómica
  (`3 + 4i`), par ordenado (`(3; 4)`, con punto y coma), polar (`[5; 53,13°]`, `5∠30°`) o
  trigonométrica (`5(cos 30° + i sen 30°)`), u operaciones entre filas
  (`z₁ · z₂`), o expresiones con números escritos ahí mismo y potencias de
  exponente entero (`1/(1 + i)`, `(2 + i)^2`, `i^7`) o fraccionario
  (`(1 + i)^(1/2)`, `z₁^(-2/3)`, `^0,5`; `pasosPotenciaFracC`). Con exponente
  p/q (irreducible, q ≤ 12) escribe los q valores con De Moivre y los dibuja
  (los que no son el principal, de trazos); la fila y las operaciones que
  siguen toman el valor principal (k = 0), que depende del rango elegido para
  el argumento (`valoresFracC`). Escribe el pasaje a las formas elegidas paso a paso (módulo con
  `√(a² + b²)`, argumento con `arctg(b/a)` y el ajuste según el cuadrante, o el
  ángulo directo si está sobre un eje; `H.eje` también cuenta como del eje, con ≈,
  un resultado que solo por el redondeo no da 0 en una parte: `(3 + 4i)/[5; 53,13°]`,
  `a = ρ · cos φ`...) y las operaciones en forma binómica (distributiva,
  conjugado) y/o polar. Regla general de todos los generadores: la distributiva entre dos
  sumas entre paréntesis va en dos pasos, `(a + b)(c + d) = a(c + d) + b(c + d) = …`. El
  renglón del medio y sus flechas los agrega `dosPasosDistF` (en `dibujarBloqueF`) cuando la
  nota del paso siguiente dice «distributiva» o «Resolver los productos»: un generador nuevo
  solo escribe el producto y el desarrollo. En un cociente, el numerador y el denominador
  avanzan a la par, un paso por renglón. Opcionalmente grafica el plano complejo: cada número
  como vector desde el origen, el arco de su argumento φ (con la lista de
  ángulos debajo, y φ₃ = φ₁ ± φ₂ en productos y cocientes) y el paralelogramo
  de sumas y restas.
  Con «Valores exactos» (`op.exacto`, apagado por defecto; también en las raíces
  n-ésimas) las cuentas no pasan por decimales. `herramientasC` suma a `H` la
  aritmética (`H.mas`, `H.por`, `H.div`, `H.raiz`, `H.pot`, `H.cos`...): la de
  siempre (`ARIT_DEC_C`) o la exacta (`ARIT_EX_C`). Un valor exacto es un entero,
  una `SumaC` (Σ racional · Π pᵉ, con BigInt; escritura única y cerrada para las
  cuatro operaciones, con el inverso racionalizado) o una `RaizC` (c · ⁿ√x, para
  las raíces anidadas que no se simplifican: √(4 + 2√2)). Los dos tipos tienen
  `valueOf`: se comparan y grafican como un número, pero **las cuentas nuevas
  tienen que ir con `H`**, porque `a * b` da un decimal. Seno y coseno son
  exactos en los múltiplos de 15°; con los demás ángulos, con π o si la expresión
  se hace demasiado larga (`MAX_TERM_C`, `MAX_GRUPO_C`), la cuenta sigue en
  decimales y se escribe con ≈. En el gráfico, los valores exactos largos se
  rotulan aproximados. `evaluar(s, A)` acepta la aritmética y raíces con índice
  (`√[3](2)`).
  **Geometría analítica → Cónicas** y **Cuádricas** (`conicas`, `cuadricas`; comparten `generarGA`, y las funciones
  terminan en `GA`): una ecuación de segundo grado por fila, en x, y o en x, y, z, sin términos cruzados (con xy,
  `leerEcuacionGA` da error: habría que rotar los ejes). `leerExprGA` arma el árbol, `polGA` lo pasa a polinomio con
  coeficientes `fr` y `canonicaGA` devuelve `C = { tipo, sq, orden, lin, c, R, D }`, de donde salen los pasos
  (`piezasGA`), el nombre (`nombreGA`), los elementos (`elementosGA`), las secciones (`cortesGA`) y el gráfico. Si los
  cuadrados están solo en el segundo miembro, los pasos usan la canónica de B − A = 0 (`alReves`), para que los signos
  sean los de los renglones escritos. Las cónicas también se dan por sus datos (`leerDatosGA`: centro y radio, centro y
  un punto, foco y directriz, vértice y foco, focos y a). `op.parabola`: `"2p"` (p = distancia del foco a la directriz)
  o `"4p"` (p = distancia del vértice al foco). Las curvas y la superficie las dibuja `G.fondo` dentro de
  `dibujarGraficoV`; `G.rectas` acepta `trazos` (directriz, ejes, asíntotas).
  **Geometría analítica → Espacio euclidiano y normado** (`euclideo`, `generarEuclideo`): los vectores y, después de
  «→», lo que se pide (`PIDE_EN`: producto, norma, distancia, ángulo, Cauchy-Schwarz, triangular, paralelogramo,
  Pitágoras, otras normas). También la demostración de los axiomas del producto escalar y de las normas 1, 2 e ∞ en ℝⁿ
  (`axiomas`), y las bolas unitarias. `op.productoEN`: u · v o ⟨u; v⟩.
  **Simplificación paso a paso** (en Lógica proposicional, Teoría de conjuntos
  y Álgebra de Boole, cada una con su notación) usa un mismo motor de leyes:
  definiciones (→, ↔, ⊕, −, Δ), doble negación, De Morgan, dominación,
  identidad, idempotencia, complemento, absorción, factor común, consenso y
  distributiva, en ese orden de preferencia. Cada renglón es la expresión
  actual con la ley que se le aplica a la derecha, en un color; en el renglón
  siguiente, lo que cambió va en ese color (el motor marca el subárbol que
  reemplaza cada ley y la escritura sale en tramos marcados o no). Nombres de
  las leyes: «Ley de De Morgan», «Ley de involución», «Inversa distributiva
  (factor común)», «Ley de complemento», «Ley de identidad», etc. Cada paso se verifica con la tabla de verdad. Aclara que es solo un
  ejemplo y que puede haber simplificaciones más cortas. El consenso se aplica
  solo si acorta (quita un término o agrega uno que absorbe a otro) y se
  escribe en un paso o desarrollado con leyes básicas (identidad,
  complemento, distributiva, absorción); eso se elige en «Configuración
  avanzada», una sección plegable del panel (`ui.avanzado`).
  **Plantillas** no se parametriza: se marcan definiciones fijas de
  uso frecuente (relaciones binarias: reflexiva, simétrica, transitiva,
  antisimétrica, arreflexiva, asimétrica, atransitiva; estructuras
  algebraicas: L.C.I., asociativa, neutro, inverso, conmutativa,
  distributiva; funciones: inyectiva, sobreyectiva, biyectiva, creciente,
  decreciente, las que nombran A o B como doble implicación
  `f: A → B es ... ↔ ...`; sucesiones aritméticas y geométricas: definición,
  término general, término n conociendo aₖ, suma de los n primeros, distancia
  y razón (una fórmula escrita como `r = √[n−1](aₙ / a₁)` se dibuja con la
  raíz como línea, el índice como texto aparte y el radicando como fracción);
  combinatoria: las fórmulas de permutaciones, variaciones y
  combinaciones, simples y con repetición) y se insertan como texto, una debajo de otra, con el nombre a
  la izquierda y la fórmula alineada. La pertenencia a R se puede escribir
  `(x, y) ∈ R` o `x R y`, y los dos operadores de las estructuras
  algebraicas se eligen (por defecto `*` y `+`); las de combinatoria con
  repetición se escriben `VR` o `V'`. Cada una de esas opciones se muestra
  debajo de las casillas de su grupo, bajo el mismo título (`opciones` del grupo
  en `PLANTILLAS`).
  Todos los gráficos llevan un título (opción «Títulos», activada por
  defecto): «Tabla de verdad», «Circuito de interruptores», «Mapa de
  Karnaugh», «Circuito lógico», «Gráfico cartesiano», «Diagrama sagital»,
  «Grafo dirigido», «Recta real» y «Gráfico de funciones». Los circuitos de
  la expresión simplificada lo aclaran: «Circuito de interruptores
  (simplificado)», «Circuito lógico (simplificado)».
  Todos los generadores (salvo Plantillas y Expresiones combinatorias, que ya
  escribe «Demostrar que…» / «Resolver…») tienen la opción «Redactar el
  enunciado (datos y lo que se pide)»: arriba del dibujo se escribe la consigna
  armada con las filas y las opciones marcadas, por ejemplo «Factorizar el
  polinomio P(x) = 6x² − 7x − 3: a) con la fórmula cuadrática; b) completando
  el cuadrado…» o «Dado el razonamiento p → q, ¬q ∴ ¬p, determinar si es
  válido…». Cada redacción está en `ENUNCIADOS` (Sucesiones usa la suya, por fila).
  Los de Matemática 2 la dibujan ellos (`enunciadoDibujado`), con las matrices y los
  sistemas: «Dadas las matrices: … Calcular: a) …», «Resolver el siguiente sistema…»; en ellos viene
  activada (en una solución importada, no).
  Los exponentes compuestos (`5^(n-1)`, `x^-1`) se dibujan como un texto aparte, más
  chico y subido (`dibujarEnunciado` / `renglonEn`).
  Las fracciones de la consigna (`(x + 1)/(x − 2)`) se dibujan con la raya: `itemsEn` lee la cadena y la pasa a
  items, y `renglonesItsEn` la corta en renglones. No toma como fracción la barra de «tal que» (la última suelta
  de una llave y la que sigue a un ∃); `1/2x` es (1/2)x, como en los desarrollos.
  Cada generador se define en el objeto `GEN` (contenido, opciones del panel y
  función de dibujo); el dibujo guarda en su primer elemento las opciones y su
  distancia al origen, para regenerarlo en el mismo lugar.
  El botón «Ejemplos ▾» de cada generador abre un menú con varios conjuntos de
  ejemplos, cada uno con su nombre y lo que inserta (en Inducción, uno por cada
  caso que sabe resolver el paso 3, y todos juntos). Al elegir uno se carga su
  contenido (lo demás del contenido vuelve a lo predeterminado, así no quedan
  filas del ejemplo anterior), se mantiene el aspecto elegido y se inserta como
  dibujo nuevo. Se maneja también con el teclado (flechas, Enter, Escape). Los
  conjuntos están en `EJEMPLOS` (`{ nombre, descripcion, op }` por generador).
  En Matemática 2 (salvo los grafos) cada ejemplo dice además en qué dimensión
  es: ℝ², ℝ³ o ℝⁿ en los vectores, rectas, planos y sistemas (según sus
  incógnitas), el orden de las matrices dadas (2×3) o Pₙ en los polinomios. No se escribe a mano: sale
  de leer las filas del ejemplo (`DIMENSION_EJ`, `dimensionEj`).
  Modo «Practicar»: todos los generadores salvo Plantillas tienen arriba dos
  pestañas, «Resolver» (se escribe lo que se resuelve) y «Practicar» (un ejercicio
  al azar). Al practicar se elige una semilla (cinco letras y números; vacía = una
  al azar, con el dado se pide otra) y la dificultad (Fácil, Media, Difícil), y
  «Insertar ejercicio» inserta el enunciado con la resolución oculta («Ocultar la
  resolución (solo el enunciado)»; al desmarcarla se dibuja la resolución). El
  enunciado empieza con «Ejercicio de práctica (semilla S0, dificultad difícil).»
  mientras las filas sean las que dio la semilla. La misma semilla con la misma
  dificultad da siempre el mismo ejercicio: el azar es un mulberry32 sembrado con
  el generador, la dificultad, la versión y la semilla (`azarConSemilla`), así que
  si se cambia una receta de forma que cambien los ejercicios hay que subir la
  `versionPractica` de ese generador (Inducción, Raíces n-ésimas, Combinatoria,
  Funciones, Razonamiento deductivo, Factorización, Análisis de funciones, Estructuras e Inecuaciones racionales van por la 2), y así no cambian los
  ejercicios de los demás;
  `VERSION_PRACTICA` es la de todos. Un generador puede sumar opciones a la práctica con
  `opcionesPractica` ([[clave, título, valores]]; en Reglas de derivación, la regla y la cantidad de
  funciones; en Integral por definición, el tipo de función y la cantidad; en Cálculo de integrales, la técnica, el tipo (indefinidas, definidas o impropias) y la cantidad; en Área entre curvas, el tipo de región; en EDO de primer orden, el tipo, si se pide la solución general o con condición inicial, y la cantidad; en EDO de segundo orden, lo mismo, con sus tipos; en programación lineal, modelo o problema, el objetivo y el tipo de solución; en los demás temas de Matemática 5, el método o el tipo de problema; un cuarto elemento `true` parte los botones en renglones): se eligen debajo de la dificultad, `aleatorio` las recibe en su tercer argumento, son parte
  de la semilla y se escriben en el enunciado. Cada generador tiene su `aleatorio(azar, dificultad)`
  (`aleatorioRecta`, `aleatorioBoole`...), que devuelve las filas y, si hace
  falta, opciones que fija el ejercicio (el universo en Conjuntos, las variables
  en Lógica y Boole, si se agrupan unos o ceros, par o terna en Estructuras); esas
  opciones están en `contenido`, para que «Restablecer» no las cambie. Las recetas
  descartan los ejercicios que no sirven para practicar, con el mismo análisis que
  usa el generador: funciones de Boole constantes o que no se simplifican,
  conjuntos vacíos o iguales a U, datos de Venn que no se despejan de a una zona,
  relaciones vacías o con demasiados pares para dibujar. Lo que se dibuja (tabla,
  mapa, circuitos, diagramas, propiedades) sigue saliendo de las opciones del panel.
  Con un dibujo generado seleccionado, al final del panel (debajo de la ayuda) está
  «Animar…», que muestra «Exportar animación»: guarda un `.excalidraw`
  para el Animador (el fork de excalidraw-animate): el enunciado y después la
  resolución paso a paso, con «Pausa entre pasos» (en segundos, se recuerda) antes de
  cada paso. Cada elemento lleva su duración en el id (`-animateDuration:N`, a 33 ms
  por letra y 400 px/s para los trazos, como los ayudantes del Animador), el primero
  de cada paso la pausa (`-animateDelay:N`), y el primero y el último de cada paso se
  llaman «paso N» y «fin paso N» (`customData.name`, para colgarles audios o
  disparadores). «Copiar animación» pone lo mismo en el portapapeles (como lo copia
  Excalidraw, `excalidraw/clipboard`; si el navegador no deja usar el portapapeles
  moderno, con `execCommand("copy")`) para pegarlo en el Animador en modo edición: al
  pegar, Excalidraw les da ids nuevos a los elementos, así que la duración y la pausa
  también van en `customData.animateDuration` y `customData.animateDelay`, que el
  Animador lee cuando el id no las tiene. Al exportar los ids se renuevan (con las referencias entre
  elementos), se sueltan del marco y se quita `customData.pizarra`. Los pasos: si el
  generador los marca con `nuevoPaso()` (Combinatoria, División de polinomios y todo
  lo que se escribe con `dibujarBloqueF`, el renglonador de Expresiones combinatorias,
  Inducción, Complejos, Análisis y otros: juntan lo de cada paso y lo agregan en
  orden, primero la nota, después las marcas sobre el renglón anterior que preparan
  el paso, como los corchetes del factor común, las flechas de la distributiva o la
  de «Aplicar hipótesis de inducción», y después el renglón; en la división, la nota,
  el término del cociente, la resta y el resto parcial), cada elemento guarda su paso en
  `customData.pizarra.paso`; el enunciado se marca con `customData.pizarra.enunciado`
  (los dibujos insertados antes necesitan «Redibujar»). Si no, `pasosPorRenglones`
  arma un paso por renglón: junta los elementos cuyas alturas se pisan; los trazos
  chatos (subrayados, barras de fracción) y las barras finas al costado de varios
  renglones se suman al renglón que les toca, y los textos más chicos que el
  principal son índices de su renglón o, separados a la derecha, notas, que van con
  el paso que sigue en el orden de dibujo.

- Hojas A4 (`app/hojas.js`), para armar material que se va a imprimir (por ejemplo,
  solucionarios): en el menú de Generadores, sección «Impresión» → «Hojas A4». «Agregar
  hoja» crea un marco (frame) nativo con proporción A4 (vertical o apaisada) llamado «Hoja N», a la
  derecha de la última (la primera, en el centro de la vista sin taparse con lo que ya
  hay). Escala: al 100 % la hoja mide una A4 a 96 ppp (794 × 1123) y el texto M sale de
  unos 15 pt; al 80 % (predeterminada) mide 1,25 veces más y el texto M sale de unos
  12 pt. Los márgenes (arriba, abajo, lomo y afuera, en mm; predeterminados 20, 20, 25
  y 15) y el doble faz (el lomo va a la izquierda en las hojas impares y a la derecha
  en las pares) se guardan en `customData.pizarraHoja` de cada marco, así los ve toda
  la sala. Las guías de los márgenes no son elementos: se dibujan en una capa encima
  del lienzo, así que no se mueven ni se imprimen. Lo que toca una hoja y se sale del
  área útil se marca en rojo y el panel lo lista («Ver» lo selecciona). «Aplicar a
  todas» pasa la escala, los márgenes y el doble faz del panel a las hojas existentes;
  «Renumerar» las numera por su lugar (por filas, de arriba abajo y de izquierda a
  derecha). «Insertar hoja después» agrega una hoja vacía justo después de la
  seleccionada (o de la hoja de lo seleccionado), con su tamaño y sus márgenes: ocupa el
  lugar de la siguiente, cada una de las que siguen pasa al lugar de la que le sigue
  (con su contenido, así se respeta el acomodo en filas), la última se corre a la
  derecha y todas suben un número; con doble faz, como cambian de par a impar, su
  contenido se corre con el área útil para seguir al lomo (lo mismo al insertar hojas
  con «Repartir en hojas»). Ctrl+Z lo deshace en un paso. «Imprimir / PDF» exporta cada hoja como SVG con la exportación de
  Excalidraw (recortada al marco, en tema claro, con fuentes e imágenes incrustadas;
  entran los elementos que tocan la hoja y no están en otro marco, aunque no estén
  enganchados al marco), las arma en un iframe con `@page` A4 sin márgenes (una página
  por hoja, opcionalmente numerada) y abre el diálogo de impresión, desde donde se
  imprime o se guarda como PDF (papel A4, márgenes «Ninguno», escala 100 %). El
  «Título» del panel es el nombre que propone el PDF. Requiere un cambio en el build
  (`assets/index-*.js`): `window.__pizarraAPI=this.api,` pasa a ser
  `window.__pizarraAPI=this.api,window.__pizarraSvg=xE,` (`xE` es la `exportToSvg`
  interna, la que usa «Exportar imagen» → SVG; el nombre cambia si se recompila). Los
  ids de cada SVG llevan un prefijo por página, porque los recortes de los marcos usan
  el id del marco y se pisarían entre hojas.
  Orientación: las hojas nuevas pueden ser apaisadas, y «Girar hoja» pasa las hojas
  seleccionadas de vertical a apaisada o al revés. Una hoja apaisada se imprime girada
  90° a la izquierda dentro de una página vertical, para encuadernarla con las demás: su
  borde de arriba va al lado izquierdo del papel (el lomo en las hojas impares) y sus
  márgenes se reparten según ese giro. Si el centro de la vista cae en una hoja, los
  generadores insertan el dibujo nuevo dentro de ella: al comienzo del área útil o 8 mm
  debajo de lo que ya tiene, enganchado a su marco (al redibujarlo sigue enganchado).
  «Repartir en hojas» corta lo seleccionado en renglones (lo que se superpone en
  vertical va junto; los grupos propios y el texto de sus contenedores no se separan),
  deja en su hoja lo que entra en el área útil y pasa el resto a las hojas siguientes,
  al comienzo de su área útil. Usa las hojas siguientes si están vacías; si no, inserta
  hojas nuevas después y corre a la derecha, con su contenido y renumeradas, las que
  siguen. El grupo común a toda la selección (un dibujo de los generadores) se parte en
  un grupo por hoja y deja de estar vinculado a su generador. Lo que anuncia lo que
  sigue (una nota escrita arriba de su renglón, un título, un subtítulo (en gris, de color o subrayado) o un texto
  que termina en «:») no queda solo al pie de la hoja, y los grafos y los gráficos de vectores
  no se parten (`customData.pizarra.junto`, ver `marcarFigura`). Los circuitos tampoco, ni se separan
  de su título; uno más alto que la hoja se achica entero hasta que entre (`achicarCircuitos`).
  La línea vertical o la llave que acompaña los pasos de un desarrollo (una homográfica, las
  propiedades de una estructura) uniría todo lo que abarca: si pasa de media hoja no cuenta
  para armar los renglones y se corta, con un tramo en cada hoja (`separarGuias`).
  Los generadores, insertados dentro de una hoja, se acomodan a su ancho
  (`anchoPara`, que `aplicar` les pasa como `op.anchoHoja`, sin guardarla): las notas que
  no entran al costado van arriba de su renglón, y las consignas y las frases largas
  siguen en otro renglón. Una cuenta más ancha que la hoja también sigue abajo, desde el
  «=» y empezando con su signo (`cortarCuentaF`); lo que no se puede cortar (una matriz,
  un vector, un renglón con flechas) va con la letra más chica (hasta 12 px con el texto
  en M o más grande) y, si hace falta, corrido a la izquierda, debajo del primer miembro.
  Si no entran los dos miembros de una ecuación, se achica todo el desarrollo
  (`tamBloqueF`). Con lo que todavía se pasa (`acomodarEnHoja`, sobre el dibujo ya hecho):
  las partes que van una al lado de la otra (las cuentas y el gráfico, los diagramas de una
  relación; `APILAR`) pasan abajo, los textos y las notas largas siguen en otro renglón, y
  el resto (una tabla, una recta, un gráfico) se achica, a lo sumo al 40 % de su tamaño. En valor absoluto y
  en las inecuaciones las notas van arriba de cada renglón (`op.apretar`). Una tabla de
  verdad muy ancha puede no entrar igual: se marca en rojo.
  El gráfico de funciones se dibuja directamente más angosto y guarda ese ancho en su ancla
  (`datos.anchoHoja`), así la mano mueve y hace zoom sobre las mismas medidas.
  Cabecera y pie de página: «Crear cabecera y pie» agrega dos marcos especiales
  («Cabecera» y «Pie de página», con `customData.pizarraBanda`) del ancho del área útil
  del papel y del alto elegido (predeterminados 15 y 12 mm), arriba de la Hoja 1. Se
  arman con un contenido inicial (el título y una línea; una línea y «Hoja {n} de {total}» centrado)
  y se dibujan con las herramientas de la pizarra. Se repiten en todas las hojas, salvo
  en la primera si está marcada «Sin cabecera ni pie en la primera hoja (portada)»: se
  descuentan del área útil (con 4 mm de separación), en la pizarra se ven como una imagen
  tenue en cada hoja (generada con la misma exportación a SVG, en segundo plano) y al
  imprimir se pegan en cada página. Siguen al papel: en una hoja apaisada quedan sobre su
  borde derecho, girados. En sus textos, `{n}` se reemplaza por el número de hoja,
  `{total}` por la cantidad de hojas y `{titulo}` por el título del panel. Con pie de
  página, el número centrado de «Numerar las páginas» no se agrega.
  Cabeceras por parte: «Cabecera nueva desde esta hoja» copia la cabecera de la hoja
  seleccionada (o la que se está mirando) en un marco nuevo arriba de ella, con
  `pizarraBanda.desde` = el id de esa hoja; vale desde esa hoja hasta la anterior a la
  próxima cabecera con `desde` (así un cuadernillo lleva una cabecera por trabajo
  práctico). Sigue a su hoja aunque se inserten o se renumeren hojas; se quita borrando
  su marco. Lo mismo vale para el pie. «Sin cabecera en esta hoja» marca
  `pizarraHoja.sinBandas` (carátula, hojas en blanco): sin cabecera, pie ni número.
  El contenido sigue a su hoja: si una hoja (o la cabecera o el pie) se mueve sin su
  contenido, como al alinear o distribuir con Ctrl+Shift+flechas, lo enganchado a su
  marco y lo suelto cuyo centro estaba en ella se mueve lo mismo. Ese ajuste no queda
  como un paso aparte del historial: al deshacer, el contenido vuelve con la hoja.
  Marcadores del PDF: un marcador es un texto de una hoja con
  `customData.pizarraMarcador` (`{ nivel: 1..4, imprime }`); su texto es el título que
  aparece en el panel de marcadores del lector de PDF y lleva a su página, a la altura
  del texto (con hojas apaisadas, según cómo queda impreso). «Agregar marcador» convierte
  en marcadores los textos seleccionados (o los de las formas seleccionadas), que se
  siguen imprimiendo; sin selección crea uno violeta en el margen de la hoja que se está
  mirando, que no se imprime ni cuenta como fuera del área útil (doble clic para escribir
  su título). En la pizarra cada marcador lleva una cinta dibujada a su izquierda (en
  rojo si está fuera de las hojas, y entonces no va al PDF). El panel los lista en el
  orden del documento (por hoja y de arriba abajo), con «Ver», ← → para el nivel (un
  marcador cuelga del anterior de nivel menor) y ✕ para quitarlo. El diálogo de impresión
  no pone marcadores, así que se agregan después: «Agregar marcadores y enlaces a un
  PDF…» pide el PDF guardado desde «Imprimir / PDF» (tiene que tener una página por
  hoja), le arma el índice (`/Outlines`, con `PageMode /UseOutlines` para que el lector
  abra el panel), los enlaces y el título con [pdf-lib](https://github.com/Hopding/pdf-lib) (`app/vendor/pdf-lib.min.js`,
  que se carga recién al usarlo) y lo guarda con «Guardar como» (Chrome, Edge) o como
  descarga. Todo pasa en el navegador: no usa el servidor.
  Enlaces del índice: un elemento con `customData.pizarraEnlace` (`{ a: id del texto
  marcador, fila, pagina }`) es parte de un renglón del índice de un cuadernillo; en el
  PDF cada renglón (los elementos con la misma `fila` en una hoja) pasa a ser una
  anotación `/Link` sin borde que lleva al marcador. El que tiene `pagina: true` es el
  número de página: antes de imprimir se actualiza solo con la página actual de su
  marcador (por si se agregaron o se sacaron hojas). Con `{ url, fila }` el enlace lleva a una
  dirección de internet (los códigos QR de una solución, bloque `qr`, que se dibujan con
  rectángulos y `app/vendor/qrcode.js`, cargado recién cuando hace falta).
  PDF sin diálogo: `__pizarraHojas.prepararImpresion()` pone las páginas en el documento
  (solo se ven al imprimir) para que un Chrome sin ventana las pase a PDF con `printToPDF`, y
  `marcarBytes(bytes, titulo)` le agrega marcadores y enlaces; lo usa
  `herramientas/pdf-cuadernillo.mjs` del repositorio de solucionarios.
- Importar solución (`app/solucionario.js`): en el menú de Generadores, sección
  «Impresión» → «Importar solución (.json)». Lee una resolución escrita en el formato
  `unzip.mat/solucion@1` (documentado en el repositorio de solucionarios, `FORMATO.md`)
  y la dibuja en hojas A4 nuevas, a la derecha de lo que ya hay, con los márgenes, la
  escala y el doble faz del panel de Hojas A4. Los pasos se dibujan con los mismos
  renglones que los generadores (`dibujarBloqueF`: notas antes de cada paso,
  fracciones, raíces dibujadas, marcas, llaves, ramas y recuadros), y los gráficos con
  el generador que corresponda, vinculados a él. Cada pieza (título, enunciado, bloque
  de pasos, gráfico) se corta en renglones (lo que se superpone en vertical va junto) y
  los renglones se reparten en las hojas. Un título o un enunciado nunca queda solo al
  pie de una hoja. Al terminar, un aviso muestra los errores del archivo (con la ruta
  del campo) o los renglones que se salen del área útil. Ctrl+Z lo deshace en un paso.
  Desde código: `await window.__pizarraSolucionario.importar(objetoOTexto)` devuelve
  `{ ok, hojas, elementos, avisos, errores }`. Para esto `generadores.js` expone
  `window.__pizarraGeneradores` (constantes, `texto`, `trazo`, `dibujarBloqueF`, `GEN`…)
  y `window.__pizarraHojas` suma `marco`, `areaUtil`, `hojasDe`, `bandasDe` y
  `separacion`.
  Todo lo importado lleva en `customData.pizarraSolucion` la clave de la solución
  (materia · institución · año · TP de su `meta`, o el título), y con
  `importar(sol, { reemplazar: true })` lo importado antes con la misma clave se borra.
- Puente para programas locales (`servidor.js` + `app/solucionario.js`): lo usa el
  servidor MCP de los solucionarios para dibujar en la pizarra abierta. Un programa de
  esta PC hace `POST /puente/pedido` con `{ accion, datos }`; el servidor se lo pasa
  (por Server-Sent Events, `GET /puente/eventos`) a la ventana que se usó por última
  vez (cada ventana avisa con `POST /puente/foco` al tocarla), que contesta con
  `POST /puente/respuesta` y el servidor le devuelve esa respuesta al programa (espera
  hasta 60 s). Acciones: `importar` (`{ solucion, reemplazar, ver, ancho }`, con `ver`
  devuelve un PNG de cada hoja nueva), `ver` (`{ hojas: [n…], ancho }`) y `estado`.
  Las imágenes salen de la misma exportación SVG que «Imprimir / PDF». Solo con el
  servidor local, que escucha en 127.0.0.1; en la versión online no hay puente.

- Los archivos `.excalidraw` (y la escena incrustada en PNG/SVG) se guardan sin los
  elementos borrados. Excalidraw los conserva marcados con `isDeleted` para el
  deshacer y la colaboración, pero en el archivo solo ocupan lugar (un archivo
  llegó a pesar 6 MB con 2400 elementos borrados). El filtro se aplica solo a la
  copia que se escribe, así que la escena en memoria y Ctrl+Z no cambian. Cambio
  en el build (`assets/index-*.js`), en `serializeAsJSON`: `elements:e` pasa a ser
  `elements:i==="local"?e.filter(x=>!x.isDeleted):e`.
- La escena se guarda en IndexedDB (`unzip-escena`) en vez de localStorage, que
  admite ~5 millones de caracteres por sitio: un cuadernillo entero (461 hojas,
  43 000 elementos) ocupa unos 34 millones y Excalidraw avisaba «Browser storage
  quota exceeded. Changes will not be saved». `app/almacen.js` intercepta
  `localStorage.getItem/setItem/removeItem` de la clave `excalidraw`, así que el
  bundle no cambia; mientras la escena entra, también deja una copia en
  localStorage (al arrancar se usa la más nueva). Para leer la escena antes de que
  arranque la app, en `index.html` el `<script type="module">` del bundle se
  reemplazó por `<script src="./almacen.js" data-app="./assets/index-*.js">`, que
  lo carga después (si se recompila, hay que repetir ese reemplazo).
- Sin servicios externos: se quitó la analítica (Simple Analytics), el CDN de fuentes de Excalidraw, Google Fonts y la redirección a Excalidraw+. Estos cambios se hicieron directamente sobre `app/index.html` y `app/assets/*.css` (no están en el diff). La fuente de la interfaz (Assistant) usa solo el peso Regular local.
- **Análisis de funciones** (`app/analisis.js` hace las cuentas exactas; el dibujo está en
  `generadores.js`): dominio, imagen, C⁰, C⁺, C⁻, crecimiento, paridad, inyectividad y
  sobreyectividad, con definición, demostración y ejemplo con tabla de verdad. Familias:
  polinómicas (hasta grado 8) y racionales (con la derivada), exponenciales, logarítmicas,
  con una raíz (k·ⁿ√g(x) + v o k/ⁿ√g(x) + v), con valor absoluto (se separan en casos por el
  signo de lo de adentro) y por tramos, separados con «;»: `x² si x < 0; x − 1 si x ≥ 0`.
  Los valores son exactos (fracciones, √, ∛, logaritmos); solo las raíces de un polinomio
  que no se pueden escribir así van aproximadas, con ≈. «Lugar del gráfico» lo pone al lado
  o debajo del resumen (para una hoja A4). Al repartir en hojas, el estudio se corta antes
  de un título, un intervalo, una demostración o un ejemplo.
  Con dominio ℕ (desde 1), ℕ₀, ℤ, ℤ − {0} o un conjunto finito (`analizarDiscreta`, `leerDiscreto`)
  el estudio es otro: los primeros valores, la imagen por extensión ({3, 4, 5, …}), la
  inyectividad y la sobreyectividad (con demostración o contraejemplo) y un gráfico de puntos.
  Ahí los dos tramos pueden ser `n/2 si n es par; (1 − n)/2 si n es impar`. Si algo se
  comprobó solo con los primeros valores, un aviso lo dice.
- **Operaciones con funciones** (`operar` en `app/analisis.js`; el dibujo, `generarOperaciones`
  en `generadores.js`): las filas son las funciones y en «Operaciones» van las cuentas,
  separadas con «;»: evaluar (`f(2)`, `3f(−1) + 5h(2)`, `(f ∘ g)(2)`), componer con su dominio
  (`f ∘ g`), operar con las fórmulas (`2f(x) + g(x)`), la inversa con su verificación y el
  gráfico con y = x (`f⁻¹`), ecuaciones (`f(x) = 11`) y preimágenes (`f⁻¹({4, 5})`,
  `f⁻¹((0, 4] ∪ {5})`). También con funciones por tramos. Va una operación por renglón, en
  los dos miembros. La inversa se despeja si x aparece una sola vez (después de completar
  cuadrados o de dividir, si hace falta); con otras inyectivas (x³ + x) solo dice que existe.
  El dominio de cada función puede ser ℕ, ℤ o finito (la preimagen, valor por valor).

El detalle exacto del código fuente está en [`cambios-al-codigo.diff`](cambios-al-codigo.diff).

## Uso

Requiere [Node.js](https://nodejs.org) (LTS).

```bash
npm install
npm start
```

Abre <http://localhost:3000>. En Windows también sirve `Iniciar pizarra.bat`.
Instrucciones completas en [LEEME.txt](LEEME.txt).

### Ejecutable de Windows (`unzip.mat.exe`)

Un solo archivo (~110 MB) con Node, `servidor.js` y toda la carpeta `app/` adentro
([Node SEA](https://nodejs.org/api/single-executable-applications.html)): doble clic,
sin instalar nada y sin internet. Hace lo mismo que `Iniciar pizarra.bat` (sesión
nueva, link copiado, navegador abierto); si ya hay uno abierto, solo abre una sesión
nueva, y si el puerto 3000 está ocupado por otro programa prueba el siguiente.

- Armarlo a mano (Windows, Node 24+): `npm install` y `npm run exe` → `dist/unzip.mat.exe`
  y su SHA-256 (script: [`build/armar-exe.mjs`](build/armar-exe.mjs)).
- Publicarlo: al subir un tag `v*` (`git tag v1.2.0` y `git push github v1.2.0`), el
  workflow [`.github/workflows/exe.yml`](.github/workflows/exe.yml) lo arma en Windows
  y lo sube a un Release. La versión online muestra en el menú principal «Descargar
  para Windows (sin internet)», que apunta a `releases/latest/download/unzip.mat.exe`.
- No está firmado: Windows SmartScreen avisa la primera vez («Más información» →
  «Ejecutar de todas formas»).
- `servidor.js` sigue funcionando igual con `node servidor.js`; con `--abrir` además
  abre una sesión nueva como el ejecutable.

### Versión web (GitHub Pages)

La carpeta `app/` también funciona como sitio estático: el workflow
[`.github/workflows/pages.yml`](.github/workflows/pages.yml) la publica en GitHub
Pages en cada push a `main` (en el repo: Settings → Pages → Source: «GitHub Actions»).
Las rutas son relativas, así que funciona en `usuario.github.io/nombre-del-repo/`.

Sin `servidor.js` no hay colaboración entre ventanas, cámara remota ni imágenes
compartidas: `app/entorno.js` define `window.PIZARRA_SIN_SERVIDOR = true` y oculta
esos botones. `servidor.js` sirve ese mismo archivo con la bandera en `false`.
Dibujar, guardar, exportar y todos los generadores funcionan igual.

## Estructura

- `app/` — build compilado de Excalidraw (con las modificaciones).
- `app/entorno.js` — detecta si hay servidor y oculta la marca y los enlaces de Excalidraw/Excalidraw+.
- `app/explorador.js` — motor de «Explorar paso a paso»: lee, transforma y comprueba expresiones.
- `app/hojas.js` — hojas A4 con márgenes para preparar material imprimible.
- `app/formato.js` — color, fuente o tamaño solo para la parte seleccionada de un texto.
- `app/solucionario.js` — importa resoluciones en JSON (`unzip.mat/solucion@1`) a hojas A4.
- `app/almacen.js` — guarda la escena en IndexedDB (sin el límite de localStorage) y arranca la app.
- `app/vendor/pdf-lib.min.js` — pdf-lib 1.17.1 (MIT), para agregar los marcadores a un PDF (se carga a los pocos segundos de abrir la pizarra).
- `app/vendor/qrcode.js` — qrcode-generator 2.0.4 (MIT), para los códigos QR de las soluciones.
- `servidor.js` — servidor HTTP + Socket.IO.
- `build/armar-exe.mjs` — arma `dist/unzip.mat.exe` (`npm run exe`).
- `nueva-sesion.js` — genera el link de una sesión compartida nueva (lo usa `Iniciar pizarra.bat`).
- `cambios-al-codigo.diff` — parche sobre el código fuente de Excalidraw.

## Licencia

MIT. Incluye el copyright original de Excalidraw; ver [LICENSE](LICENSE) y [NOTICE.md](NOTICE.md).
