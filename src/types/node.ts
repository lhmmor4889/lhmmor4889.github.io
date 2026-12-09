export type ViewMode = 'timeline' | 'mindmap';

export type PostCategory = 'FITIF' | '유전자로' | 'Engineering';

/** 사람인 공고 장르에 대응하는 4개 직무 클러스터 */
export type PostGenre = 'health' | 'bioinfo' | 'diagnosis' | 'quality';

export interface PostNode {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: PostCategory;
  genre: PostGenre;
  tags: string[];
  links: string[];
  metric?: string;
  summary: string;
  content: string;
}
