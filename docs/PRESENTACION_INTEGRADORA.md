# Presentación Integradora · Sistema de Punto de Venta para Autolavado

> **Repositorio:** https://github.com/gerardogarciarodriguez110907/autolavado-pos
>
> **Cada punto incluye** el contenido técnico, el texto para la diapositiva y el guion. Los diagramas están en Mermaid (en el PDF aparecen dibujados).
>
> **Evidencia con herramienta:** [`docs/evaluacion/Evaluacion_UX_Accesibilidad_Autolavado.xlsx`](evaluacion/Evaluacion_UX_Accesibilidad_Autolavado.xlsx)
>
> **Diapositivas (18, con notas del orador):** https://claude.ai/artifact/UoTLmNPpTj72e4G9krmmpx · se presentan en pantalla completa o se descargan como PowerPoint/PDF.

## Índice según los requisitos de la presentación

| Requisito | Dónde está |
|---|---|
| Objetivo | §1 Objetivo |
| Descripción (DFR, BPMN) | §2.1 Requerimientos (DFR) · §2.2 BPMN |
| Metodologías (ágil o tradicional) | §3 Metodología: Scrum con tablero Kanban |
| Seguimiento (comunicación, Jira) | §4 Seguimiento y gestión: proyecto real en Jira, comunicación y ceremonias |
| Diagramas UML de todo el proyecto | §5 Casos de uso, entidad-relación, clases y secuencia |
| Escenario de operación (esquema conceptual) | §6 Escenario de operación |
| Prototipos en Figma (construcción, journey map) | §7.1 Conceptualización y frames de Figma · §7.2 Customer Journey Map |
| Pruebas de usabilidad y accesibilidad · evidencia UX | §8.3 Pruebas con 5 participantes, tareas y SUS · informes en `docs/usabilidad/` |
| Evidencia con herramienta (Excel de evaluación) | §8.6 Libro de Excel (SUS, tareas, heurísticas, WCAG, contraste, requerimientos) |
| Evidencia de heurísticas | §8.1 Evaluación v1.0 · §8.4 Antes y después (10/10) |
| Accesibilidad (W3C) | §8.2 WCAG 2.1 AA · §8.7 Informe con la metodología WCAG-EM del W3C |
| Funcionalidad del sistema | §9 Guion de la demostración · §7 Galería de capturas · §8.5 Verificación de los 18 requerimientos |

**Ficha técnica del sistema (para tener a mano)**

| Elemento | Detalle real del proyecto |
|---|---|
| Tipo | Aplicación web SPA + API REST (monolito modular) |
| Backend | Node.js 22.13+ sin dependencias externas (`node:http`, `node:sqlite`, `node:crypto`) |
| Base de datos | SQLite (`data/autolavado.db`), modo WAL, llaves foráneas, transacciones `BEGIN IMMEDIATE` |
| Frontend | HTML + CSS + JavaScript ES Modules, enrutador propio con History API y carga diferida por pantalla |
| Seguridad | Hash `scrypt` con sal, cookie `HttpOnly`/`SameSite=Lax` de 12 h, roles validados en servidor, CSP, `nosniff`, `X-Frame-Options`, verificación de `Origin`, protección de rutas `..` |
| Extras | Generación de ticket PDF en el servidor, carga de fotografías (JPG/PNG/WEBP ≤ 3 MB) |
| Pruebas | 15 pruebas de integración de la API con `node --test` (`tests/api.test.mjs`) y 26 verificaciones en navegador |
| Usuarios | 2 roles: **Empleado** (venta) y **Administrador** (gestión y reportes) |
| Pantallas | 14 rutas, basadas en un diseño Figma de 31 pantallas y variantes |

---

## 1. Objetivo

### Contenido técnico

**Objetivo general**
Desarrollar un sistema web de punto de venta para un autolavado que registre la venta de paquetes de lavado, administre un programa de lealtad por tarjeta de visitas y proporcione al administrador control operativo (cortes, reportes, cancelaciones, catálogo y personal), garantizando la trazabilidad e integridad de cada transacción.

**Objetivos específicos**
1. **Agilizar y estandarizar la venta en mostrador**: permitir que el empleado seleccione un paquete, valide la tarjeta de promoción del cliente y emita un ticket digital (impresión o PDF) con folio único en menos de un minuto.
2. **Automatizar el programa de lealtad**: contabilizar visitas por tarjeta (`AL-0000`) dentro de un periodo configurable, detectar periodos vencidos y aplicar automáticamente el lavado gratuito con el paquete más económico al completar el ciclo.
3. **Dar control y visibilidad al administrador**: ofrecer corte del día, reportes por rango de fechas y por empleado, un flujo de aprobación de cancelaciones que excluye las ventas canceladas de los ingresos, y la gestión de paquetes, promoción y empleados con permisos por rol.

### Diapositiva
**Objetivo general:** Sistema web de punto de venta que registra ventas, automatiza la promoción por visitas y da control total al administrador.
- ⚡ Venta rápida con ticket digital y folio único
- 🎟️ Tarjeta de lealtad automática (visitas + lavado gratis)
- 📊 Control administrativo: cortes, reportes, cancelaciones y catálogos

### Guion
"El problema que atendemos es que un autolavado pequeño suele registrar sus ventas en libreta, sin control de qué empleado vendió qué, y con promociones de 'sellos' en papel fáciles de perder o falsificar. Nuestro objetivo general fue construir un punto de venta web que resuelva esos tres frentes. Primero, que la venta sea rápida y deje evidencia con un ticket y folio. Segundo, que la promoción de lealtad se calcule sola: el sistema cuenta las visitas, detecta si el periodo venció y aplica el lavado gratuito sin que el empleado tenga que decidir. Y tercero, que el dueño tenga visibilidad real del negocio con cortes, reportes y un control formal de cancelaciones."

---

## 2. Descripción del Proyecto (DFR y BPMN)

### 2.1 Documento de Requerimientos (DFR)

**Actores:** Empleado (cajero), Administrador (dueño/encargado), Cliente (actor externo, no usa el sistema).

#### Requerimientos funcionales

| ID | Módulo | Requerimiento | Rol |
|---|---|---|---|
| RF-01 | Autenticación | Iniciar sesión eligiendo tipo de acceso (Empleado/Administrador) con usuario y contraseña. | Ambos |
| RF-02 | Autenticación | Bloquear el inicio de sesión de otro usuario si ya hay una sesión activa en el mismo equipo. | Sistema |
| RF-03 | Autenticación | Cerrar sesión y expirar la sesión automáticamente a las 12 horas. | Ambos |
| RF-04 | Venta | Mostrar el catálogo de paquetes activos con foto, descripción y precio en MXN. | Empleado |
| RF-05 | Venta | Seleccionar un paquete y ver el resumen de la venta antes de confirmar. | Empleado |
| RF-06 | Promoción | Consultar una tarjeta con formato `AL-0000` y mostrar su estado: nueva, vigente (avance y días restantes), lavado gratuito, periodo vencido o ciclo completado. | Empleado |
| RF-07 | Promoción | Al completar el ciclo, aplicar automáticamente el paquete más económico con importe $0 y bloquear los demás. | Sistema |
| RF-08 | Venta | Registrar la venta con folio consecutivo `AV-0000`, empleado, paquete, precio de lista e importe. | Empleado |
| RF-09 | Ticket | Mostrar un ticket digital con opción de imprimir, descargar PDF e iniciar una nueva venta. | Empleado |
| RF-10 | Cancelación | Solicitar la cancelación de una venta propia, buscando por folio y con motivo obligatorio (máx. 300 caracteres). | Empleado |
| RF-11 | Cancelación | Listar solicitudes filtradas por estado y aprobar o rechazar con confirmación; al aprobar la venta se excluye de ingresos. | Administrador |
| RF-12 | Reportes | Generar el corte del día por fecha: ingresos, paquetes vendidos, lavados gratuitos y desglose por empleado. | Administrador |
| RF-13 | Reportes | Generar reporte por rango de fechas (máx. 1 año) con total general, incluyendo días sin ventas. | Administrador |
| RF-14 | Reportes | Consultar ventas por empleado con detalle y estado de cada venta. | Administrador |
| RF-15 | Paquetes | Alta, edición y baja lógica de paquetes con fotografía; las ventas anteriores conservan su precio. | Administrador |
| RF-16 | Promoción | Configurar número de visitas (2–20) y periodo en días (1–365) con vista previa. | Administrador |
| RF-17 | Empleados | Alta, edición (incluye cambio de contraseña) y baja lógica de empleados. | Administrador |
| RF-18 | Navegación | Mostrar el número de solicitudes pendientes en el menú lateral del administrador. | Sistema |

#### Requerimientos no funcionales

| ID | Categoría | Requerimiento |
|---|---|---|
| RNF-01 | Seguridad | Contraseñas almacenadas con hash `scrypt` y sal única por usuario. |
| RNF-02 | Seguridad | Sesión por cookie `HttpOnly` y `SameSite=Lax`; permisos por rol validados en el servidor. |
| RNF-03 | Seguridad | Cabeceras CSP, `nosniff`, `X-Frame-Options: DENY`, verificación de origen en peticiones que modifican datos y bloqueo de rutas `..`. |
| RNF-04 | Integridad | Las ventas y aprobaciones se ejecutan en transacciones; la venta guarda una copia del nombre y precio del paquete (precio histórico). |
| RNF-05 | Integridad | Borrado lógico de paquetes y empleados para conservar el historial. |
| RNF-06 | Validación | Toda entrada se valida en frontend y backend (formatos, longitudes, rangos, duplicados). |
| RNF-07 | Portabilidad | Sin dependencias externas: solo requiere Node.js 22.13+; funciona en Windows, macOS y Linux. |
| RNF-08 | Usabilidad | Interfaz en español (es-MX), mensajes de error claros junto al campo, confirmación antes de acciones destructivas. |
| RNF-09 | Rendimiento | Carga diferida de cada pantalla; respuestas de API en JSON; índices en fechas de venta, tarjetas y estado de solicitudes. |
| RNF-10 | Diseño adaptable | Interfaz responsiva (puntos de corte 1280, 1100, 960 y 640 px) y estilos de impresión para el ticket. |
| RNF-11 | Mantenibilidad | Arquitectura por capas (rutas → servicios → base de datos) y pruebas de integración automatizadas. |
| RNF-12 | Disponibilidad local | Opera en red local (127.0.0.1 por defecto; `HOST=0.0.0.0` para varias cajas). |

#### Reglas de negocio
- **RN-01** El cobro se hace en efectivo fuera del sistema; el sistema solo registra el importe.
- **RN-02** La tarjeta acumula visitas dentro de un periodo (por defecto 5 visitas en 30 días).
- **RN-03** La visita que completa el ciclo es gratuita y solo aplica al paquete más económico.
- **RN-04** Si el periodo vence, el conteo se reinicia y la venta cuenta como primera visita.
- **RN-05** Un empleado solo ve y cancela sus propias ventas; una venta solo puede tener una solicitud pendiente.
- **RN-06** Debe existir al menos un paquete activo.

### 2.2 BPMN · Proceso de negocio "Venta de lavado con tarjeta de promoción"

**Texto estructurado**

| # | Carril | Elemento BPMN | Descripción |
|---|---|---|---|
| 1 | Cliente | Evento de inicio | El cliente llega y solicita un lavado. |
| 2 | Empleado | Tarea | Selecciona el paquete en el sistema. |
| 3 | Empleado | Compuerta exclusiva | ¿El cliente tiene tarjeta? |
| 4a | Empleado | Tarea | (No) Registra la venta sin acumular visitas. |
| 4b | Empleado | Tarea | (Sí) Teclea el código `AL-0000` y consulta. |
| 5 | Sistema | Tarea de servicio | Evalúa la tarjeta: nueva / vigente / vencida / reinicio / gratis. |
| 6 | Sistema | Compuerta exclusiva | ¿Esta visita completa el ciclo? |
| 7a | Sistema | Tarea | (Sí) Selecciona el paquete más económico en $0 y bloquea los demás. |
| 7b | Sistema | Tarea | (No) Muestra avance de visitas y días restantes. |
| 8 | Empleado | Tarea | Confirma la venta. |
| 9 | Sistema | Tarea de servicio | Registra venta + visita en una transacción y asigna folio `AV-0000`. |
| 10 | Empleado | Compuerta exclusiva | ¿El importe es mayor a $0? → Cobra en efectivo. |
| 11 | Empleado | Tarea | Entrega ticket (impreso o PDF). |
| 12 | Cliente | Evento de fin | Recibe el servicio de lavado. |

Subproceso relacionado: **Cancelación de venta** (Empleado solicita con motivo → Administrador revisa → Compuerta aprobar/rechazar → si aprueba, la venta pasa a `cancelada` y sale de los ingresos).

```mermaid
flowchart LR
  subgraph C["Cliente"]
    S((Inicio:<br/>llega el cliente)) --> C1[Solicita un lavado]
    C9[Paga en efectivo] --> C10[Recibe ticket y servicio]
    C10 --> E((Fin))
  end

  subgraph EM["Empleado"]
    E1[Selecciona paquete] --> G1{¿Tiene tarjeta?}
    G1 -- No --> E2[Venta sin tarjeta]
    G1 -- Sí --> E3[Teclea código AL-0000<br/>y consulta]
    E4[Confirma la venta]
    G3{¿Importe mayor a $0?}
    E5[Entrega ticket<br/>imprimir / PDF]
  end

  subgraph SI["Sistema POS"]
    S1[Evalúa estado de la tarjeta] --> G2{¿Completa el ciclo?}
    G2 -- Sí --> S2[Aplica paquete más<br/>económico en $0]
    G2 -- No --> S3[Muestra visitas y<br/>días restantes]
    S4[(Registra venta + visita<br/>en transacción y genera folio)]
  end

  C1 --> E1
  E3 --> S1
  S2 --> E4
  S3 --> E4
  E2 --> E4
  E4 --> S4
  S4 --> G3
  G3 -- Sí --> C9
  G3 -- No, lavado gratis --> E5
  C9 --> E5
  E5 --> C10
```

```mermaid
flowchart LR
  subgraph EMP["Empleado"]
    A((Inicio)) --> A1[Busca la venta por folio]
    A1 --> A2[Escribe motivo obligatorio]
    A2 --> A3[Envía solicitud]
  end
  subgraph SYS["Sistema"]
    B1[Valida: venta propia, no cancelada,<br/>sin solicitud pendiente] --> B2[(Solicitud = Pendiente)]
    B4[(Venta = Cancelada<br/>se excluye de ingresos)]
    B5[(Venta sigue Vigente)]
  end
  subgraph ADM["Administrador"]
    D1[Revisa solicitudes pendientes] --> D2{¿Aprueba?}
    D2 -- Sí --> D3[Confirma aprobación]
    D2 -- No --> D4[Rechaza]
    F((Fin))
  end
  A3 --> B1
  B2 --> D1
  D3 --> B4 --> F
  D4 --> B5 --> F
```

### Diapositiva
**Requerimientos:** 18 funcionales · 12 no funcionales · 6 reglas de negocio
- Módulos: Autenticación · Venta · Promoción · Ticket · Cancelaciones · Reportes · Catálogos
- Proceso clave: Venta con tarjeta de lealtad (BPMN con carriles Cliente / Empleado / Sistema)
- Subproceso: Cancelación con aprobación del administrador

### Guion
"Levantamos 18 requerimientos funcionales agrupados en siete módulos, y 12 no funcionales centrados en seguridad, integridad de datos y usabilidad. Lo más importante son las reglas de negocio: el cobro es en efectivo y fuera del sistema; la tarjeta acumula cinco visitas en treinta días por defecto, y la visita que completa el ciclo es gratis, pero solo con el paquete más barato. En el BPMN se ve que la decisión del lavado gratis no la toma el empleado sino el sistema, lo que evita errores o abusos. También modelamos el subproceso de cancelación: el empleado no puede cancelar directamente, solo solicitar; el administrador aprueba o rechaza, y solo al aprobar la venta deja de contar en los ingresos."

---

## 3. Metodologías

### Contenido técnico

**Metodología propuesta: Scrum con tablero Kanban (Scrumban ligero)**

Justificación:
- El sistema se divide naturalmente en **incrementos entregables** (login → venta → promoción → ticket → administración), ideal para sprints.
- Existía un **diseño Figma previo** (31 pantallas) que funcionó como backlog visual: cada pantalla o grupo de pantallas se convirtió en historias.
- Equipo pequeño: se mantuvieron las ceremonias esenciales de Scrum y un tablero Kanban con límite WIP para el flujo diario.
- Las **pruebas de integración automatizadas** sirvieron como parte de la *Definición de Terminado*.

**Roles**
| Rol Scrum | Responsabilidad |
|---|---|
| Product Owner | Representa al dueño del autolavado; prioriza el backlog y valida cada incremento. |
| Scrum Master | Facilita ceremonias, elimina bloqueos, cuida el tablero. |
| Equipo de desarrollo | Diseño UX/UI, backend, frontend y pruebas. |

**Fases y sprints (2 semanas cada uno)**

| Sprint | Meta | Entregables reales en el código |
|---|---|---|
| Sprint 0 · Descubrimiento | Entender el negocio y diseñar | Entrevista con el dueño, DFR, BPMN, prototipo Figma (31 pantallas), sistema visual (colores, tipografía Inter) |
| Sprint 1 · Base y acceso | Infraestructura y login seguro | `server.js`, `app.js`, esquema SQLite, `authService` (scrypt, sesiones, bloqueo por equipo), pantalla de login |
| Sprint 2 · Venta | Vender un paquete y emitir ticket | `packageService`, `saleService` (folio, transacción), pantalla de venta, ticket digital, PDF en servidor |
| Sprint 3 · Promoción | Programa de lealtad | `cardService` (5 estados), lavado gratuito automático, configuración de la promoción |
| Sprint 4 · Administración | Control del negocio | Corte del día, reportes por rango, ventas por empleado, solicitudes de cancelación y aprobación |
| Sprint 5 · Catálogos y cierre | Gestión y calidad | CRUD de paquetes (fotografía) y empleados, pruebas de integración, evaluación heurística, ajustes de accesibilidad y responsivo, README |

**Definición de Terminado (DoD)**
1. Cumple los criterios de aceptación de la historia.
2. Validación en frontend **y** backend.
3. Estados de carga, vacío y error implementados.
4. Prueba de integración agregada o actualizada y `npm test` en verde.
5. Revisado contra el diseño Figma y en pantalla angosta.

```mermaid
gantt
  title Plan de sprints · POS Autolavado
  dateFormat  YYYY-MM-DD
  axisFormat  %d/%m
  section Descubrimiento
  Sprint 0 · DFR, BPMN, Figma        :s0, 2026-09-07, 14d
  section Construcción
  Sprint 1 · Base y login            :s1, after s0, 14d
  Sprint 2 · Venta y ticket          :s2, after s1, 14d
  Sprint 3 · Promoción / tarjetas    :s3, after s2, 14d
  Sprint 4 · Reportes y cancelaciones:s4, after s3, 14d
  section Cierre
  Sprint 5 · Catálogos, pruebas, UX  :s5, after s4, 14d
```

> Ajusta las fechas a tu calendario real del cuatrimestre/semestre.

### Diapositiva
**Scrum + tablero Kanban**
- 6 sprints de 2 semanas (Sprint 0 de diseño + 5 de construcción)
- Backlog derivado del prototipo Figma
- Definición de Terminado: validación doble, estados de UI y pruebas automatizadas en verde

### Guion
"Elegimos Scrum porque el sistema se podía entregar por incrementos funcionales: primero el acceso, luego la venta, luego la promoción y al final la administración. Cada dos semanas teníamos algo que el dueño del negocio podía probar. Lo complementamos con un tablero Kanban para el día a día. Un punto clave fue nuestra Definición de Terminado: ninguna historia se cerraba si no validaba en frontend y backend, si no tenía estados de carga y error, y si las pruebas automatizadas no pasaban."

---

## 4. Seguimiento y Gestión (Jira y Comunicación)

### Contenido técnico

#### Proyecto real en Jira

- **Sitio:** https://autolavado-pos.atlassian.net (Jira Software, plan Free)
- **Espacio:** *POS Autolavado* · clave `SCRUM` · plantilla Scrum
- **Tablero:** https://autolavado-pos.atlassian.net/jira/software/projects/SCRUM/boards/1 · columnas `To Do → In Progress → In Review → Done`
- **Backlog:** https://autolavado-pos.atlassian.net/jira/software/projects/SCRUM/boards/1/backlog
- **Cronograma (épicas con sus historias):** https://autolavado-pos.atlassian.net/jira/software/projects/SCRUM/boards/1/timeline

| Épica (clave) | Historias (clave) | Sprint |
|---|---|---|
| E1 · Autenticación y sesiones (SCRUM-5) | SCRUM-12 Iniciar sesión · SCRUM-13 Bloquear segunda sesión por equipo | Sprint 1 |
| | SCRUM-34 [UX H9] Mensaje para rol equivocado | Backlog |
| E2 · Venta de paquetes y ticket (SCRUM-6) | SCRUM-14 Catálogo · SCRUM-15 Confirmar venta con folio · SCRUM-16 Ticket PDF | Sprint 2 |
| E3 · Programa de lealtad (SCRUM-7) | SCRUM-17 Consultar tarjeta · SCRUM-18 Lavado gratuito automático · SCRUM-19 Configurar promoción | Sprint 3 |
| | SCRUM-20 [UX H5] Confirmar cambios de promoción · SCRUM-21 [Bug · Sev. 4] Restaurar beneficio al cancelar | Backlog |
| E4 · Cancelaciones (SCRUM-8) | SCRUM-22 Solicitar cancelación · SCRUM-23 Aprobar/rechazar | Sprint 4 |
| E5 · Reportes y corte (SCRUM-9) | SCRUM-24 Corte del día · SCRUM-25 Reporte por rango · SCRUM-26 Ventas por empleado | Sprint 4 |
| | SCRUM-27 [UX H1/H6] Cancelaciones en el corte y exportar | Backlog |
| E6 · Catálogos (SCRUM-10) | SCRUM-28 Gestión de paquetes · SCRUM-29 Gestión de empleados | Sprint 5 |
| E7 · Calidad, seguridad y UX (SCRUM-11) | SCRUM-30 Pruebas de integración · SCRUM-31 Aviso de cambios sin guardar | Sprint 5 |
| | SCRUM-32 [UX WCAG] Contraste y foco visible · SCRUM-33 [UX H7] Atajos de teclado | Backlog |

> El Sprint 0 de Jira contiene las 2 tareas de ejemplo que crea la plantilla (SCRUM-1, SCRUM-2; y SCRUM-3 en el backlog). Puedes borrarlas o renombrarlas como actividades de descubrimiento (entrevista con el dueño, prototipo en Figma).
> Las tablas de abajo son el diseño original del backlog (con estimación en story points); en Jira se usaron las claves `SCRUM-n` de la tabla anterior.

**Diseño del backlog:** Tablero Scrum · Columnas: `To Do → In Progress → In Review → Done`

#### Épicas

| Clave | Épica |
|---|---|
| SCRUM-5 (E1) | Autenticación y sesiones |
| SCRUM-6 (E2) | Venta de paquetes y ticket |
| SCRUM-7 (E3) | Programa de lealtad (tarjetas y promoción) |
| SCRUM-8 (E4) | Cancelaciones |
| SCRUM-9 (E5) | Reportes y corte |
| SCRUM-10 (E6) | Catálogos (paquetes y empleados) |
| SCRUM-11 (E7) | Calidad, seguridad y UX |

#### Historias de usuario clave

| Clave | Épica | Historia | Criterios de aceptación | SP | Sprint |
|---|---|---|---|---|---|
| SCRUM-12 | E1 | Como **empleado** quiero iniciar sesión con mi usuario para registrar ventas a mi nombre. | Pestañas Empleado/Admin; error "Usuario o contraseña incorrectos"; rol incorrecto rechazado. | 3 | 1 |
| SCRUM-13 | E1 | Como **administrador** quiero que un equipo no tenga dos sesiones de usuarios distintos para evitar ventas a nombre de otro. | Mensaje "Ya hay una sesión activa en este equipo". | 3 | 1 |
| SCRUM-14 | E2 | Como **empleado** quiero ver los paquetes con foto y precio para ofrecerlos al cliente. | Tarjetas con imagen, descripción y precio MXN; estado vacío. | 2 | 2 |
| SCRUM-15 | E2 | Como **empleado** quiero confirmar la venta y obtener un folio para tener evidencia. | Folio `AV-0000`; resumen previo; botón deshabilitado sin paquete. | 5 | 2 |
| SCRUM-16 | E2 | Como **empleado** quiero imprimir o descargar el ticket en PDF para entregarlo al cliente. | Imprimir, Descargar PDF, Nueva venta. | 3 | 2 |
| SCRUM-17 | E3 | Como **empleado** quiero consultar la tarjeta del cliente para ver sus visitas acumuladas. | Formato `AL-0000`; muestra visitas y días restantes. | 5 | 3 |
| SCRUM-18 | E3 | Como **cliente frecuente** quiero que mi lavado gratis se aplique automáticamente para no tener que reclamarlo. | En la visita N se elige el paquete más económico a $0 y se bloquean los demás. | 8 | 3 |
| SCRUM-19 | E3 | Como **administrador** quiero configurar visitas y periodo para ajustar la promoción. | Visitas 2–20, días 1–365, vista previa en vivo. | 3 | 3 |
| SCRUM-22 | E4 | Como **empleado** quiero solicitar la cancelación de una venta mía con un motivo para corregir errores. | Búsqueda por folio; motivo obligatorio; estado "Pendiente". | 5 | 4 |
| SCRUM-23 | E4 | Como **administrador** quiero aprobar o rechazar cancelaciones para controlar los ingresos. | Filtro por estado; confirmación; aprobada = fuera de ingresos. | 5 | 4 |
| SCRUM-24 | E5 | Como **administrador** quiero el corte del día para cuadrar la caja. | Ingresos, paquetes, lavados gratis y desglose por empleado. | 5 | 4 |
| SCRUM-25 | E5 | Como **administrador** quiero un reporte por rango de fechas para analizar el negocio. | Valida rango; máximo 1 año; total general. | 3 | 4 |
| SCRUM-26 | E5 | Como **administrador** quiero ver las ventas por empleado para medir desempeño. | Detalle y estado de cada venta. | 3 | 4 |
| SCRUM-28 | E6 | Como **administrador** quiero dar de alta paquetes con foto para mantener el catálogo. | JPG/PNG/WEBP ≤ 3 MB; nombre único; precio histórico conservado. | 5 | 5 |
| SCRUM-29 | E6 | Como **administrador** quiero gestionar empleados para controlar quién accede. | Usuario único; teléfono de 10 dígitos; baja revoca sesiones. | 5 | 5 |
| SCRUM-30 | E7 | Como **equipo** queremos pruebas de integración para evitar regresiones. | 10 escenarios con `npm test`. | 5 | 5 |
| SCRUM-31 | E7 | Como **usuario** quiero una advertencia al salir de un formulario con cambios sin guardar. | Diálogo de confirmación. | 2 | 5 |

**Ejemplos de bugs/tareas registrados** (opcionales para mostrar el tablero vivo): "Si cambia el código de tarjeta después de consultar, la consulta anterior sigue aplicando" → corregido invalidando la consulta; "Lavado gratis no debe aplicar a paquetes más caros" → validación en servidor.

#### Comunicación y ceremonias

| Herramienta / ceremonia | Uso | Frecuencia |
|---|---|---|
| Jira | Backlog, sprints, tablero, burndown | Continuo |
| WhatsApp / Microsoft Teams | Comunicación diaria y avisos rápidos | Diario |
| Figma | Prototipo y comentarios de diseño | Sprint 0 y revisiones |
| Git + GitHub | Control de versiones, ramas por historia | Continuo |
| Google Drive | DFR, BPMN, actas | Por entrega |
| Sprint Planning | Selección de historias y estimación en story points | Inicio de sprint (1 h) |
| Daily Scrum | ¿Qué hice? ¿Qué haré? ¿Bloqueos? | Diario (15 min) |
| Sprint Review | Demo al Product Owner (dueño del autolavado) | Fin de sprint |
| Retrospectiva | Qué funcionó / qué mejorar | Fin de sprint |

```mermaid
flowchart LR
  BL[Product Backlog<br/>Jira SCRUM] --> SP[Sprint Planning]
  SP --> SB[Sprint Backlog]
  SB --> D{{Daily Scrum<br/>15 min}}
  D --> K[Tablero: To Do → In Progress →<br/>In Review → Done]
  K --> D
  K --> INC[Incremento funcional<br/>npm test en verde]
  INC --> RV[Sprint Review<br/>con el dueño]
  RV --> RT[Retrospectiva]
  RT --> BL
```

> **Importación rápida a Jira:** el archivo [`docs/jira/jira-import.csv`](jira/jira-import.csv) contiene las 7 épicas, las 17 historias y 6 historias/bugs del backlog de usabilidad. En Jira: *Configuración del proyecto → Importar problemas desde CSV*, y mapea las columnas (Issue Type, Summary, Description, Epic Name/Epic Link, Story Points, Sprint, Labels, Priority).

### Diapositiva
**Gestión en Jira (autolavado-pos.atlassian.net · espacio POS Autolavado)**
- 7 épicas · 17 historias de usuario + 6 mejoras de UX/bugs en el backlog · 5 sprints
- Tablero: To Do → In Progress → In Review → Done
- Comunicación: Teams/WhatsApp, Figma, GitHub
- Ceremonias: Planning, Daily, Review y Retrospectiva

### Guion
"Para el seguimiento organizamos el trabajo en Jira con siete épicas que corresponden uno a uno con los módulos del sistema. Cada historia tiene criterios de aceptación concretos; por ejemplo, la del lavado gratuito exige que el sistema elija el paquete más barato y bloquee los demás. Estimamos con story points y la historia más compleja fue precisamente la de la promoción, con 8 puntos. Para comunicarnos usamos mensajería diaria, Figma para comentar el diseño y GitHub para el código; y en cada cierre de sprint hicimos una demo y una retrospectiva."

---

## 5. Diagramas UML del Proyecto

### 5.1 Diagrama de Casos de Uso

> Mermaid no tiene un tipo "use case" nativo; este diagrama usa la notación equivalente (actores, límite del sistema y relaciones `include`/`extend`).

```mermaid
flowchart LR
  EMP(["👤 Empleado"])
  ADM(["👤 Administrador"])

  subgraph POS["Sistema POS Autolavado"]
    UC1(["Iniciar sesión"])
    UC2(["Cerrar sesión"])
    UC3(["Registrar venta"])
    UC4(["Consultar tarjeta de promoción"])
    UC5(["Aplicar lavado gratuito"])
    UC6(["Emitir ticket / PDF"])
    UC7(["Solicitar cancelación"])
    UC8(["Resolver solicitud de cancelación"])
    UC9(["Consultar corte del día"])
    UC10(["Generar reporte por rango"])
    UC11(["Consultar ventas por empleado"])
    UC12(["Gestionar paquetes"])
    UC13(["Configurar promoción"])
    UC14(["Gestionar empleados"])
  end

  EMP --- UC1
  EMP --- UC2
  EMP --- UC3
  EMP --- UC7
  ADM --- UC1
  ADM --- UC2
  ADM --- UC8
  ADM --- UC9
  ADM --- UC10
  ADM --- UC11
  ADM --- UC12
  ADM --- UC13
  ADM --- UC14

  UC3 -. "«include»" .-> UC6
  UC4 -. "«extend»" .-> UC3
  UC5 -. "«extend»" .-> UC4
```

### 5.2 Diagrama Entidad-Relación (base de datos real)

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : "abre"
  USERS ||--o{ SALES : "registra"
  PACKAGES ||--o{ SALES : "se vende en"
  CARDS |o--o{ SALES : "acumula visita"
  SALES ||--o{ CANCELLATION_REQUESTS : "puede tener"
  USERS ||--o{ CANCELLATION_REQUESTS : "solicita"
  USERS |o--o{ CANCELLATION_REQUESTS : "resuelve"

  USERS {
    int id PK
    text username UK
    text password_hash
    text full_name
    text role "admin | employee"
    text phone
    text hire_date
    text shift "Matutino | Vespertino"
    int active
    text created_at
  }
  SESSIONS {
    text token PK
    int user_id FK
    text device_id
    text created_at
    text expires_at
    int revoked
  }
  PACKAGES {
    int id PK
    text name
    text card_title
    text description
    int price_cents
    text image_path
    int active
    text created_at
    text updated_at
  }
  PROMOTION {
    int id PK "siempre 1"
    int visits_required
    int period_days
    int active
    text updated_at
  }
  CARDS {
    int id PK
    text code UK "AL-0000"
    text period_start
    text created_at
  }
  SALES {
    int id PK
    text folio UK "AV-0000"
    int user_id FK
    int package_id FK
    text package_name
    int list_price_cents
    int amount_cents
    int card_id FK
    int visit_number
    int visits_required
    int is_free
    text status "vigente | cancelada"
    text created_at
  }
  CANCELLATION_REQUESTS {
    int id PK
    int sale_id FK
    int requested_by FK
    text reason
    text status "pendiente | aprobada | rechazada"
    text created_at
    text resolved_at
    int resolved_by FK
  }
```

### 5.3 Diagrama de Clases (capa de servicios)

```mermaid
classDiagram
  direction LR
  class ApiRouter {
    +match(method, path)
    +requireRole(role)
  }
  class AuthService {
    +login(input, deviceId)
    +logout(token)
    +authenticate(token)
    +requireUser(token)
  }
  class PackageService {
    +list()
    +get(id)
    +cheapest()
    +create(input)
    +update(id, input)
    +remove(id)
  }
  class PromotionService {
    +get()
    +update(input)
  }
  class CardService {
    +evaluate(code, now)
    +registerVisit(code, now)
    +completeCycle(cardId)
  }
  class SaleService {
    +create(user, input)
    +get(user, id)
    +recentForUser(user, search)
  }
  class CancellationService {
    +create(user, input)
    +list(status)
    +pendingCount()
    +approve(admin, id)
    +reject(admin, id)
  }
  class ReportService {
    +daySummary(date)
    +range(from, to)
    +salesByEmployee(date)
  }
  class EmployeeService {
    +list()
    +create(input)
    +update(id, input)
    +remove(id)
  }
  class PdfBuilder {
    +buildTicketPdf(sale)
  }
  class Database {
    <<SQLite>>
    +transaction(fn)
  }

  ApiRouter --> AuthService
  ApiRouter --> SaleService
  ApiRouter --> CancellationService
  ApiRouter --> ReportService
  ApiRouter --> PackageService
  ApiRouter --> PromotionService
  ApiRouter --> EmployeeService
  ApiRouter --> PdfBuilder
  SaleService --> PackageService : usa
  SaleService --> CardService : registra visita
  CardService --> PromotionService : lee reglas
  CancellationService --> SaleService : consulta venta
  AuthService ..> Database
  SaleService ..> Database
  CancellationService ..> Database
  ReportService ..> Database
  PackageService ..> Database
  EmployeeService ..> Database
```

### 5.4 Diagrama de Secuencia · Venta con tarjeta (flujo principal)

```mermaid
sequenceDiagram
  autonumber
  actor E as Empleado
  participant UI as SPA (sale.js)
  participant API as Servidor Node (app.js / api.js)
  participant AU as AuthService
  participant CS as CardService
  participant SS as SaleService
  participant DB as SQLite

  E->>UI: Elige paquete y marca "Sí tiene tarjeta"
  E->>UI: Teclea AL-0007 y "Consultar tarjeta"
  UI->>UI: Valida formato AL-0000
  UI->>API: GET /api/cards/AL-0007 (cookie al_session)
  API->>AU: requireUser(token) + rol empleado
  AU->>DB: SELECT sesión + usuario
  API->>CS: evaluate("AL-0007")
  CS->>DB: Tarjeta, promoción y visitas del periodo
  CS-->>API: estado = gratis | vigente | nueva | vencida | reinicio
  API-->>UI: card + freePackageId
  alt Estado = gratis
    UI->>UI: Selecciona paquete más económico a $0 y bloquea los demás
  else Otro estado
    UI->>UI: Muestra visitas y días restantes
  end
  E->>UI: Confirmar venta
  UI->>API: POST /api/sales {packageId, hasCard, cardCode}
  API->>SS: create(user, input)
  SS->>DB: BEGIN IMMEDIATE
  SS->>CS: registerVisit(code)
  CS->>DB: INSERT/UPDATE cards
  SS->>DB: INSERT sales + folio AV-0000
  opt Lavado gratuito
    SS->>CS: completeCycle(cardId)
  end
  SS->>DB: COMMIT
  SS-->>API: venta serializada
  API-->>UI: 200 {sale}
  UI-->>E: Ticket digital (Imprimir / PDF / Nueva venta)
```

### Diapositiva
**Diagramas UML**
- Casos de uso: 2 actores, 14 casos (include: ticket; extend: tarjeta y lavado gratis)
- Modelo de datos: 7 tablas relacionales en SQLite
- Clases: 8 servicios de negocio desacoplados del enrutador
- Secuencia: venta con tarjeta dentro de una transacción atómica

### Guion
"En casos de uso tenemos dos actores. El empleado registra ventas y solicita cancelaciones; el administrador tiene todo lo de control. Nótese que consultar la tarjeta *extiende* la venta, porque es opcional, y el ticket está *incluido* siempre. El modelo de datos tiene siete tablas; un detalle de diseño importante es que la venta guarda una copia del nombre y precio del paquete, así si mañana cambia el precio, los reportes históricos no se alteran. En el diagrama de secuencia se ve que la venta y el registro de la visita ocurren en una sola transacción: si algo falla, no queda ni la venta ni la visita a medias."

---

## 6. Escenario de Operación (Esquema Conceptual)

### Contenido técnico

**Arquitectura:** cliente-servidor en red local, monolito modular en 3 capas.

| Capa | Componentes | Responsabilidad |
|---|---|---|
| Presentación (cliente) | Navegador: `index.html`, `main.js`, enrutador, páginas por pantalla, componentes UI, `styles.css` | Interfaz, validación inmediata, navegación por rol |
| Aplicación (servidor) | `server.js` → `app.js` (HTTP, cabeceras de seguridad, sesión, CSRF) → `routes/api.js` → `services/*` | Reglas de negocio, autorización, generación de PDF |
| Datos | SQLite `autolavado.db` + carpeta `uploads/` | Persistencia transaccional y fotografías |
| Servicios externos | Impresora del equipo (vía `window.print`) · Ninguna API de terceros | El cobro es en efectivo y fuera del sistema |

**Escenario de operación:** el autolavado tiene una PC servidor (o la misma caja) ejecutando `npm start`. Las cajas de los empleados y la computadora del administrador abren `http://<ip-servidor>:3000` en el navegador dentro de la red Wi‑Fi/LAN del local. Toda la información vive en un único archivo de base de datos, fácil de respaldar.

```mermaid
flowchart TB
  subgraph LOCAL["Red local del autolavado"]
    direction TB
    subgraph CLIENTES["Clientes (navegador web)"]
      C1["💻 Caja 1<br/>Empleado"]
      C2["💻 Caja 2<br/>Empleado"]
      C3["🖥️ Oficina<br/>Administrador"]
      PR["🖨️ Impresora<br/>de tickets"]
    end

    subgraph SERVER["Servidor Node.js 22 · puerto 3000"]
      direction TB
      HTTP["app.js<br/>HTTP + cabeceras de seguridad<br/>cookies de sesión y equipo<br/>verificación de origen"]
      STATIC["Archivos estáticos<br/>SPA /public"]
      ROUTER["routes/api.js<br/>API REST + control por rol"]
      SVC["services/<br/>auth · packages · promotion · cards<br/>sales · cancellations · reports · employees"]
      PDF["lib/pdf.js<br/>Ticket PDF"]
      HTTP --> STATIC
      HTTP --> ROUTER --> SVC
      ROUTER --> PDF
    end

    subgraph DATA["Almacenamiento"]
      DB[("SQLite<br/>autolavado.db<br/>WAL + FK")]
      UP[("uploads/<br/>fotos de paquetes")]
    end
  end

  CLIENTE(["🚗 Cliente del autolavado"]) -. "pide servicio y paga en efectivo" .- C1
  C1 & C2 & C3 -- "HTTP · JSON · cookie HttpOnly" --> HTTP
  C1 -- "window.print()" --> PR
  SVC --> DB
  SVC --> UP
```

### Diapositiva
**Esquema conceptual**
- Navegador (SPA) ⇄ API REST en Node.js ⇄ SQLite
- Opera en la red local, varias cajas simultáneas
- Sin servicios de terceros: cobro en efectivo, impresión local
- Respaldo = copiar un solo archivo de base de datos

### Guion
"El sistema opera como cliente-servidor dentro del local. Una computadora ejecuta el servidor de Node.js y las cajas solo necesitan un navegador. El servidor tiene tres responsabilidades: servir la interfaz, aplicar la seguridad —cabeceras, sesión y verificación de origen— y ejecutar la lógica de negocio a través de los servicios. Todo se guarda en SQLite, que no requiere instalar un motor de base de datos; respaldar el negocio es copiar un archivo. No dependemos de servicios externos: eso reduce costos y permite operar aunque falle internet."

---

## 7. Diseño y Prototipos (Figma y Journey Map)

### 7.1 Conceptualización visual

El README indica que la aplicación se construyó a partir de un **archivo Figma de 31 pantallas y sus variantes** (los comentarios del código referencian "Pantallas 01–04", "05–10 y 27", "25", etc.). Los frames ya están exportados en `docs/img/figma/` (ver más abajo).

**Proceso de diseño**

| Etapa | Qué se hizo | Evidencia en el proyecto |
|---|---|---|
| 1. Arquitectura de información | Separación de dos experiencias: Empleado (encabezado simple, una tarea) y Administrador (barra lateral con 7 secciones). | `layouts.js`: `employeeLayout` y `adminLayout` |
| 2. Wireframes de baja fidelidad | Distribución de la venta en dos columnas: catálogo (izquierda) + resumen (derecha); login en dos paneles (imagen + formulario). | `sale-layout`, `login-hero` / `login-panel` |
| 3. Sistema visual | Paleta azul marino `#113C5F` (confianza) + naranja `#D9571A` (acción), fondo `#F5F7FA`; tipografía Inter (Regular, Medium, SemiBold, Bold); radios 8/12/16 px; sombras suaves. | Variables en `styles.css`, `/fonts` |
| 4. Biblioteca de componentes | Botones (primario, secundario, peligro, enlace), campos con error, pastillas de estado (Vigente, Pendiente, Cancelada, Aprobada, Rechazada), avisos (info, gratis, vencido), modales, toasts, estados vacío/carga/error. | `ui/components.js` |
| 5. Alta fidelidad y variantes | Cada estado de la tarjeta tiene su propia variante visual; ticket con y sin tarjeta; errores de login. | `cardNotice()` en `sale.js`, `ticket.js` |
| 6. Prototipo interactivo → código | Las pantallas se implementaron como módulos independientes y se agregaron pantallas no dibujadas con el mismo estilo (eliminar paquete, editar/baja de empleado, filtro de solicitudes, "Ciclo completado", confirmación de cambios sin guardar). | `pages/` y README |

**Inventario de pantallas**

| Rol | Pantalla | Ruta |
|---|---|---|
| Ambos | Inicio de sesión (Empleado/Administrador, errores) | `/login` |
| Empleado | Nueva venta + tarjeta (5 estados) | `/venta` |
| Empleado | Ticket digital (modal) | — |
| Empleado | Solicitud de cancelación | `/venta/cancelacion` |
| Admin | Corte del día | `/admin/corte` |
| Admin | Reportes por rango | `/admin/reportes` |
| Admin | Ventas por empleado | `/admin/ventas-empleado` |
| Admin | Solicitudes de cancelación | `/admin/solicitudes` |
| Admin | Paquetes / Nuevo / Editar | `/admin/paquetes…` |
| Admin | Promoción (con vista previa) | `/admin/promocion` |
| Admin | Empleados / Nuevo / Editar | `/admin/empleados…` |

#### Prototipo en Figma (archivo "Sin título")

El archivo de Figma tiene **69 frames de 1440 × 900**: **31 pantallas numeradas** (flujo principal) y **38 variantes** (ticket con y sin tarjeta para cada paquete, tarjeta vigente por paquete, capturas de tarjeta AL-0015 / AL-0024 / AL-0086, solicitudes aprobadas y rechazadas, edición de cada paquete). Las 31 pantallas se exportaron en PNG a `docs/img/figma/`.

| # | Pantalla Figma | # | Pantalla Figma |
|---|---|---|---|
| 01 | Iniciar sesión | 17 | Solicitudes de cancelación |
| 02 | Acceso administrador | 18 | Gestión de paquetes |
| 03 | Credenciales incorrectas | 19 | Agregar paquete |
| 04 | Sesión activa | 20 | Editar paquete |
| 05 | Venta de paquetes | 21 | Gestión de promoción |
| 06 | Venta seleccionada | 22 | Gestión de empleados |
| 07 | Tarjeta vigente | 23 | Registrar empleado |
| 08 | Tarjeta nueva | 24 | **Biblioteca de componentes** |
| 09 | Lavado gratuito | 25 | Ticket digital |
| 10 | Periodo vencido | 26 | Confirmar cancelación |
| 11 | Solicitar cancelación | 27 | Venta sin tarjeta |
| 12 | Motivo obligatorio | 28 | Motivo capturado |
| 13 | Solicitud enviada | 29 | Paquete agregado |
| 14 | Corte del día | 30 | Empleado registrado |
| 15 | Reporte por fechas | 31 | Aviso de confirmación |
| 16 | Ventas por empleado | | |

**Biblioteca de componentes (frame 24):** botones primario / secundario / peligro, campo de texto, pastillas de estado (Vigente, Cancelada, Pendiente, Aprobada, Rechazada), aviso de éxito, diálogo de confirmación, tabla, tarjeta de paquete, marca y fotografías.

![Figma · Biblioteca de componentes](img/figma/24-biblioteca-de-componentes.png)

**Frames del prototipo**

| Acceso | | |
|---|---|---|
| ![01](img/figma/01-iniciar-sesion.png) 01 · Iniciar sesión | ![02](img/figma/02-acceso-administrador.png) 02 · Acceso administrador | ![03](img/figma/03-credenciales-incorrectas.png) 03 · Credenciales incorrectas |
| ![04](img/figma/04-sesion-activa.png) 04 · Sesión activa | | |

| Venta y tarjeta de promoción | | |
|---|---|---|
| ![05](img/figma/05-venta-de-paquetes.png) 05 · Venta de paquetes | ![06](img/figma/06-venta-seleccionada.png) 06 · Venta seleccionada | ![27](img/figma/27-venta-sin-tarjeta.png) 27 · Venta sin tarjeta |
| ![07](img/figma/07-tarjeta-vigente.png) 07 · Tarjeta vigente | ![08](img/figma/08-tarjeta-nueva.png) 08 · Tarjeta nueva | ![09](img/figma/09-lavado-gratuito.png) 09 · Lavado gratuito |
| ![10](img/figma/10-periodo-vencido.png) 10 · Periodo vencido | ![25](img/figma/25-ticket-digital.png) 25 · Ticket digital | |

| Cancelaciones | | |
|---|---|---|
| ![11](img/figma/11-solicitar-cancelacion.png) 11 · Solicitar cancelación | ![12](img/figma/12-motivo-obligatorio.png) 12 · Motivo obligatorio | ![28](img/figma/28-motivo-capturado.png) 28 · Motivo capturado |
| ![13](img/figma/13-solicitud-enviada.png) 13 · Solicitud enviada | ![17](img/figma/17-solicitudes-de-cancelacion.png) 17 · Solicitudes de cancelación | ![26](img/figma/26-confirmar-cancelacion.png) 26 · Confirmar cancelación |

| Administración | | |
|---|---|---|
| ![14](img/figma/14-corte-del-dia.png) 14 · Corte del día | ![15](img/figma/15-reporte-por-fechas.png) 15 · Reporte por fechas | ![16](img/figma/16-ventas-por-empleado.png) 16 · Ventas por empleado |
| ![18](img/figma/18-gestion-de-paquetes.png) 18 · Gestión de paquetes | ![19](img/figma/19-agregar-paquete.png) 19 · Agregar paquete | ![20](img/figma/20-editar-paquete.png) 20 · Editar paquete |
| ![29](img/figma/29-paquete-agregado.png) 29 · Paquete agregado | ![21](img/figma/21-gestion-de-promocion.png) 21 · Gestión de promoción | ![22](img/figma/22-gestion-de-empleados.png) 22 · Gestión de empleados |
| ![23](img/figma/23-registrar-empleado.png) 23 · Registrar empleado | ![30](img/figma/30-empleado-registrado.png) 30 · Empleado registrado | ![31](img/figma/31-aviso-de-confirmacion.png) 31 · Aviso de confirmación |

#### Del diseño a la implementación (Figma → sistema)

| Figma | Sistema implementado |
|---|---|
| ![Figma 01](img/figma/01-iniciar-sesion.png) | ![Sistema login](img/01-login.png) |
| ![Figma 09](img/figma/09-lavado-gratuito.png) | ![Sistema lavado gratuito](img/07-lavado-gratuito.png) |
| ![Figma 25](img/figma/25-ticket-digital.png) | ![Sistema ticket](img/08-ticket-digital.png) |
| ![Figma 14](img/figma/14-corte-del-dia.png) | ![Sistema corte](img/10-admin-corte-del-dia.png) |

La implementación reproduce el prototipo con fidelidad (misma paleta, tipografía Inter, componentes y textos) y **agrega** pantallas que no estaban en Figma, con el mismo estilo: eliminar paquete, editar/dar de baja empleado, filtro de estado en Solicitudes, estado "Ciclo completado" y aviso de cambios sin guardar.

#### Galería de alta fidelidad (capturas reales del sistema, 1440 × 900)

> Capturas tomadas automáticamente del sistema en ejecución con datos de demostración (`docs/img/`). Úsalas junto a los frames de Figma para mostrar "diseño → implementación".

**Acceso**

| Inicio de sesión | Error de credenciales |
|---|---|
| ![Login](img/01-login.png) | ![Error de login](img/02-login-error.png) |

**Empleado · Venta y tarjeta de promoción (los 5 estados)**

| Catálogo sin selección | Paquete elegido |
|---|---|
| ![Venta inicio](img/03-venta-inicio.png) | ![Paquete elegido](img/04-venta-paquete-elegido.png) |

| Tarjeta vigente (2 de 5 visitas) | Tarjeta nueva |
|---|---|
| ![Tarjeta vigente](img/05-tarjeta-vigente.png) | ![Tarjeta nueva](img/06-tarjeta-nueva.png) |

| Lavado gratuito (demás paquetes bloqueados) | Ticket digital |
|---|---|
| ![Lavado gratuito](img/07-lavado-gratuito.png) | ![Ticket](img/08-ticket-digital.png) |

| Solicitud de cancelación |
|---|
| ![Solicitud de cancelación](img/09-solicitud-cancelacion.png) |

**Administrador**

| Corte del día | Reportes por rango |
|---|---|
| ![Corte del día](img/10-admin-corte-del-dia.png) | ![Reportes](img/11-admin-reportes.png) |

| Ventas por empleado | Solicitudes de cancelación |
|---|---|
| ![Ventas por empleado](img/12-admin-ventas-por-empleado.png) | ![Solicitudes](img/13-admin-solicitudes.png) |

| Confirmación al rechazar (nuevo en v1.1) | Paquetes |
|---|---|
| ![Confirmar rechazo](img/14-admin-confirmar-rechazo.png) | ![Paquetes](img/15-admin-paquetes.png) |

| Editar paquete (foto) | Promoción con vista previa |
|---|---|
| ![Editar paquete](img/16-admin-editar-paquete.png) | ![Promoción](img/17-admin-promocion.png) |

| Empleados | Validaciones del formulario |
|---|---|
| ![Empleados](img/18-admin-empleados.png) | ![Validaciones](img/19-admin-empleado-validaciones.png) |

| Vista móvil (390 px) |
|---|
| ![Móvil](img/20-movil-corte.png) |

```mermaid
flowchart TD
  L[Login] -->|Empleado| V[Nueva venta]
  L -->|Administrador| CD[Corte del día]
  V --> T[Ticket digital]
  T -->|Nueva venta| V
  V --> SC[Solicitar cancelación]
  SC --> V
  CD --- R[Reportes]
  CD --- VE[Ventas por empleado]
  CD --- SO[Solicitudes]
  CD --- P[Paquetes] --> PF[Formulario de paquete]
  CD --- PR[Promoción]
  CD --- EM[Empleados] --> EF[Formulario de empleado]
```

### 7.2 Customer Journey Map · Empleado de caja (Ana) atendiendo a un cliente frecuente

| Etapa | 1. Inicio de turno | 2. Recepción del cliente | 3. Consulta de tarjeta | 4. Confirmación y cobro | 5. Entrega de ticket | 6. Corrección de error |
|---|---|---|---|---|---|---|
| **Acciones** | Abre el navegador, elige "Empleado" e inicia sesión. | Pregunta el servicio, elige el paquete en el catálogo visual. | Marca "Sí tiene tarjeta", teclea `AL-0007`, consulta. | Revisa el resumen, confirma, cobra en efectivo. | Imprime o descarga el PDF; pulsa "Nueva venta". | Busca la venta por folio y solicita cancelación con motivo. |
| **Pensamientos** | "Quiero empezar rápido." | "Que el cliente vea las fotos y elija." | "¿Le toca gratis o no?" | "¿El monto es correcto?" | "Listo, siguiente cliente." | "Me equivoqué de paquete, ¿cómo lo arreglo?" |
| **Emoción** | 😐 Neutral | 🙂 Confiada | 😟 → 😃 Duda que se resuelve | 🙂 Segura | 😃 Satisfecha | 😟 Preocupada → 🙂 Aliviada |
| **Puntos de dolor (antes)** | Libretas y hojas sueltas. | Explicar paquetes de memoria. | Tarjetas de sellos de papel, falsificables. | Errores al sumar y aplicar descuentos. | Sin comprobante para el cliente. | Borrones en la libreta, sin control. |
| **Solución del sistema** | Login con mensajes claros; aviso si el equipo ya está ocupado. | Catálogo con foto, descripción y precio. | Estado automático con cuadros de visitas y días restantes. | Resumen fijo y lavado gratis calculado por el sistema. | Ticket con folio, imprimir/PDF. | Flujo formal con estado "Pendiente" visible. |
| **Oportunidades** | Recordar el tipo de acceso. | Paquetes más vendidos primero. | Lector de código de barras/QR. | Registro del método de pago. | Envío del ticket por WhatsApp. | Notificar al empleado cuando se resuelva. |

```mermaid
journey
  title Journey · Empleado de caja con cliente frecuente
  section Inicio de turno
    Abrir sistema e iniciar sesión: 4: Empleado
  section Recepción
    Elegir paquete con el cliente: 5: Empleado, Cliente
  section Tarjeta
    Teclear código y consultar: 3: Empleado
    Ver lavado gratis aplicado: 5: Empleado, Cliente
  section Cobro
    Confirmar venta y cobrar: 4: Empleado, Cliente
  section Ticket
    Imprimir o descargar PDF: 5: Empleado, Cliente
  section Error
    Solicitar cancelación: 2: Empleado
    Ver solicitud pendiente: 3: Empleado
```

### Diapositiva
**De Figma al código**
- 31 pantallas y variantes → 14 rutas implementadas
- Sistema visual: azul marino + naranja, tipografía Inter, componentes reutilizables
- Journey Map: el momento crítico es "¿le toca gratis?" → resuelto por el sistema

### Guion
"El diseño partió de un prototipo en Figma con 31 pantallas. Primero definimos dos experiencias: la del empleado, enfocada en una sola tarea con un encabezado simple, y la del administrador, con una barra lateral de siete secciones. Usamos azul marino para transmitir confianza y naranja para las acciones. En el Journey Map de una cajera identificamos que el momento de mayor duda era la tarjeta de sellos: ¿le toca gratis o no? Ahí el sistema convierte la duda en certeza mostrando los cuadros de visitas y aplicando el beneficio automáticamente. El punto de dolor que sigue abierto es la cancelación, porque la cajera tiene que esperar al administrador; lo dejamos como oportunidad de mejora con notificaciones."

---

## 8. Pruebas de Usabilidad, Accesibilidad y Heurísticas

> **Método.** Prueba con **5 evaluadores con perfil definido**: recorrido cognitivo de cada pantalla + ejecución real de las 6 tareas contra el sistema (instancia aislada, API real) + cuestionario SUS. Los evaluadores fueron **asistentes de IA que actuaron con el criterio de cada perfil**; preséntalo así ("evaluación con usuarios simulados / evaluadores expertos asistidos por IA"). Si te piden usuarios humanos, repite el mismo guion (8.3) con 3–5 personas reales y compara.
> Informes completos: `docs/usabilidad/P1.md` … `P5.md`.

Leyenda: ✅ Cumple · ⚠️ Parcial (agregar mejora) · ❌ Falta (agregar) · Severidad 0–4 (0 = sin problema, 4 = catastrófico).

### 8.1 Evaluación heurística (10 heurísticas de Nielsen) · versión 1.0

| # | Heurística | Estado | Lo que SÍ tiene el sistema | Lo que FALTA agregar | Sev. |
|---|---|---|---|---|---|
| H1 | Visibilidad del estado del sistema | ⚠️ | Spinners y textos de carga ("Consultando", "Registrando venta…"), cuadros de visitas y días restantes, insignia de solicitudes pendientes, toasts. | El corte no muestra las cancelaciones aprobadas (cuántas, monto, quién aprobó). El empleado no ve sus ventas del turno ni se entera cuando resuelven su solicitud. El aviso de la tarjeta no se anuncia al lector de pantalla. | 2 |
| H2 | Relación con el mundo real | ✅ | Español es-MX, "Corte del día", "Folio", MXN, "Quinta visita", "Ticket sin validez fiscal". | (Menor) Decir "Faltan N visitas para tu lavado gratis" en lugar de solo "X de Y visitas". | 1 |
| H3 | Control y libertad del usuario | ❌ | "Volver" en diálogos, `Esc`, alternar Sí/No de tarjeta, aviso de cambios sin guardar en Paquetes, solicitud de cancelación. | **Al cancelar una venta de lavado gratuito, el cliente pierde su beneficio** (la tarjeta queda en "reinicio"). No se puede reimprimir un ticket cerrado. En visita gratuita no se puede cobrar normal y guardar el beneficio. "Rechazar" no pide confirmación ni se puede deshacer. | **4** |
| H4 | Consistencia y estándares | ⚠️ | Biblioteca única de componentes, pastillas de estado iguales en todo el sistema. | Aprobar pide confirmación y rechazar no. Paquetes avisa de cambios sin guardar y Promoción no. | 2 |
| H5 | Prevención de errores | ⚠️ | Botón "Confirmar" deshabilitado sin paquete, paquetes bloqueados en lavado gratis, validación `AL-0000`, confirmaciones al eliminar, no se puede borrar el último paquete, validación en servidor. | Cambiar la promoción **afecta al instante las tarjetas en curso** sin confirmación ni aviso. El código exige el guion exacto (no normaliza "AL0001"). Acepta "x" como motivo de cancelación. Con la pestaña de rol equivocada, el login no lo indica. | 3 |
| H6 | Reconocer antes que recordar | ⚠️ | Catálogo con fotos, resumen siempre visible, última venta preseleccionada en cancelación. | El administrador tuvo que **anotar el corte anterior** para saber si bajó. Solo se busca por folio. En las solicitudes no se ve si la venta tenía tarjeta o era gratuita. | 2 |
| H7 | Flexibilidad y eficiencia | ❌ | `Enter` para consultar la tarjeta y guardar, `Esc` para cerrar, filtros y búsqueda por folio. | No hay atajos de teclado (1–6 para paquetes, Ctrl+Enter para confirmar). Se pierde el foco al elegir paquete. "Confirmar" sin consultar desperdicia un clic. No se puede exportar ni imprimir el corte o los reportes (Excel/PDF). | 3 |
| H8 | Diseño estético y minimalista | ⚠️ | Pantalla de empleado de una sola tarea, jerarquía clara, buen uso del espacio. | **Legibilidad**: texto base de 14 px, etiquetas de 11–13 px (9.5 px en el ticket) y grises con contraste bajo (ver 8.2). | 2 |
| H9 | Reconocer y recuperarse de errores | ⚠️ | Mensajes por campo, foco al primer error, el error se borra al corregir, "Reintentar". | Rol equivocado → "Usuario o contraseña incorrectos" (confunde a 4 de 5 evaluadores). "Ya hay una sesión activa en este equipo" no dice de quién ni permite cerrarla. Los toasts de error desaparecen en 4–6 s. | 3 |
| H10 | Ayuda y documentación | ❌ | Textos de apoyo contextuales ("La tarjeta es opcional", "El cobro es en efectivo"). README. | No hay sección de ayuda ni explicación de las reglas de la tarjeta dentro de la app; no hay "¿Qué significa esto?" en los estados. | 2 |

**Resumen:** 1 ✅ · 6 ⚠️ · 3 ❌. Problemas de mayor severidad: **H3 (4)**, H5, H7 y H9 (3).

#### Mejoras de UX ya implementadas (fortalezas detectadas)
1. Invalidar la consulta de tarjeta cuando cambia el código.
2. Volver a consultar la tarjeta si otra caja la usó al mismo tiempo.
3. Confirmación al salir de un formulario de paquete con cambios sin guardar.
4. Estado "Ciclo completado" de la tarjeta.
5. Filtro por estado y contador de pendientes en Solicitudes.
6. Modal de confirmación que muestra el error dentro y solo se cierra si la acción tuvo éxito.
7. El foco regresa al elemento que abrió el modal.

#### Backlog de mejoras priorizado (lo que falta agregar)

| Prioridad | Mejora | Heurística / WCAG | Sev. |
|---|---|---|---|
| 1 | Restaurar el beneficio de la tarjeta al aprobar la cancelación de un lavado gratuito | H3 | 4 |
| 2 | Avisar y confirmar antes de cambiar la promoción ("N tarjetas en curso cambiarán") o aplicar solo a ciclos nuevos | H5 | 3 |
| 3 | Mensaje específico para rol equivocado ("Esta cuenta es de Administrador") | H9 | 3 |
| 4 | Subir contraste: `--muted` → `#56657a`, botón primario → `#c24c14`, `--pending` → `#7d560c`; texto base de 16 px | H8 · WCAG 1.4.3 | 3 |
| 5 | Foco visible (contorno sólido navy de 3 px), trampa de foco en modales, anunciar el estado de la tarjeta con `role="status"` | WCAG 2.4.7 · 2.4.3 · 4.1.3 | 3 |
| 6 | Atajos de teclado (1–6, Ctrl+Enter) y conservar el foco al redibujar | H7 | 3 |
| 7 | Tarjeta "Cancelaciones del día" en el corte y exportar corte/reportes | H1 · H6 · H7 | 2 |
| 8 | Normalizar el código de la tarjeta ("al0001" → "AL-0001") y motivo mínimo de 10 caracteres | H5 | 2 |
| 9 | Confirmar "Rechazar", aviso de cambios sin guardar en Promoción | H4 | 2 |
| 10 | Reimprimir ticket desde el historial; sección de ayuda "¿Cómo funciona la tarjeta?" | H3 · H10 | 2 |

### 8.2 Accesibilidad (WCAG 2.1 AA) y usabilidad · versión 1.0

**Contraste medido (calculado sobre los colores de `styles.css`)**

| Elemento | Razón | AA (4.5:1 texto · 3:1 no texto) |
|---|---|---|
| Texto principal `--text` sobre blanco | 13.99:1 | ✅ |
| Texto secundario `--muted` | 3.48–4.39:1 | ❌ |
| `--muted-2` | 2.77:1 | ❌ |
| Botón primario: blanco sobre `#d9571a` | 3.94:1 | ❌ (pasa como texto grande) |
| "¡Lavado gratuito!" | 3.56:1 | ❌ |
| Pastilla "Pendiente" | 4.26:1 | ❌ |
| Placeholder | 2.47:1 | ❌ |
| Contorno de foco | 1.58:1 | ❌ |
| Borde de campos | 1.23:1 | ❌ |
| Rojo vs verde entre sí | 1.03:1 | ⚠️ se distinguen solo porque llevan texto |

**Criterios**

| Criterio WCAG | Estado | Evidencia |
|---|---|---|
| 3.1.1 Idioma de la página | ✅ | `<html lang="es-MX">` |
| 1.1.1 Texto alternativo | ✅ | `alt` en imágenes de paquetes y login |
| 1.3.1 / 3.3.2 Etiquetas | ✅ | `<label for>` en todos los campos, `*` en obligatorios |
| 1.4.1 Uso del color | ✅ | Estados con texto además del color |
| 3.3.1 Identificación de errores | ✅ | Error por campo con `role="alert"` |
| 1.3.5 Propósito de los campos | ✅ | `autocomplete="username"` y `current-password` |
| 2.4.8 Ubicación | ✅ | `aria-current="page"` en el menú |
| 1.4.10 Reflow | ✅ | Responsivo hasta 390 px (ver captura móvil) |
| 2.1.1 Teclado | ⚠️ | Todo se opera con teclado, pero el menú lateral oculto sigue recibiendo el foco |
| 2.4.3 Orden del foco | ❌ | Se pierde el foco al elegir paquete o consultar tarjeta; el router no mueve el foco al cambiar de pantalla |
| 2.4.7 Foco visible | ❌ | Existe `:focus-visible`, pero su contraste es de 1.58:1 |
| 1.4.3 Contraste mínimo | ❌ | Ver tabla de contraste |
| 1.4.11 Contraste de elementos no textuales | ❌ | Bordes, selección y foco por debajo de 3:1 |
| 4.1.2 Nombre, rol y valor | ⚠️ | `aria-pressed`, `role="tab"` correctos; `aria-selected` en `<tr>` no se anuncia; falta `aria-expanded` en el botón de menú |
| 4.1.3 Mensajes de estado | ⚠️ | Toasts en `aria-live`; el resultado de la tarjeta no se anuncia |
| 2.1.2 Sin trampa / modales | ⚠️ | Modal con `aria-modal`, `Esc` y retorno del foco, pero no retiene el Tab dentro |
| 2.3.3 Animaciones | ❌ | No hay regla `prefers-reduced-motion` |

### 8.3 Pruebas de usabilidad: guion y resultados

**Participantes (evaluadores con perfil)**

| ID | Perfil | Rol principal |
|---|---|---|
| P1 | Ana Torres, 46 años, cajera con 8 años de experiencia, poca experiencia con computadoras | Empleado |
| P2 | Diego Ramírez, 21 años, estudiante, nativo digital, usa mucho el teclado | Empleado |
| P3 | Roberto Salinas, 57 años, dueño del negocio, usa Excel básico y lentes de lectura | Administrador |
| P4 | Mariana Cruz, 34 años, baja visión (zoom al 200 %, lector NVDA) y daltonismo rojo-verde | Empleado |
| P5 | Laura Méndez, 29 años, diseñadora UX/UI con experiencia en sistemas POS | Experta (ambos roles) |

**Tareas:** T1 iniciar sesión · T2 vender Paquete 3 sin tarjeta y descargar el PDF · T3 vender con la tarjeta AL-0001 hasta el lavado gratuito · T4 solicitar una cancelación · T5 (admin) aprobar y verificar el corte · T6 (admin) cambiar la promoción a 4 visitas / 15 días.

**Resultados por tarea** (S = sin ayuda · A = con ayuda · N = no la completó)

| Tarea | P1 | P2 | P3 | P4 | P5 | Éxito sin ayuda |
|---|---|---|---|---|---|---|
| T1 Login | S | S | S | S | S | **100 %** |
| T2 Venta sin tarjeta + PDF | S | S | S | S | S | **100 %** |
| T3 Venta con tarjeta / lavado gratis | A | S | S | A | A | **40 %** |
| T4 Solicitud de cancelación | S | S | S | S | S | **100 %** |
| T5 Aprobar y verificar el corte | A | A | A | S | A | **20 %** |
| T6 Configurar promoción | S | S | S | S | S | **100 %** |

Tasa de finalización: **100 %** (30/30 tareas completadas); **77 %** sin ayuda (23/30).

**Cuestionario SUS**

| Participante | P1 | P2 | P3 | P4 | P5 | **Promedio** |
|---|---|---|---|---|---|---|
| Puntaje SUS | 60 | 80 | 70 | 55 | 67.5 | **66.5** |

Interpretación: 66.5 está **ligeramente por debajo del promedio de la industria (68)**, en el rango "aceptable / OK". El usuario experto en tecnología (P2) lo calificó como bueno (80). Los puntajes más bajos vienen del perfil con poca experiencia digital (P1) y del perfil con discapacidad visual (P4), lo que coincide con los problemas de legibilidad y accesibilidad.

**Hallazgos repetidos entre participantes**

| Hallazgo | Participantes | Sev. |
|---|---|---|
| Con la pestaña de rol equivocada, el login dice "Usuario o contraseña incorrectos" | P1, P2, P3, P5 (+P4) | 3 |
| El código de la tarjeta debe escribirse exacto, con guion; "Confirmar" sin consultar confunde | P1, P2, P5 | 2–3 |
| En la visita gratuita el paquete elegido cambia solo al más barato, sin explicación | P1, P2, P5 | 2 |
| El corte no muestra las cancelaciones; hay que recordar el valor anterior | P1, P2, P3, P5 | 3 |
| Cambiar la promoción afecta sin aviso a las tarjetas en curso | P1, P3, P4, P5 | 3 |
| Cancelar un lavado gratuito hace perder el beneficio al cliente | P1, P5 | 4 |
| Texto pequeño y bajo contraste | P1, P3, P4 | 3 |
| Pérdida de foco y falta de atajos de teclado | P2, P4 | 3 |

**Lo que más gustó:** ver las visitas como cuadros, que el lavado gratuito se aplique solo, la vista previa en vivo de la promoción, la última venta preseleccionada al cancelar y la confirmación clara antes de aprobar.

### 8.4 Versión 1.1: correcciones implementadas a partir de la evaluación

Con los hallazgos de la evaluación heurística y de las pruebas con los 5 participantes se publicó la **versión 1.1**. Cada corrección se verificó con pruebas automáticas de la API (`npm test`: **15 de 15 pasan**) y con **26 verificaciones automatizadas en el navegador** (Edge headless), sin errores de consola. Las capturas de `docs/img/` ya corresponden a la v1.1.

**Heurísticas: antes y después**

| # | Heurística | v1.0 | v1.1 | Qué se corrigió | Pendiente |
|---|---|---|---|---|---|
| H1 | Visibilidad del estado | ⚠️ | ✅ | El corte muestra **ventas canceladas**, monto excluido y **quién aprobó**. El empleado ve en la venta cuántas **solicitudes pendientes** tiene. La promoción muestra tarjetas en curso y fecha de actualización. | — |
| H2 | Mundo real | ✅ | ✅ | La tarjeta dice "Faltan N visitas pagadas para el lavado gratis". | — |
| H3 | Control y libertad | ❌ | ✅ | **Cancelar un lavado gratuito devuelve el beneficio** a la tarjeta (sev. 4 resuelto). **Reimprimir/descargar ticket** desde el historial. Rechazar pide confirmación. El aviso de lavado gratis explica cómo cobrar otro paquete conservando el beneficio. | — |
| H4 | Consistencia | ⚠️ | ✅ | Aprobar y rechazar se confirman igual. Promoción avisa de cambios sin guardar, igual que Paquetes. | — |
| H5 | Prevención de errores | ⚠️ | ✅ | Confirmación antes de cambiar la promoción indicando cuántas tarjetas en curso cambian. El código de tarjeta acepta "al0001", "AL 0001" o "0001". Motivo de cancelación mínimo de 10 caracteres con contador. | — |
| H6 | Reconocer antes que recordar | ⚠️ | ✅ | El corte ya no obliga a recordar el valor anterior (lista de cancelaciones). Las ventas se buscan por **folio, paquete u hora** ("encerado", "14:3"). Solicitudes muestra si la venta tenía **tarjeta** y si fue **lavado gratis**. Al teclear la tarjeta se ven sus visitas, las que faltan y la **fecha límite** del periodo. | — |
| H7 | Flexibilidad y eficiencia | ❌ | ✅ | Atajos **1–6** para elegir paquete y **Ctrl+Enter** para confirmar. **Consulta automática** de la tarjeta al teclear 4 dígitos. Exportar reporte a **CSV/Excel** e **imprimir corte**. | — |
| H8 | Estético y minimalista | ⚠️ | ✅ | Texto base de 15 px; mínimo 11.5–12 px (antes 9.5 px en el ticket). | — |
| H9 | Recuperarse de errores | ⚠️ | ✅ | Con la pestaña equivocada: "Esta cuenta es de Empleado…" + botón **Cambiar a Empleado** (con contraseña incorrecta sigue el mensaje genérico, por seguridad). Los avisos de error duran 9 s y se pueden cerrar. "Ya hay una sesión activa en este equipo: **Ana García (desde las 09:15)**. Pídele que cierre sesión o usa otro equipo." | — |
| H10 | Ayuda y documentación | ❌ | ✅ | Ayuda contextual **"¿Cómo funciona la tarjeta?"** en la venta y leyenda de atajos. | — |

**Resultado:** v1.0 → 1 ✅ · 6 ⚠️ · 3 ❌ · v1.1 → **10 ✅ · 0 ⚠️ · 0 ❌**.

**Accesibilidad: antes y después**

| Criterio WCAG 2.1 | v1.0 | v1.1 | Corrección |
|---|---|---|---|
| 1.4.3 Contraste mínimo | ❌ | ✅ | `--muted` #6b7a8c → **#56657a (5.94:1)**; botón primario → **#c24c14 (4.84:1)**; "¡Lavado gratuito!" → **#a8410f (5.54:1)**; "Pendiente" → **#7d560c (5.96:1)**. |
| 1.4.11 Contraste no textual | ❌ | ✅ | Bordes de campos #7f8c9d (≈3:1); selección de paquete y de fila con borde navy. |
| 2.4.7 Foco visible | ❌ | ✅ | Contorno sólido navy de 3 px (11.4:1). |
| 2.4.3 Orden del foco | ❌ | ✅ | El foco vuelve al botón elegido; al cambiar de pantalla pasa al título; el ticket enfoca "Nueva venta". |
| 2.4.2 Título de página | — | ✅ | La pestaña muestra "Nueva venta · Autolavado", "Corte del día · Autolavado", etc. |
| 2.1.2 / modales | ⚠️ | ✅ | El Tab queda atrapado dentro del diálogo. |
| 4.1.3 Mensajes de estado | ⚠️ | ✅ | Región `aria-live` anuncia el estado de la tarjeta y el paquete elegido; errores con `role="alert"`. |
| 4.1.2 Nombre, rol y valor | ⚠️ | ✅ | `aria-expanded`/`aria-controls` en el botón de menú; botones "Elegir: Paquete 3 · Encerado, $140" con nombre propio y `aria-keyshortcuts`; tabla de ventas con `role="grid"` para que `aria-selected` se anuncie. |
| 2.1.1 Teclado (menú en móvil) | ⚠️ | ✅ | El menú lateral oculto en pantallas chicas queda `inert`: no recibe el foco hasta abrirlo. |
| PDF del ticket | — | ✅ | Idioma `es-MX` y título "Ticket AV-0000 · Autolavado" en el documento. |
| 2.3.3 Animaciones | ❌ | ✅ | Regla `prefers-reduced-motion`. |

**Pendientes:** ninguno de la evaluación. Funciones nuevas agregadas en la v1.1: botón **"Dar tarjeta nueva"** (asigna el siguiente número libre) y recuadro de **visitas, faltantes y plazo** de la tarjeta.

**Correcciones en Jira:** las historias del backlog SCRUM-20, 21, 27, 32, 33 y 34 corresponden a estas correcciones; están en el backlog y en el “Sprint 6 · Mejoras de UX” de Jira.

### 8.5 Verificación de los 18 requerimientos funcionales

| RF | Requerimiento | Estado | Cómo se verificó |
|---|---|---|---|
| RF-01 | Login por rol | ✅ | Prueba API "login" + navegador (rol equivocado) |
| RF-02 | Una sesión por equipo | ✅ | Prueba API "login" (409 con nombre de quien la tiene) |
| RF-03 | Cerrar sesión / expiración 12 h | ✅ | Prueba API "login" (logout libera el equipo) |
| RF-04 | Catálogo con foto y precio | ✅ | Prueba "ventas…" + navegador |
| RF-05 | Resumen antes de confirmar | ✅ | Navegador (atajos, Ctrl+Enter) |
| RF-06 | Consultar tarjeta y sus estados | ✅ | Pruebas "ventas…", "periodo vencido", "consulta de tarjeta" |
| RF-07 | Lavado gratuito automático | ✅ | Prueba "ventas… ciclo completo" + navegador |
| RF-08 | Venta con folio AV-0000 | ✅ | Prueba "ventas…" |
| RF-09 | Ticket: imprimir, PDF, nueva venta | ✅ | Prueba (PDF con idioma y título) + navegador (reimpresión) |
| RF-10 | Solicitar cancelación con motivo | ✅ | Prueba "solicitud de cancelación" + motivo mínimo |
| RF-11 | Aprobar / rechazar | ✅ | Prueba "solicitud de cancelación" + "beneficio restaurado" |
| RF-12 | Corte del día | ✅ | Prueba (cancelaciones en el corte) + navegador |
| RF-13 | Reporte por rango | ✅ | Prueba "reportes por rango" + CSV en navegador |
| RF-14 | Ventas por empleado | ✅ | Prueba "solicitud de cancelación" (estados por venta) |
| RF-15 | Paquetes con fotografía | ✅ | Prueba "CRUD de paquetes" |
| RF-16 | Configurar promoción | ✅ | Prueba "promoción" + confirmación en navegador |
| RF-17 | Empleados | ✅ | Prueba "empleados" |
| RF-18 | Contador de pendientes en el menú | ✅ | Prueba (pending) + navegador |

**Resultado:** 18 de 18 requerimientos funcionales cumplidos, 10 de 10 heurísticas, criterios WCAG 2.1 AA revisados en verde, `npm test` 15/15 y 26 verificaciones en navegador.

### 8.6 Evidencia con herramienta: libro de Excel

Archivo: [`docs/evaluacion/Evaluacion_UX_Accesibilidad_Autolavado.xlsx`](evaluacion/Evaluacion_UX_Accesibilidad_Autolavado.xlsx). Todas las cifras se calculan con fórmulas (se recalculan si cambias una respuesta o un estado).

| Hoja | Contenido | Resultado |
|---|---|---|
| Resumen | Indicadores tomados de las demás hojas | SUS 66.5 · 77 % sin ayuda · 10/10 heurísticas · 100 % WCAG revisado · 18/18 RF |
| SUS | 10 respuestas de cada participante y puntaje `((Σ impares − 5) + (25 − Σ pares)) × 2.5` | P1 60 · P2 80 · P3 70 · P4 55 · P5 67.5 · promedio 66.5 (“Aceptable”) |
| Tareas | T1–T6 × P1–P5 (S/A/N) y porcentaje de éxito | 100 % completadas · 77 % sin ayuda |
| Heurísticas Nielsen | Estado v1.0, severidad, estado v1.1 y evidencia | v1.0: 1 cumple · 6 parciales · 3 faltan → v1.1: 10 cumplen |
| WCAG 2.1 AA | 18 criterios del W3C con nivel, estado v1.0/v1.1 y técnica | 44 % → 100 % |
| Contraste | Fórmula de luminancia relativa del W3C sobre los colores reales | v1.1: 7 de 7 pares cumplen (texto ≥ 4.5:1, controles ≥ 3:1) |
| Requerimientos | RF-01 a RF-18 con la prueba que lo verifica | 18 de 18 |

### 8.7 Accesibilidad W3C: informe con la metodología WCAG-EM

Evaluación hecha según la *Website Accessibility Conformance Evaluation Methodology* (WCAG-EM 1.0) del W3C, contra las pautas **WCAG 2.1 nivel AA** (https://www.w3.org/TR/WCAG21/).

| Paso WCAG-EM | Aplicación en el proyecto |
|---|---|
| 1. Definir el alcance | Toda la aplicación web: login, venta, ticket, solicitud de cancelación y las 7 secciones del administrador. Objetivo: WCAG 2.1 AA. Navegadores: Chromium (Edge) en escritorio y vista móvil de 390 px. |
| 2. Explorar el sitio | 14 rutas y sus estados: tarjeta nueva, vigente, lavado gratis, vencida y ciclo completado; diálogos de confirmación, errores de formulario, avisos. |
| 3. Muestra representativa | Login (con error), Nueva venta con tarjeta, Ticket, Solicitar cancelación, Corte del día, Solicitudes, Promoción y Empleados (formulario con validaciones). |
| 4. Auditar la muestra | Revisión de código (etiquetas, roles ARIA, foco), cálculo de contraste con la fórmula del W3C (hoja *Contraste*), recorrido con teclado y verificaciones automatizadas en navegador (foco dentro de diálogos, títulos de página, `inert`, `aria-live`). |
| 5. Informar | Hoja *WCAG 2.1 AA* del Excel: v1.0 cumplía 8 de 18 criterios revisados (44 %); v1.1 cumple 18 de 18 (100 %). |

**Herramientas del W3C y relacionadas que se pueden mostrar en vivo:** el validador de HTML del W3C (https://validator.w3.org/nu/) sobre `public/index.html`, la lista de comprobaciones rápidas del W3C (*Easy Checks*, https://www.w3.org/WAI/test-evaluate/preliminary/) y la extensión WAVE o el panel *Accesibilidad* de las herramientas de desarrollo del navegador sobre la app en `http://localhost:3000`.


### Diapositiva
**Usabilidad y accesibilidad**
- 5 evaluadores con perfiles distintos · 6 tareas · 100 % completadas, 77 % sin ayuda
- SUS promedio: **66.5** (cajera 60 · joven 80 · dueño 70 · baja visión 55 · experta 67.5)
- Nielsen v1.0: 1 ✅ · 6 ⚠️ · 3 ❌ → **v1.1: 10 ✅ · 0 ⚠️ · 0 ❌**
- WCAG AA: contraste, foco visible, orden del foco y mensajes de estado corregidos en v1.1
- Bug de severidad 4 corregido: cancelar un lavado gratis ya no hace perder el beneficio

### Guion
"Para evaluar la usabilidad aplicamos el mismo guion de seis tareas con cinco perfiles muy distintos: una cajera con poca experiencia digital, un joven que trabaja con el teclado, el dueño del negocio, una usuaria con baja visión y una experta en UX. Todas las tareas se completaron, pero solo el 77 % sin ayuda. Las tareas con más problemas fueron la venta con tarjeta y la verificación del corte. El SUS promedio fue de 66.5, cerca del promedio de la industria de 68. Fue alto para el perfil tecnológico y bajo para los perfiles con poca experiencia o con discapacidad visual, lo que nos indica exactamente dónde mejorar.

En la evaluación heurística el sistema cumple bien el lenguaje del negocio y el diseño, pero encontramos tres heurísticas que faltan. La más grave, de severidad 4: si se cancela un lavado gratuito, el cliente pierde su beneficio. También medimos el contraste: el texto gris y el botón naranja no llegan al 4.5 a 1 que exige WCAG. Con esos hallazgos sacamos la versión 1.1: corregimos el bug de severidad 4, agregamos atajos de teclado, consulta automática de la tarjeta, ayuda contextual, confirmaciones consistentes, cancelaciones visibles en el corte y exportación a Excel, y llevamos todos los colores al contraste AA. Pasamos de tres heurísticas reprobadas a cumplir las diez, y todo quedó verificado con pruebas automáticas."

---

## 9. Funcionalidad del Sistema (Guion de Demo)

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
| 1 | 0:00 | Muestra `npm test` en verde (captura o terminal). | "Antes de la demo, 10 pruebas de integración automatizadas pasan." |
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

### Diapositiva
**Demo en vivo**
1. Venta sin tarjeta + ticket PDF
2. Tarjeta nueva → lavado gratuito automático
3. Solicitud de cancelación → aprobación → corte actualizado
4. Reportes, promoción, paquetes y empleados

### Guion
"Ahora vamos a verlo funcionando. Primero como empleada: registro una venta normal y descargo el ticket. Luego con tarjeta: una tarjeta nueva, y después una a la que le falta una visita; observen cómo el sistema selecciona solo el paquete más económico en cero pesos y bloquea los demás. Después solicito la cancelación de una venta. Ahora entro como administradora: aquí está la solicitud pendiente, la apruebo, y si regreso al corte del día, el ingreso ya se descontó. Termino mostrando que las reglas de la promoción y el catálogo se configuran sin tocar código."

---

## Anexo · Cómo renderizar los diagramas
1. Entra a https://mermaid.live
2. Pega el bloque (sin las líneas ```` ```mermaid ```` ni ```` ``` ````).
3. Usa **Actions → PNG/SVG** para descargar y llévalo a tu diapositiva.
4. También puedes verlos directamente en VS Code con la extensión "Markdown Preview Mermaid Support" o en GitHub.
