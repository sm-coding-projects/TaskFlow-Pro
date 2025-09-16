export interface User {
  id: string;
  email: string;
  name: string;
  avatarColor: string;
}

export interface Label {
  id: string;
  boardId: string;
  name: string;
  color: string;
}

export interface CustomField {
  id: string;
  boardId: string;
  name: string;
  type: 'text' | 'number' | 'date' | 'dropdown' | 'checkbox' | 'url';
  options?: string[]; // For dropdown type
  required?: boolean;
  position: number;
}

export interface CustomFieldValue {
  fieldId: string;
  value: string | number | boolean | null;
}

export interface Card {
  id: string;
  columnId: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigneeId: string | null;
  assignee?: User;
  labels?: Label[];
  position: number;
  dueDate?: string;
  comments?: number;
  customFields?: CustomFieldValue[];
  attachments?: Attachment[];
  reactions?: Reaction[];
  isRecurring?: boolean;
  recurringConfig?: RecurringConfig;
  createdAt: string;
  updatedAt: string;
}

export interface Column {
  id: string;
  boardId: string;
  title: string;
  position: number;
  cards?: Card[];
}

export interface Board {
  id: string;
  name: string;
  createdAt: string;
  columns?: Column[];
  labels?: Label[];
  customFields?: CustomField[];
}

export interface Attachment {
  id: string;
  cardId: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface Reaction {
  id: string;
  cardId: string;
  emoji: string;
  userId: string;
  user?: User;
  createdAt: string;
}

export interface RecurringConfig {
  frequency: 'daily' | 'weekly' | 'monthly';
  interval: number; // Every N days/weeks/months
  endDate?: string;
  endAfterOccurrences?: number;
  weekDays?: number[]; // For weekly: 0-6 (Sunday-Saturday)
  monthDay?: number; // For monthly: 1-31
}

export interface BoardTemplate {
  id: string;
  name: string;
  description: string;
  thumbnail?: string;
  columns: TemplateColumn[];
  sampleCards?: TemplateCard[];
  customFields?: CustomField[];
  isPublic: boolean;
  createdBy: string;
  createdAt: string;
  usageCount: number;
}

export interface TemplateColumn {
  title: string;
  position: number;
  color?: string;
}

export interface TemplateCard {
  title: string;
  description?: string;
  columnIndex: number;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  position: number;
}