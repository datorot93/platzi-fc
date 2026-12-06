import { useTranslations } from 'next-intl';
import { Container } from '@platzifc/ui/Container';
import { Heading } from '@platzifc/ui/Heading';
import { Link } from '@/i18n/navigation';

export default function NotFound() {
  const t = useTranslations('notFound');
  return (
    <Container className="py-16">
      <Heading level={1}>{t('title')}</Heading>
      <p className="mt-4">
        <Link className="underline" href="/">
          {t('backHome')}
        </Link>
      </p>
    </Container>
  );
}
