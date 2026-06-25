import api from '@/lib/api';
import type { MailboxFolder, PaginatedMail, MailMessage, ComposeData, SendJob } from '@/types';

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? '';

export const mailService = {
  async getFolders(): Promise<MailboxFolder[]> {
    const res = await api.get('/mail/folders');
    return res.data.data.folders;
  },

  async getMessages(folder: string, page = 1, limit = 40): Promise<PaginatedMail> {
    const res = await api.get('/mail/messages', {
      params: { folder, page, limit },
    });
    return res.data.data;
  },

  async getMessage(uid: number, folder: string): Promise<MailMessage> {
    const res = await api.get(`/mail/messages/${uid}`, {
      params: { folder },
    });
    return res.data.data.message;
  },

  getMessagePartUrl(uid: number, folder: string, partId: string): string {
    const params = new URLSearchParams({ folder, part: partId });
    return `${apiBaseUrl}/mail/messages/${uid}/part?${params.toString()}`;
  },

  async getMessagePartBlob(uid: number, folder: string, partId: string): Promise<Blob> {
    const res = await api.get(`/mail/messages/${uid}/part`, {
      params: { folder, part: partId },
      responseType: 'blob',
    });
    return res.data;
  },

  getEventsUrl(folder: string): string {
    const params = new URLSearchParams({ folder });
    return `${apiBaseUrl}/mail/events?${params.toString()}`;
  },

  async markAsRead(uid: number, folder: string): Promise<void> {
    await api.patch(`/mail/messages/${uid}/flags`, {
      action: 'add',
      flags: ['\\Seen'],
    }, { params: { folder } });
  },

  async markAsUnread(uid: number, folder: string): Promise<void> {
    await api.patch(`/mail/messages/${uid}/flags`, {
      action: 'remove',
      flags: ['\\Seen'],
    }, { params: { folder } });
  },

  async toggleStar(uid: number, folder: string, starred: boolean): Promise<void> {
    await api.patch(`/mail/messages/${uid}/flags`, {
      action: starred ? 'add' : 'remove',
      flags: ['\\Flagged'],
    }, { params: { folder } });
  },

  async deleteMessage(uid: number, folder: string): Promise<void> {
    await api.delete(`/mail/messages/${uid}`, { params: { folder } });
  },

  async permanentlyDeleteMessages(uids: number[], folder: string): Promise<void> {
    await api.post('/mail/messages/permanent-delete', { uids }, { params: { folder } });
  },

  async emptyFolder(folder: string): Promise<void> {
    await api.post('/mail/messages/empty', {}, { params: { folder } });
  },

  async moveMessages(uids: number[], folder: string, destinationFolder: string): Promise<void> {
    await api.post('/mail/messages/move', { uids, destinationFolder }, { params: { folder } });
  },

  async sendMail(data: ComposeData): Promise<SendJob> {
    const res = await api.post('/mail/send', data);
    return { id: res.data.data.jobId, status: res.data.data.status };
  },

  async getSendStatus(jobId: string): Promise<SendJob> {
    const res = await api.get(`/mail/send/${jobId}`);
    return {
      id: res.data.data.id,
      status: res.data.data.status,
      messageId: res.data.data.messageId,
      error: res.data.data.error,
    };
  },

  async setupAccount(data: {
    emailAddress: string;
    displayName?: string;
    password: string;
    imapHost: string;
    imapPort: number;
    imapSecure: boolean;
    smtpHost: string;
    smtpPort: number;
    smtpSecure: boolean;
  }): Promise<void> {
    await api.post('/mail/account/setup', data);
  },
};
