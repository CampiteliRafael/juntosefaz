import type { Metadata } from 'next';
import { HomeContent } from '@/app/home-content';

export const metadata: Metadata = {
  title: 'Juntos e Faz | Conecte-se a serviços e oportunidades',
  description:
    'Encontre profissionais para o que você precisa ou descubra novas oportunidades para o seu trabalho na plataforma Juntos e Faz.',
};

export default function HomePage() {
  return <HomeContent />;
}
