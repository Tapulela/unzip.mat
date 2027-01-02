# unzip.mat

![unzip.mat](app/logo.svg)

**Una pizarra para dar clases de matemática y preparar material, con los desarrollos escritos paso a paso.**

Escribís el ejercicio, elegís cómo mostrarlo y la pizarra dibuja la resolución o el gráfico. Lo que
dibuja se puede mover, cambiar y completar a mano, como cualquier otra cosa de la pizarra. Es
gratis, está en español y no hace falta crear una cuenta.

**[▶ Abrir la pizarra en el navegador](https://tapulela.github.io/unzip.mat/)**

![Sumas de Riemann de x² con cuatro rectángulos: el gráfico, las cuentas y el panel de opciones](docs/img/sumas-de-riemann.png)

## Para qué sirve

- **Mostrar un desarrollo en clase**, con una nota y un color para lo que se hace en cada paso.
- **Explorar un gráfico en vivo**: mover la secante hasta que sea tangente, aumentar los rectángulos
  de una suma de Riemann, girar tres planos en el espacio.
- **Preparar guías y solucionarios** en hojas A4, para imprimir o guardar como PDF.
- **Dar ejercicios para practicar**, con tres niveles de dificultad y la resolución oculta.

Así queda una inecuación con valor absoluto:

![Resolución paso a paso de |1 − x| + 7 ≥ 2, separada en dos casos con sus rectas reales](docs/img/valor-absoluto.png)

Y un sistema de ecuaciones por Gauss-Jordan, con su interpretación gráfica:

| Los pasos | Los tres planos |
| --- | --- |
| ![Resolución de un sistema de tres ecuaciones por Gauss-Jordan](docs/img/gauss-jordan.png) | ![Los tres planos del sistema se cortan en el punto (1; 2; 3)](docs/img/gauss-jordan-planos.png) |

## Tu primer desarrollo

1. **[Abrí la pizarra](https://tapulela.github.io/unzip.mat/).**
2. **Tocá el botón de Generadores**, el último de la barra de arriba (el de los signos + − × =).
3. **Elegí la materia y el tema.** El primer renglón del menú muestra la materia; tocalo para pasar a
   otra.
4. **Tocá «Ejemplos»** en el panel de la derecha y elegí uno: se dibuja en la pizarra.
5. **Cambiá los datos.** Con el dibujo seleccionado, lo que modifiques en el panel se actualiza en el
   momento. Ctrl+Z deshace.

Para empezar un ejercicio propio, escribilo en el panel y tocá «Insertar en el centro».

## Qué temas tiene

### Matemática 1

Matemática discreta, álgebra y geometría analítica.

| Unidad | Temas |
| --- | --- |
| Lógica proposicional | Tablas de verdad, simplificación paso a paso, razonamiento deductivo, cuantificadores, demostraciones con cuantificadores (con las reglas de inferencia, o un contraejemplo si no vale) |
| Teoría de conjuntos | Operaciones con conjuntos, diagramas de Venn, relaciones binarias, estructuras algebraicas, simplificación paso a paso |
| Álgebra de Boole | Funciones booleanas, simplificación paso a paso |
| Sistemas numéricos | Recta real, combinatoria, MCM y MCD, identidad de Bézout, valor absoluto, factorización y división de polinomios, exploración paso a paso (cada estudiante elige las operaciones), inecuaciones (generales, de segundo grado, racionales, exponenciales y con valor absoluto), sucesiones aritméticas y geométricas, inducción matemática |
| Funciones | Gráficos, análisis de funciones, prueba de la recta horizontal, composición, inversa y otras operaciones |
| Números complejos | Formas y operaciones, raíces n-ésimas |
| Geometría analítica | Espacio euclidiano y normado (producto escalar, normas, distancia, ángulo, desigualdades, axiomas), vectores, ecuaciones de la recta, paralelismo e intersección de rectas, ecuación del plano, cónicas, cuádricas |

### Matemática 2

Álgebra lineal.

| Unidad | Temas |
| --- | --- |
| Matrices (unidades 2 y 3) | Matrices especiales (triangular, diagonal, simétrica, idempotente…), operaciones, inversa, cofactores, determinantes y sus propiedades, rango, operaciones de filas paso a paso (cada estudiante elige cada operación, hasta la forma reducida, el rango o la inversa), matrices con parámetro, ecuaciones matriciales |
| Sistemas de ecuaciones (unidades 1 y 3) | Eliminación gaussiana y Gauss-Jordan, teorema de Rouché-Frobenius, sistemas con un parámetro, resolución paso a paso (cada estudiante elige cada operación y escribe la solución, que se comprueba), regla de Cramer |
| Vectores (unidad 4) | Operaciones, módulo, versor y ángulos, gráficos en el plano y en el espacio |
| Rectas y planos (unidad 4) | Ecuaciones de la recta y del plano, recta perpendicular a un plano, posición relativa de dos rectas |
| Espacios vectoriales (unidad 4) | Verificación de los axiomas, propiedades, subespacios (también de matrices, polinomios y funciones), combinación y dependencia lineal, subespacio generado, base y dimensión, coordenadas y cambio de base |
| Aplicaciones lineales (unidad 5) | Verificación, núcleo e imagen, operaciones y composición, espacio vectorial de las aplicaciones lineales, matriz asociada, transformaciones en un gráfico |
| Diagonalización y formas cuadráticas (unidad 6) | Autovalores y autovectores, diagonalización, potencias de una matriz, teorema de Cayley-Hamilton, formas cuadráticas y bilineales |
| Teoría de grafos (unidad 2) | Representación y grados, matrices de un grafo, complemento, caminos y ciclos, caminos eulerianos |

### Matemática 3

Cálculo en una y varias variables.

| Unidad | Temas |
| --- | --- |
| 1. Límite y continuidad | Cálculo de límites paso a paso (0/0, ∞/∞, ∞ − ∞, 1^∞, límites notables, laterales), definición con ε y δ; continuidad en un punto y tipos de discontinuidad, teoremas de Bolzano, del valor intermedio y de Weierstrass |
| 2. Derivada y aplicaciones | Derivada por definición y como límite de la secante (gráfico), reglas de derivación, derivada implícita, de la inversa y sucesivas; recta tangente, normal y diferencial; teoremas de Rolle, Lagrange y Cauchy; regla de L'Hôpital; estudio completo de una función (con asíntotas); máximos y mínimos |
| 3. Integrales y aplicaciones | Integral por definición, sumas de Riemann (gráfico), cálculo de integrales paso a paso, teorema fundamental del cálculo y valor medio; área entre curvas, volúmenes de revolución, longitud de arco y superficies |
| 4. Sucesiones y series | Convergencia de sucesiones, criterios para series numéricas, series de potencias (radio e intervalo de convergencia), polinomio de Taylor con su error, serie de Taylor (gráfico) |
| 5. Ecuaciones diferenciales | Clasificación, verificación, existencia y unicidad con el campo de direcciones; ecuaciones de primer orden (separables, lineales, homogéneas, exactas, de Bernoulli), de segundo orden y de orden superior; sistemas lineales con su plano de fases |
| 6. Funciones vectoriales | Curvas en el plano y en el espacio (tangente, curvatura, longitud), límite y continuidad en dos variables, derivadas parciales, gradiente y derivada direccional, plano tangente, jacobiano, regla de la cadena, función implícita, divergencia y rotor; extremos libres y multiplicadores de Lagrange |
| 7. Integrales múltiples | Integrales dobles (con cambio de orden, polares y centro de masa) y triples (cartesianas, cilíndricas y esféricas); integrales de línea, campos conservativos y teorema de Green; integrales de superficie, flujo y teorema de Stokes |

Las superficies y los sólidos se pueden girar, y en muchos gráficos se arrastran los puntos para ver cómo cambia el resultado.

### Matemática 4

| Unidad | Temas |
| --- | --- |
| 1. Errores, raíces e interpolación | Errores y cifras significativas, propagación y cálculo con pocas cifras; raíces de ecuaciones (bisección, regla falsa, punto fijo, Newton-Raphson, secante) y aceleración de la convergencia; interpolación de Lagrange y de Newton, error y nodos de Chebyshev; trazadores cúbicos; derivación e integración numéricas (trapecio, Simpson, Romberg, cuadratura de Gauss) |
| 2. Problemas de valor inicial y sistemas lineales | Euler, Heun, punto medio, Taylor, Runge-Kutta y métodos multipaso, para ecuaciones, sistemas y ecuaciones de segundo orden, con campo de direcciones y plano de fases; estabilidad y orden de convergencia; Jacobi, Gauss-Seidel y relajación; Gauss con pivoteo, LU, Cholesky y número de condición |
| 3. Aproximación y autovalores | Mínimos cuadrados (recta, polinomio, exponencial, potencial y otras funciones), polinomios de Legendre y de Chebyshev, economización, aproximantes de Padé, aproximación trigonométrica; método de la potencia, potencia inversa, deflación, QR y círculos de Gershgorin |
| 4. No lineales, contorno y derivadas parciales | Sistemas no lineales (Newton, Broyden, mayor pendiente) y a qué solución llega cada punto de partida; problemas de contorno (disparo, diferencias finitas, Rayleigh-Ritz, elementos finitos); ecuaciones de Laplace, del calor y de la onda |

En los gráficos se pueden arrastrar los puntos y los datos, mover los deslizadores y animar las iteraciones para ver cómo cambia
el resultado.

### Matemática 5

Investigación Operativa.

| Unidad | Temas |
| --- | --- |
| 1. Introducción a la optimización | Máximos y mínimos de funciones de una variable (relativos y absolutos), funciones de varias variables con la matriz hessiana, multiplicadores de Lagrange |
| 2. Programación no lineal | Métodos numéricos de una variable (búsqueda dicotómica, sección áurea, Fibonacci, bisección, Newton, interpolación cuadrática) y de varias (gradiente, gradiente conjugado, Newton, cuasi-Newton, univariada, Hooke y Jeeves, Nelder y Mead), condiciones de Karush-Kuhn-Tucker, métodos con restricciones (penalización, barrera, combinaciones lineales) |
| 3. Programación lineal | Conjuntos convexos, método gráfico (región factible, vértices y la recta de Z que se mueve hasta el óptimo), soluciones básicas, método simplex con M grande y dos fases (también eligiendo cada pivote), simplex dual y revisado, problema dual, transporte (esquina noroeste, costo mínimo, Vogel, multiplicadores y eslabón), asignación por el método húngaro, análisis de sensibilidad, Karmarkar, programación cuadrática |
| 4. Programación geométrica, dinámica y entera | Programación geométrica, programación dinámica (ruta más corta, mochila, asignación de recursos, reemplazo de equipo) y continua, programación entera (ramificación y poda, cortes de Gomory), heurísticas para el problema del viajero |
| 5. Análisis de redes | Terminología, árbol de expansión mínima (Prim y Kruskal), ruta más corta (Dijkstra y Floyd), flujo máximo; red de un proyecto, ruta crítica (CPM), probabilidad de cumplir un plazo (PERT), diagrama de Gantt |
| 6. Teoría de inventarios | Cantidad económica de pedido sin faltantes y con faltantes, producción propia, descuentos por cantidad |

## Cómo se hace

### Dar ejercicios para practicar

En el panel de cada tema, pasá de «Resolver» a «Practicar» y elegí la dificultad. Se inserta un
enunciado al azar con la resolución oculta. Cada ejercicio tiene una **semilla**, un código corto: con
la misma semilla y la misma dificultad sale siempre el mismo ejercicio, así que alcanza con anotarla
para recuperarlo o pasárselo a un estudiante.

### Armar material para imprimir

En el menú de Generadores, entrá en «Otros» → «Hojas A4» y agregá las hojas que necesites. Tienen
márgenes y, si querés, doble faz, cabecera y pie. Si algo se sale del área que se imprime, te lo marca
en rojo. «Imprimir / PDF» abre la impresión del navegador, donde también podés guardar un PDF.

### Guardar tu trabajo

La pizarra se guarda sola **en ese navegador y en esa computadora**. Si borrás los datos del navegador,
se pierde, así que guardá una copia: ☰ → «Guardar en...» descarga un archivo `.excalidraw` que después
abrís desde ☰ → «Abrir», en cualquier computadora.

## Usarla sin internet

Para Windows hay una versión de un solo archivo, que no necesita instalación:

**[⬇ Descargar unzip.mat.exe](https://github.com/Tapulela/unzip.mat/releases/latest/download/unzip.mat.exe)** (unos 110 MB)

La primera vez, Windows puede mostrar «Windows protegió su PC», porque el archivo no tiene firma
digital. Para abrirlo, tocá «Más información» → «Ejecutar de todas formas».

Esta versión también permite **grabar o proyectar una clase con dos ventanas** de la misma
computadora: en una escribís y la otra muestra solo el sector que elegís. En [LEEME.txt](LEEME.txt)
está explicado paso a paso, junto con las opciones de los generadores.

## Antes de usarla en clase

El proyecto sigue creciendo. Revisá el desarrollo antes de llevarlo al aula, sobre todo si cambiaste
los datos de un ejemplo. La notación y la forma de escribir los pasos siguen el uso habitual en
Argentina.

¿Encontraste un error o te falta un tema?
[Contalo acá](https://github.com/Tapulela/unzip.mat/issues) (hace falta una cuenta de GitHub). Si es
un error, incluí el ejercicio que escribiste y una captura.

## Para quienes programan

Cómo está hecha, cómo correrla desde el código y cómo publicarla: [DESARROLLO.md](DESARROLLO.md).

## Licencia

MIT. Es un proyecto derivado de [Excalidraw](https://github.com/excalidraw/excalidraw), no afiliado a
sus autores. Ver [LICENSE](LICENSE) y [NOTICE.md](NOTICE.md).
