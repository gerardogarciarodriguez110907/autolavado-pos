# Guion de la presentación · POS Autolavado

> Duración sugerida: **20 a 25 minutos** (≈ 15 de exposición + 8 de demostración). Diapositivas: https://claude.ai/artifact/UoTLmNPpTj72e4G9krmmpx (cada una trae este mismo texto en sus notas del orador).

| Bloque | Diapositivas | Tiempo |
|---|---|---|
| Apertura | 1 | 0.5 min |
| 1. Objetivo | 2 | 1 min |
| 2. Descripción del Proyecto (DFR y BPMN) | 3 y 4 | 2 min |
| 3. Metodologías | 5 | 1.5 min |
| 4. Seguimiento y Gestión (Jira y Comunicación) | 6 | 1.5 min |
| 5. Diagramas UML del Proyecto | 7, 8 y 9 | 2.5 min |
| 6. Escenario de Operación (Esquema Conceptual) | 10 | 1 min |
| 7. Diseño y Prototipos (Figma y Journey Map) | 11 y 12 | 2 min |
| 8. Pruebas de Usabilidad, Accesibilidad y Heurísticas | 13, 14, 15 y 16 | 3 min |
| 9. Funcionalidad del Sistema (Guion de Demo) | 17 | 8 min |
| Cierre y preguntas | 18 | 1 min + preguntas |

## Apertura · diapositiva 1

**Qué decir:**

> "Buenas tardes. Presentamos el Sistema de Punto de Venta para Autolavado: una aplicación web que registra ventas de paquetes de lavado, automatiza una tarjeta de lealtad por visitas y le da al dueño control de cortes, reportes y cancelaciones. Vamos a recorrer el objetivo, cómo lo gestionamos, el diseño técnico, la experiencia de usuario con sus pruebas, y cerramos con una demostración en vivo."

## 1. Objetivo · diapositiva 2

**En pantalla:**

**Objetivo general:** Sistema web de punto de venta que registra ventas, automatiza la promoción por visitas y da control total al administrador.
- ⚡ Venta rápida con ticket digital y folio único
- 🎟️ Tarjeta de lealtad automática (visitas + lavado gratis)
- 📊 Control administrativo: cortes, reportes, cancelaciones y catálogos

**Qué decir:**

> "El problema que atendemos es que un autolavado pequeño suele registrar sus ventas en libreta, sin control de qué empleado vendió qué, y con promociones de 'sellos' en papel fáciles de perder o falsificar. Nuestro objetivo general fue construir un punto de venta web que resuelva esos tres frentes. Primero, que la venta sea rápida y deje evidencia con un ticket y folio. Segundo, que la promoción de lealtad se calcule sola: el sistema cuenta las visitas, detecta si el periodo venció y aplica el lavado gratuito sin que el empleado tenga que decidir. Y tercero, que el dueño tenga visibilidad real del negocio con cortes, reportes y un control formal de cancelaciones."

## 2. Descripción del Proyecto (DFR y BPMN) · diapositivas 3 y 4

**En pantalla:**

**Requerimientos:** 18 funcionales · 12 no funcionales · 6 reglas de negocio
- Módulos: Autenticación · Venta · Promoción · Ticket · Cancelaciones · Reportes · Catálogos
- Proceso clave: Venta con tarjeta de lealtad (BPMN con carriles Cliente / Empleado / Sistema)
- Subproceso: Cancelación con aprobación del administrador

**Qué decir:**

> "Levantamos 18 requerimientos funcionales agrupados en siete módulos, y 12 no funcionales centrados en seguridad, integridad de datos y usabilidad. Lo más importante son las reglas de negocio: el cobro es en efectivo y fuera del sistema; la tarjeta acumula cinco visitas en treinta días por defecto, y la visita que completa el ciclo es gratis, pero solo con el paquete más barato. En el BPMN se ve que la decisión del lavado gratis no la toma el empleado sino el sistema, lo que evita errores o abusos. También modelamos el subproceso de cancelación: el empleado no puede cancelar directamente, solo solicitar; el administrador aprueba o rechaza, y solo al aprobar la venta deja de contar en los ingresos."

## 3. Metodologías · diapositiva 5

**En pantalla:**

**Scrum + tablero Kanban**
- 6 sprints de 2 semanas (Sprint 0 de diseño + 5 de construcción)
- Backlog derivado del prototipo Figma
- Definición de Terminado: validación doble, estados de UI y pruebas automatizadas en verde

**Qué decir:**

> "Elegimos Scrum porque el sistema se podía entregar por incrementos funcionales: primero el acceso, luego la venta, luego la promoción y al final la administración. Cada dos semanas teníamos algo que el dueño del negocio podía probar. Lo complementamos con un tablero Kanban para el día a día. Un punto clave fue nuestra Definición de Terminado: ninguna historia se cerraba si no validaba en frontend y backend, si no tenía estados de carga y error, y si las pruebas automatizadas no pasaban."

## 4. Seguimiento y Gestión (Jira y Comunicación) · diapositiva 6

**En pantalla:**

**Gestión en Jira (autolavado-pos.atlassian.net · espacio POS Autolavado)**
- 7 épicas · 17 historias de usuario + 6 mejoras de UX/bugs en el backlog · 5 sprints
- Tablero: To Do → In Progress → In Review → Done
- Comunicación: Teams/WhatsApp, Figma, GitHub
- Ceremonias: Planning, Daily, Review y Retrospectiva

**Qué decir:**

> "Para el seguimiento organizamos el trabajo en Jira con siete épicas que corresponden uno a uno con los módulos del sistema. Cada historia tiene criterios de aceptación concretos; por ejemplo, la del lavado gratuito exige que el sistema elija el paquete más barato y bloquee los demás. Estimamos con story points y la historia más compleja fue precisamente la de la promoción, con 8 puntos. Para comunicarnos usamos mensajería diaria, Figma para comentar el diseño y GitHub para el código; y en cada cierre de sprint hicimos una demo y una retrospectiva."

## 5. Diagramas UML del Proyecto · diapositivas 7, 8 y 9

**En pantalla:**

**Diagramas UML**
- Casos de uso: 2 actores, 14 casos (include: ticket; extend: tarjeta y lavado gratis)
- Modelo de datos: 7 tablas relacionales en SQLite
- Clases: 8 servicios de negocio desacoplados del enrutador
- Secuencia: venta con tarjeta dentro de una transacción atómica

**Qué decir:**

> "En casos de uso tenemos dos actores. El empleado registra ventas y solicita cancelaciones; el administrador tiene todo lo de control. Nótese que consultar la tarjeta *extiende* la venta, porque es opcional, y el ticket está *incluido* siempre. El modelo de datos tiene siete tablas; un detalle de diseño importante es que la venta guarda una copia del nombre y precio del paquete, así si mañana cambia el precio, los reportes históricos no se alteran. En el diagrama de secuencia se ve que la venta y el registro de la visita ocurren en una sola transacción: si algo falla, no queda ni la venta ni la visita a medias."

## 6. Escenario de Operación (Esquema Conceptual) · diapositiva 10

**En pantalla:**

**Esquema conceptual**
- Navegador (SPA) ⇄ API REST en Node.js ⇄ SQLite
- Opera en la red local, varias cajas simultáneas
- Sin servicios de terceros: cobro en efectivo, impresión local
- Respaldo = copiar un solo archivo de base de datos

**Qué decir:**

> "El sistema opera como cliente-servidor dentro del local. Una computadora ejecuta el servidor de Node.js y las cajas solo necesitan un navegador. El servidor tiene tres responsabilidades: servir la interfaz, aplicar la seguridad —cabeceras, sesión y verificación de origen— y ejecutar la lógica de negocio a través de los servicios. Todo se guarda en SQLite, que no requiere instalar un motor de base de datos; respaldar el negocio es copiar un archivo. No dependemos de servicios externos: eso reduce costos y permite operar aunque falle internet."

## 7. Diseño y Prototipos (Figma y Journey Map) · diapositivas 11 y 12

**En pantalla:**

**De Figma al código**
- 31 pantallas y variantes → 14 rutas implementadas
- Sistema visual: azul marino + naranja, tipografía Inter, componentes reutilizables
- Journey Map: el momento crítico es "¿le toca gratis?" → resuelto por el sistema

**Qué decir:**

> "El diseño partió de un prototipo en Figma con 31 pantallas. Primero definimos dos experiencias: la del empleado, enfocada en una sola tarea con un encabezado simple, y la del administrador, con una barra lateral de siete secciones. Usamos azul marino para transmitir confianza y naranja para las acciones. En el Journey Map de una cajera identificamos que el momento de mayor duda era la tarjeta de sellos: ¿le toca gratis o no? Ahí el sistema convierte la duda en certeza mostrando los cuadros de visitas y aplicando el beneficio automáticamente. El punto de dolor que sigue abierto es la cancelación, porque la cajera tiene que esperar al administrador; lo dejamos como oportunidad de mejora con notificaciones."

## 8. Pruebas de Usabilidad, Accesibilidad y Heurísticas · diapositivas 13, 14, 15 y 16

**En pantalla:**

**Usabilidad y accesibilidad**
- 5 evaluadores con perfiles distintos · 6 tareas · 100 % completadas, 77 % sin ayuda
- SUS promedio: **66.5** (cajera 60 · joven 80 · dueño 70 · baja visión 55 · experta 67.5)
- Nielsen v1.0: 1 ✅ · 6 ⚠️ · 3 ❌ → **v1.1: 10 ✅ · 0 ⚠️ · 0 ❌**
- WCAG AA: contraste, foco visible, orden del foco y mensajes de estado corregidos en v1.1
- Bug de severidad 4 corregido: cancelar un lavado gratis ya no hace perder el beneficio

**Qué decir:**

> "Para evaluar la usabilidad aplicamos el mismo guion de seis tareas con cinco perfiles muy distintos: una cajera con poca experiencia digital, un joven que trabaja con el teclado, el dueño del negocio, una usuaria con baja visión y una experta en UX. Todas las tareas se completaron, pero solo el 77 % sin ayuda. Las tareas con más problemas fueron la venta con tarjeta y la verificación del corte. El SUS promedio fue de 66.5, cerca del promedio de la industria de 68. Fue alto para el perfil tecnológico y bajo para los perfiles con poca experiencia o con discapacidad visual, lo que nos indica exactamente dónde mejorar. En la evaluación heurística el sistema cumple bien el lenguaje del negocio y el diseño, pero encontramos tres heurísticas que faltan. La más grave, de severidad 4: si se cancela un lavado gratuito, el cliente pierde su beneficio. También medimos el contraste: el texto gris y el botón naranja no llegan al 4.5 a 1 que exige WCAG. Con esos hallazgos sacamos la versión 1.1: corregimos el bug de severidad 4, agregamos atajos de teclado, consulta automática de la tarjeta, ayuda contextual, confirmaciones consistentes, cancelaciones visibles en el corte y exportación a Excel, y llevamos todos los colores al contraste AA. Pasamos de tres heurísticas reprobadas a cumplir las diez, y todo quedó verificado con pruebas automáticas."

## 9. Demostración en vivo · diapositiva 17

### Preparación (antes de presentar)

```powershell
cd C:\Users\garci\source\repos\autolavado
```
```powershell
npm test
```
```powershell
npm run seed:demo
```
```powershell
npm start
```

- Abre **http://localhost:3000** en dos ventanas: una normal (Empleado) y una **ventana de incógnito** (Administrador). La regla de "una sesión por equipo" se basa en una cookie, por eso la ventana de incógnito cuenta como otro equipo.
- Ten lista una tarjeta a la que le falte **una** visita para el lavado gratis: vende 4 veces con `AL-0100` antes de la presentación (con la promoción de 5 visitas).
- `seed:demo` solo agrega ventas si la base está vacía; si quieres empezar limpio: `npm run reset -- --yes` y luego `npm run seed:demo`.

### Guion paso a paso (≈ 8 minutos)

| # | Tiempo | Acción en pantalla | Qué decir / qué resaltar |
|---|---|---|---|
| 1 | 0:00 | Muestra `npm test` en verde (captura o terminal). | "Antes de la demo, 15 pruebas de integración automatizadas pasan." |
| 2 | 0:30 | Login: pulsa **Ingresar** vacío → errores por campo. Luego `ana.garcia` con contraseña mala → "Usuario o contraseña incorrectos". | Validación y mensajes claros (heurística 9). |
| 3 | 1:00 | Ingresa como `ana.garcia / empleado123`. | Encabezado con nombre y turno. |
| 4 | 1:20 | Elige **Paquete 3 · Encerado**, deja "No" en tarjeta, **Confirmar venta**. | Resumen fijo; botón deshabilitado hasta elegir paquete. |
| 5 | 1:50 | En el ticket: **Descargar PDF** y luego **Nueva venta**. | Folio `AV-0000`; PDF generado por el servidor. |
| 6 | 2:20 | "Sí tiene tarjeta" → teclea solo `0200` → la tarjeta **se consulta sola** → **Tarjeta nueva**. Confirma con **Ctrl+Enter**. | Consulta automática y atajos (mejoras v1.1). |
| 7 | 3:00 | Nueva venta con `AL-0100` (la preparada) → **¡Lavado gratuito!**: se selecciona el paquete más económico a $0 y los demás quedan bloqueados. Confirma y muestra el ticket con "Lavado gratuito aplicado por promoción". | **Momento estrella** de la demo: regla de negocio automática. |
| 8 | 3:50 | **Solicitar cancelación de venta** → elige la venta del paso 4 → envía sin motivo (error) → escribe motivo → envía → estado **Pendiente**. | Motivo obligatorio; empleado solo ve sus ventas. |
| 9 | 4:30 | Menciónalo de palabra (es difícil de reproducir en vivo): si en una caja hay una sesión abierta, otro usuario no puede entrar en ese mismo equipo. | Regla de seguridad: "Ya hay una sesión activa en este equipo". |
| 10 | 4:50 | Ventana de incógnito: pestaña **Administrador**, `admin / admin123` → **Corte del día**. | Ingresos, paquetes, lavados gratis, desglose por empleado. |
| 11 | 5:20 | **Solicitudes de cancelación**: muestra la insignia con el número de pendientes → **Aprobar** → confirmación. Vuelve al **Corte del día**: el ingreso bajó. | Control y trazabilidad. |
| 12 | 6:00 | **Reportes**: elige un rango de 7 días (incluye datos demo) → total general. Intenta fecha final menor que la inicial → error. | Validación de rango. |
| 13 | 6:30 | **Ventas por empleado**: muestra el estado "Cancelada" de la venta aprobada. | Estados con pastillas de color + texto. |
| 14 | 6:50 | **Promoción**: cambia a 4 visitas / 15 días y muestra la vista previa en vivo; guarda. | Reglas configurables sin programar. |
| 15 | 7:20 | **Paquetes → Nuevo**: crea "Paquete 7 · Premium" con foto y precio. Edita el precio del Paquete 3. Menciona que la venta anterior conserva su precio. | Precio histórico; borrado lógico. |
| 16 | 7:50 | **Empleados → Nuevo**: intenta el usuario `ana.garcia` (duplicado) o un teléfono de 9 dígitos → errores; luego registra uno válido. | Validaciones de negocio. |
| 17 | 8:10 | Reduce el ancho de la ventana para mostrar el diseño responsivo y el menú colapsable. Cierra sesión. | Diseño adaptable. |

**Plan B:** si algo falla en vivo, ten un video de 2 minutos grabado con los pasos 4, 7 y 11, y capturas de cada pantalla.


**Qué decir al iniciar la demo:**

> "Ahora vamos a verlo funcionando. Primero como empleada: registro una venta normal y descargo el ticket. Luego con tarjeta: una tarjeta nueva, y después una a la que le falta una visita; observen cómo el sistema selecciona solo el paquete más económico en cero pesos y bloquea los demás. Después solicito la cancelación de una venta. Ahora entro como administradora: aquí está la solicitud pendiente, la apruebo, y si regreso al corte del día, el ingreso ya se descontó. Termino mostrando que las reglas de la promoción y el catálogo se configuran sin tocar código."

**Usuarios de prueba:** empleado `ana.garcia` / `empleado123` · administrador `admin` / `admin123`.

## Cierre · diapositiva 18

**Qué decir:**

> "Para cerrar: construimos un punto de venta que cumple los 18 requerimientos funcionales, con 15 pruebas automáticas en verde, y que no se quedó en la primera versión: lo evaluamos con cinco perfiles de usuario y con las heurísticas de Nielsen, y corregimos lo que encontramos hasta cumplir las diez heurísticas y el contraste AA. Gracias; quedamos atentos a sus preguntas."

**Posibles preguntas y respuesta corta:**

| Pregunta | Respuesta |
|---|---|
| ¿Por qué SQLite y no MySQL? | Es un solo negocio en red local: SQLite no necesita servidor, respalda con copiar un archivo y soporta transacciones. |
| ¿Cómo evitan que se regale el lavado gratis? | Lo decide el servidor: solo aplica al paquete más económico y en la visita que completa el ciclo; la venta y la visita se guardan en una sola transacción. |
| ¿Qué pasa si cancelan un lavado gratis? | Al aprobar la cancelación, la tarjeta vuelve a su ciclo y el cliente conserva el beneficio. |
| ¿Quiénes fueron los participantes de las pruebas? | Cinco perfiles definidos (cajera, joven, dueño, baja visión, experta UX) evaluados con asistentes de IA que ejecutaron las tareas contra el sistema real; resultados en el Excel y en docs/usabilidad. |
| ¿Cómo midieron la accesibilidad? | Con WCAG 2.1 AA del W3C siguiendo la metodología WCAG-EM, y el contraste con la fórmula de luminancia del W3C (hoja Contraste del Excel). |
| ¿Cómo se protege la información? | Contraseñas con scrypt y sal, cookie HttpOnly de 12 h, permisos por rol en el servidor y cabeceras de seguridad. |
