'use client';

import Link from 'next/link';
import { Search, Bell, Settings, Menu } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { getInitials } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import logo from '@/app/logo.png';

export default function Header() {
  const { user, logout } = useAuthStore();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <header className="header">
      <div className="header-logo">
        <button className="icon-btn" style={{ marginRight: '4px' }}>
          <Menu size={20} />
        </button>
        <Link href="/inbox" className="header-logo" style={{ textDecoration: 'none' }}>
          <span className="header-brand-logo-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logo.src}
              alt="Seplati Mail"
              className="header-brand-logo"
            />
          </span>
          <span className="header-logo-text">
            Seplati Mail
          </span>
        </Link>
      </div>

      <div className="search-bar">
        <Search className="search-icon" size={18} />
        <input
          type="text"
          className="search-input"
          placeholder="Pesquisar no e-mail"
        />
      </div>

      <div className="header-actions">
        <button className="icon-btn" data-tooltip="Configurações">
          <Settings size={20} />
        </button>
        <button className="icon-btn" data-tooltip="Notificações">
          <Bell size={20} />
        </button>
        <div style={{ width: '1px', height: '24px', background: 'var(--border)', margin: '0 8px' }} />
        
        <button 
          className="avatar-btn" 
          data-tooltip={user?.name || 'Usuário'}
          onClick={() => {
            if (window.confirm('Deseja sair do Seplati Mail?')) {
              handleLogout();
            }
          }}
        >
          {user ? getInitials(user.name) : 'S'}
        </button>
      </div>
    </header>
  );
}
