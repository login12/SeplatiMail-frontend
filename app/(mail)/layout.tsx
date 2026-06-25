'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import Header from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import ComposeModal from '@/components/compose/ComposeModal';

export default function MailLayout({ children }: { children: React.ReactNode }) {
  const { loadUser, isAuthenticated, isLoading } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated]);

  if (isLoading || !isAuthenticated) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface)' }}>
        <div className="loading-spinner dark" />
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Header />
      <div className="app-body">
        <Sidebar />
        {children}
      </div>
      <ComposeModal />
    </div>
  );
}
