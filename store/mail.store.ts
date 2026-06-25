'use client';

import { create } from 'zustand';
import type { MailListItem, MailMessage, MailboxFolder } from '@/types';
import { mailService } from '@/services/mail.service';

interface MailState {
  folders: MailboxFolder[];
  currentFolder: string;
  messages: MailListItem[];
  selectedMessage: MailMessage | null;
  messageCache: Record<string, MailMessage>;
  isLoadingMessages: boolean;
  isLoadingMessage: boolean;
  isSending: boolean;
  total: number;
  page: number;
  totalPages: number;
  composeOpen: boolean;
  composeReplyTo: MailMessage | null;

  loadFolders: () => Promise<void>;
  loadMessages: (folder?: string, page?: number, options?: { preserveSelected?: boolean }) => Promise<void>;
  loadMessage: (uid: number) => Promise<void>;
  markAsRead: (uid: number) => Promise<void>;
  markAsUnread: (uid: number) => Promise<void>;
  toggleStar: (uid: number) => Promise<void>;
  deleteMessage: (uid: number) => Promise<void>;
  setComposeOpen: (open: boolean, replyTo?: MailMessage | null) => void;
  setCurrentFolder: (folder: string) => void;
  setSelectedMessage: (msg: MailMessage | null) => void;
}

export const useMailStore = create<MailState>((set, get) => ({
  folders: [],
  currentFolder: 'INBOX',
  messages: [],
  selectedMessage: null,
  messageCache: {},
  isLoadingMessages: false,
  isLoadingMessage: false,
  isSending: false,
  total: 0,
  page: 1,
  totalPages: 1,
  composeOpen: false,
  composeReplyTo: null,

  loadFolders: async () => {
    try {
      const folders = await mailService.getFolders();
      set({ folders });
    } catch {
      // silently fail — not critical
    }
  },

  loadMessages: async (folder?: string, page = 1, options = {}) => {
    const targetFolder = folder ?? get().currentFolder;
    set({
      isLoadingMessages: true,
      currentFolder: targetFolder,
      page,
      selectedMessage: options.preserveSelected ? get().selectedMessage : null,
    });
    try {
      const data = await mailService.getMessages(targetFolder, page);
      set({
        messages: data.messages,
        total: data.total,
        totalPages: data.totalPages,
        isLoadingMessages: false,
      });
    } catch {
      set({ isLoadingMessages: false });
    }
  },

  loadMessage: async (uid: number) => {
    const folder = get().currentFolder;
    const cacheKey = `${folder}:${uid}`;
    const cachedMessage = get().messageCache[cacheKey];

    if (cachedMessage) {
      set({ selectedMessage: cachedMessage, isLoadingMessage: false });
      return;
    }

    set({ isLoadingMessage: true });
    try {
      const message = await mailService.getMessage(uid, folder);

      if (get().currentFolder !== folder) return;

      set((state) => ({
        selectedMessage: message,
        messageCache: { ...state.messageCache, [cacheKey]: message },
        isLoadingMessage: false,
      }));

      // Optimistically mark as read in the list
      set((state) => ({
        messages: state.messages.map((m) =>
          m.uid === uid ? { ...m, isRead: true } : m
        ),
      }));
    } catch {
      set({ isLoadingMessage: false });
    }
  },

  markAsRead: async (uid: number) => {
    await mailService.markAsRead(uid, get().currentFolder);
    set((state) => ({
      messages: state.messages.map((m) =>
        m.uid === uid ? { ...m, isRead: true } : m
      ),
    }));
  },

  markAsUnread: async (uid: number) => {
    await mailService.markAsUnread(uid, get().currentFolder);
    set((state) => ({
      messages: state.messages.map((m) =>
        m.uid === uid ? { ...m, isRead: false } : m
      ),
    }));
  },

  toggleStar: async (uid: number) => {
    const message = get().messages.find((m) => m.uid === uid);
    if (!message) return;
    const newStarred = !message.isStarred;
    await mailService.toggleStar(uid, get().currentFolder, newStarred);
    set((state) => ({
      messages: state.messages.map((m) =>
        m.uid === uid ? { ...m, isStarred: newStarred } : m
      ),
      selectedMessage:
        state.selectedMessage?.uid === uid
          ? { ...state.selectedMessage, isStarred: newStarred }
          : state.selectedMessage,
    }));
  },

  deleteMessage: async (uid: number) => {
    await mailService.deleteMessage(uid, get().currentFolder);
    set((state) => ({
      messages: state.messages.filter((m) => m.uid !== uid),
      selectedMessage: state.selectedMessage?.uid === uid ? null : state.selectedMessage,
    }));
  },

  setComposeOpen: (open: boolean, replyTo: MailMessage | null = null) => {
    set({ composeOpen: open, composeReplyTo: replyTo });
  },

  setCurrentFolder: (folder: string) => {
    set({ currentFolder: folder });
  },

  setSelectedMessage: (msg: MailMessage | null) => {
    set({ selectedMessage: msg, isLoadingMessage: msg ? get().isLoadingMessage : false });
  },
}));
