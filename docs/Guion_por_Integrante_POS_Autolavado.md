# Guion por integrante · POS Autolavado

**Presentación Integradora · Análisis y Diseño de Software · 4°C DSM**

> Duración total: **unos 25 minutos**, más las preguntas. Cada quien avanza sus propias diapositivas. El texto de "Qué decir" es una guía: no hace falta leerlo palabra por palabra, pero sí respetar los datos (números, nombres de diagramas y criterios).

## Reparto

| Orden | Integrante | Diapositivas | Tema | Tiempo |
|---|---|---|---|---|
| 1 | **Gerardo García Rodríguez** | 1 y 2 | Apertura y objetivo | 1.5 min |
| 2 | **Ramón Rodríguez Memije** | 3, 4 y 5 | Requerimientos (DFR), BPMN y metodología | 3.5 min |
| 3 | **Ángel Said Brito Ibarra** | 6, 7, 8 y 9 | Jira y comunicación, diagramas UML | 4 min |
| 4 | **Alondra Raziel Albarrán Candia** | 10, 11 y 12 | Escenario de operación, Figma y journey map | 3.5 min |
| 5 | **Yara Ayme Pacheco Mendoza** | 13, 14, 15 y 16 | Usabilidad, heurísticas, accesibilidad y auditoría WCAG | 4.5 min |
| 6 | **Jairo Jesús Velázquez Ojeda** | 17 y 18 (demo, parte A) | Mejoras v1.1 y demostración como empleado | 4.5 min |
| 7 | **Gerardo García Rodríguez** | 18 (demo, parte B) y 19 | Demostración como administrador, cierre y preguntas | 4.5 min |

```mermaid
flowchart LR
  G1["Gerardo<br/>1–2"] --> R["Ramón<br/>3–5"] --> A["Ángel<br/>6–9"] --> AL["Alondra<br/>10–12"] --> Y["Yara<br/>13–16"] --> J["Jairo<br/>17 + demo A"] --> G2["Gerardo<br/>demo B + 19"]
```

**Logística**

- **Computadora de la presentación:** la maneja quien está hablando. Pasen el control (o el clicker) en cada transición.
- **Computadora de la demo:** Jairo la prepara antes de empezar (ver "Preparación de la demo"). Lleva dos ventanas abiertas: la normal para el empleado y una de incógnito para el administrador.
- **Plan B:** Jairo guarda un video de 2 minutos con la venta, el lavado gratis y la aprobación de la cancelación, por si falla algo en vivo.
- **Ensayo:** hagan al menos un ensayo completo con cronómetro. Si se pasan de tiempo, recorten el "Qué decir" y no las transiciones.

---

## 1 · Gerardo García · Apertura y objetivo (diapositivas 1 y 2)

### Diapositiva 1 · Portada (30 s)

**Qué decir:**

> "Buenas tardes. Somos el equipo de 4°C DSM: Alondra, Ángel, Yara, Ramón, Jairo y yo, Gerardo. Presentamos el Sistema de Punto de Venta para Autolavado: una aplicación web que registra ventas de paquetes de lavado, automatiza una tarjeta de lealtad por visitas y le da al dueño control de cortes, reportes y cancelaciones. Vamos a recorrer el objetivo, cómo lo gestionamos, el diseño técnico, la experiencia de usuario con sus pruebas, y cerramos con una demostración en vivo."

### Diapositiva 2 · Objetivo (1 min)

**En pantalla:** vender rápido, premiar al cliente frecuente y darle control al dueño; tres tarjetas: venta estandarizada, lealtad automática y control del negocio.

**Qué decir:**

> "El problema: un autolavado pequeño suele registrar sus ventas en libreta, sin saber qué empleado vendió qué, y con tarjetas de sellos de papel que se pierden o se falsifican. Nuestro objetivo fue un punto de venta web que resolviera esos tres frentes. Primero, que la venta sea rápida y deje evidencia con un ticket y un folio. Segundo, que la promoción se calcule sola: el sistema cuenta las visitas, detecta si el periodo venció y aplica el lavado gratis. Tercero, que el dueño tenga visibilidad con cortes, reportes y un control formal de las cancelaciones."

**Transición:** *"Ramón les explica qué requerimientos levantamos y cómo es el proceso del negocio."*

---

## 2 · Ramón Rodríguez · Requerimientos, BPMN y metodología (diapositivas 3, 4 y 5)

### Diapositiva 3 · Requerimientos, el documento de requerimientos funcionales (DFR) (1.2 min)

**En pantalla:** 18 requerimientos funcionales en 7 módulos, 12 no funcionales y 6 reglas de negocio.

**Qué decir:**

> "Levantamos 18 requerimientos funcionales, agrupados en siete módulos: autenticación, venta, promoción, ticket, cancelaciones, reportes y catálogos. También levantamos 12 no funcionales, centrados en seguridad, integridad de datos y usabilidad. Por ejemplo, las contraseñas se guardan cifradas con scrypt y los permisos se validan en el servidor. Lo más importante son las reglas de negocio: el cobro es en efectivo, la tarjeta acumula cinco visitas en treinta días y la visita que completa el ciclo es gratis, pero solo con el paquete más barato. Además, cada venta guarda una copia del precio, así los reportes históricos no cambian si mañana sube un paquete."

### Diapositiva 4 · BPMN (1 min)

**En pantalla:** proceso "Venta con tarjeta de lealtad" con carriles Empleado y Sistema, y el subproceso de cancelación.

**Qué decir:**

> "En el BPMN se ve que la decisión del lavado gratis no la toma el empleado, sino el sistema, y eso evita errores y abusos. El empleado elige el paquete y teclea la tarjeta. El sistema evalúa su estado, decide si se completa el ciclo y registra la venta y la visita en una sola transacción. También modelamos el subproceso de cancelación: el empleado no puede cancelar directamente, solo solicitarlo, y el administrador aprueba o rechaza."

### Diapositiva 5 · Metodología (1.2 min)

**En pantalla:** Scrum con tablero Kanban, 6 sprints de 2 semanas y la Definición de Terminado.

**Qué decir:**

> "Elegimos una metodología ágil, Scrum, porque el sistema se podía entregar por incrementos: primero el acceso, luego la venta, después la promoción y al final la administración. Cada dos semanas había algo que el dueño podía probar. Trabajamos seis sprints: uno de diseño y cinco de construcción. Lo complementamos con un tablero Kanban para el día a día. Nuestra Definición de Terminado exigía validación en el frontend y en el backend, estados de carga y de error, y las pruebas automatizadas en verde."

**Transición:** *"Ángel les muestra cómo dimos seguimiento en Jira y los diagramas UML."*

---

## 3 · Ángel Brito · Jira, comunicación y UML (diapositivas 6, 7, 8 y 9)

### Diapositiva 6 · Seguimiento en Jira (1.3 min)

**En pantalla:** 7 épicas, una por módulo; tablero, comunicación y ceremonias.

**Qué decir:**

> "Organizamos el trabajo en Jira con siete épicas, una por cada módulo del sistema, y 17 historias de usuario repartidas en cinco sprints, más seis mejoras de experiencia de usuario que salieron de las pruebas. Cada historia tiene criterios de aceptación concretos; por ejemplo, la del lavado gratuito exige que el sistema elija el paquete más barato y bloquee los demás. Las tareas están asignadas a cada integrante del equipo. Para comunicarnos usamos mensajería diaria, Figma para comentar el diseño y GitHub para el código, y en cada cierre de sprint hicimos una revisión y una retrospectiva."

> 💡 Si hay tiempo, abre el tablero real en **autolavado-pos.atlassian.net** durante 20 segundos.

### Diapositiva 7 · Casos de uso (0.8 min)

**Qué decir:**

> "En los casos de uso hay dos actores. El empleado registra ventas y solicita cancelaciones; el administrador tiene todo lo de control: el corte, los reportes, las solicitudes y los catálogos. Consultar la tarjeta *extiende* la venta, porque es opcional, y emitir el ticket está *incluido* siempre. El lavado gratuito, a su vez, extiende la consulta de la tarjeta."

### Diapositiva 8 · Modelo de datos (1 min)

**Qué decir:**

> "El modelo de datos tiene siete tablas en SQLite. La central es ventas: guarda el folio, el empleado, el paquete, el precio de lista y el importe cobrado, la tarjeta y el número de visita. Un detalle importante es que la venta copia el nombre y el precio del paquete, así que si mañana cambia el precio, los reportes históricos no se alteran. Por la misma razón, los paquetes y los empleados se eliminan de forma lógica."

### Diapositiva 9 · Secuencia (0.9 min)

**Qué decir:**

> "En el diagrama de secuencia se ve el flujo principal. La interfaz consulta la tarjeta, el servidor valida la sesión y el rol, y el servicio de tarjetas evalúa el estado contando las visitas del periodo. Al confirmar, el servicio de ventas abre una transacción: registra la visita, inserta la venta, asigna el folio y, si fue un lavado gratis, cierra el ciclo. Si algo falla, no queda ni la venta ni la visita a medias."

**Transición:** *"Alondra les explica cómo opera el sistema en el negocio y cómo lo diseñamos."*

---

## 4 · Alondra Albarrán · Escenario de operación, Figma y journey map (diapositivas 10, 11 y 12)

### Diapositiva 10 · Escenario de operación (1 min)

**En pantalla:** esquema conceptual cliente-servidor en la red local: navegadores, servidor Node.js y SQLite.

**Qué decir:**

> "El sistema opera como cliente-servidor dentro del local. Una computadora ejecuta el servidor de Node.js y las cajas solo necesitan un navegador. El servidor sirve la interfaz, aplica la seguridad, es decir, cabeceras, sesión y verificación de origen, y ejecuta la lógica de negocio. Todo se guarda en SQLite, que no requiere instalar un motor de base de datos: respaldar el negocio es copiar un archivo. No dependemos de servicios externos, lo que reduce costos y permite operar aunque falle internet."

### Diapositiva 11 · De Figma al sistema (1.3 min)

**Qué decir:**

> "El diseño partió de un prototipo en Figma con 31 pantallas y 38 variantes: una por cada estado de la tarjeta, tickets con y sin tarjeta, y solicitudes aprobadas y rechazadas. Definimos dos experiencias: la del empleado, enfocada en una sola tarea, y la del administrador, con una barra lateral de siete secciones. A la izquierda está el frame de Figma y a la derecha el sistema real. La implementación respeta la paleta, la tipografía y los componentes, y agrega mejoras que salieron de las pruebas, como la ayuda de la tarjeta."

### Diapositiva 12 · Journey map (1.2 min)

**Qué decir:**

> "En el journey map seguimos a Ana, una cajera, atendiendo a un cliente frecuente: desde que inicia su turno hasta que entrega el ticket. El momento de mayor duda era la tarjeta de sellos: ¿le toca gratis o no? Ahí el sistema convierte la duda en certeza, porque muestra las visitas, cuántas faltan y aplica el beneficio solo. El punto de dolor que seguía abierto era la cancelación, porque la cajera depende del administrador; en la versión 1.1 ya ve en la pantalla de venta cuántas solicitudes tiene pendientes."

**Transición:** *"Yara les presenta cómo probamos la usabilidad y la accesibilidad."*

---

## 5 · Yara Pacheco · Usabilidad, heurísticas y accesibilidad (diapositivas 13, 14, 15 y 16)

### Diapositiva 13 · Pruebas de usabilidad (1.3 min)

**En pantalla:** 5 perfiles, 6 tareas, SUS de 66.5 y 100 % de tareas completadas.

**Qué decir:**

> "Aplicamos el mismo guion de seis tareas a cinco perfiles muy distintos: una cajera con poca experiencia digital, un joven que trabaja con el teclado, el dueño del negocio, una usuaria con baja visión y una experta en UX. Todas las tareas se completaron, pero solo el 77 % sin ayuda. El cuestionario SUS dio 66.5 en promedio, cerca del promedio de la industria, que es 68. Fue alto para el perfil tecnológico y bajo para la cajera y la usuaria con baja visión, y eso nos dijo exactamente dónde mejorar. Toda la evidencia está en el Excel de evaluación."

### Diapositiva 14 · Heurísticas de Nielsen (1 min)

**Qué decir:**

> "Evaluamos cada pantalla con las diez heurísticas de Nielsen. En la versión 1.0 solo una se cumplía por completo, seis parcialmente y tres faltaban: control y libertad, flexibilidad y eficiencia, y ayuda. La más grave, de severidad 4: si se cancelaba un lavado gratuito, el cliente perdía su beneficio. Con esos hallazgos sacamos la versión 1.1, y hoy se cumplen las diez."

### Diapositiva 15 · Contraste y accesibilidad (1 min)

**Qué decir:**

> "La usuaria con baja visión nos hizo medir el contraste real de cada color con la fórmula del W3C. El texto gris, el botón naranja y el contorno de foco no llegaban al mínimo de WCAG. Cambiamos la paleta sin perder la identidad: el texto secundario pasó de 3.48 a 5.94 a 1, el botón de 3.94 a 4.84 y el foco de 1.58 a 11.4."

### Diapositiva 16 · Auditoría WCAG 2.1 AA (1.2 min)

**En pantalla:** 0 violaciones, 41 de 42 criterios, 10 hallazgos corregidos y 5 de 5 pantallas a 320 px.

**Qué decir:**

> "Al final hicimos una evaluación sumativa: auditamos la versión final contra los 50 criterios de WCAG 2.1, nivel A y AA, con la metodología WCAG-EM del W3C. Usamos la herramienta axe-core en 25 pantallas y estados, y probamos a mano el teclado, el zoom, la pantalla de 320 píxeles y el espaciado de texto. La primera medición encontró 10 fallos reales; los corregimos y volvimos a medir: cero violaciones y 41 de 42 criterios cumplidos. El único pendiente es el 2.2.1, porque el requerimiento RF-03 exige cerrar la sesión a las 12 horas por seguridad; lo dejamos documentado con una recomendación."

**Transición:** *"Jairo les muestra qué cambió y lo vemos funcionando."*

---

## 6 · Jairo Velázquez · Mejoras y demostración como empleado (diapositivas 17 y 18, parte A)

### Diapositiva 17 · Lo que cambió después de las pruebas (1 min)

**Qué decir:**

> "Estas son las correcciones que salieron de las pruebas. La más importante: si se cancela un lavado gratuito, el cliente conserva su beneficio. La venta es más rápida con atajos de teclado y con la consulta automática de la tarjeta. El inicio de sesión explica cuando se eligió la pestaña equivocada. El corte del día muestra las cancelaciones y quién las aprobó, y los reportes se exportan a Excel. Todo quedó verificado con 15 pruebas automáticas y 26 verificaciones en el navegador."

### Diapositiva 18 · Demostración, parte A: empleado (3.5 min)

**Qué decir al iniciar:** *"Ahora vamos a verlo funcionando. Primero como empleada."*

| # | Acción en pantalla (ventana normal) | Qué resaltar |
|---|---|---|
| A1 | Pulsa **Ingresar** con los campos vacíos: aparecen los errores en cada campo. | "Los errores dicen qué falta y en qué campo." |
| A2 | Entra con `ana.garcia` / `empleado123`. | Nombre y turno en el encabezado. |
| A3 | Pulsa la tecla **3** (elige el Encerado) y luego **Ctrl + Enter** para confirmar. | Venta en dos teclas. |
| A4 | En el ticket: **Descargar PDF** y luego **Nueva venta**. | Folio único `AV-…`; el PDF lo genera el servidor. |
| A5 | "¿Tiene tarjeta?" → **Sí** → teclea solo `0200`. | La tarjeta se consulta sola y avisa "Tarjeta nueva"; para un cliente sin tarjeta está el botón **Dar tarjeta nueva**. |
| A6 | Borra y teclea `0100`, la tarjeta preparada con 4 visitas. | ⭐ **Momento estrella:** muestra las visitas y el plazo; como es la quinta visita, el sistema aplica el paquete más económico en $0, bloquea los demás y explica el cambio. Confirma. |
| A7 | **Solicitar cancelación de venta** → elige la venta de A3 → envía con un motivo corto (error) → escribe un motivo válido → **Enviar**. | Motivo obligatorio de al menos 10 caracteres; queda en estado **Pendiente**. |

**Transición:** *"Gerardo entra ahora como administrador para atender esa solicitud."*

---

## 7 · Gerardo García · Demostración como administrador y cierre (diapositivas 18, parte B, y 19)

### Diapositiva 18 · Demostración, parte B: administrador (3.5 min)

| # | Acción en pantalla (ventana de incógnito) | Qué resaltar |
|---|---|---|
| B1 | Pestaña **Administrador**, `admin` / `admin123` → **Corte del día**. | Ingresos, paquetes y desglose por empleado. |
| B2 | **Solicitudes de cancelación** (el contador muestra las pendientes) → **Aprobar** → confirmar. | Control y trazabilidad. |
| B3 | Regresa al **Corte del día**: la venta aparece en "Cancelaciones aprobadas", con quién la aprobó, y el ingreso bajó. | Las cifras siempre cuadran. |
| B4 | **Reportes** → rango de 7 días → **Descargar CSV**. | Se abre en Excel. |
| B5 | **Promoción** → cambia a 4 visitas → **Guardar**: pide confirmación porque hay tarjetas en curso. Cancela. | Reglas configurables sin programar. |
| B6 | **Empleados → Nuevo** → **Guardar** vacío: errores por campo. | Validaciones. |
| B7 | Angosta la ventana del navegador: aparece el menú móvil. | Diseño adaptable. |

### Diapositiva 19 · Cierre (1 min)

**Qué decir:**

> "Para cerrar: construimos un punto de venta que cumple los 18 requerimientos funcionales, con pruebas automáticas en verde, y que no se quedó en la primera versión. Lo evaluamos con cinco perfiles de usuario y con las heurísticas de Nielsen, corregimos lo que encontramos hasta cumplir las diez, y al final auditamos la accesibilidad con WCAG 2.1 AA y quedó sin violaciones. El código está en GitHub y la documentación completa en el documento del proyecto. Gracias; quedamos atentos a sus preguntas."

---

## Preguntas: quién responde

Gerardo recibe cada pregunta y se la pasa a quien domina el tema.

| Pregunta probable | Responde | Respuesta corta |
|---|---|---|
| ¿Por qué SQLite y no MySQL? | Alondra | Es un solo negocio en red local: SQLite no necesita servidor, se respalda copiando un archivo y soporta transacciones. |
| ¿Cómo evitan que se regale el lavado gratis? | Ángel | Lo decide el servidor: solo aplica al paquete más económico y en la visita que completa el ciclo; la venta y la visita se guardan en una sola transacción. |
| ¿Qué pasa si cancelan un lavado gratis? | Jairo | Al aprobar la cancelación, la tarjeta regresa a su ciclo y el cliente conserva el beneficio. |
| ¿Por qué Scrum y no un modelo tradicional? | Ramón | Los requisitos se podían entregar por módulos y validar cada dos semanas con el dueño; un modelo en cascada habría dejado las pruebas hasta el final. |
| ¿Quiénes fueron los participantes de las pruebas? | Yara | Cinco perfiles definidos (cajera, joven, dueño, baja visión y experta en UX), evaluados con asistentes de IA que ejecutaron las tareas en el sistema real. La evidencia está en el Excel y en los informes de cada participante. |
| ¿Cómo midieron la accesibilidad? | Yara | Con WCAG 2.1 AA del W3C y la metodología WCAG-EM: la herramienta axe-core en 25 pantallas y estados, pruebas manuales de teclado, zoom y reflow, y el contraste con la fórmula del W3C. |
| ¿Cómo se protege la información? | Gerardo | Contraseñas cifradas con scrypt y sal, cookie HttpOnly que expira a las 12 h, permisos por rol validados en el servidor y cabeceras de seguridad. |
| ¿Cómo se repartieron el trabajo? | Ángel | Con historias en Jira asignadas por integrante y revisadas en cada sprint; el tablero lo muestra. |

---

## Preparación de la demo (responsable: Jairo, 15 minutos antes)

Correr estos comandos en la carpeta del proyecto:

```powershell
npm test
```
```powershell
npm run reset -- --yes
```
```powershell
npm run seed:demo
```
```powershell
npm start
```

1. Abre **http://localhost:3000** en una ventana normal, para el empleado, y en una **ventana de incógnito**, para el administrador.
2. Prepara la tarjeta del lavado gratis: con `ana.garcia`, registra **4 ventas** con la tarjeta `AL-0100`. En la demo, la quinta visita será la gratis.
3. Cierra la sesión del empleado, para que en vivo se vea el inicio de sesión.
4. Ten abierto el video del plan B y el tablero de Jira en otra pestaña.

**Usuarios de prueba:** empleado `ana.garcia` / `empleado123` · administrador `admin` / `admin123`.
