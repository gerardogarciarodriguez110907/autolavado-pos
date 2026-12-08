# Autolavado · Sistema de Punto de Venta

Aplicación web completa, construida a partir del diseño de Figma ("Sin título", 31 pantallas y sus variantes).
Incluye un backend en Node.js, una base de datos SQLite real y un frontend web modular. No necesita instalar dependencias.

## Instalar en otra computadora (desde GitHub)

1. Instala **Git** (https://git-scm.com) y **Node.js 22.13 o superior** (LTS de https://nodejs.org).
2. Clona el repositorio y entra a la carpeta:

   ```powershell
   git clone https://github.com/gerardogarciarodriguez110907/autolavado-pos.git
   cd autolavado-pos
   ```

3. Inicia el sistema (no hace falta `npm install`: no tiene dependencias):

   ```powershell
   npm start
   ```

4. Abre **http://localhost:3000**. La primera vez se crea sola la base de datos `data/autolavado.db` con los paquetes y los usuarios iniciales (tabla de abajo). Para tener ventas de ejemplo: `npm run seed:demo`.

> La base de datos **no** se sube a GitHub (`data/` está en `.gitignore`): cada computadora tiene sus propias ventas. Para llevar los datos de una computadora a otra, copia el archivo `data/autolavado.db` (y la carpeta `data/uploads/` si cargaste fotos) con el sistema detenido.

## Requisitos

- **Node.js 22.13 o superior** (se recomienda la versión LTS de https://nodejs.org).
  Para comprobar tu versión: `node --version`.

## Cómo ejecutarla (Windows, desde esta carpeta)

```powershell
cd C:\Users\garci\source\repos\autolavado
npm start
```

Después abre **http://localhost:3000** en tu navegador.
No es necesario ejecutar `npm install`, porque el proyecto no tiene dependencias externas.

Si el puerto 3000 está ocupado:

```powershell
$env:PORT=3001; npm start        # PowerShell
set PORT=3001 && npm start       # CMD
```

### Usuarios iniciales

| Rol           | Usuario        | Contraseña    |
|---------------|----------------|---------------|
| Administrador | `admin`        | `admin123`    |
| Empleado      | `ana.garcia`   | `empleado123` |
| Empleado      | `luis.mendoza` | `empleado123` |
| Empleado      | `carlos.ruiz`  | `empleado123` |

> Cambia las contraseñas de los empleados desde **Empleados → Editar** antes de usar el sistema con datos reales.

### Comandos disponibles

| Comando                       | Qué hace                                                                 |
|-------------------------------|--------------------------------------------------------------------------|
| `npm start`                   | Inicia el servidor en http://localhost:3000                              |
| `npm run dev`                 | Inicia el servidor y lo reinicia al guardar cambios                      |
| `npm test`                    | Ejecuta las pruebas de integración de la API (usa una base temporal)     |
| `npm run seed:demo`           | Agrega ventas de ejemplo de los últimos 7 días (solo si no hay ventas)   |
| `npm run reset -- --yes`      | Borra la base de datos y las fotos cargadas para empezar desde cero      |

## Funcionalidades

**Empleado**
- Inicio de sesión con pestañas Empleado/Administrador, validación de campos, error de credenciales y bloqueo por "sesión activa en este equipo".
- Venta de paquetes: elegir un paquete, ver el resumen y confirmar la venta.
- Tarjeta de promoción (formato `AL-0000`) con cinco estados:
  - tarjeta nueva;
  - vigente, con el avance de visitas y los días restantes;
  - lavado gratuito: en la visita que completa el ciclo se aplica automáticamente el paquete más económico en $0 y se bloquean los demás;
  - periodo vencido, que reinicia el conteo;
  - ciclo completado.
- Ticket digital con opción de imprimir, descargar en PDF (lo genera el servidor) e iniciar una nueva venta.
- Solicitud de cancelación: lista de ventas propias, búsqueda por folio, motivo obligatorio y estado "Pendiente".

**Administrador**
- Corte del día por fecha: ingresos, paquetes vendidos, lavados gratuitos y desglose por empleado.
- Reporte por rango de fechas (valida que el rango sea correcto) con total general.
- Ventas por empleado con el detalle y el estado de cada venta.
- Solicitudes de cancelación: filtro por estado y aprobación con confirmación. Al aprobar, la venta se excluye de los ingresos; al rechazar, sigue vigente.
- Paquetes: alta, edición y eliminación con confirmación, incluida la carga de fotografía. Las ventas anteriores conservan su precio original.
- Promoción: número de visitas y periodo en días, con vista previa en vivo.
- Empleados: registro, edición y baja con confirmación. El sistema valida usuarios duplicados, teléfono de 10 dígitos, etc.

## Novedades de la versión 1.1 (mejoras de usabilidad y accesibilidad)

- Cancelar un lavado gratuito devuelve el beneficio a la tarjeta del cliente.
- Venta más rápida: atajos `1`–`6` para elegir paquete y `Ctrl`+`Enter` para confirmar; la tarjeta se consulta sola al teclear 4 dígitos y acepta `al0001`, `AL 0001` o `0001`.
- Ayuda "¿Cómo funciona la tarjeta?" y aviso cuando el lavado gratuito cambia el paquete elegido.
- Login: si se elige la pestaña equivocada con la contraseña correcta, el sistema lo indica y ofrece cambiar de pestaña.
- Corte del día con ventas canceladas, monto excluido y quién aprobó; botón para imprimir el corte. Reporte por rango exportable a CSV (Excel).
- Confirmación al rechazar solicitudes y al cambiar la promoción cuando hay tarjetas en curso; aviso de cambios sin guardar en Promoción.
- Motivo de cancelación con mínimo de 10 caracteres y contador; reimpresión del ticket desde el historial.
- Botón **"Dar tarjeta nueva"**: asigna el siguiente número libre (`AL-0000`) y la primera venta cuenta como visita 1.
- Al teclear la tarjeta se ven sus visitas del periodo, las que faltan para el lavado gratis, el plazo con fecha límite y sus visitas totales.
- Búsqueda de ventas por folio, paquete u hora; las solicitudes muestran si la venta tenía tarjeta o fue lavado gratis.
- El aviso de "sesión activa en este equipo" dice de quién es y desde qué hora.
- Ticket PDF con idioma y título; menú lateral en móvil fuera del orden del foco mientras está cerrado.
- Accesibilidad WCAG 2.1 AA: colores con contraste ≥ 4.5:1, foco visible, foco dentro de los diálogos, título por pantalla, anuncios para lector de pantalla y `prefers-reduced-motion`.
- Botón **Apariencia** (esquina inferior derecha, en todas las pantallas): tema claro, oscuro o blanco y negro, ajuste para daltonismo por tipo (protanopía, deuteranopía o tritanopía: cambia el color principal y los estados a una paleta segura y agrega símbolos) con opción de simular cómo lo ve esa persona, paleta para elegir el color principal (con ajuste automático de contraste AA) y tamaño de letra del 90 % al 150 %. La elección se guarda en el equipo.
- Botón **Ayuda (?)**: muestra el contacto de soporte (correo 20253ds066@utez.edu.mx y teléfono 777 440 6701).

## Estructura del proyecto

```
autolavado/
├── server.js                 # Punto de entrada
├── package.json
├── src/
│   ├── app.js                # Servidor HTTP, middleware de sesión, estáticos
│   ├── config.js
│   ├── db/database.js        # Esquema SQLite y datos base
│   ├── lib/                  # HTTP, validación, seguridad (scrypt), fechas, PDF
│   ├── routes/api.js         # Rutas REST
│   └── services/             # Lógica de negocio por módulo
├── public/
│   ├── index.html
│   └── assets/
│       ├── css/styles.css    # Sistema visual del diseño (colores, Inter, componentes)
│       ├── fonts/            # Inter (licencia OFL)
│       ├── img/              # Fotos de los paquetes tomadas del diseño
│       └── js/
│           ├── core/         # api, router, sesión, DOM, formatos
│           ├── ui/           # Componentes reutilizables e iconos
│           ├── layouts/      # Encabezado de empleado y barra lateral de admin
│           └── pages/        # Una página por pantalla
├── scripts/                  # seed-demo, reset-db
├── tests/api.test.mjs        # Pruebas de integración
└── data/                     # Se crea al iniciar: autolavado.db y uploads/ (ignorado por git)
```

## Seguridad

- Las contraseñas se guardan con un hash `scrypt` y una sal por usuario.
- La sesión usa una cookie `HttpOnly` con `SameSite=Lax` y expira a las 12 horas.
- Los permisos por rol se validan en el servidor. Un empleado solo ve y cancela sus propias ventas.
- Toda entrada se valida en el frontend y en el backend.
- El servidor aplica cabeceras de seguridad (CSP, `nosniff`, `X-Frame-Options`), protección contra rutas `..` y una verificación de origen en las peticiones que modifican datos.
- El servidor escucha solo en `127.0.0.1`. Para usarlo desde otras computadoras de la red, inícialo con `HOST=0.0.0.0`.

## Decisiones y notas

- El cobro es en efectivo y fuera del sistema, como indica el diseño. La aplicación registra el importe pero no procesa pagos.
- Los paquetes y empleados se eliminan de forma lógica: dejan de aparecer, pero sus ventas históricas se conservan en los reportes.
- Funciones agregadas que no aparecen como pantalla en Figma, con el estilo de la biblioteca de componentes:
  - eliminar paquete;
  - editar empleado y darlo de baja;
  - filtro de estado en Solicitudes;
  - el estado "Ciclo completado" de la tarjeta;
  - confirmación al salir de un formulario con cambios sin guardar.
