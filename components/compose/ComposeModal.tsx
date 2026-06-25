'use client';

import { useState, useEffect } from 'react';
import { X, Minus, Maximize2, Send, Paperclip } from 'lucide-react';
import { useMailStore } from '@/store/mail.store';
import { mailService } from '@/services/mail.service';

export default function ComposeModal() {
  const { composeOpen, composeReplyTo, currentFolder, loadMessages, setComposeOpen } = useMailStore();
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [sendJobId, setSendJobId] = useState<string | null>(null);
  const [sendStatus, setSendStatus] = useState<'idle' | 'queued' | 'sending' | 'appending' | 'sent' | 'failed'>('idle');
  const [sendError, setSendError] = useState<string | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (composeOpen && composeReplyTo) {
      setTo(composeReplyTo.from.address);
      setSubject(`Re: ${composeReplyTo.subject}`);
      setBody(`\n\n\nEm ${new Date(composeReplyTo.date).toLocaleString()}, ${composeReplyTo.from.name || composeReplyTo.from.address} escreveu:\n> ${composeReplyTo.preview}`);
    } else if (!composeOpen) {
      // Reset when closed
      setTo('');
      setSubject('');
      setBody('');
      setSending(false);
      setSendJobId(null);
      setSendStatus('idle');
      setSendError(null);
    }
  }, [composeOpen, composeReplyTo]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!sendJobId) return;

    let stopped = false;
    const timer = window.setInterval(async () => {
      try {
        const job = await mailService.getSendStatus(sendJobId);
        if (stopped) return;

        if (job.status === 'QUEUED') setSendStatus('queued');
        if (job.status === 'SENDING') setSendStatus('sending');
        if (job.status === 'APPENDING' || job.status === 'APPEND_FAILED') {
          setSendStatus('appending');
          setSendError(job.error || null);
        }

        if (job.status === 'SENT') {
          setSendStatus('sent');
          setSending(false);
          window.clearInterval(timer);
          if (currentFolder === 'Sent') void loadMessages('Sent', 1, { preserveSelected: true });
          window.setTimeout(() => setComposeOpen(false), 900);
        }

        if (job.status === 'FAILED') {
          setSendStatus('failed');
          setSendError(job.error || 'Falha ao enviar e-mail.');
          setSending(false);
          window.clearInterval(timer);
        }
      } catch {
        // Keep polling. The backend job is durable and may still finish.
      }
    }, 900);

    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [currentFolder, loadMessages, sendJobId, setComposeOpen]);

  if (!composeOpen) return null;

  async function handleSend() {
    setSending(true);
    setSendStatus('queued');
    setSendError(null);
    try {
      const job = await mailService.sendMail({
        to: to.split(',').map(e => e.trim()).filter(Boolean),
        subject,
        bodyHtml: `<p>${body.replace(/\n/g, '<br>')}</p>`,
        bodyText: body,
      });
      setSendJobId(job.id);
      setSendStatus(job.status === 'SENDING' ? 'sending' : job.status === 'APPENDING' ? 'appending' : 'queued');
    } catch {
      setSendStatus('failed');
      setSendError('Erro ao preparar envio. Verifique suas configurações.');
      setSending(false);
    }
  }

  return (
    <div className="compose-overlay">
      <div className="compose-modal">
        <div className="compose-header">
          <div className="compose-title">Nova Mensagem</div>
          <div className="compose-header-actions">
            <button className="compose-header-btn"><Minus size={16} /></button>
            <button className="compose-header-btn"><Maximize2 size={14} /></button>
            <button className="compose-header-btn" onClick={() => setComposeOpen(false)}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="compose-fields">
          <div className="compose-field">
            <span className="compose-field-label">Para</span>
            <input 
              type="text" 
              className="compose-field-input" 
              value={to}
              onChange={e => setTo(e.target.value)}
              disabled={sending}
            />
          </div>
          <div className="compose-field">
            <span className="compose-field-label">Assunto</span>
            <input 
              type="text" 
              className="compose-field-input"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              disabled={sending}
            />
          </div>
        </div>

        <div className="compose-body">
          <textarea 
            className="compose-textarea"
            value={body}
            onChange={e => setBody(e.target.value)}
            disabled={sending}
          />
        </div>

        <div className="compose-footer">
          <button 
            className="btn-send" 
            onClick={handleSend}
            disabled={sending || !to || !subject || !body}
          >
            {sending ? 'Enviando...' : 'Enviar'} <Send size={14} />
          </button>
          <button className="icon-btn" style={{ marginLeft: '8px' }}>
            <Paperclip size={18} />
          </button>
          <div style={{ flex: 1 }} />
          <div className={`compose-send-status ${sendStatus}`}>
            {sendStatus === 'queued' && 'Na fila de envio...'}
            {sendStatus === 'sending' && 'Enviando...'}
            {sendStatus === 'appending' && 'Salvando em Enviados...'}
            {sendStatus === 'sent' && 'Enviado'}
            {sendStatus === 'failed' && (sendError || 'Falha ao enviar')}
          </div>
          <button className="icon-btn" onClick={() => setComposeOpen(false)}>
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
