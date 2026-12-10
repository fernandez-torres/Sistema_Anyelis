# Sistema Angely's

Sistema web de pedidos anticipados, menú digital y gestión operativa para la
salchipapería Angely's. El repositorio reúne la base de datos PostgreSQL, una
API REST con Spring Boot y una interfaz React para clientes, cocina, caja y
administración.

## Contenido

- [Descripción y funciones](#descripción-y-funciones)
- [Tecnologías](#tecnologías)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Requisitos previos](#requisitos-previos)
- [Preparar PostgreSQL](#preparar-postgresql)
- [Ejecutar el backend](#ejecutar-el-backend)
- [Ejecutar el frontend](#ejecutar-el-frontend)
- [API y tiempo real](#api-y-tiempo-real)
- [Roles y estados](#roles-y-estados)
- [Validación](#validación)
- [Seguridad y despliegue](#seguridad-y-despliegue)
- [Solución de problemas](#solución-de-problemas)

## Descripción y funciones

La aplicación proporciona:

- Menú digital por categorías y favoritos guardados en el navegador.
- Armado guiado de platillos por Base, Proteínas, Salsas y Toppings.
- Validación de personalizaciones e insumos gratuitos.
- Creación y seguimiento de pedidos, con actualizaciones en tiempo real.
- Eco-Delivery mediante la opción `sinPlasticos`.
- Ofertas nocturnas Zero Waste con descuento y stock limitado.
- Vista KDS para cocina y alertas de preparación.
- Consulta de pedidos pendientes de cobro y emisión de comprobantes en caja.
- Panel de administración para ofertas Zero Waste y trazabilidad RSU.
- Temas oscuro y beige, navegación adaptable e imágenes locales de la carta.

La interfaz traduce algunos estados a etiquetas más amigables; los valores
almacenados y enviados por la API son los definidos por el esquema SQL.

## Tecnologías

| Área | Tecnologías |
| --- | --- |
| Base de datos | PostgreSQL, SQL, `pgcrypto` para los hashes de prueba |
| Backend | Java 17, Spring Boot 3.3.5, Maven, Spring Web, Spring JDBC, Validation, WebSocket/STOMP y PostgreSQL JDBC |
| Frontend | React 18, TypeScript, Vite 8, React Router 7 y `@stomp/stompjs` |
| Comunicación | API REST sobre HTTP y mensajería STOMP sobre WebSocket |
| Interfaz | CSS con variables para temas oscuro y beige; SVG e imágenes locales |

El backend usa Spring JDBC, no JPA/Hibernate. La autenticación y autorización
por roles se validan en la aplicación usando el token JWT enviado por el
frontend.

## Estructura del repositorio

```text
Sistema_Angelys/
├── backend/
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/angelys/sistema/
│       │   ├── config/       # CORS y WebSocket/STOMP
│       │   ├── controller/   # Endpoints REST
│       │   ├── dao/          # Acceso JDBC a PostgreSQL
│       │   ├── dto/          # Solicitudes y respuestas
│       │   ├── model/        # Modelos de dominio
│       │   ├── security/     # Validación de roles y mensajes STOMP
│       │   └── service/      # Reglas de negocio
│       └── resources/
│           └── application.properties
├── database/
│   ├── 01_schema.sql
│   ├── 02_seed.sql
│   └── 03_consultas_verificacion.sql
└── frontend/
    ├── package.json
    ├── .env.example
    ├── public/
    └── src/
        ├── assets/images/    # Imágenes y logotipo locales
        ├── components/
        ├── pages/
        ├── services/
        └── styles.css
```

Los prompts de generación de imágenes por plato están en
[`frontend/docs/prompts-imagenes.md`](frontend/docs/prompts-imagenes.md).
Las imágenes visibles del menú se importan desde `frontend/src/assets/images/`.

## Requisitos previos

- Java 17.
- Maven 3.8 o superior, disponible como `mvn`.
- Node.js compatible con Vite 8 (Node.js 20.19+ o 22.12+ recomendado) y npm.
- PostgreSQL local, por defecto en `localhost:5432`.
- Git para obtener y actualizar el repositorio.

## Preparar PostgreSQL

El backend no crea ni carga automáticamente el esquema: en
`application.properties`, `spring.sql.init.mode` está configurado como `never`.
Prepara la base y ejecuta los scripts **una sola vez y en este orden**.

Desde PowerShell, en la raíz del repositorio:

```powershell
psql -U postgres -h localhost -p 5432 -c "CREATE DATABASE bd_restaurante_angelys;"
psql -U postgres -h localhost -p 5432 -d bd_restaurante_angelys -f .\database\01_schema.sql
psql -U postgres -h localhost -p 5432 -d bd_restaurante_angelys -f .\database\02_seed.sql
psql -U postgres -h localhost -p 5432 -d bd_restaurante_angelys -f .\database\03_consultas_verificacion.sql
```

`psql` solicitará la contraseña del usuario de PostgreSQL si es necesario.
También se pueden abrir y ejecutar esos archivos, en el mismo orden, desde el
Query Tool de pgAdmin. El esquema define roles, usuarios, insumos, productos,
pedidos, detalles y comprobantes. La semilla carga registros de demostración y
habilita `pgcrypto`.

`02_seed.sql` contiene cuentas y pedidos de prueba, incluidas contraseñas de
demostración. Úsalo solo en una base local de desarrollo; no reutilices esos
datos en producción. La semilla no está diseñada para ejecutarse repetidamente
en una base que ya tenga esos registros.

## Ejecutar el backend

La configuración local predeterminada está en
`backend/src/main/resources/application.properties`:

| Variable de entorno | Predeterminado | Uso |
| --- | --- | --- |
| `SERVER_PORT` | `8080` | Puerto HTTP |
| `DB_URL` | `jdbc:postgresql://localhost:5432/bd_restaurante_angelys` | URL JDBC |
| `DB_USERNAME` | `postgres` | Usuario PostgreSQL |
| `DB_PASSWORD` | `root` | Contraseña local de ejemplo |
| `JWT_SECRET` | Clave de desarrollo | Secreto de firma JWT |
| `JWT_TTL_MINUTES` | `480` | Duración del token |
| `ZERO_WASTE_START_HOUR` | `20` | Inicio de ofertas nocturnas |
| `ZERO_WASTE_END_HOUR` | `23` | Fin de ofertas nocturnas |
| `KDS_ALERT_CHECK_MS` | `15000` | Intervalo de comprobación de alertas KDS |

En una terminal PowerShell, define credenciales locales y arranca Spring Boot:

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/bd_restaurante_angelys"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "tu_clave_local_de_postgres"
$env:JWT_SECRET = "reemplaza_esto_por_un_secreto_largo_y_aleatorio"
Set-Location .\backend
mvn spring-boot:run
```

El servicio queda en `http://localhost:8080`. Mantén este terminal abierto.
La contraseña `root` y el secreto predeterminado son únicamente valores de
desarrollo; configúralos mediante variables de entorno antes de cualquier
despliegue.

## Ejecutar el frontend

En otra terminal PowerShell desde la raíz:

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

Vite muestra la dirección local —normalmente `http://localhost:5173`— en la
terminal. La base de API y el endpoint STOMP se pueden cambiar con variables
Vite. Para empezar, copia el ejemplo:

```powershell
Copy-Item .env.example .env.local
```

El archivo de ejemplo configura:

```dotenv
VITE_API_URL=http://localhost:8080
VITE_STOMP_URL=ws://localhost:8080/ws
```

Después de cambiar variables Vite, reinicia el servidor de desarrollo. Inicia
PostgreSQL y el backend antes de iniciar sesión en el frontend.

## API y tiempo real

Los endpoints protegidos esperan el token de sesión en el encabezado
`Authorization: Bearer <token>`.

| Método | Ruta | Uso |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Iniciar sesión y obtener una sesión/token |
| `GET` | `/api/menu` | Consultar productos e insumos disponibles |
| `POST` | `/api/pedidos` | Crear un pedido como `CLIENTE` |
| `GET` | `/api/pedidos` | Consultar los pedidos propios |
| `GET` | `/api/pedidos/{idPedido}` | Consultar un pedido propio |
| `GET` | `/api/cocina/pedidos` | Consultar la cola KDS (`COCINA`, `ADMIN`) |
| `PATCH` | `/api/cocina/pedidos/{idPedido}/estado` | Cambiar el estado KDS |
| `GET` | `/api/caja/pedidos/pendientes-cobro` | Listar pedidos no cobrados (`CAJA`, `ADMIN`) |
| `GET` | `/api/caja/pedidos/en-preparacion` | Alias de la lista de pedidos pendientes de cobro |
| `POST` | `/api/caja/pedidos/{idPedido}/comprobante` | Registrar comprobante con `metodoPago` y `estadoPago` |
| `GET` | `/api/admin/zero-waste` | Consultar ofertas Zero Waste (`ADMIN`) |
| `POST` | `/api/admin/zero-waste/{idProducto}` | Configurar descuento y stock de una oferta |

El handshake WebSocket usa `/ws`. El broker STOMP publica en `/topic`; entre
otros, el KDS recibe eventos en `/topic/kds`, la caja en
`/topic/comprobantes` y las actualizaciones de Zero Waste en
`/topic/ofertas-zero-waste`. Las notificaciones personales de pedidos usan
`/user/queue/pedidos`. El backend acepta los orígenes locales de Vite en
`localhost:5173` y `127.0.0.1:5173`.

## Roles y estados

Roles reconocidos:

- `CLIENTE`: menú, armado y seguimiento de sus pedidos.
- `COCINA`: vista KDS y actualización de estados.
- `CAJA`: selección de pedidos pendientes y comprobantes de pago.
- `ADMIN`: herramientas administrativas y acceso operativo autorizado.

Estados de pedido permitidos por el esquema:
`REGISTRADO`, `POR_PREPARAR`, `EN_PREPARACION`, `LISTO_PARA_ENTREGA`,
`EN_CAMINO`, `ENTREGADO` y `CANCELADO`.

Tipos de entrega: `DELIVERY`, `PARA_LLEVAR` y `MESA`. Métodos de pago:
`YAPE`, `PLIN` y `TARJETA`.

## Validación

Desde la carpeta del backend:

```powershell
Set-Location .\backend
mvn test
```

Desde la carpeta del frontend:

```powershell
Set-Location .\frontend
npm run build
```

El build del frontend ejecuta TypeScript (`tsc -b`) y la compilación de
producción de Vite.

## Seguridad y despliegue

- No subas archivos `.env`, contraseñas reales, tokens ni claves privadas.
- Usa `DB_PASSWORD` y `JWT_SECRET` del entorno; no uses los valores de
  desarrollo en despliegues.
- Cambia las cuentas y los datos de demostración antes de usar una base real.
- Sirve el frontend detrás de HTTPS y configura en el backend los orígenes CORS
  y WebSocket exactos de cada entorno.
- El broker STOMP simple incluido es apropiado para desarrollo; revisa la
  arquitectura y la persistencia antes de escalar a producción.

## Solución de problemas

- **El backend no conecta a PostgreSQL:** confirma que PostgreSQL está
  iniciado, que la base existe y que `DB_URL`, `DB_USERNAME` y `DB_PASSWORD`
  son correctos.
- **El menú no carga:** comprueba que el backend responde en el puerto `8080`
  y que el esquema y la semilla se ejecutaron en orden.
- **No inicia sesión:** verifica que existan usuarios de prueba activos en la
  base y utiliza las cuentas de desarrollo definidas por `02_seed.sql`.
- **WebSocket desconectado o con error de origen:** revisa `VITE_STOMP_URL`,
  usa `ws://localhost:8080/ws` en desarrollo y comprueba la lista de orígenes
  permitidos del backend.
- **El puerto ya está ocupado:** detén el proceso anterior o cambia
  `SERVER_PORT` para Spring Boot. Si cambias el puerto del backend, actualiza
  también `VITE_API_URL` y `VITE_STOMP_URL`.
