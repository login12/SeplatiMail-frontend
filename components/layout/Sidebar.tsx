'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Inbox, Send, FileText, Trash2, Star, Edit3, OctagonAlert } from 'lucide-react';
import { useMailStore } from '@/store/mail.store';

export default function Sidebar() {
  const pathname = usePathname();
  const { setComposeOpen, setSelectedMessage } = useMailStore();

  const mainFolders = [
    { name: 'Caixa de Entrada', path: 'INBOX', icon: Inbox, url: '/INBOX' },
    { name: 'Com Estrela', path: 'Starred', icon: Star, url: '/Starred' },
    { name: 'Enviados', path: 'Sent', icon: Send, url: '/Sent' },
    { name: 'Rascunhos', path: 'Drafts', icon: FileText, url: '/Drafts' },
    { name: 'Spam', path: 'Spam', icon: OctagonAlert, url: '/Spam' },
    { name: 'Lixeira', path: 'Trash', icon: Trash2, url: '/Trash' },
  ];

  return (
    <aside className="sidebar">
      <button className="compose-btn" onClick={() => setComposeOpen(true)}>
        <Edit3 size={18} />
        <span>Composer</span>
      </button>

      <div className="sidebar-section">
        <div className="sidebar-section-title">Pastas</div>
        {mainFolders.map((folder) => {
          const isActive = pathname === folder.url || (pathname === '/' && folder.path === 'INBOX');
          
          return (
            <Link 
              key={folder.path} 
              href={folder.url}
              className={`sidebar-item ${isActive ? 'active' : ''}`}
              onClick={() => setSelectedMessage(null)}
            >
              <folder.icon className="item-icon" size={18} strokeWidth={isActive ? 2.5 : 2} />
              <span className="item-name">{folder.name}</span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
