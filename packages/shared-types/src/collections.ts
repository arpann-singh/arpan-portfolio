import type { PublishableDocument, PublishableSingleton } from './common.js';
import type { DesignTokensContent } from './design.js';
import type { AdminRole } from './operations.js';
import type {
  ArtworkContent,
  BlogPostContent,
  PhotoCollectionContent,
  PhotoContent,
  ProjectCategoryContent,
  ProjectContent,
} from './portfolio.js';
import type {
  EducationContent,
  ExperienceContent,
  ProfileContent,
  SkillContent,
} from './profile.js';
import type { NavigationContent, WebsiteSettingsContent } from './site.js';

/** Every Firestore collection name, in one place. */
export const COLLECTIONS = {
  admins: 'admins',
  profile: 'profile',
  projects: 'projects',
  projectCategories: 'project_categories',
  skills: 'skills',
  experience: 'experience',
  education: 'education',
  graphicDesign: 'graphic_design',
  photography: 'photography',
  photographyCollections: 'photography_collections',
  blogPosts: 'blog_posts',
  websiteSettings: 'website_settings',
  designTokens: 'design_tokens',
  navigation: 'navigation',
  contactMessages: 'contact_messages',
  media: 'media',
  activityLogs: 'activity_logs',
  rateLimits: 'rate_limits',
} as const;
export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

/** Sub-collection holding immutable publish snapshots under any publishable document. */
export const REVISIONS_SUBCOLLECTION = 'revisions';

/** Publishable, orderable collections and their content types. */
export interface ContentCollectionMap {
  projects: ProjectContent;
  project_categories: ProjectCategoryContent;
  skills: SkillContent;
  experience: ExperienceContent;
  education: EducationContent;
  graphic_design: ArtworkContent;
  photography: PhotoContent;
  photography_collections: PhotoCollectionContent;
  blog_posts: BlogPostContent;
}
export type ContentCollection = keyof ContentCollectionMap;

export const CONTENT_COLLECTIONS = [
  'projects',
  'project_categories',
  'skills',
  'experience',
  'education',
  'graphic_design',
  'photography',
  'photography_collections',
  'blog_posts',
] as const satisfies readonly ContentCollection[];

/** Collections whose items have their own public URL and therefore a unique slug. */
export const SLUGGED_COLLECTIONS = [
  'projects',
  'project_categories',
  'graphic_design',
  'photography_collections',
  'blog_posts',
] as const satisfies readonly ContentCollection[];
export type SluggedCollection = (typeof SLUGGED_COLLECTIONS)[number];

export type ContentDocument<C extends ContentCollection> = PublishableDocument<
  ContentCollectionMap[C]
>;

/** Publishable singleton documents and their content types. */
export interface SingletonMap {
  profile: ProfileContent;
  website_settings: WebsiteSettingsContent;
  design_tokens: DesignTokensContent;
  navigation: NavigationContent;
}
export type SingletonKey = keyof SingletonMap;

export const SINGLETON_KEYS = [
  'profile',
  'website_settings',
  'design_tokens',
  'navigation',
] as const satisfies readonly SingletonKey[];

/** Firestore document id of each singleton: `{key}/{id}`. */
export const SINGLETON_DOC_IDS = {
  profile: 'main',
  website_settings: 'global',
  design_tokens: 'global',
  navigation: 'global',
} as const satisfies Record<SingletonKey, string>;

export type SingletonDocument<K extends SingletonKey> = PublishableSingleton<SingletonMap[K]>;

/** Minimum admin role allowed to modify each singleton. Collections require `editor`. */
export const SINGLETON_REQUIRED_ROLE = {
  profile: 'editor',
  website_settings: 'owner',
  design_tokens: 'owner',
  navigation: 'owner',
} as const satisfies Record<SingletonKey, AdminRole>;
