# brotherhood-api

Base para una API con Node.js 24, Express 5 y TypeScript.

```bash
pnpm install
pnpm build
pnpm start
```

El servidor usa el puerto 3000 por defecto. Puedes cambiarlo con `PORT=4000 pnpm start`.

Las rutas desconocidas devuelven un 404 en JSON.

`src/server.ts` configura el arranque de la aplicación definida en `src/app.ts`. La aplicación monta las rutas de `src/routes`, que delegan en `src/controllers`. Los middlewares compartidos están en `src/middlewares`.

Ejecuta `pnpm typecheck` y `pnpm lint` para verificar el proyecto.
