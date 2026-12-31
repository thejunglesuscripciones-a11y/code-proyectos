# FAM Club · MOBILE-DESIGN.md

Fuente de verdad del diseño. Cualquier pantalla nueva se diseña leyendo esto primero.

## App Read
- Qué es: club cerrado de entrenamiento de 6 amigos en Lima. Meta semanal (4 entrenos válidos, uno por día), multa al pozo si no se cumple.
- Quién la usa: los miembros, desde el celular, casi siempre justo después de entrenar (sudados, con una mano).
- Trabajo principal: registrar el entreno con 2 fotos en menos de 30 segundos y ver cómo va la semana de todos.
- Plataforma: PWA instalable (iPhone desde Safari, Android desde Chrome). Sin Expo; HTML + CSS + JS.
- Offline: Firestore con persistencia local. Sin banner offline propio.

## Diales
- DESIGN_EXPRESSION 6 (marca propia en contenido; la navegación se comporta como app nativa).
- MOTION_INTENSITY 3 (solo respuesta a acciones: presionar, abrir hoja, celebrar la meta).
- VISUAL_DENSITY 4.

## Concepto: la pizarra del club
La identidad sale del vestuario y del marcador: números condensados grandes, una grilla de 7 días por persona como pizarra de asistencia, negro y dorado (los colores de la guía del club).
Elemento firma (el único gesto audaz): la pizarra semanal (filas = miembros, columnas = L a D). Todo lo demás es silencioso.

## Tokens
Color (un solo acento, usado igual en toda la app):
- bg `#000000` negro OLED, elegido a propósito
- surface `#121110` superficies (hojas, posts)
- raise `#1C1A17` controles y celdas vacías
- hair `#2A2620` líneas finas separadoras
- ink `#EDE9E0` texto principal; muted `#8F887C` texto secundario
- gold `#C9A24E` acento: acción principal, días cumplidos, logros
- ok `#5FBF84` solo "cumplió la semana"; debt `#E5484D` solo multas y deudas

Tipografía (2 familias, 4 tamaños):
- Oswald: números, nombres en la pizarra y títulos. Cifras tabulares.
- Archivo: todo el texto.
- Escala: 13 (nota) · 16 (cuerpo) · 22 (título) · 44 (número protagonista). 64 solo para el número del héroe en Semana y Pozo.
- Sin mayúsculas sostenidas en etiquetas. Sentence case.

Forma y espacio:
- Radios: 8 controles y celdas · 12 posts y hojas · 999 solo el botón central de registrar.
- Grilla de 4/8: 4, 8, 12, 16, 24, 32. Margen lateral fijo 20.
- Toques ≥ 44px. Botón de registrar 56px.

Elevación: sin sombras grises. Las hojas se separan con superficie + línea fina.

## Navegación
- Barra inferior fija, respetando la zona segura: Semana · Muro · [Registrar] · Pozo · Ranking.
- Registrar es el botón central porque es LA acción del club (4 pestañas + central).
- Reglas, avisos, administrador y salir viven en la hoja de Cuenta (botón con tu inicial, arriba a la derecha). No hay pestaña de salir.
- Registrar abre una hoja a pantalla completa con X para cerrar y el botón Guardar fijo abajo.

## Estados
- Cargando: esqueleto de la pizarra (filas grises), no spinner.
- Vacío: compuesto, centrado, con la acción que lo llena (Muro vacío → Registrar el primero).
- Error: texto en línea con qué pasó y qué hacer.
- Éxito: al llegar a la meta semanal, hoja de celebración (4 de 4, medalla dorada); con movimiento reducido, sin animación.

## Copy
- Español de Perú, directo, segunda persona, sin signos de exclamación en cadena, sin raya (—).
- Botones dicen lo que pasa: "Guardar entreno", "Dar visto bueno", "Activar avisos".

## Señales de IA prohibidas (de mobile-taste tells.md)
Emojis como íconos (usar íconos de línea SVG), pantalla de puras tarjetas, etiquetas en cada fila, 12 tamaños de letra, degradados decorativos, saludo "Bienvenido de vuelta".

## Movimiento (aplicado dic 2026; fuentes: skills de Emil Kowalski y LottieFiles)
Personalidad: marcador deportivo. Arranca rápido, frena firme, una sola fiesta.
Curvas: rápida `cubic-bezier(.23,1,.32,1)` (casi todo) · hoja `cubic-bezier(.32,.72,0,1)` (hojas de registro y cuenta) · movimiento en pantalla `cubic-bezier(.77,0,.175,1)` · rebote `cubic-bezier(.34,1.56,.64,1)` (solo celebrar).
Tiempos: presionar 160 ms (scale .97) · pestañas 220 ms, entra 12 px por el lado de la pestaña · hoja abre 400 ms / cierra 260 ms · foto 240 ms desde .96 · error: temblor 320 ms, 2 vaivenes · casilla que se llena 360 ms de abajo arriba · número que rueda 300 ms · aviso 400 ms entra, 260 sale · pozo cuenta 900 ms (1 vez por carga) · ranking: barras 420 ms, escalonado 50 ms (1 vez por carga) · celebración 4/4: medalla 500 ms con rebote + 14 destellos 700 ms.
Entrada: pantalla fija del sistema (logo La pizarra centrado, 120 px) → mismo logo animado 1 vez por sesión (< 1 s, la 4.ª casilla se llena) → si tarda, casillas en ronda + "Conectando con el club" → contenido.
No se anima: entrar a cada pantalla, listas largas, nada diario pasa de 300 ms. Movimiento reducido: solo fundidos.
Logo: La pizarra (4 casillas, 3 doradas, 1 por llenar). Íconos en /icons, pantallas fijas en /icons/splash.

## Medallas personalizadas (medallas.js)
- 20 medallas, cada una con su figura (zapatillas, corredor, nadador, bici, montaña, llama, volcán, rayo, megáfono…).
- Forma por familia: constancia = círculo, racha = escudo, distancia = hexágono, calorías = rombo, club = estrella.
- Bloqueada: gris con anillo dorado que muestra el avance. Ganada: oro con cinta y un brillo que cruza al abrirla.
- Al tocar una medalla se abre el detalle: por qué se gana, barra de avance y cuánto falta (o "la ganó: lleva X").

## FAM Coach (coach.js)
- Burbuja flotante dorada que se arrastra y se pega al borde; flota suave y deja una onda. Toca para abrir.
- Pestañas: Hoy (consejo según tu semana), Planes (5K 6 sem, 10K 8 sem, 21K 12 sem; 3 salidas por semana que se marcan solas al registrar "Correr"), En casa (rutinas de 20/30/45 min, intensidad suave/medio/fuerte), Chat (Gemini con tus datos).
- Entreno en casa: figura de palitos animada por poses (sin videos), anillo de tiempo, pitidos en los últimos 3 s, retos del coach a mitad de cada ejercicio, descanso en verde con el siguiente ejercicio en gris. Al terminar, "Registrar entreno" abre el registro con "En casa".
- El plan elegido y el conteo de rutinas se guardan en el teléfono (localStorage).

## Al abrir y al registrar
- Saludo "Hola, Nombre · Vas X de 4" en el splash, una vez por sesión, se corta al tocar.
- Fondo de la Semana: halo dorado arriba cuya intensidad sigue tus días (0 a 4).
- Bienvenida de 3 pantallas la primera vez en cada teléfono.
- Registro con barra de 3 pasos; pantalla "Día sumado" con número, semana, medalla nueva o próxima medalla y "Compartir al grupo".
- Racha: llama que titila junto a tu número y barra al próximo hito (4, 8, 12, 26, 52 semanas).
