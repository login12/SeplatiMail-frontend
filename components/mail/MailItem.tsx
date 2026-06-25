'use client';

import { ImageIcon, Paperclip, Star, Trash2, Mail, MailOpen } from 'lucide-react';
import type { MailListItem } from '@/types';
import { formatDate, getSenderDisplay } from '@/lib/utils';
import { useMailStore } from '@/store/mail.store';

interface Props {
  message: MailListItem;
  checked: boolean;
  onToggleChecked: () => void;
  isTrash?: boolean;
}

export default function MailItem({ message, checked, onToggleChecked, isTrash = false }: Props) {
  const { selectedMessage, loadMessage, markAsRead, markAsUnread, toggleStar, deleteMessage } = useMailStore();
  const isSelected = selectedMessage?.uid === message.uid;
  const firstAttachment = message.attachments?.[0];
  const attachmentName = normalizeAttachmentName(firstAttachment?.filename || 'Anexo');
  const attachmentType = getAttachmentType(firstAttachment?.mimeType, attachmentName);

  const handleSelect = () => {
    if (!isSelected) {
      loadMessage(message.uid, message.folderPath);
    }
  };
  const sourceFolder = message.folderPath;

  return (
    <div 
      className={`mail-item ${message.isRead ? 'read' : 'unread'} ${isSelected ? 'selected' : ''} ${checked ? 'checked' : ''}`}
      onClick={handleSelect}
    >
      <label className="mail-checkbox-cell" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          className="mail-checkbox"
          checked={checked}
          onChange={onToggleChecked}
          aria-label="Selecionar e-mail"
        />
      </label>

      {isTrash ? (
        <span className="trash-status-icon" aria-label="Na lixeira">
          <Trash2 size={17} />
        </span>
      ) : (
        <button
          className={`star-btn ${message.isStarred ? 'starred' : ''}`}
          onClick={(event) => {
            event.stopPropagation();
            toggleStar(message.uid, sourceFolder);
          }}
          data-tooltip={message.isStarred ? 'Remover estrela' : 'Marcar com estrela'}
          aria-label={message.isStarred ? 'Remover estrela' : 'Marcar com estrela'}
        >
          <Star size={18} fill={message.isStarred ? 'currentColor' : 'none'} />
        </button>
      )}
      
      <div className="mail-sender">
        {getSenderDisplay(message.from)}
      </div>

      <div className="mail-subject-line">
        <span className="mail-subject">{message.subject}</span>
        {message.preview && <span className="mail-preview"> - {message.preview}</span>}
      </div>

      <div className="mail-date">
        {formatDate(message.date)}
      </div>

      <div className="mail-list-attachment-slot">
        {message.hasAttachments && (
          <div className="mail-attachments-row" title={attachmentName}>
            <span className={`attachment-type-icon ${attachmentType}`}>
              {attachmentType === 'pdf' ? 'PDF' : attachmentType === 'doc' ? 'DOC' : attachmentType === 'image' ? <ImageIcon size={12} /> : <Paperclip size={12} />}
            </span>
            <span className="attachment-name">
              {attachmentName}
            </span>
          </div>
        )}
      </div>

      <div className="mail-item-actions" onClick={(e) => e.stopPropagation()}>
        <button 
          className="icon-btn" 
          onClick={() => message.isRead ? markAsUnread(message.uid, sourceFolder) : markAsRead(message.uid, sourceFolder)}
          data-tooltip={message.isRead ? 'Marcar como não lido' : 'Marcar como lido'}
        >
          {message.isRead ? <Mail size={16} /> : <MailOpen size={16} />}
        </button>

        {!isTrash && (
          <button
            className="icon-btn"
            onClick={() => deleteMessage(message.uid, sourceFolder)}
            data-tooltip="Excluir"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

function getAttachmentType(mimeType = '', filename = '') {
  const normalizedMime = mimeType.toLowerCase();
  const normalizedName = filename.toLowerCase();

  if (normalizedMime.includes('pdf') || normalizedName.endsWith('.pdf')) {
    return 'pdf';
  }

  if (
    normalizedMime.includes('word') ||
    normalizedMime.includes('document') ||
    normalizedName.endsWith('.doc') ||
    normalizedName.endsWith('.docx')
  ) {
    return 'doc';
  }

  if (normalizedMime.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(normalizedName)) {
    return 'image';
  }

  return 'generic';
}

function normalizeAttachmentName(value: string): string {
  if (!/[ÃÂâ]/.test(value)) return value;

  try {
    return new TextDecoder('utf-8').decode(Uint8Array.from(value, (char) => char.charCodeAt(0)));
  } catch {
    return value;
  }
}
