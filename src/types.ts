export interface Project {
  id: string; // Document ID
  title: string;
  description: string;
  category: "desarrollo" | "diseño";
  tags: string[];
  imageUrl: string;
  demoUrl?: string;
  githubUrl?: string;
  createdAt: string; // ISO String (or converted from server timestamp)
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  messageText: string;
  channel: "web" | "whatsapp" | "telegram" | "email";
  status: "new" | "read" | "replied";
  createdAt: string;
}

export interface AnalyticsEvent {
  id: string;
  type: "view" | "click" | "chat";
  path: string;
  element?: string;
  sessionToken: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
}
