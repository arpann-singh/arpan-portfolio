import React from 'react';
import { View } from 'react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import type { MediaCategory, SeoOverrides } from '@/services/contracts';
import { MonoLabel, SectionTitle, SurfaceCard } from './CmsPrimitives';
import { FormField, SwitchRow } from './FormControls';
import { ImageFieldPicker } from './ImageFieldPicker';

export function SeoOverridesCard({
  value,
  onChange,
  mediaCategory = 'site',
}: {
  value: SeoOverrides;
  onChange: (next: SeoOverrides) => void;
  mediaCategory?: MediaCategory | undefined;
}): React.JSX.Element {
  const { space } = useCmsTheme();

  return (
    <SurfaceCard style={{ gap: space[3] }}>
      <View>
        <MonoLabel>Search & Social Metadata</MonoLabel>
        <SectionTitle>SEO Overrides</SectionTitle>
      </View>

      <FormField
        label="Custom Meta Title (Optional)"
        value={value.title ?? ''}
        onChangeText={(text) => onChange({ ...value, title: text || null })}
        placeholder="Defaults to document title when blank"
      />

      <FormField
        label="Custom Meta Description (Optional)"
        value={value.description ?? ''}
        onChangeText={(text) => onChange({ ...value, description: text || null })}
        placeholder="Concise summary for search engines and social cards"
        multiline
        minLines={3}
      />

      <ImageFieldPicker
        label="Open Graph Social Share Image (Optional)"
        value={value.ogImage}
        onChange={(ogImage) => onChange({ ...value, ogImage })}
        category={mediaCategory}
      />

      <SwitchRow
        label="Hide from Search Engines (noindex)"
        description="Adds robots noindex directive to this route."
        value={value.noIndex}
        onValueChange={(noIndex) => onChange({ ...value, noIndex })}
      />
    </SurfaceCard>
  );
}
