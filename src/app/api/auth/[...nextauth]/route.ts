import { handlers } from "@/lib/auth";

// Auth.js necesita estas dos rutas para montar el flujo de login:
//   /api/auth/signin  -> pantalla de inicio de sesión
//   /api/auth/callback/discord -> a donde vuelve Discord tras autorizar
export const { GET, POST } = handlers;
