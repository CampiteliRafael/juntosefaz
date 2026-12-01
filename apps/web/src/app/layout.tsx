import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { AuthProvider } from '@/components/auth-provider';
import { NotificationBell } from '@/components/notification-bell';

export const metadata: Metadata = {
  title: 'Juntos e Faz',
  description: 'Aplicação web do projeto Juntos e Faz.',
};

type RootLayoutProps = Readonly<{
  children: ReactNode;
}>;

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="pt-BR">
      <body>
        <AuthProvider>
          {children}
          <NotificationBell />
        </AuthProvider>
      </body>
    </html>
  );
}
