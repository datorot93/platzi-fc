import type { ReactNode } from 'react';

// El <html> lo pinta app/[locale]/layout.tsx, que conoce el idioma.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
