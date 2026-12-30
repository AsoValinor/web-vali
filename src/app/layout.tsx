import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

/* ============================================================
   LAYOUT RAÍZ (app/layout.tsx)

   Es el "marco" de TODA la web: Next.js lo envuelve alrededor de
   cada página, así que aquí solo va lo que es común a todas.

   - `metadata`: título y descripción que salen en la pestaña del
     navegador y en los resultados de búsqueda (también lo leen
     Telegram/Discord al compartir un enlace).
   - `globals.css`: estilos globales (reset, variables, tipografía).
     El resto de estilos son CSS Modules por sección: solo afectan a
     su propio archivo y no se mezclan.
   - `children`: el contenido de la página que toque (la portada,
     /socios, /socios/reservas...). No se decide aquí NADA de
     permisos: eso lo comprueba cada página en el servidor.

   No se pone aquí ninguna cabecera ni menú a propósito: cada zona
   (pública, /no-socio, /socios) tiene la suya, porque no todas
   muestran lo mismo.
   ============================================================ */

// Next.js descarga Inter al compilar y la sirve desde nuestro dominio: el
// navegador del visitante no pide nada a Google.
const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Asociación Valinor Elkartea",
  description: "Todo Valinor, en un solo lugar",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // `lang="es"`: los lectores de pantalla pronuncian bien el
    // castellano y el navegador sugiere la traducción.
    <html lang="es" className={inter.className}>
      <body>{children}</body>
    </html>
  );
}
