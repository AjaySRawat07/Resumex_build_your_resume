import type { ResumeData } from "@/types/resume";
import {
  DeveloperCompactEngine,
  InfographicCleanEngine,
  SingleClassicEngine,
} from "./engines/ClassicEngines";
import {
  ColorBlockSplitEngine,
  FramedHeaderBoxEngine,
  LeftSidebarEngine,
  SplitTimelineEngine,
  TopBannerDualEngine,
} from "./engines/SplitEngines";
import { resolveEffectivePalette, type TemplatePresetConfig } from "./types";

interface PresetTemplateRendererProps {
  preset: TemplatePresetConfig;
  data: ResumeData;
  accentColor?: string | null;
}

/**
 * Renders any of the 20 TEMPLATE_REGISTRY presets through its designated
 * composable layout engine cleanly at A4 proportions (794x1123px).
 */
export function PresetTemplateRenderer({
  preset,
  data,
  accentColor,
}: PresetTemplateRendererProps) {
  const palette = resolveEffectivePalette(preset, accentColor);

  switch (preset.layoutEngine) {
    case "SingleClassicEngine":
      return (
        <SingleClassicEngine data={data} preset={preset} palette={palette} />
      );
    case "LeftSidebarEngine":
      return <LeftSidebarEngine data={data} preset={preset} palette={palette} />;
    case "TopBannerDualEngine":
      return (
        <TopBannerDualEngine data={data} preset={preset} palette={palette} />
      );
    case "SplitTimelineEngine":
      return (
        <SplitTimelineEngine data={data} preset={preset} palette={palette} />
      );
    case "ColorBlockSplitEngine":
      return (
        <ColorBlockSplitEngine data={data} preset={preset} palette={palette} />
      );
    case "DeveloperCompactEngine":
      return (
        <DeveloperCompactEngine data={data} preset={preset} palette={palette} />
      );
    case "InfographicCleanEngine":
      return (
        <InfographicCleanEngine data={data} preset={preset} palette={palette} />
      );
    case "FramedHeaderBoxEngine":
      return (
        <FramedHeaderBoxEngine data={data} preset={preset} palette={palette} />
      );
  }
}
