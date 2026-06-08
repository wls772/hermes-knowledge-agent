export interface Message {
  id: string;
  userId: string;
  platform: 'wechat' | 'telegram' | 'web';
  content: string;
  timestamp: Date;
  type: 'text' | 'image' | 'file' | 'voice';
}

export interface MemoryEntry {
  id: string;
  content: string;
  embedding: number[];
  metadata: MemoryMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryMetadata {
  userId: string;
  source: string;
  tags: string[];
  relevanceScore?: number;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  content: string;
  category: string;
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Task {
  id: string;
  name: string;
  cronExpression: string;
  type: 'news_brief' | 'email_summary' | 'job_tracking';
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface JobApplication {
  id: string;
  company: string;
  position: string;
  status: 'applied' | 'interview' | 'offer' | 'rejected';
  appliedDate: Date;
  lastUpdated: Date;
  notes: string[];
}

export interface EmailSummary {
  id: string;
  subject: string;
  sender: string;
  date: Date;
  summary: string;
  importance: 'high' | 'medium' | 'low';
}

export interface NewsArticle {
  id: string;
  title: string;
  source: string;
  url: string;
  summary: string;
  publishedAt: Date;
  category: string;
}

export interface UserProfile {
  id: string;
  name: string;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferences {
  newsCategories: string[];
  emailFilterRules: string[];
  workingHours: { start: string; end: string };
  notificationPreferences: NotificationPreferences;
}

export interface NotificationPreferences {
  newsBrief: boolean;
  emailSummary: boolean;
  jobUpdates: boolean;
}

export interface ReActThought {
  thought: string;
  action: string;
  actionInput: string;
  observation: string;
  isFinal: boolean;
}

export interface LearningResult {
  skill: Skill;
  improvement: string;
  confidence: number;
}