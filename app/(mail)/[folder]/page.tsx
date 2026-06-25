'use client';

import { use, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, FolderInput, Inbox, MailOpen, MoreVertical, RefreshCcw, Trash2 } from 'lucide-react';
import { useMailStore } from '@/store/mail.store';
import MailItem from '@/components/mail/MailItem';
import MailViewer from '@/components/mail/MailViewer';
import { mailService } from '@/services/mail.service';

type SelectionState = {
  folderId: string;
  keys: Set<string>;
};

export default function MailPage({ params }: { params: Promise<{ folder: string }> }) {
  const { folder } = use(params);
  const { 
    messages, 
    isLoadingMessages, 
    loadMessages, 
    total, 
    page, 
    totalPages,
    selectedMessage,
    isLoadingMessage,
    markAsRead,
  } = useMailStore();
  const folderId = folder || 'INBOX';
  const [selection, setSelection] = useState<SelectionState>({ folderId, keys: new Set() });
  const [selectionMenuOpen, setSelectionMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [moveMenuOpen, setMoveMenuOpen] = useState(false);
  const selectionMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const moveMenuRef = useRef<HTMLDivElement>(null);
  const isTrashFolder = folderId === 'Trash';

  const selectedKeys = useMemo(
    () => (selection.folderId === folderId ? selection.keys : new Set<string>()),
    [folderId, selection]
  );
  const messageKeys = useMemo(
    () => messages.map((message, index) => getMessageRowKey(folderId, message, index)),
    [folderId, messages]
  );
  const hasSelectedAll = messages.length > 0 && messageKeys.every((key) => selectedKeys.has(key));
  const pageStart = total > 0 ? (page - 1) * 40 + 1 : 0;
  const pageEnd = total > 0 ? Math.min(page * 40, total) : 0;

  useEffect(() => {
    loadMessages(folderId, 1);
  }, [folderId, loadMessages]);

  useEffect(() => {
    const events = new EventSource(mailService.getEventsUrl(folderId), { withCredentials: true });

    events.addEventListener('mailbox-changed', () => {
      loadMessages(folderId, page, { preserveSelected: true });
    });

    return () => events.close();
  }, [folderId, loadMessages, page]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      const clickedSelectionMenu = selectionMenuRef.current?.contains(target);
      const clickedMoreMenu = moreMenuRef.current?.contains(target);
      const clickedMoveMenu = moveMenuRef.current?.contains(target);

      if (!clickedSelectionMenu) {
        setSelectionMenuOpen(false);
      }

      if (!clickedMoreMenu) {
        setMoreMenuOpen(false);
      }

      if (!clickedMoveMenu) {
        setMoveMenuOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  const selectedMessages = useMemo(
    () => messages.filter((message, index) => selectedKeys.has(getMessageRowKey(folderId, message, index))),
    [folderId, messages, selectedKeys]
  );
  const selectedPageCount = selectedMessages.length;

  const toggleAll = () => {
    setSelection({
      folderId,
      keys: hasSelectedAll ? new Set() : new Set(messageKeys),
    });
  };

  const toggleChecked = (key: string) => {
    setSelection((current) => {
      const next = new Set(current.folderId === folderId ? current.keys : []);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return { folderId, keys: next };
    });
  };

  const selectBy = (mode: 'all' | 'none' | 'read' | 'unread' | 'starred' | 'unstarred') => {
    const next = mode === 'all'
      ? messages
      : mode === 'none'
        ? []
        : messages.filter((message) => {
            if (mode === 'read') return message.isRead;
            if (mode === 'unread') return !message.isRead;
            if (mode === 'starred') return message.isStarred;
            return !message.isStarred;
          });

    const nextKeys = new Set(
      next.map((message) => {
        const index = messages.indexOf(message);
        return getMessageRowKey(folderId, message, index);
      })
    );
    setSelection({ folderId, keys: nextKeys });
    setSelectionMenuOpen(false);
  };

  const markSelectedOrAllAsRead = async () => {
    const targets = selectedMessages.length > 0 ? selectedMessages : messages;
    await Promise.all(targets.filter((message) => !message.isRead).map((message) => markAsRead(message.uid, message.folderPath)));
    setMoreMenuOpen(false);
  };

  const markSelectedAsRead = async () => {
    if (selectedMessages.length === 0) return;
    await Promise.all(selectedMessages.filter((message) => !message.isRead).map((message) => markAsRead(message.uid, message.folderPath)));
  };

  const moveSelectedToTrash = async () => {
    if (selectedMessages.length === 0) return;
    await moveMessagesBySourceFolder(selectedMessages, folderId, 'Trash');
    setSelection({ folderId, keys: new Set() });
    await loadMessages(folderId, page, { preserveSelected: true });
  };

  const permanentlyDeleteSelected = async () => {
    if (selectedMessages.length === 0) return;
    await mailService.permanentlyDeleteMessages(selectedMessages.map((message) => message.uid), folderId);
    setSelection({ folderId, keys: new Set() });
    await loadMessages(folderId, page, { preserveSelected: true });
  };

  const emptyTrash = async () => {
    await mailService.emptyFolder(folderId);
    setSelection({ folderId, keys: new Set() });
    await loadMessages(folderId, 1, { preserveSelected: true });
  };

  const moveSelectedTo = async (destinationFolder: string) => {
    if (selectedMessages.length === 0) return;
    await moveMessagesBySourceFolder(selectedMessages, folderId, destinationFolder);
    setMoveMenuOpen(false);
    setSelection({ folderId, keys: new Set() });
    await loadMessages(folderId, page, { preserveSelected: true });
  };

  if (selectedMessage || isLoadingMessage) {
    return (
      <div className="mail-area">
        <MailViewer />
      </div>
    );
  }

  return (
    <div className="mail-area">
      <div className="mail-list-panel">
        <div className="mail-list-toolbar">
          <div className="toolbar-select-group" ref={selectionMenuRef}>
            <label className="toolbar-checkbox" data-tooltip={hasSelectedAll ? 'Desmarcar tudo' : 'Marcar tudo'}>
              <input type="checkbox" checked={hasSelectedAll} onChange={toggleAll} />
            </label>
            <button
              className="icon-btn compact"
              onClick={() => {
                setSelectionMenuOpen((open) => !open);
                setMoreMenuOpen(false);
              }}
              data-tooltip="Opções de seleção"
            >
              <ChevronDown size={14} />
            </button>
            {selectionMenuOpen && (
              <div className="toolbar-menu">
                <button onClick={() => selectBy('all')}>Marcar todas</button>
                <button onClick={() => selectBy('none')}>Nenhum</button>
                <button onClick={() => selectBy('read')}>Lidas</button>
                <button onClick={() => selectBy('unread')}>Não lidas</button>
                <button onClick={() => selectBy('starred')}>Com estrela</button>
                <button onClick={() => selectBy('unstarred')}>Sem estrela</button>
              </div>
            )}
          </div>

          {isTrashFolder && selectedPageCount > 0 ? (
            <>
              <button className="toolbar-text-action" onClick={permanentlyDeleteSelected}>
                Excluir definitivamente
              </button>
              <div className="toolbar-select-group" ref={moveMenuRef}>
                <button
                  className="icon-btn"
                  onClick={() => {
                    setMoveMenuOpen((open) => !open);
                    setSelectionMenuOpen(false);
                    setMoreMenuOpen(false);
                  }}
                  data-tooltip="Mover para"
                >
                  <FolderInput size={16} />
                </button>
                {moveMenuOpen && (
                  <div className="toolbar-menu">
                    <button onClick={() => moveSelectedTo('INBOX')}>Caixa de Entrada</button>
                    <button onClick={() => moveSelectedTo('Spam')}>Spam</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {!isTrashFolder && selectedPageCount > 0 && (
                <>
                  <button className="icon-btn" onClick={moveSelectedToTrash} data-tooltip="Excluir">
                    <Trash2 size={16} />
                  </button>
                  <button className="icon-btn" onClick={markSelectedAsRead} data-tooltip="Marcar como lido">
                    <MailOpen size={16} />
                  </button>
                </>
              )}
              <button className="icon-btn" onClick={() => loadMessages(folderId, page)} data-tooltip="Atualizar">
                <RefreshCcw size={16} className={isLoadingMessages ? 'animate-spin' : ''} />
              </button>
            </>
          )}

          <div className="toolbar-select-group" ref={moreMenuRef}>
            <button
              className="icon-btn"
              onClick={() => {
                setMoreMenuOpen((open) => !open);
                setSelectionMenuOpen(false);
                setMoveMenuOpen(false);
              }}
              data-tooltip="Mais opções"
            >
              <MoreVertical size={16} />
            </button>
            {moreMenuOpen && (
              <div className="toolbar-menu">
                <button onClick={markSelectedOrAllAsRead}>Marcar todas como lida.</button>
              </div>
            )}
          </div>
          
          <div style={{ flex: 1 }} />
          
          <div className="mail-range">
            {pageStart}-{pageEnd} de {total}
          </div>
          
          <button className="icon-btn" disabled={page === 1} onClick={() => loadMessages(folderId, page - 1)}>
            <ChevronLeft size={16} />
          </button>
          <button className="icon-btn" disabled={page >= totalPages} onClick={() => loadMessages(folderId, page + 1)}>
            <ChevronRight size={16} />
          </button>
        </div>

        {isTrashFolder && (
          <div className="trash-retention-banner">
            <span>As mensagens que ficarem na pasta &quot;Lixeira&quot; mais de 30 dias serão excluídas automaticamente.</span>
            <button onClick={emptyTrash}>Esvaziar a lixeira agora</button>
          </div>
        )}

        {!isTrashFolder && selectedPageCount > 0 && (
          <div className="mail-selection-banner">
            <strong>{selectedPageCount}</strong> {selectedPageCount === 1 ? 'conversa' : 'conversas'} nesta página {selectedPageCount === 1 ? 'está selecionada' : 'estão selecionadas'}.
          </div>
        )}

        <div className="mail-list-scroll">
          {isLoadingMessages ? (
            <div className="mail-list-skeleton">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="mail-item skeleton-row">
                  <div className="skeleton" style={{ width: '18px', height: '18px' }} />
                  <div className="skeleton" style={{ width: '18px', height: '18px' }} />
                  <div className="skeleton" style={{ width: '160px', height: '16px' }} />
                  <div className="skeleton" style={{ flex: 1, height: '16px' }} />
                  <div className="skeleton" style={{ width: '70px', height: '14px' }} />
                </div>
              ))}
            </div>
          ) : messages.length > 0 ? (
            messages.map((message, index) => {
              const messageKey = getMessageRowKey(folderId, message, index);

              return (
                <MailItem
                  key={messageKey}
                  message={message}
                  checked={selectedKeys.has(messageKey)}
                  onToggleChecked={() => toggleChecked(messageKey)}
                  isTrash={isTrashFolder}
                />
              );
            })
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Inbox size={40} />
              </div>
              <div className="empty-state-title">Nenhum e-mail aqui</div>
              <div className="empty-state-desc">Esta pasta está vazia no momento.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getMessageRowKey(
  folderId: string,
  message: { uid: number; folderPath?: string; messageId?: string; date?: string },
  index: number
) {
  return `${folderId}:${message.folderPath || 'current'}:${message.uid}:${message.messageId || message.date || 'no-id'}:${index}`;
}

async function moveMessagesBySourceFolder(
  messages: Array<{ uid: number; folderPath?: string }>,
  fallbackFolder: string,
  destinationFolder: string
) {
  const groups = new Map<string, number[]>();

  for (const message of messages) {
    const sourceFolder = message.folderPath ?? fallbackFolder;
    groups.set(sourceFolder, [...(groups.get(sourceFolder) ?? []), message.uid]);
  }

  await Promise.all(
    [...groups.entries()].map(([sourceFolder, uids]) => mailService.moveMessages(uids, sourceFolder, destinationFolder))
  );
}
