# Angely's · Frontend

Interfaz React + TypeScript con Vite para los pedidos y la gestión operativa.

## Desarrollo

```powershell
npm install
npm run dev
```

La aplicación usa `http://localhost:8080` y `ws://localhost:8080/ws` de forma predeterminada. Se pueden cambiar con `VITE_API_URL` y `VITE_STOMP_URL`; consulta `.env.example`.

Inicia PostgreSQL y el backend antes de iniciar sesión. Las credenciales y los roles disponibles dependen de los usuarios cargados en la base de datos.

El panel de CAJA consulta pedidos pendientes de cobro y mantiene entrada manual por ID. El backend actual no expone operaciones para editar productos ni precios; Administración permite configurar ofertas Zero Waste y consultar el menú y la trazabilidad existentes.

Las fotografías de carta, catálogo y ofertas se importan exclusivamente desde `src/assets/images/`; `src/services/menuImages.ts` asigna una imagen local por nombre, categoría o ID y usa un fallback local. El logotipo también se importa como asset estático. Los prompts por plato están en `docs/prompts-imagenes.md`.

Los clientes pueden guardar favoritos por cuenta en `localStorage`, filtrarlos desde el acceso Favoritos y usar la navegación colapsable en pantallas pequeñas.
