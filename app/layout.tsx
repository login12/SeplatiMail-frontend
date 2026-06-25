import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Seplati Mail — Secretaria de Tecnologia',
  description: 'Sistema de e-mail interno da Secretaria de Planejamento e Tecnologia da Informação',
  keywords: ['email', 'seplati', 'secretaria', 'prefeitura'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
