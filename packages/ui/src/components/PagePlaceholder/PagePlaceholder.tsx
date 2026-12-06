import type { ReactNode } from 'react';
import { Container } from '../Container';
import { Heading } from '../Heading';

export interface PagePlaceholderProps {
  title: string;
  description: string;
  breadcrumbs?: ReactNode;
}

/** Página vacía de una sección del sitemap que aún no tiene contenido. */
export function PagePlaceholder({ title, description, breadcrumbs }: PagePlaceholderProps) {
  return (
    <Container className="py-10">
      {breadcrumbs}
      <Heading level={1} className="mt-6">
        {title}
      </Heading>
      <p className="mt-4 text-lg text-muted">{description}</p>
    </Container>
  );
}
