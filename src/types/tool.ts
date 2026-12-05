import type { ComponentType } from 'react';

export type CategoryId =
  | 'images'
  | 'pdf'
  | 'data'
  | 'developer'
  | 'text'
  | 'design'
  | 'files'
  | 'utilities'
  | 'business'
  | 'social'
  | 'security'
  | 'media';

export type InputKind =
  | 'Image'
  | 'PDF'
  | 'CSV'
  | 'JSON'
  | 'YAML'
  | 'Text'
  | 'Markdown'
  | 'HTML'
  | 'SQL'
  | 'SVG'
  | 'ZIP'
  | 'Audio'
  | 'Video'
  | 'Font';

export interface CategoryMeta {
  id: CategoryId;
  index: string;
  name: string;
  description: string;
  iconName: string;
  accentHint?: string;
}

export interface ToolProps {
  initialFile?: File | null;
  initialText?: string | null;
  onStatusChange?: (status: string) => void;
}

export interface ToolDefinition {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: CategoryId;
  secondaryCategories?: CategoryId[];
  inputKinds?: InputKind[];
  popular?: boolean;
  featured?: boolean;
  keywords?: string[];
  component: ComponentType<ToolProps>;
}

export interface RecentFileEntry {
  id: string;
  name: string;
  size: number;
  type: string;
  toolSlug: string;
  timestamp: number;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  saveRecentFiles: boolean;
  sidebarCollapsed: boolean;
}
