import http from "./request";

export interface Conversation {
  id: string;
  hrId: string;
  hrName: string;
  hrAvatar: string;
  companyName: string;
  companyLogo: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  jobTitle: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderType: "user" | "hr";
  content: string;
  contentType: "text" | "image" | "file";
  fileUrl?: string;
  createdAt: string;
  isRead: boolean;
}

export interface SystemNotification {
  id: string;
  type: "review" | "interview" | "application" | "system";
  title: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  link?: string;
}

/** 获取会话列表 */
export function getConversations(page = 1, pageSize = 20) {
  return http.get<{ list: Conversation[]; total: number }>("/messages/conversations", {
    page,
    pageSize,
  });
}

/** 获取聊天记录 */
export function getChatMessages(conversationId: string, page = 1, pageSize = 30) {
  return http.get<{ list: ChatMessage[]; total: number }>(
    `/messages/conversations/${conversationId}/messages`,
    { page, pageSize }
  );
}

/** 发送消息 */
export function sendMessage(
  conversationId: string,
  content: string,
  contentType: "text" | "image" | "file" = "text",
  fileUrl?: string
) {
  return http.post<ChatMessage>(
    `/messages/conversations/${conversationId}/messages`,
    { content, contentType, fileUrl }
  );
}

/** 标记会话已读 */
export function markConversationRead(conversationId: string) {
  return http.patch<void>(`/messages/conversations/${conversationId}/read`);
}

/** 获取系统通知 */
export function getSystemNotifications(page = 1, pageSize = 20) {
  return http.get<{ list: SystemNotification[]; total: number }>(
    "/messages/notifications",
    { page, pageSize }
  );
}

/** 标记通知已读 */
export function markNotificationRead(notificationId: string) {
  return http.patch<void>(`/messages/notifications/${notificationId}/read`);
}

/** 获取未读消息数 */
export function getUnreadCount() {
  return http.get<{ conversations: number; notifications: number; interviews: number }>(
    "/messages/unread-count"
  );
}

/** 获取快捷短语 */
export function getQuickPhrases() {
  return http.get<string[]>("/messages/quick-phrases");
}
