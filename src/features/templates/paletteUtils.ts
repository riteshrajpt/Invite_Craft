import type { StyleOverrides, Template, TemplatePalette } from '@/types';

export function resolvePalette(template: Template, overrides?: StyleOverrides): TemplatePalette {
  const base =
    template.definition.palettes.find((p) => p.id === overrides?.paletteId) ??
    template.definition.palettes[0];
  return {
    ...base,
    background: overrides?.customBg || base.background,
    primary: overrides?.customPrimary || base.primary,
    accent: overrides?.customAccent || base.accent,
  };
}
