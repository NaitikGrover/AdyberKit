import {
  Briefcase,
  Code2,
  Database,
  FileText,
  Film,
  FolderArchive,
  Image,
  Palette,
  Share2,
  ShieldCheck,
  Type,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Image,
  FileText,
  Database,
  Code2,
  Type,
  Palette,
  FolderArchive,
  Wrench,
  Briefcase,
  Share2,
  ShieldCheck,
  Film,
};

export function CategoryIcon({
  name,
  size = 16,
  strokeWidth = 1.5,
  className = '',
}: {
  name: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  const Icon = ICON_MAP[name] ?? Wrench;
  return <Icon size={size} strokeWidth={strokeWidth} className={className} />;
}
