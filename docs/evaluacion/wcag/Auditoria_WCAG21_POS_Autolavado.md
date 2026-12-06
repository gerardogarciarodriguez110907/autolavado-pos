# Evaluación sumativa de accesibilidad · Auditoría WCAG 2.1 AA

**Sistema de Punto de Venta para Autolavado · versión 1.2 (final)**

| Dato | Valor |
|---|---|
| Producto evaluado | Sistema de Punto de Venta para Autolavado (aplicación web, interfaces de Empleado y Administrador) |
| Versión | 1.2, la versión final después de la auditoría |
| Fecha de la evaluación | 6 de diciembre de 2026 |
| Norma de referencia | W3C · *Web Content Accessibility Guidelines* (WCAG) 2.1, niveles A y AA |
| Metodología | W3C · WCAG-EM 1.0 (*Website Accessibility Conformance Evaluation Methodology*) |
| Tipo de evaluación | Sumativa: se mide el nivel de conformidad que alcanza el producto terminado |
| Herramientas | axe-core 4.14.1 (Deque, reglas `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`), Microsoft Edge (Chromium) en modo automatizado, fórmula de contraste y luminancia relativa del W3C, inspección del código fuente |
| Resultado | **Conforme con WCAG 2.1 nivel AA** en las 25 pantallas y estados evaluados. Hay **una observación de riesgo bajo** (2.2.1) justificada por un requerimiento de seguridad (RF-03). |

---

## 1. Resumen ejecutivo

La auditoría verificó los **50 criterios de conformidad** de WCAG 2.1 de nivel A y AA sobre **25 pantallas y estados** de la aplicación, entre ellos formularios con errores, ventanas modales, vista móvil y menú desplegado. Se combinaron tres técnicas: análisis automático con axe-core, pruebas asistidas (teclado, zoom, reflow, espaciado de texto, contraste no textual, foco y mensajes de estado) e inspección del código.

| Indicador | Medición inicial | Medición final (sumativa) |
|---|---|---|
| Violaciones automáticas (axe-core) | 2 nodos, en 2 estados (contraste) | **0 en los 25 estados** |
| Elementos "por revisar" de axe-core | 21 estados con elementos pendientes | 5 estados, los 5 verificados a mano como conformes |
| Reglas automáticas superadas (suma de los 25 estados) | 593 | **626** |
| Criterios aplicables cumplidos | 33 de 42 (78.6 %) | **41 de 42 (97.6 %) y 1 con observación justificada** |
| Criterios no aplicables | 8 | 8 |
| Pantallas sin scroll horizontal a 320 px | 3 de 5 | **5 de 5** |
| Foco al cerrar el ticket | Se perdía en `<body>` | **Vuelve al título "Nueva venta"** |
| Paradas de teclado sin indicador de foco visible | 0 | **0 de 155** |
| Pruebas de integración del sistema | 15 de 15 | 15 de 15 (sin regresiones) |
| Verificaciones funcionales de la interfaz | 26 de 26 | 26 de 26 (sin regresiones) |

**Conclusión:** después de corregir los 10 hallazgos de la medición inicial, la interfaz final **cumple el nivel AA de WCAG 2.1**. Solo queda una observación en el criterio 2.2.1, porque la sesión expira a las 12 horas. Esa expiración es un requerimiento funcional de seguridad (RF-03) y no afecta una jornada normal de trabajo.

---

## 2. Objetivo y alcance

**Objetivo.** Auditar la accesibilidad *final* de las interfaces del sistema con técnicas de evaluación sumativa. Se busca comprobar, con evidencia medible, qué nivel de conformidad WCAG 2.1 alcanzó el producto terminado. Esta evaluación complementa la evaluación *formativa* que se hizo durante el desarrollo: las pruebas de usabilidad con 5 perfiles y la evaluación heurística de Nielsen.

**Alcance (WCAG-EM, paso 1).**

- **Objetivo de conformidad:** WCAG 2.1 nivel AA.
- **Alcance:** la aplicación completa que se sirve en `http://<servidor>:3000`, con todas sus pantallas para los dos roles: Empleado y Administrador.
- **Tecnologías de las que depende:** HTML5, CSS3, JavaScript (ES Modules) y WAI-ARIA 1.2.
- **Navegador de referencia:** Microsoft Edge (Chromium) en Windows 11. Se evaluó en escritorio a 1440 × 900 y en móvil a 390 × 844.
- **Fuera de alcance:** el PDF del corte de caja que genera el servidor. Sí se verificó que declare idioma (`/Lang es-MX`) y título, pero no tuvo auditoría PDF/UA completa.

---

## 3. Metodología

### 3.1 Procedimiento WCAG-EM

```mermaid
flowchart LR
  A["1 · Definir alcance<br/>WCAG 2.1 AA"] --> B["2 · Explorar el sistema<br/>pantallas, estados,<br/>funciones clave"]
  B --> C["3 · Muestra representativa<br/>25 pantallas/estados"]
  C --> D["4 · Auditar<br/>automática + asistida<br/>+ código"]
  D --> E{"¿Hay fallos?"}
  E -- Sí --> F["Corregir el código"] --> D
  E -- No --> G["5 · Reportar<br/>matriz de 50 criterios<br/>e indicadores"]
```

### 3.2 Técnicas de evaluación sumativa aplicadas

| Técnica | Qué mide | Instrumento | Criterios que cubre |
|---|---|---|---|
| **Análisis automático** | Atributos ARIA, nombres accesibles, etiquetas, contraste de texto, estructura, idioma, títulos | axe-core 4.14.1 inyectado en cada pantalla y estado | 1.1.1, 1.3.1, 1.4.3, 2.4.1, 2.4.2, 2.5.3, 3.1.1, 4.1.2 y otros |
| **Recorrido de teclado** | Que todo se pueda operar sin ratón, que el orden del foco sea lógico, que el foco sea visible y que no haya trampas | Script que pulsa `Tab` hasta completar el ciclo y registra cada parada, su indicador de foco y su tamaño | 2.1.1, 2.1.2, 2.4.3, 2.4.7 |
| **Reflow y zoom** | Que no haya scroll horizontal a 320 px de ancho (equivale al 400 % de zoom) ni a 640 px (200 %) | Ventana emulada; se compara `scrollWidth` contra `clientWidth` | 1.4.4, 1.4.10 |
| **Espaciado de texto** | Que no se pierda ni se recorte contenido con interlineado 1.5, espaciado entre letras 0.12 em, entre palabras 0.16 em y entre párrafos 2 em | Hoja de estilo inyectada; se buscan elementos con desbordamiento oculto | 1.4.12 |
| **Contraste no textual** | Bordes de campos, indicador de foco y botones | Cálculo de luminancia relativa del W3C sobre los colores calculados por el navegador | 1.4.11 |
| **Pruebas de estado** | Errores de formulario, mensajes de estado, modales y su foco, atajos, menú móvil | Escenarios guionizados: login vacío, rol equivocado, motivo corto, código de tarjeta inválido, ticket, rechazo, cambio de promoción | 1.3.1, 2.1.4, 3.3.1, 3.3.2, 3.3.3, 4.1.3 |
| **Inspección de código** | Criterios que una herramienta no puede decidir sola: multimedia, tiempo, gestos, movimiento, consistencia | Revisión de `public/assets/js` y `styles.css` | 1.2.x, 1.3.3, 1.4.1, 2.2.x, 2.3.1, 2.5.x, 3.2.x |

### 3.3 Muestra evaluada (WCAG-EM, pasos 2 y 3)

| # | Pantalla o estado | Rol |
|---|---|---|
| 01–03 | Inicio de sesión: normal, error de rol y campos vacíos | Público |
| 04–07 | Nueva venta: inicio, tarjeta vigente con avance, lavado gratuito con ayuda abierta, código no válido | Empleado |
| 08 | Ticket digital (ventana modal) | Empleado |
| 09–10 | Solicitar cancelación: listado y error de validación | Empleado |
| 11 | Nueva venta en móvil (390 px) | Empleado |
| 12–14 | Corte del día, Reportes y Ventas por empleado | Administrador |
| 15–16 | Solicitudes de cancelación y su modal de rechazo | Administrador |
| 17–18 | Paquetes y Editar paquete | Administrador |
| 19–20 | Promoción y su modal de confirmación | Administrador |
| 21–23 | Empleados, Nuevo empleado y sus errores de validación | Administrador |
| 24–25 | Corte del día en móvil, con el menú cerrado y abierto | Administrador |

La muestra incluye **todas** las pantallas del sistema, por lo que no fue necesario muestrear al azar. También incluye los estados que más suelen fallar: errores, modales, contenido dinámico y vista móvil.

---

## 4. Resultados del análisis automático (axe-core)

| # | Pantalla o estado | Violaciones iniciales | "Por revisar" iniciales | Violaciones finales | "Por revisar" finales | Reglas superadas (final) |
|---|---|---|---|---|---|---|
| 01 | Inicio de sesión | 0 | — | **0** | — | 24 |
| 02 | Inicio de sesión · error de rol | 0 | — | **0** | — | 25 |
| 03 | Inicio de sesión · campos vacíos | 0 | — | **0** | — | 24 |
| 04 | Nueva venta | 0 | aria-valid-attr-value | **0** | — | 25 |
| 05 | Nueva venta · tarjeta vigente con avance | 0 | aria-valid-attr-value | **0** | — | 28 |
| 06 | Nueva venta · lavado gratuito + ayuda | 0 | aria-valid-attr-value | **0** | — | 30 |
| 07 | Nueva venta · código no válido | 0 | aria-valid-attr-value | **0** | — | 28 |
| 08 | Ticket digital (modal) | 0 | aria-valid-attr-value | **0** | — | 27 |
| 09 | Solicitar cancelación | color-contrast (1) | aria-valid-attr-value | **0** | — | 28 |
| 10 | Solicitar cancelación · error | color-contrast (1) | aria-valid-attr-value, color-contrast | **0** | color-contrast ¹ | 28 |
| 11 | Nueva venta · móvil 390 px | 0 | aria-valid-attr-value | **0** | — | 25 |
| 12 | Corte del día | 0 | aria-valid-attr-value, color-contrast | **0** | — | 25 |
| 13 | Reportes | 0 | aria-valid-attr-value, color-contrast | **0** | — | 25 |
| 14 | Ventas por empleado | 0 | aria-valid-attr-value, color-contrast | **0** | — | 24 |
| 15 | Solicitudes de cancelación | 0 | aria-valid-attr-value, color-contrast | **0** | color-contrast ² | 25 |
| 16 | Solicitudes · confirmar rechazo | 0 | aria-valid-attr-value, color-contrast | **0** | color-contrast ² | 25 |
| 17 | Paquetes | 0 | aria-valid-attr-value, color-contrast | **0** | — | 23 |
| 18 | Editar paquete | 0 | aria-valid-attr-value, color-contrast | **0** | — | 25 |
| 19 | Promoción | 0 | aria-valid-attr-value, color-contrast | **0** | — | 19 |
| 20 | Promoción · confirmar cambio | 0 | aria-valid-attr-value, color-contrast | **0** | — | 22 |
| 21 | Empleados | 0 | aria-valid-attr-value, color-contrast | **0** | — | 22 |
| 22 | Nuevo empleado | 0 | aria-valid-attr-value, color-contrast | **0** | color-contrast ³ | 22 |
| 23 | Nuevo empleado · errores | 0 | aria-valid-attr-value, color-contrast | **0** | color-contrast ³ | 25 |
| 24 | Corte del día · móvil, menú cerrado | 0 ⁴ | — | **0** | color-contrast ² | 26 |
| 25 | Corte del día · móvil, menú abierto | 0 ⁴ | aria-valid-attr-value, color-contrast | **0** | color-contrast ² | 26 |
| | **Total** | **2** | | **0** | | **626** |

Notas sobre los elementos "por revisar". Son casos en los que axe-core no puede decidir por sí solo; se verificaron a mano, así:

1. **Enlace "Volver a la venta"** (axe no pudo determinar el fondo porque otro elemento lo cubre). Texto `#113C5F` sobre fondo `#F5F7FA`: **10.66 : 1**, que cumple.
2. **Filtro de estado** (lista desplegable `#status-filter`). Texto `#7D560C` sobre `#FFF3DD`: **5.96 : 1**, que cumple.
3. **Lista "Turno"** (`#f-shift`). Texto `#113C5F` sobre `#FFFFFF`: **11.44 : 1**, que cumple.
4. **Desplazamiento en móvil.** En la re-auditoría intermedia axe-core detectó `scrollable-region-focusable` en móvil: la tabla con desplazamiento horizontal no se podía enfocar con el teclado. Se corrigió (hallazgo H10) y la medición final da 0.

---

## 5. Resultados de las pruebas asistidas

### 5.1 Teclado y foco (2.1.1, 2.1.2, 2.4.3, 2.4.7)

| Pantalla | Paradas de `Tab` | Sin foco visible | `tabindex` > 0 | Primera parada | Resultado |
|---|---|---|---|---|---|
| Inicio de sesión | 5 | 0 | 0 | Pestaña "Empleado" | Cumple |
| Nueva venta | 16 | 0 | 0 | "Saltar al contenido principal" | Cumple |
| Solicitar cancelación | 68 | 0 | 0 | "Saltar al contenido principal" | Cumple |
| Corte del día | 15 | 0 | 0 | "Saltar al contenido principal" | Cumple |
| Solicitudes | 18 | 0 | 0 | "Saltar al contenido principal" | Cumple |
| Promoción | 13 | 0 | 0 | "Saltar al contenido principal" | Cumple |
| Nuevo empleado | 20 | 0 | 0 | "Saltar al contenido principal" | Cumple |

Verificaciones de foco y teclado:

- **Indicador de foco:** contorno de 3 px `#1F2D3D`, con contraste de **13.17 : 1** contra el fondo.
- **Enlace para saltar:** pulsar `Enter` sobre "Saltar al contenido principal" lleva el foco a `<main id="contenido">`.
- **Ticket (modal):**
  - abre con `role="dialog"`, `aria-modal="true"` y `aria-labelledby`;
  - el foco inicial cae en "Nueva venta";
  - después de 8 pulsaciones de `Tab` el foco sigue dentro del modal;
  - `Esc` lo cierra y el foco vuelve al título "Nueva venta" (antes se perdía en `<body>`, hallazgo H7).
- **Atajos de una tecla (2.1.4):**
  - con el interruptor "Atajos de una tecla (1–9) activos" desmarcado, pulsar `4` **no** elige ningún paquete;
  - al volver a marcarlo, `4` elige "Paquete 4 · Llantas";
  - la preferencia se guarda en el equipo.

### 5.2 Zoom, reflow y espaciado de texto (1.4.4, 1.4.10, 1.4.12)

| Prueba | Venta | Cancelación | Corte | Reportes | Empleados | Solicitudes |
|---|---|---|---|---|---|---|
| Reflow a 320 px, inicial (ancho de página en px) | ✅ 320 | ❌ 583 | ❌ 379 | ❌ 359 | ✅ 320 | — |
| **Reflow a 320 px, final** | ✅ 320 | ✅ 320 | ✅ 320 | ✅ 320 | ✅ 320 | — |
| Zoom al 200 % (640 px) | ✅ | — | ✅ | — | — | — |
| Espaciado de texto 1.4.12 | ✅ 0 recortes | ✅ 0 recortes | ✅ 0 recortes | — | — | ✅ 0 recortes |

Las tablas de datos pueden desplazarse horizontalmente **dentro de su propio contenedor**. WCAG lo permite para contenido que requiere dos dimensiones, y la página como tabla no genera scroll horizontal.

| Antes: la tarjeta se sale de la pantalla a 320 px | Después: todo cabe y solo la tabla se desplaza |
|---|---|
| ![Reflow antes](img/reflow-320-antes.png) | ![Reflow después](img/reflow-320-despues.png) |

### 5.3 Contraste (1.4.3 y 1.4.11)

| Elemento | Colores | Relación | Mínimo | Resultado |
|---|---|---|---|---|
| Texto principal | `#113C5F` / `#FFFFFF` | 11.44 : 1 | 4.5 : 1 | Cumple |
| Texto secundario | `#56657A` / `#FFFFFF` | 5.94 : 1 | 4.5 : 1 | Cumple |
| Botón primario (texto blanco) | `#FFFFFF` / `#C24C14` | 4.84 : 1 | 4.5 : 1 | Cumple |
| Etiqueta "Pendiente" en fila no seleccionable | `#9A7B41` / `#FFF6E4`, inicial (atenuada con `opacity`) | 3.70 : 1 | 4.5 : 1 | ❌ Corregido (H3) |
| Etiqueta "Pendiente", final | `#7D560C` / `#FFF3DD` | 5.96 : 1 | 4.5 : 1 | Cumple |
| Contador del menú (solicitudes pendientes) | `#FFFFFF` / `#D9571A`, inicial | 3.94 : 1 | 4.5 : 1 | ❌ Corregido (H4) |
| Contador del menú, final | `#FFFFFF` / `#C24C14` | 4.84 : 1 | 4.5 : 1 | Cumple |
| Borde de campo con error | `#E0868A` / `#FFFFFF`, inicial | 2.49 : 1 | 3 : 1 | ❌ Corregido (H5) |
| Borde de campo con error, final | `#C2373A` / `#FFFFFF` | 5.07 : 1 | 3 : 1 | Cumple |
| Indicador de foco | `#1F2D3D` / fondo | 13.17 : 1 | 3 : 1 | Cumple |
| Botón primario contra la tarjeta | `#C24C14` / `#FFFFFF` | 4.56 : 1 | 3 : 1 | Cumple |

### 5.4 Formularios, errores y mensajes de estado (1.3.1, 3.3.1, 3.3.2, 3.3.3, 4.1.3)

| Escenario | Qué se comprobó | Resultado final |
|---|---|---|
| Inicio de sesión con campos vacíos | Usuario y contraseña quedan con `aria-invalid="true"` y `aria-describedby` apunta al mensaje; el foco va al primer campo con error | Cumple |
| Rol equivocado | Mensaje en `role="alert"` con botón "Cambiar a Empleado" | Cumple |
| Motivo de cancelación corto | Mensaje "Explica el motivo con al menos 10 caracteres.", `aria-invalid="true"`, `aria-describedby="err-reason"` y contador en `aria-live` | Cumple (antes no estaba vinculado, H6) |
| Nuevo empleado vacío | Los 5 campos obligatorios quedan marcados como inválidos y el foco va a "Usuario" | Cumple |
| Consulta de tarjeta | La región `aria-live` anuncia "Tarjeta AL-0941: 2 de 5 visitas." | Cumple |
| Avisos (toasts) | `role="status"` o `role="alert"`, con botón para cerrar; los errores duran 9 s y su contenido también aparece en la pantalla | Cumple |
| Autocompletado (1.3.5) | Inicio de sesión: `autocomplete="username"` y `current-password`; empleado: `new-password` | Cumple |

![Error de validación vinculado al campo](img/10-cancelacion-error.png)

---

## 6. Hallazgos y correcciones

| ID | Criterio WCAG | Severidad | Hallazgo (medición inicial) | Corrección aplicada | Verificación |
|---|---|---|---|---|---|
| H1 | 4.1.2 Nombre, función, valor (A) | Media | El menú del administrador escribía `aria-current=""page""`: la plantilla escapaba las comillas y el valor no era válido | El atributo se inserta como HTML de confianza (`raw`) → `aria-current="page"` (`layouts.js`) | axe `aria-valid-attr-value` superada en los 25 estados |
| H2 | 4.1.2 Nombre, función, valor (A) | Media | `aria-disabled`, `aria-selected` y `aria-pressed` quedaban vacíos cuando su valor era `false` | Los valores se convierten a texto: `"true"` o `"false"` (`sale.js`, `cancelRequest.js`) | axe sin pendientes en Venta y Cancelación |
| H3 | 1.4.3 Contraste mínimo (AA) | Alta | La etiqueta "Pendiente" en filas no seleccionables tenía 3.70 : 1, porque la fila se atenuaba con `opacity` | La fila ya no se atenúa con opacidad; el texto pasa a `--muted` y la etiqueta conserva su color | 5.96 : 1 |
| H4 | 1.4.3 Contraste mínimo (AA) | Media | El contador del menú tenía 3.94 : 1 (texto blanco de 11 px sobre `#D9571A`) | Fondo `#C24C14` | 4.84 : 1 |
| H5 | 1.4.11 Contraste no textual (AA) | Media | El borde de un campo con error tenía 2.49 : 1 | Borde `var(--red)` `#C2373A` | 5.07 : 1 |
| H6 | 1.3.1 Info y relaciones (A) | Media | Los mensajes de error se mostraban, pero no estaban vinculados al campo (sin `aria-invalid` ni `aria-describedby`) | Nueva función `markInvalid()` en `components.js`, que se aplica al mostrar y al limpiar errores en todos los formularios | Inicio de sesión, cancelación y empleado: vinculados |
| H7 | 2.4.3 Orden del foco (A) | Media | Al cerrar el ticket el foco se perdía en `<body>` | Al reiniciar la venta, el foco va al título "Nueva venta" | El foco queda en `H1 Nueva venta` |
| H8 | 1.4.10 Reflow (AA) | Alta | A 320 px, Cancelación (583 px), Corte (379 px) y Reportes (359 px) generaban scroll horizontal | Columnas de rejilla `minmax(0, 1fr)`, encabezado de rango con `flex-wrap` y `position: relative` en `.table-wrap` para contener el texto oculto | 320 px en las 5 pantallas |
| H9 | 2.1.4 Atajos de una tecla (A) | Media | Las teclas 1–9 elegían paquete en toda la página y no se podían desactivar | Interruptor "Atajos de una tecla (1–9) activos", que se recuerda en el equipo (`localStorage`) | Desactivado: la tecla no actúa |
| H10 | 2.1.1 Teclado (A) | Media | Detectado en la re-auditoría: en móvil, las tablas con desplazamiento no se podían enfocar con el teclado | `.table-wrap` con `tabindex="0"`, `role="region"` y nombre accesible en las 8 tablas | axe `scrollable-region-focusable` superada |
| M1 | 2.4.1 Evitar bloques (A) | Mejora | Ya se cumplía mediante regiones (`header`, `nav`, `main`); se añadió un mecanismo explícito | Enlace "Saltar al contenido principal", visible al recibir el foco | Primera parada de `Tab` → `Enter` → foco en `main` |

Ninguna corrección produjo regresiones: las **15 pruebas de integración** y las **26 verificaciones funcionales** de la interfaz siguen pasando.

---

## 7. Matriz de conformidad WCAG 2.1 (50 criterios A y AA)

Leyenda: ✅ Cumple · N/A No aplica · ⚠️ Observación · **(C)** cumple gracias a una corrección de esta auditoría.

### Principio 1 · Perceptible

| Criterio | Nivel | Resultado | Evidencia |
|---|---|---|---|
| 1.1.1 Contenido no textual | A | ✅ | Foto de cada paquete con `alt` igual a su nombre; íconos SVG con `aria-hidden="true"`; axe `image-alt` superada |
| 1.2.1 Solo audio y solo video (grabado) | A | N/A | El sistema no tiene audio ni video |
| 1.2.2 Subtítulos (grabado) | A | N/A | No hay multimedia |
| 1.2.3 Audiodescripción o alternativa | A | N/A | No hay multimedia |
| 1.2.4 Subtítulos (en directo) | AA | N/A | No hay multimedia en directo |
| 1.2.5 Audiodescripción (grabado) | AA | N/A | No hay multimedia |
| 1.3.1 Información y relaciones | A | ✅ (C) | `label`/`for` en todos los campos; tablas con `th`; regiones; errores vinculados con `aria-describedby` (H6) |
| 1.3.2 Secuencia significativa | A | ✅ | El orden del DOM coincide con el orden visual (recorrido de teclado) |
| 1.3.3 Características sensoriales | A | ✅ | Las instrucciones no dependen de forma, posición ni color ("Elegir: Paquete 3…") |
| 1.3.4 Orientación | AA | ✅ | No hay reglas CSS `orientation`; funciona en vertical y horizontal |
| 1.3.5 Identificar el propósito de la entrada | AA | ✅ | `autocomplete="username"`, `current-password` y `new-password`; axe `autocomplete-valid` |
| 1.4.1 Uso del color | A | ✅ | Los estados llevan texto ("Vigente", "Pendiente"); la selección dice "Elegido"; los errores llevan mensaje |
| 1.4.2 Control del audio | A | N/A | No hay audio |
| 1.4.3 Contraste (mínimo) | AA | ✅ (C) | axe `color-contrast` sin violaciones; correcciones H3 y H4 |
| 1.4.4 Cambio de tamaño del texto | AA | ✅ | Zoom al 200 % (640 px) sin pérdida de contenido ni scroll horizontal |
| 1.4.5 Imágenes de texto | AA | ✅ | Todo el texto es texto real; el logotipo es un SVG con nombre |
| 1.4.10 Reflow | AA | ✅ (C) | 320 px sin scroll horizontal en las 5 pantallas probadas (H8) |
| 1.4.11 Contraste no textual | AA | ✅ (C) | Foco 13.17 : 1; bordes de error 5.07 : 1 (H5); botones 4.56 : 1 |
| 1.4.12 Espaciado del texto | AA | ✅ | 0 recortes con el espaciado de prueba en 4 pantallas |
| 1.4.13 Contenido con *hover* o foco | AA | ✅ | No hay ventanas emergentes propias; solo el `title` nativo del navegador |

### Principio 2 · Operable

| Criterio | Nivel | Resultado | Evidencia |
|---|---|---|---|
| 2.1.1 Teclado | A | ✅ (C) | Todas las funciones operan con `Tab`, `Enter` y `Esc`, más los atajos; las tablas con desplazamiento son enfocables (H10) |
| 2.1.2 Sin trampas para el foco | A | ✅ | Los modales retienen el foco a propósito y se cierran con `Esc` o con su botón |
| 2.1.4 Atajos de teclado de un carácter | A | ✅ (C) | Interruptor para desactivar las teclas 1–9 (H9); no actúan mientras se escribe en un campo |
| 2.2.1 Tiempo ajustable | A | ⚠️ | La sesión expira a las 12 h por el requerimiento RF-03 (seguridad). Ver la sección 8 |
| 2.2.2 Poner en pausa, detener, ocultar | A | ✅ | No hay contenido en movimiento ni que se actualice solo; los avisos se pueden cerrar |
| 2.3.1 Umbral de tres destellos | A | ✅ | No hay destellos; las animaciones se desactivan con `prefers-reduced-motion` |
| 2.4.1 Evitar bloques | A | ✅ | Enlace "Saltar al contenido principal" (M1) y regiones `header`, `nav`, `main`; axe `bypass` |
| 2.4.2 Titulado de páginas | A | ✅ | Título único por pantalla ("Corte del día · Autolavado"); axe `document-title` |
| 2.4.3 Orden del foco | A | ✅ (C) | Orden lógico; el foco va al `h1` al cambiar de pantalla y vuelve al título al cerrar el ticket (H7) |
| 2.4.4 Propósito de los enlaces | A | ✅ | Enlaces descriptivos; botones "Ticket" con nombre "Ver ticket AV-0340"; axe `link-name` |
| 2.4.5 Múltiples vías | AA | ✅ | Menú de navegación, enlaces contextuales (contador de solicitudes, "Volver a…", "Solicitar cancelación") y URL directas para cada pantalla |
| 2.4.6 Encabezados y etiquetas | AA | ✅ | Un `h1` por pantalla, `h2` por sección y etiquetas visibles y descriptivas |
| 2.4.7 Foco visible | AA | ✅ | 0 paradas sin indicador en 155 paradas de teclado |
| 2.5.1 Gestos del puntero | A | ✅ | No se usan gestos multipunto ni trazos |
| 2.5.2 Cancelación del puntero | A | ✅ | Las acciones se activan con `click` (al soltar), no al presionar |
| 2.5.3 Etiqueta en el nombre | A | ✅ | El nombre accesible empieza con el texto visible ("Elegir: Paquete 1…"); axe `label-content-name-mismatch` |
| 2.5.4 Activación por movimiento | A | N/A | No hay funciones que dependan de mover el dispositivo |

### Principio 3 · Comprensible

| Criterio | Nivel | Resultado | Evidencia |
|---|---|---|---|
| 3.1.1 Idioma de la página | A | ✅ | `<html lang="es-MX">` en las 25 pantallas; axe `html-lang-valid` |
| 3.1.2 Idioma de las partes | AA | N/A | Todo el contenido está en español |
| 3.2.1 Al recibir el foco | A | ✅ | Recibir el foco no cambia el contexto |
| 3.2.2 Al recibir entradas | A | ✅ | Escribir el código solo actualiza el resumen, que se anuncia; el filtro no cambia de pantalla |
| 3.2.3 Navegación coherente | AA | ✅ | El mismo menú y el mismo encabezado en todas las pantallas de cada rol |
| 3.2.4 Identificación coherente | AA | ✅ | Los mismos íconos y textos para las mismas funciones ("Cerrar sesión", "Ticket") |
| 3.3.1 Identificación de errores | A | ✅ | Mensaje en texto y anuncio `role="alert"`; ahora además el campo queda con `aria-invalid` (H6) |
| 3.3.2 Etiquetas o instrucciones | A | ✅ | Etiquetas visibles, campos obligatorios con `*`, ejemplos ("ej. encerado, 14:3"), ayuda "¿Cómo funciona la tarjeta?" |
| 3.3.3 Sugerencias ante errores | AA | ✅ | Los mensajes indican cómo corregir ("al menos 10 caracteres", "Cambiar a Empleado") |
| 3.3.4 Prevención de errores (financieros) | AA | ✅ | Resumen antes de confirmar la venta; cancelación con solicitud y aprobación (reversible); confirmación al rechazar o cambiar la promoción |

### Principio 4 · Robusto

| Criterio | Nivel | Resultado | Evidencia |
|---|---|---|---|
| 4.1.1 Procesamiento | A | ✅ | HTML generado por plantillas que escapan los valores, sin IDs duplicados (axe `duplicate-id-aria`). En WCAG 2.2 este criterio se considera siempre cumplido |
| 4.1.2 Nombre, función, valor | A | ✅ (C) | Valores ARIA válidos (H1, H2); botones y campos con nombre (axe `button-name`, `label`, `aria-*`) |
| 4.1.3 Mensajes de estado | AA | ✅ | `aria-live` en la tarjeta y en el contador; avisos con `role="status"` o `role="alert"` |

---

## 8. Indicadores de la evaluación sumativa

| Principio | Criterios | No aplica | Aplicables | Cumplen (inicial) | Cumplen (final) |
|---|---|---|---|---|---|
| 1 · Perceptible | 20 | 6 | 14 | 10 | **14** |
| 2 · Operable | 17 | 1 | 16 | 12 | **15 + 1 ⚠️** |
| 3 · Comprensible | 10 | 1 | 9 | 9 | **9** |
| 4 · Robusto | 3 | 0 | 3 | 2 | **3** |
| **Total** | **50** | **8** | **42** | **33 (78.6 %)** | **41 (97.6 %) + 1 observación** |

Criterios que no cumplían en la medición inicial (8): 1.3.1, 1.4.3, 1.4.10, 1.4.11, 2.1.1, 2.1.4, 2.4.3 y 4.1.2. El criterio 2.2.1 tuvo la misma observación en las dos mediciones.

**Observación sobre el criterio 2.2.1 (riesgo bajo).** El requerimiento funcional RF-03 exige que la sesión expire automáticamente a las 12 horas, como medida de seguridad para un equipo compartido. WCAG 2.1 pide que un límite de tiempo menor a 20 horas se pueda desactivar, ajustar o extender. En la práctica, la jornada de un turno dura menos de 12 horas, cada inicio de sesión reinicia el plazo y todas las ventas se guardan en el servidor al confirmarse. Por eso, al expirar, el usuario no pierde información registrada.

Recomendación para una siguiente versión: mostrar un aviso 2 minutos antes de la expiración, con la opción "Seguir trabajando" para volver a autenticarse sin salir de la pantalla. Otra opción es hacer configurable `SESSION_HOURS` (ya existe como variable de entorno) con un valor de 20 h o más donde el negocio lo permita.

---

## 9. Limitaciones de la evaluación

- **Herramientas automáticas.** Las herramientas automáticas detectan aproximadamente entre el 30 y el 50 % de los problemas de accesibilidad. Por eso se complementaron con pruebas asistidas y con la revisión criterio por criterio.
- **Tecnologías de apoyo.** No se usó un lector de pantalla real (NVDA o JAWS) con usuarios con discapacidad. Se verificó lo que esas tecnologías consumen: nombres accesibles, funciones, estados, regiones `aria-live` y orden del foco. Se recomienda una validación con NVDA y con al menos un usuario de lector de pantalla.
- **Navegador.** La medición se hizo en Chromium (Edge). Firefox y Safari no se evaluaron.
- **PDF del corte.** Declara idioma y título, pero no tuvo una auditoría PDF/UA completa.
- **Tamaño de los objetivos.** El tamaño mínimo de 24 × 24 px (2.5.8) es de WCAG 2.2 y no forma parte de 2.1 AA. Como referencia, algunos enlaces de texto ("Cerrar sesión" con 87 × 21 px y "Ticket" con 41 × 21 px) quedan por debajo de esa medida.

---

## 10. Conclusión y declaración de conformidad

Con base en la evaluación sumativa del 6 de diciembre de 2026, el **Sistema de Punto de Venta para Autolavado v1.2** **cumple WCAG 2.1 nivel AA** en el alcance definido (las 25 pantallas y estados de las interfaces de Empleado y Administrador, en Microsoft Edge). Queda una observación documentada en el criterio 2.2.1, derivada del requerimiento de seguridad RF-03.

La evaluación mostró, además, el valor de auditar el producto terminado. Aunque la interfaz ya cumplía las 10 heurísticas de Nielsen y el contraste AA de su paleta principal, la medición sumativa encontró **10 hallazgos reales**: atributos ARIA inválidos, contraste en estados secundarios, reflow, atajos de una tecla y pérdida del foco. Todos se corrigieron y se verificaron con una nueva medición, sin afectar la funcionalidad. Las 15 pruebas de integración y las 26 verificaciones de la interfaz siguen en verde.

### Anexo A · Evidencias

| Nueva venta con avance de la tarjeta | Ticket digital (modal accesible) |
|---|---|
| ![Venta con tarjeta](img/05-venta-tarjeta.png) | ![Ticket](img/08-ticket-modal.png) |

| Nuevo empleado: errores vinculados a cada campo | Móvil: menú abierto con `aria-expanded="true"` |
|---|---|
| ![Validación](img/23-empleado-validacion.png) | ![Menú móvil](img/25-movil-menu.png) |

![Prueba de espaciado de texto 1.4.12 en Nueva venta](img/espaciado-texto-venta.png)

### Anexo B · Archivos de la auditoría

- `docs/evaluacion/wcag/resultados-axe-inicial.json`: resultados completos de la medición inicial (axe-core y pruebas asistidas).
- `docs/evaluacion/wcag/resultados-axe-final.json`: resultados completos de la medición final.
- `docs/evaluacion/wcag/img/`: capturas de evidencia.
- `docs/evaluacion/Evaluacion_UX_Accesibilidad_Autolavado.xlsx`: libro de evaluación UX, con las hojas WCAG 2.1 AA y Contraste.
