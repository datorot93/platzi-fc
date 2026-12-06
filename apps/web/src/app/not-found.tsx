import Link from 'next/link';
import './globals.css';

// 404 para rutas fuera de [locale] (idioma no soportado tras pasar el proxy).
export default function GlobalNotFound() {
  return (
    <html lang="es">
      <body className="grid min-h-screen place-items-center p-8 text-center">
        <main>
          <h1 className="text-3xl font-bold">Página no encontrada</h1>
          <p className="mt-4">
            <Link className="underline" href="/es">
              Volver al inicio
            </Link>
          </p>
        </main>
      </body>
    </html>
  );
}
