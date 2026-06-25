// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  hasMailAccount: boolean;
}

// ─── Mail ─────────────────────────────────────────────────────────────────────

export interface MailAddress {
  name?: string;
  address: string;
}

export interface MailAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  contentId?: string;
  disposition?: string;
  isInline?: boolean;
}

export interface MailListItem {
  uid: number;
  folderPath?: string;
  messageId: string;
  subject: string;
  from: MailAddress;
  to: MailAddress[];
  date: string;
  isRead: boolean;
  isStarred: boolean;
  hasAttachments: boolean;
  preview: string;
  attachments?: MailAttachment[];
}

export interface MailMessage extends MailListItem {
  cc?: MailAddress[];
  bodyHtml?: string;
  bodyText?: string;
  attachments: MailAttachment[];
  inReplyTo?: string;
}

export interface MailboxFolder {
  name: string;
  path: string;
  delimiter: string;
  flags: string[];
  specialUse?: string;
}

export interface PaginatedMail {
  messages: MailListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ─── API ──────────────────────────────────────────────────────────────────────

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  details?: Record<string, string[]>;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ─── Compose ─────────────────────────────────────────────────────────────────

export interface ComposeData {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  bodyHtml: string;
  bodyText?: string;
  replyTo?: string;
  inReplyTo?: string;
  references?: string[];
}

export type SendStatus = 'QUEUED' | 'SENDING' | 'APPENDING' | 'SENT' | 'FAILED' | 'APPEND_FAILED';

export interface SendJob {
  id: string;
  status: SendStatus;
  messageId?: string;
  error?: string;
}
