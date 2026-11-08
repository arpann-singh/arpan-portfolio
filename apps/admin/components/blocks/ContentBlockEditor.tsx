import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { ArrowDown, ArrowUp, Edit3, Plus, Trash2 } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { createDefaultBlock, moveItemInArray, summarizeBlock } from '@/services/cms-helpers';
import {
  CASE_STUDY_SECTION_KINDS,
  CONTENT_BLOCK_TYPES,
  EMBED_ASPECT_RATIOS,
  EMBED_PROVIDERS,
  VIDEO_PROVIDERS,
  type CaseStudySection,
  type CaseStudySectionKind,
  type ColumnBlock,
  type ContentBlock,
  type ContentBlockType,
  type ImageRef,
  type MediaCategory,
} from '@/services/contracts';
import {
  BodyText,
  CmsButton,
  MonoLabel,
  SectionTitle,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { FormField, SegmentPicker, SwitchRow } from '@/components/ui/FormControls';
import { ImageFieldPicker } from '@/components/ui/ImageFieldPicker';
import { ImageGalleryField } from '@/components/ui/ImageGalleryField';

const EMPTY_IMAGE_REF: ImageRef = {
  mediaId: '',
  url: 'https://i.ibb.co/placeholder/select-image.png',
  thumbUrl: null,
  width: 1600,
  height: 1000,
  alt: '',
  blurDataUrl: null,
};

const BLOCK_TYPE_LABELS: Record<ContentBlockType, string> = {
  heading: 'Heading',
  paragraph: 'Paragraph',
  image: 'Image',
  gallery: 'Image Gallery',
  video: 'Video',
  quote: 'Pull Quote',
  stats: 'Metrics / Stats',
  'two-column': 'Two-Column Split',
  'full-width-media': 'Full-Bleed Media',
  embed: 'Prototype Embed',
};

const SECTION_KIND_LABELS: Record<CaseStudySectionKind, string> = {
  overview: 'Overview',
  problem: 'Problem Statement',
  research: 'Research & Insights',
  objectives: 'Design Objectives',
  personas: 'User Personas',
  'user-flows': 'User Flows',
  wireframes: 'Wireframes',
  'visual-design': 'Visual Design',
  'design-system': 'Design System',
  prototype: 'Interactive Prototype',
  outcome: 'Final Outcome',
  custom: 'Custom Section',
};

function makeLocalId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function ColumnBlockListEditor({
  label,
  blocks,
  onChange,
  mediaCategory,
}: {
  label: string;
  blocks: ColumnBlock[];
  onChange: (next: ColumnBlock[]) => void;
  mediaCategory: MediaCategory;
}): React.JSX.Element {
  const { colors, chrome, radius, space } = useCmsTheme();

  const addColumnBlock = (kind: ColumnBlock['type']) => {
    const created = createDefaultBlock(kind) as ColumnBlock;
    onChange([...blocks, created]);
  };

  return (
    <View style={{ gap: space[2] }}>
      <MonoLabel color={colors.accent}>{label}</MonoLabel>
      {blocks.map((colBlock, idx) => (
        <SurfaceCard key={colBlock.id} elevated style={{ gap: space[2] }}>
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <MonoLabel>{colBlock.type.toUpperCase()}</MonoLabel>
            <View style={{ flexDirection: 'row', gap: space[1] }}>
              <Pressable
                disabled={idx === 0}
                onPress={() => onChange(moveItemInArray(blocks, idx, idx - 1))}
                style={{ padding: 6, opacity: idx === 0 ? 0.35 : 1 }}
              >
                <ArrowUp size={15} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                disabled={idx === blocks.length - 1}
                onPress={() => onChange(moveItemInArray(blocks, idx, idx + 1))}
                style={{ padding: 6, opacity: idx === blocks.length - 1 ? 0.35 : 1 }}
              >
                <ArrowDown size={15} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => onChange(blocks.filter((_, i) => i !== idx))}
                style={{ padding: 6 }}
              >
                <Trash2 size={15} color={chrome.statusDanger} />
              </Pressable>
            </View>
          </View>

          {colBlock.type === 'heading' ? (
            <FormField
              label="Heading Text"
              value={colBlock.text}
              onChangeText={(text) =>
                onChange(blocks.map((b, i) => (i === idx ? { ...colBlock, text } : b)))
              }
            />
          ) : null}

          {colBlock.type === 'paragraph' ? (
            <FormField
              label="Paragraph Copy"
              value={colBlock.text}
              onChangeText={(text) =>
                onChange(blocks.map((b, i) => (i === idx ? { ...colBlock, text } : b)))
              }
              multiline
              minLines={3}
            />
          ) : null}

          {colBlock.type === 'quote' ? (
            <>
              <FormField
                label="Quote"
                value={colBlock.text}
                onChangeText={(text) =>
                  onChange(blocks.map((b, i) => (i === idx ? { ...colBlock, text } : b)))
                }
                multiline
                minLines={2}
              />
              <FormField
                label="Attribution (Optional)"
                value={colBlock.attribution ?? ''}
                onChangeText={(attribution) =>
                  onChange(
                    blocks.map((b, i) =>
                      i === idx ? { ...colBlock, attribution: attribution || null } : b,
                    ),
                  )
                }
              />
            </>
          ) : null}

          {colBlock.type === 'image' ? (
            <ImageFieldPicker
              label="Column Image"
              value={colBlock.image.mediaId ? colBlock.image : null}
              onChange={(img) =>
                onChange(
                  blocks.map((b, i) =>
                    i === idx ? { ...colBlock, image: img ?? EMPTY_IMAGE_REF } : b,
                  ),
                )
              }
              category={mediaCategory}
              allowClear={false}
            />
          ) : null}
        </SurfaceCard>
      ))}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {(['paragraph', 'heading', 'image', 'quote'] as const).map((kind) => (
          <Pressable
            key={kind}
            onPress={() => addColumnBlock(kind)}
            style={{
              paddingHorizontal: space[3],
              paddingVertical: 6,
              borderRadius: radius.sm,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
            }}
          >
            <MonoLabel>+ {kind}</MonoLabel>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function SingleBlockDetailModal({
  block,
  visible,
  mediaCategory,
  onClose,
  onChange,
}: {
  block: ContentBlock | null;
  visible: boolean;
  mediaCategory: MediaCategory;
  onClose: () => void;
  onChange: (updated: ContentBlock) => void;
}): React.JSX.Element | null {
  const { colors, chrome, space } = useCmsTheme();
  if (!block) {
    return null;
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View
          style={{
            paddingHorizontal: space[4],
            paddingTop: space[6],
            paddingBottom: space[3],
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <View>
            <MonoLabel color={colors.accent}>Content Block</MonoLabel>
            <SectionTitle>{BLOCK_TYPE_LABELS[block.type]}</SectionTitle>
          </View>
          <CmsButton label="Done" compact onPress={onClose} />
        </View>

        <ScrollView
          contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: space[12] }}
          keyboardShouldPersistTaps="handled"
        >
          {block.type === 'heading' ? (
            <>
              <SegmentPicker
                label="Heading Level"
                options={[
                  { value: '2', label: 'H2 Major' },
                  { value: '3', label: 'H3 Subheading' },
                  { value: '4', label: 'H4 Detail' },
                ]}
                value={String(block.level) as '2' | '3' | '4'}
                onChange={(lvl) => onChange({ ...block, level: Number(lvl) as 2 | 3 | 4 })}
              />
              <FormField
                label="Eyebrow Label (Optional)"
                value={block.eyebrow ?? ''}
                onChangeText={(eyebrow) => onChange({ ...block, eyebrow: eyebrow || null })}
                placeholder="e.g. 01 — Discovery"
              />
              <FormField
                label="Heading Text"
                value={block.text}
                onChangeText={(text) => onChange({ ...block, text })}
                placeholder="Enter expressive section heading…"
              />
            </>
          ) : null}

          {block.type === 'paragraph' ? (
            <>
              <SegmentPicker
                label="Typography Style"
                options={[
                  { value: 'body', label: 'Body Copy' },
                  { value: 'lead', label: 'Editorial Lead (Serif)' },
                ]}
                value={block.variant}
                onChange={(variant) => onChange({ ...block, variant })}
              />
              <FormField
                label="Paragraph Text (Supports **bold**, _italic_, [label](https://url))"
                value={block.text}
                onChangeText={(text) => onChange({ ...block, text })}
                multiline
                minLines={6}
                placeholder="Write clear editorial narrative…"
              />
            </>
          ) : null}

          {block.type === 'image' ? (
            <>
              <ImageFieldPicker
                label="Block Image"
                value={block.image.mediaId ? block.image : null}
                onChange={(img) => onChange({ ...block, image: img ?? EMPTY_IMAGE_REF })}
                category={mediaCategory}
                allowClear={false}
              />
              <SegmentPicker
                label="Presentation Width"
                options={[
                  { value: 'inline', label: 'Inline' },
                  { value: 'wide', label: 'Wide' },
                  { value: 'full', label: 'Full Bleed' },
                ]}
                value={block.layout}
                onChange={(layout) => onChange({ ...block, layout })}
              />
              <FormField
                label="Caption (Optional)"
                value={block.caption ?? ''}
                onChangeText={(caption) => onChange({ ...block, caption: caption || null })}
              />
            </>
          ) : null}

          {block.type === 'gallery' ? (
            <>
              <SegmentPicker
                label="Gallery Composition"
                options={[
                  { value: 'grid', label: 'Grid' },
                  { value: 'masonry', label: 'Masonry' },
                  { value: 'carousel', label: 'Carousel' },
                ]}
                value={block.layout}
                onChange={(layout) => onChange({ ...block, layout })}
              />
              <ImageGalleryField
                label="Gallery Frames"
                images={block.images}
                onChange={(images) => onChange({ ...block, images })}
                category={mediaCategory}
              />
              <FormField
                label="Gallery Caption (Optional)"
                value={block.caption ?? ''}
                onChangeText={(caption) => onChange({ ...block, caption: caption || null })}
              />
            </>
          ) : null}

          {block.type === 'video' ? (
            <>
              <SegmentPicker
                label="Video Source"
                options={VIDEO_PROVIDERS.map((p) => ({ value: p, label: p.toUpperCase() }))}
                value={block.provider}
                onChange={(provider) => onChange({ ...block, provider })}
              />
              <FormField
                label="HTTPS Video URL"
                value={block.url}
                onChangeText={(url) => onChange({ ...block, url })}
                autoCapitalize="none"
                keyboardType="url"
                placeholder="https://…"
              />
              <ImageFieldPicker
                label="Poster Frame (Optional)"
                value={block.poster}
                onChange={(poster) => onChange({ ...block, poster })}
                category={mediaCategory}
              />
              <SwitchRow
                label="Muted Autoplay Loop (MP4 Only)"
                description="Automatically disabled when visitor prefers reduced motion."
                value={block.autoplayLoop}
                onValueChange={(autoplayLoop) => onChange({ ...block, autoplayLoop })}
              />
              <FormField
                label="Caption (Optional)"
                value={block.caption ?? ''}
                onChangeText={(caption) => onChange({ ...block, caption: caption || null })}
              />
            </>
          ) : null}

          {block.type === 'quote' ? (
            <>
              <FormField
                label="Pull Quote"
                value={block.text}
                onChangeText={(text) => onChange({ ...block, text })}
                multiline
                minLines={4}
                placeholder="Key design principle or research insight…"
              />
              <FormField
                label="Attribution (Optional)"
                value={block.attribution ?? ''}
                onChangeText={(attribution) =>
                  onChange({ ...block, attribution: attribution || null })
                }
              />
            </>
          ) : null}

          {block.type === 'stats' ? (
            <View style={{ gap: space[3] }}>
              {block.items.map((stat, idx) => (
                <SurfaceCard key={stat.id} elevated style={{ gap: space[2] }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <MonoLabel>Metric #{idx + 1}</MonoLabel>
                    {block.items.length > 1 ? (
                      <Pressable
                        onPress={() =>
                          onChange({
                            ...block,
                            items: block.items.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <Trash2 size={16} color={chrome.statusDanger} />
                      </Pressable>
                    ) : null}
                  </View>
                  <FormField
                    label="Value"
                    value={stat.value}
                    onChangeText={(val) =>
                      onChange({
                        ...block,
                        items: block.items.map((s, i) => (i === idx ? { ...s, value: val } : s)),
                      })
                    }
                    placeholder="e.g. 24 ms or 3 Systems"
                  />
                  <FormField
                    label="Label"
                    value={stat.label}
                    onChangeText={(lbl) =>
                      onChange({
                        ...block,
                        items: block.items.map((s, i) => (i === idx ? { ...s, label: lbl } : s)),
                      })
                    }
                    placeholder="Concise factual context"
                  />
                  <FormField
                    label="Footnote (Optional)"
                    value={stat.note ?? ''}
                    onChangeText={(note) =>
                      onChange({
                        ...block,
                        items: block.items.map((s, i) =>
                          i === idx ? { ...s, note: note || null } : s,
                        ),
                      })
                    }
                  />
                </SurfaceCard>
              ))}
              <CmsButton
                label="Add Metric Item"
                variant="outline"
                onPress={() =>
                  onChange({
                    ...block,
                    items: [
                      ...block.items,
                      { id: makeLocalId('stat'), value: '', label: '', note: null },
                    ],
                  })
                }
              />
            </View>
          ) : null}

          {block.type === 'two-column' ? (
            <>
              <SegmentPicker
                label="Column Proportion"
                options={[
                  { value: '1:1', label: 'Equal (1:1)' },
                  { value: '1:2', label: 'Narrow / Wide (1:2)' },
                  { value: '2:1', label: 'Wide / Narrow (2:1)' },
                ]}
                value={block.ratio}
                onChange={(ratio) => onChange({ ...block, ratio })}
              />
              <ColumnBlockListEditor
                label="Left Column"
                blocks={block.left}
                onChange={(left) => onChange({ ...block, left })}
                mediaCategory={mediaCategory}
              />
              <ColumnBlockListEditor
                label="Right Column"
                blocks={block.right}
                onChange={(right) => onChange({ ...block, right })}
                mediaCategory={mediaCategory}
              />
            </>
          ) : null}

          {block.type === 'full-width-media' ? (
            <>
              <SegmentPicker
                label="Full-Bleed Media Type"
                options={[
                  { value: 'image', label: 'Full-Bleed Image' },
                  { value: 'video', label: 'Full-Bleed Video' },
                ]}
                value={block.media.kind}
                onChange={(kind) =>
                  onChange({
                    ...block,
                    media:
                      kind === 'image'
                        ? { kind: 'image', image: EMPTY_IMAGE_REF }
                        : { kind: 'video', provider: 'mp4', url: '', poster: null },
                  })
                }
              />
              {block.media.kind === 'image' ? (
                <ImageFieldPicker
                  label="Full-Width Image"
                  value={block.media.image.mediaId ? block.media.image : null}
                  onChange={(img) =>
                    onChange({
                      ...block,
                      media: { kind: 'image', image: img ?? EMPTY_IMAGE_REF },
                    })
                  }
                  category={mediaCategory}
                  allowClear={false}
                />
              ) : (
                <>
                  <SegmentPicker
                    label="Video Provider"
                    options={VIDEO_PROVIDERS.map((p) => ({ value: p, label: p.toUpperCase() }))}
                    value={block.media.provider}
                    onChange={(provider) => {
                      if (block.media.kind === 'video') {
                        onChange({ ...block, media: { ...block.media, provider } });
                      }
                    }}
                  />
                  <FormField
                    label="HTTPS Video URL"
                    value={block.media.url}
                    onChangeText={(url) => {
                      if (block.media.kind === 'video') {
                        onChange({ ...block, media: { ...block.media, url } });
                      }
                    }}
                    autoCapitalize="none"
                    keyboardType="url"
                  />
                  <ImageFieldPicker
                    label="Poster Frame (Optional)"
                    value={block.media.poster}
                    onChange={(poster) => {
                      if (block.media.kind === 'video') {
                        onChange({ ...block, media: { ...block.media, poster } });
                      }
                    }}
                    category={mediaCategory}
                  />
                </>
              )}
              <FormField
                label="Caption (Optional)"
                value={block.caption ?? ''}
                onChangeText={(caption) => onChange({ ...block, caption: caption || null })}
              />
            </>
          ) : null}

          {block.type === 'embed' ? (
            <>
              <SegmentPicker
                label="Prototype / Code Provider"
                options={EMBED_PROVIDERS.map((p) => ({ value: p, label: p.toUpperCase() }))}
                value={block.provider}
                onChange={(provider) => onChange({ ...block, provider })}
              />
              <FormField
                label="Accessible Frame Title"
                value={block.title}
                onChangeText={(title) => onChange({ ...block, title })}
                placeholder="e.g. Interactive mobile checkout prototype"
              />
              <FormField
                label="Embed HTTPS URL"
                value={block.url}
                onChangeText={(url) => onChange({ ...block, url })}
                autoCapitalize="none"
                keyboardType="url"
                placeholder="https://www.figma.com/embed?…"
              />
              <SegmentPicker
                label="Frame Aspect Ratio"
                options={EMBED_ASPECT_RATIOS.map((r) => ({ value: r, label: r }))}
                value={block.aspectRatio}
                onChange={(aspectRatio) => onChange({ ...block, aspectRatio })}
              />
            </>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

export function ContentBlockListEditor({
  label = 'Content Blocks',
  blocks,
  onChange,
  mediaCategory = 'project',
}: {
  label?: string | undefined;
  blocks: ContentBlock[];
  onChange: (next: ContentBlock[]) => void;
  mediaCategory?: MediaCategory | undefined;
}): React.JSX.Element {
  const { colors, chrome, radius, space } = useCmsTheme();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const activeBlock = editingIndex !== null ? (blocks[editingIndex] ?? null) : null;

  return (
    <View style={{ gap: space[2] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <MonoLabel>{label}</MonoLabel>
        <MonoLabel color={colors.accent}>{blocks.length} block(s)</MonoLabel>
      </View>

      {blocks.map((block, index) => (
        <SurfaceCard
          key={block.id}
          elevated
          style={{
            padding: space[3],
            gap: space[2],
          }}
        >
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <MonoLabel color={colors.accent}>
              {String(index + 1).padStart(2, '0')} • {BLOCK_TYPE_LABELS[block.type]}
            </MonoLabel>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              <Pressable
                onPress={() => setEditingIndex(index)}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${block.type} block`}
                style={{ padding: 6 }}
              >
                <Edit3 size={16} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                disabled={index === 0}
                onPress={() => onChange(moveItemInArray(blocks, index, index - 1))}
                accessibilityRole="button"
                accessibilityLabel="Move block up"
                style={{ padding: 6, opacity: index === 0 ? 0.35 : 1 }}
              >
                <ArrowUp size={16} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                disabled={index === blocks.length - 1}
                onPress={() => onChange(moveItemInArray(blocks, index, index + 1))}
                accessibilityRole="button"
                accessibilityLabel="Move block down"
                style={{ padding: 6, opacity: index === blocks.length - 1 ? 0.35 : 1 }}
              >
                <ArrowDown size={16} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => onChange(blocks.filter((_, i) => i !== index))}
                accessibilityRole="button"
                accessibilityLabel="Delete block"
                style={{ padding: 6 }}
              >
                <Trash2 size={16} color={chrome.statusDanger} />
              </Pressable>
            </View>
          </View>

          <Pressable onPress={() => setEditingIndex(index)}>
            <BodyText small muted numberOfLines={2}>
              {summarizeBlock(block)}
            </BodyText>
          </Pressable>
        </SurfaceCard>
      ))}

      <CmsButton
        label="Add Content Block"
        variant="outline"
        compact
        onPress={() => setPickerOpen(true)}
        icon={<Plus size={16} color={colors.textPrimary} />}
      />

      {/* Block Type Chooser Sheet */}
      <Modal
        visible={pickerOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerOpen(false)}
      >
        <View
          style={{ flex: 1, backgroundColor: chrome.backdropScrim, justifyContent: 'flex-end' }}
        >
          <View
            style={{
              backgroundColor: colors.background,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              padding: space[4],
              gap: space[3],
              borderTopWidth: 1,
              borderColor: colors.border,
            }}
          >
            <SectionTitle>Insert Content Block</SectionTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
              {CONTENT_BLOCK_TYPES.map((type) => (
                <CmsButton
                  key={type}
                  label={BLOCK_TYPE_LABELS[type]}
                  variant="outline"
                  compact
                  onPress={() => {
                    const created = createDefaultBlock(type);
                    const nextIndex = blocks.length;
                    onChange([...blocks, created]);
                    setPickerOpen(false);
                    setEditingIndex(nextIndex);
                  }}
                />
              ))}
            </View>
            <CmsButton label="Cancel" variant="ghost" onPress={() => setPickerOpen(false)} />
          </View>
        </View>
      </Modal>

      <SingleBlockDetailModal
        block={activeBlock}
        visible={activeBlock !== null}
        mediaCategory={mediaCategory}
        onClose={() => setEditingIndex(null)}
        onChange={(updated) => {
          if (editingIndex === null) {
            return;
          }
          onChange(blocks.map((entry, idx) => (idx === editingIndex ? updated : entry)));
        }}
      />
    </View>
  );
}

export function CaseStudySectionsEditor({
  sections,
  onChange,
}: {
  sections: CaseStudySection[];
  onChange: (next: CaseStudySection[]) => void;
}): React.JSX.Element {
  const { colors, chrome, radius, space } = useCmsTheme();
  const [kindSheetOpen, setKindSheetOpen] = useState(false);

  return (
    <View style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <MonoLabel>Modular Narrative</MonoLabel>
          <SectionTitle>Case Study Sections</SectionTitle>
        </View>
        <CmsButton
          label="Add Section"
          compact
          variant="outline"
          onPress={() => setKindSheetOpen(true)}
          icon={<Plus size={15} color={colors.textPrimary} />}
        />
      </View>

      <BodyText small muted>
        Every section is optional. Combine UX research, wireframes, design systems, prototypes, or
        purely visual blocks in any sequence.
      </BodyText>

      {sections.map((section, idx) => (
        <SurfaceCard key={section.id} style={{ gap: space[3] }}>
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <MonoLabel color={colors.accent}>
              Section {String(idx + 1).padStart(2, '0')} • {SECTION_KIND_LABELS[section.kind]}
            </MonoLabel>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Pressable
                disabled={idx === 0}
                onPress={() => onChange(moveItemInArray(sections, idx, idx - 1))}
                style={{ padding: 6, opacity: idx === 0 ? 0.35 : 1 }}
              >
                <ArrowUp size={16} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                disabled={idx === sections.length - 1}
                onPress={() => onChange(moveItemInArray(sections, idx, idx + 1))}
                style={{ padding: 6, opacity: idx === sections.length - 1 ? 0.35 : 1 }}
              >
                <ArrowDown size={16} color={colors.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => onChange(sections.filter((_, i) => i !== idx))}
                style={{ padding: 6 }}
              >
                <Trash2 size={16} color={chrome.statusDanger} />
              </Pressable>
            </View>
          </View>

          <FormField
            label="Custom Section Title (Optional)"
            value={section.title ?? ''}
            onChangeText={(title) =>
              onChange(
                sections.map((s, i) => (i === idx ? { ...section, title: title || null } : s)),
              )
            }
            placeholder={`Defaults to "${SECTION_KIND_LABELS[section.kind]}"`}
          />

          <ContentBlockListEditor
            label="Section Blocks"
            blocks={section.blocks}
            onChange={(blocks) =>
              onChange(sections.map((s, i) => (i === idx ? { ...section, blocks } : s)))
            }
            mediaCategory="project"
          />
        </SurfaceCard>
      ))}

      <Modal
        visible={kindSheetOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setKindSheetOpen(false)}
      >
        <View
          style={{ flex: 1, backgroundColor: chrome.backdropScrim, justifyContent: 'flex-end' }}
        >
          <View
            style={{
              backgroundColor: colors.background,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              padding: space[4],
              gap: space[3],
              borderTopWidth: 1,
              borderColor: colors.border,
            }}
          >
            <SectionTitle>Add Case Study Section</SectionTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
              {CASE_STUDY_SECTION_KINDS.map((kind) => (
                <CmsButton
                  key={kind}
                  label={SECTION_KIND_LABELS[kind]}
                  variant="outline"
                  compact
                  onPress={() => {
                    const nextSection: CaseStudySection = {
                      id: makeLocalId(`sec-${kind}`),
                      kind,
                      title: null,
                      blocks: [createDefaultBlock('paragraph')],
                    };
                    onChange([...sections, nextSection]);
                    setKindSheetOpen(false);
                  }}
                />
              ))}
            </View>
            <CmsButton label="Cancel" variant="ghost" onPress={() => setKindSheetOpen(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
