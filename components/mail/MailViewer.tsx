'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Reply, Forward, Trash2, Printer, Mail, FileText } from 'lucide-react';
import { useMailStore } from '@/store/mail.store';
import { formatDate, getSenderDisplay } from '@/lib/utils';
import { mailService } from '@/services/mail.service';

export default function MailViewer() {
  const { selectedMessage, isLoadingMessage, currentFolder, setComposeOpen, deleteMessage, setSelectedMessage } = useMailStore();
  const [renderedBodyHtml, setRenderedBodyHtml] = useState<string | undefined>();
  const effectiveFolder = selectedMessage?.folderPath ?? currentFolder;

  const inlineImageIds = useMemo(
    () => getBodyImageAttachmentIds(selectedMessage?.bodyHtml, selectedMessage?.attachments),
    [selectedMessage?.bodyHtml, selectedMessage?.attachments]
  );

  useEffect(() => {
    let cancelled = false;
    let objectUrls: string[] = [];

    async function renderBody() {
      if (!selectedMessage?.bodyHtml) {
        setRenderedBodyHtml(undefined);
        return;
      }

      const result = await rewriteInlineImages(
        selectedMessage.bodyHtml,
        selectedMessage.uid,
        effectiveFolder,
        selectedMessage.attachments
      );

      objectUrls = result.objectUrls;
      if (!cancelled) setRenderedBodyHtml(result.html);
    }

    renderBody().catch(() => {
      if (!cancelled) setRenderedBodyHtml(selectedMessage?.bodyHtml);
    });

    return () => {
      cancelled = true;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [effectiveFolder, selectedMessage]);

  if (isLoadingMessage) {
    return (
      <div className="mail-viewer">
        <div className="mail-viewer-toolbar">
          <button className="icon-btn" onClick={() => setSelectedMessage(null)} data-tooltip="Voltar">
            <ArrowLeft size={18} />
          </button>
        </div>
        <div className="mail-viewer-content">
          <div className="skeleton" style={{ width: '60%', height: '32px', marginBottom: '20px' }} />
          <div style={{ display: 'flex', gap: '16px', marginBottom: '32px' }}>
            <div className="skeleton" style={{ width: '44px', height: '44px', borderRadius: '50%' }} />
            <div style={{ flex: 1 }}>
              <div className="skeleton" style={{ width: '200px', height: '16px', marginBottom: '8px' }} />
              <div className="skeleton" style={{ width: '150px', height: '14px' }} />
            </div>
          </div>
          <div className="skeleton" style={{ width: '100%', height: '16px', marginBottom: '8px' }} />
          <div className="skeleton" style={{ width: '100%', height: '16px', marginBottom: '8px' }} />
          <div className="skeleton" style={{ width: '80%', height: '16px' }} />
        </div>
      </div>
    );
  }

  if (!selectedMessage) {
    return (
      <div className="empty-state" style={{ background: 'var(--surface)' }}>
        <div className="empty-state-icon">
          <Mail size={40} />
        </div>
        <div className="empty-state-title">Nenhum e-mail selecionado</div>
        <div className="empty-state-desc">
          Selecione um e-mail na lista para ler seu conteúdo aqui.
        </div>
      </div>
    );
  }

  const visibleAttachments = selectedMessage.attachments?.filter((attachment) => (
    !attachment.isInline && !inlineImageIds.has(attachment.id)
  )) ?? [];

  return (
    <div className="mail-viewer open">
      <div className="mail-viewer-toolbar">
        <button className="icon-btn" onClick={() => setSelectedMessage(null)} data-tooltip="Voltar">
          <ArrowLeft size={18} />
        </button>
        <button 
          className="icon-btn" 
          onClick={() => setComposeOpen(true, selectedMessage)}
          data-tooltip="Responder"
        >
          <Reply size={18} />
        </button>
        <button 
          className="icon-btn"
          data-tooltip="Encaminhar"
        >
          <Forward size={18} />
        </button>
        <button 
          className="icon-btn"
          onClick={() => deleteMessage(selectedMessage.uid, effectiveFolder)}
          data-tooltip="Excluir"
        >
          <Trash2 size={18} />
        </button>
        <div style={{ flex: 1 }} />
        <button className="icon-btn" data-tooltip="Imprimir">
          <Printer size={18} />
        </button>
      </div>

      <div className="mail-viewer-content">
        <h1 className="mail-viewer-subject">
          {selectedMessage.subject}
          {selectedMessage.isStarred && (
            <span style={{ marginLeft: '12px', color: '#f59e0b' }}>★</span>
          )}
        </h1>

        <div className="mail-viewer-meta">
          <div className="mail-viewer-sender-info">
            <div className="mail-viewer-sender-name">
              {selectedMessage.from.name || selectedMessage.from.address}
            </div>
            <div className="mail-viewer-sender-email">
              Para: {selectedMessage.to.map(t => getSenderDisplay(t)).join(', ')}
            </div>
          </div>
          <div className="mail-viewer-date">
            {formatDate(selectedMessage.date)}
          </div>
        </div>

        <div className="mail-body">
          {renderedBodyHtml ? (
            <div dangerouslySetInnerHTML={{ __html: renderedBodyHtml }} />
          ) : (
            <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
              {selectedMessage.bodyText || selectedMessage.preview}
            </pre>
          )}
        </div>

        {visibleAttachments.length > 0 && (
          <div style={{ marginTop: '40px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '14px', marginBottom: '12px', color: 'var(--text-secondary)' }}>
              Anexos ({visibleAttachments.length})
            </h3>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {visibleAttachments.map(att => (
                <a
                  key={att.id}
                  href={mailService.getMessagePartUrl(selectedMessage.uid, effectiveFolder, att.id)}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    padding: '8px 12px',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'var(--surface-3)',
                    fontSize: '13px',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    maxWidth: att.mimeType.startsWith('image/') ? '260px' : '220px'
                  }}
                >
                  {att.mimeType.startsWith('image/') ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={mailService.getMessagePartUrl(selectedMessage.uid, effectiveFolder, att.id)}
                      alt={normalizeAttachmentName(att.filename)}
                      style={{
                        width: '56px',
                        height: '42px',
                        objectFit: 'cover',
                        borderRadius: '6px',
                        background: 'var(--surface)'
                      }}
                    />
                  ) : (
                    <FileText size={16} color="var(--text-muted)" />
                  )}
                  <span style={{ maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {normalizeAttachmentName(att.filename)}
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

async function rewriteInlineImages(
  html: string,
  uid: number,
  folder: string,
  attachments: { id: string; filename: string; mimeType: string; contentId?: string }[] = []
): Promise<{ html: string; objectUrls: string[] }> {
  const byContentId = new Map(
    attachments
      .filter((attachment) => attachment.contentId)
      .map((attachment) => [normalizeContentId(attachment.contentId), attachment])
  );
  const imageAttachments = attachments.filter((attachment) => attachment.mimeType.startsWith('image/'));

  if (typeof window === 'undefined') return { html, objectUrls: [] };

  const template = document.createElement('template');
  template.innerHTML = html;
  const objectUrls: string[] = [];

  for (const image of template.content.querySelectorAll('img')) {
    const currentSrc = image.getAttribute('src') ?? '';
    const cid = currentSrc.match(/^cid:(.+)$/i)?.[1];
    const attachment = cid
      ? byContentId.get(normalizeContentId(cid))
      : findImageAttachment(imageAttachments, currentSrc, image.getAttribute('alt'), image.getAttribute('title')) ??
        (imageAttachments.length === 1 ? imageAttachments[0] : undefined);

    if (!attachment) continue;

    const blob = await mailService.getMessagePartBlob(uid, folder, attachment.id);
    const objectUrl = URL.createObjectURL(blob);
    objectUrls.push(objectUrl);

    image.setAttribute('src', objectUrl);
    image.setAttribute('data-inline-image-id', attachment.id);
    if (!image.getAttribute('alt')) image.setAttribute('alt', attachment.filename);
  }

  return { html: template.innerHTML, objectUrls };
}

function normalizeAttachmentName(value: string): string {
  if (!/[ÃÂâ]/.test(value)) return value;

  try {
    return new TextDecoder('utf-8').decode(Uint8Array.from(value, (char) => char.charCodeAt(0)));
  } catch {
    return value;
  }
}

function normalizeContentId(value = '') {
  return value.replace(/^cid:/i, '').replace(/^</, '').replace(/>$/, '').trim().toLowerCase();
}

function getBodyImageAttachmentIds(
  html: string | undefined,
  attachments: { id: string; filename: string; mimeType: string; contentId?: string }[] = []
) {
  const ids = new Set<string>();
  if (!html) return ids;

  const byContentId = new Map(
    attachments
      .filter((attachment) => attachment.contentId)
      .map((attachment) => [normalizeContentId(attachment.contentId), attachment])
  );
  const imageAttachments = attachments.filter((attachment) => attachment.mimeType.startsWith('image/'));
  const matches = html.matchAll(/<img\b[^>]*>/gi);

  for (const [tag] of matches) {
    const src = getHtmlAttribute(tag, 'src') ?? '';
    const alt = getHtmlAttribute(tag, 'alt');
    const title = getHtmlAttribute(tag, 'title');
    const cid = src.match(/^cid:(.+)$/i)?.[1];
    const attachment = cid
      ? byContentId.get(normalizeContentId(cid))
      : findImageAttachment(imageAttachments, src, alt, title);

    if (attachment) ids.add(attachment.id);
  }

  return ids;
}

function findImageAttachment(
  attachments: { id: string; filename: string }[],
  ...candidates: Array<string | null | undefined>
) {
  const normalizedCandidates = candidates
    .filter(Boolean)
    .map((value) => normalizeFilename(value as string));

  return attachments.find((attachment) => {
    const filename = normalizeFilename(attachment.filename);
    return normalizedCandidates.some((candidate) => (
      candidate === filename ||
      candidate.endsWith(`/${filename}`) ||
      decodeURIComponent(candidate).endsWith(`/${filename}`) ||
      decodeURIComponent(candidate) === filename
    ));
  });
}

function normalizeFilename(value: string) {
  return value.split('?')[0].split('#')[0].trim().toLowerCase();
}

function getHtmlAttribute(tag: string, name: string) {
  const match = tag.match(new RegExp(`${name}=(["'])(.*?)\\1`, 'i'));
  return match?.[2];
}
