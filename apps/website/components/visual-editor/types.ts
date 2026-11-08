export type CmsFieldType =
  | 'text'
  | 'textarea'
  | 'color'
  | 'image'
  | 'select'
  | 'navigation'
  | 'toggle';

export type InspectorActionTab = 'edit' | 'replace' | 'add' | 'delete';

export interface SelectedCmsElement {
  field: string;
  type: CmsFieldType;
  title: string;
  section: string;
  value: string;
  alt?: string | undefined;
  aspect?: string | undefined;
  focalPoint?: string | undefined;
  fontSize?: string | undefined;
  fontWeight?: string | undefined;
  options?: string[] | undefined;
  lightUrl?: string | undefined;
  darkUrl?: string | undefined;
}

export interface AiCopyVariant {
  tone: 'swiss' | 'technical' | 'recruiter';
  label: string;
  text: string;
  description?: string | undefined;
}

export interface A11yFinding {
  id: string;
  text: string;
  ratio: number;
  rating: 'AAA' | 'AA' | 'FAIL';
  rect: DOMRect;
}

export interface SnapshotRecord {
  id: string;
  tag: string;
  title: string;
  label?: string | undefined;
  timestamp: string;
  author: string;
  changesCount: number;
  summary: string;
  snapshotState?: Record<string, any> | undefined;
}

export interface SectionMetaItem {
  id: string;
  index: string;
  title: string;
  eyebrow: string;
  description?: string | undefined;
  visible: boolean;
  layout?: 'asymmetric' | 'split' | 'centered' | 'equal' | undefined;
  paddingTop?: number | undefined;
  paddingBottom?: number | undefined;
  isCustom?: boolean | undefined;
}

export interface PhotoSpecimen {
  title: string;
  category: string;
  url: string;
  alt: string;
  dominantColor?: string | undefined;
}

export interface HistoryRecord {
  dirtyUpdates: Record<string, any>;
  label: string;
  timestamp: number;
}

export interface DiffItem {
  field: string;
  before: any;
  after: any;
}

export type MicroBlockType =
  | 'cta_group'
  | 'tech_ticker'
  | 'testimonial'
  | 'video_embed'
  | 'paragraph'
  | 'heading'
  | 'badge'
  | 'photo';

export interface CmsChangeRecord {
  field: string;
  type: CmsFieldType;
  value: any;
  previousValue: any;
  timestamp: number;
}

export type CmsPostMessage =
  | { type: 'CMS_INIT_BRIDGE'; payload?: { inspectMode?: boolean } }
  | { type: 'CMS_SET_INSPECT_MODE'; payload: { enabled: boolean } }
  | { type: 'CMS_ELEMENT_CLICKED'; payload: SelectedCmsElement }
  | { type: 'CMS_ELEMENT_HOVERED'; payload: SelectedCmsElement | null }
  | { type: 'CMS_UPDATE_FIELD'; payload: { field: string; value: any } }
  | { type: 'CMS_SAVE_REQUEST' }
  | { type: 'CMS_SAVE_SUCCESS'; payload: { message: string } }
  | { type: 'CMS_SAVE_ERROR'; payload: { error: string } };
