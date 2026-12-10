import {
  getTemplateFromRegistry,
  resolveCanonicalTemplateId,
  TEMPLATE_REGISTRY,
} from "@/components/templates/registry";
import {
  LEGACY_TEMPLATE_ID_ALIASES,
  resolveEffectivePalette,
} from "@/components/templates/types";

describe("template registry & legacy alias resolver", () => {
  it("registers exactly 20 distinct templates with valid hex defaults", () => {
    expect(TEMPLATE_REGISTRY).toHaveLength(20);
    const ids = new Set(TEMPLATE_REGISTRY.map((t) => t.id));
    expect(ids.size).toBe(20);

    for (const preset of TEMPLATE_REGISTRY) {
      expect(preset.defaultAccentColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(preset.categories.length).toBeGreaterThan(0);
    }
  });

  it("maps every legacy template ID alias to an existing canonical preset", () => {
    for (const [legacyId, expectedCanonical] of Object.entries(
      LEGACY_TEMPLATE_ID_ALIASES
    )) {
      expect(resolveCanonicalTemplateId(legacyId)).toBe(expectedCanonical);
      expect(getTemplateFromRegistry(legacyId).id).toBe(expectedCanonical);
    }
  });

  it("falls back safely to the default preset for missing or unknown IDs", () => {
    expect(resolveCanonicalTemplateId(undefined)).toBe(TEMPLATE_REGISTRY[0].id);
    expect(getTemplateFromRegistry("does-not-exist").id).toBe(
      TEMPLATE_REGISTRY[0].id
    );
  });

  it("applies valid hex accent overrides and ignores malformed color strings", () => {
    const preset = getTemplateFromRegistry("white-minimalist-timeline");

    expect(resolveEffectivePalette(preset, null)).toBe(preset.palette);
    expect(resolveEffectivePalette(preset, preset.defaultAccentColor)).toBe(
      preset.palette
    );
    expect(resolveEffectivePalette(preset, "not-a-hex")).toBe(preset.palette);

    const overridden = resolveEffectivePalette(preset, "#4F46E5");
    expect(overridden.primary).toBe("#4F46E5");
    expect(overridden.headerBg).toBe(preset.palette.headerBg);
  });
});
