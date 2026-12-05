import type { CategoryId, ToolDefinition } from '../types/tool';
import { IMAGE_TOOLS } from './images';
import { PDF_TOOLS } from './pdf';
import { DATA_TOOLS } from './data';
import { DEVELOPER_TOOLS } from './developer';
import { TEXT_TOOLS } from './text';
import { DESIGN_TOOLS } from './design';
import { FILES_TOOLS } from './files';
import { UTILITIES_TOOLS } from './utilities';
import { BUSINESS_TOOLS } from './business';
import { SOCIAL_TOOLS } from './social';
import { SECURITY_TOOLS } from './security';
import { MEDIA_TOOLS } from './media';

const RAW_TOOLS: ToolDefinition[] = [
  ...IMAGE_TOOLS,
  ...PDF_TOOLS,
  ...DATA_TOOLS,
  ...DEVELOPER_TOOLS,
  ...TEXT_TOOLS,
  ...DESIGN_TOOLS,
  ...FILES_TOOLS,
  ...UTILITIES_TOOLS,
  ...BUSINESS_TOOLS,
  ...SOCIAL_TOOLS,
  ...SECURITY_TOOLS,
  ...MEDIA_TOOLS,
];

// Deduplicate by slug while preserving order
const seenSlugs = new Set<string>();
export const ALL_TOOLS: ToolDefinition[] = RAW_TOOLS.filter((tool) => {
  if (seenSlugs.has(tool.slug)) return false;
  seenSlugs.add(tool.slug);
  return true;
});

export const TOOL_MAP: Record<string, ToolDefinition> = Object.fromEntries(
  ALL_TOOLS.map((t) => [t.slug, t])
);

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOL_MAP[slug];
}

export function getToolsByCategory(categoryId: CategoryId): ToolDefinition[] {
  return ALL_TOOLS.filter(
    (t) => t.category === categoryId || t.secondaryCategories?.includes(categoryId)
  );
}

export function getCategoryCount(categoryId: CategoryId): number {
  return getToolsByCategory(categoryId).length;
}

export function getRelatedTools(tool: ToolDefinition, limit = 6): ToolDefinition[] {
  return ALL_TOOLS.filter(
    (t) =>
      t.slug !== tool.slug &&
      (t.category === tool.category ||
        t.secondaryCategories?.includes(tool.category) ||
        tool.secondaryCategories?.includes(t.category))
  ).slice(0, limit);
}

export function getPopularTools(limit = 8): ToolDefinition[] {
  const popular = ALL_TOOLS.filter((t) => t.popular || t.featured);
  if (popular.length >= limit) return popular.slice(0, limit);
  const rest = ALL_TOOLS.filter((t) => !t.popular && !t.featured);
  return [...popular, ...rest].slice(0, limit);
}

export function searchTools(query: string): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return ALL_TOOLS;
  const terms = q.split(/\s+/).filter(Boolean);
  return ALL_TOOLS.filter((tool) => {
    const haystack = [
      tool.name,
      tool.slug,
      tool.description,
      tool.category,
      ...(tool.keywords ?? []),
      ...(tool.inputKinds ?? []),
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
