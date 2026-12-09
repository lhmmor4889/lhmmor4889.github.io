export type ViewMode = 'timeline' | 'mindmap';

export type PostCategory = 'FITIF' | '유전자로' | 'Engineering';

export interface PostNode {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: PostCategory;
  tags: string[];
  links: string[];
  metric?: string;
  summary: string;
  content: string;
}
