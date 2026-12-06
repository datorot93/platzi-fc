import { use } from 'react';
import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Container } from '@platzifc/ui/Container';
import { Heading } from '@platzifc/ui/Heading';

export default function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations('home');

  return (
    <Container className="py-16">
      <Heading level={1}>{t('title')}</Heading>
      <p className="mt-4 text-lg text-muted">{t('tagline')}</p>
    </Container>
  );
}
