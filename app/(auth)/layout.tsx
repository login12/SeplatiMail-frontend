import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Login — Seplati Mail',
  description: 'Entre com suas credenciais da Secretaria',
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
