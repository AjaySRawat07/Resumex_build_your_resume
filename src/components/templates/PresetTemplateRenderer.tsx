import type { ResumeData, ResumeDesignConfig } from "@/types/resume";
import {
  filterResumeDataForDesign,
  resolveDesignMetrics,
} from "./design-tokens";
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
  designConfig?: Partial<ResumeDesignConfig> | null;
}

/**
 * Renders any of the 20 TEMPLATE_REGISTRY presets through its designated
 * composable layout engine cleanly at A4 proportions (794x1123px).
 * When `designConfig` is omitted or at default values, renders identically to baseline.
 */
export function PresetTemplateRenderer({
  preset,
  data,
  accentColor,
  designConfig,
}: PresetTemplateRendererProps) {
  const palette = resolveEffectivePalette(
    preset,
    accentColor ?? designConfig?.accentColor
  );
  const filteredData = filterResumeDataForDesign(data, designConfig);
  const metrics = resolveDesignMetrics(preset, designConfig);

  let rendered: React.ReactNode;
  switch (preset.layoutEngine) {
    case "SingleClassicEngine":
      rendered = (
        <SingleClassicEngine
          data={filteredData}
          preset={preset}
          palette={palette}
        />
      );
      break;
    case "LeftSidebarEngine":
      rendered = (
        <LeftSidebarEngine
          data={filteredData}
          preset={preset}
          palette={palette}
        />
      );
      break;
    case "TopBannerDualEngine":
      rendered = (
        <TopBannerDualEngine
          data={filteredData}
          preset={preset}
          palette={palette}
        />
      );
      break;
    case "SplitTimelineEngine":
      rendered = (
        <SplitTimelineEngine
          data={filteredData}
          preset={preset}
          palette={palette}
        />
      );
      break;
    case "ColorBlockSplitEngine":
      rendered = (
        <ColorBlockSplitEngine
          data={filteredData}
          preset={preset}
          palette={palette}
        />
      );
      break;
    case "DeveloperCompactEngine":
      rendered = (
        <DeveloperCompactEngine
          data={filteredData}
          preset={preset}
          palette={palette}
        />
      );
      break;
    case "InfographicCleanEngine":
      rendered = (
        <InfographicCleanEngine
          data={filteredData}
          preset={preset}
          palette={palette}
        />
      );
      break;
    case "FramedHeaderBoxEngine":
      rendered = (
        <FramedHeaderBoxEngine
          data={filteredData}
          preset={preset}
          palette={palette}
        />
      );
      break;
  }

  if (metrics.isDefaultVisual) {
    return <>{rendered}</>;
  }

  return (
    <div
      className="resumix-a4-canvas"
      data-font-pairing={metrics.fontPairing}
      data-font-size={metrics.fontSize}
      data-spacing={metrics.spacing}
      data-margins={metrics.margins}
    >
      {rendered}
    </div>
  );
}
