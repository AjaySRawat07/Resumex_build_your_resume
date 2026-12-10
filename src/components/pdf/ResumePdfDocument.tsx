import React from "react";
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { getTemplateFromRegistry } from "@/components/templates/registry";
import {
  resolveEffectivePalette,
  type TemplatePalette,
  type TemplatePresetConfig,
} from "@/components/templates/types";
import type { ResumeData, ResumeSectionKey } from "@/types/resume";

export interface ResumePdfDocumentProps {
  data: ResumeData;
  templateId?: string;
  accentColor?: string;
}

function collectContacts(data: ResumeData): string[] {
  const { personalInfo } = data;
  return [
    personalInfo.email,
    personalInfo.phone,
    personalInfo.location,
    personalInfo.linkedin,
    personalInfo.github,
    personalInfo.portfolio,
  ]
    .map((v) => (v ?? "").trim())
    .filter(Boolean);
}

function getInitials(fullName?: string): string {
  const parts = (fullName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "RS";
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function orderKeys(
  sectionOrder: ResumeSectionKey[],
  priority: ResumeSectionKey[] = []
): ResumeSectionKey[] {
  const base: ResumeSectionKey[] =
    sectionOrder.length > 0
      ? sectionOrder
      : ["summary", "experience", "projects", "education", "skills"];

  if (priority.length === 0) return base;
  return [...priority, ...base.filter((k) => !priority.includes(k))];
}

function isSafePdfDataUrl(url?: string): boolean {
  return Boolean(url && /^data:image\/(png|jpeg|jpg);base64,/i.test(url));
}

function PdfAvatar({
  avatarUrl,
  fullName,
  palette,
  size = 54,
  square = false,
}: {
  avatarUrl?: string;
  fullName?: string;
  palette: TemplatePalette;
  size?: number;
  square?: boolean;
}) {
  const radius = square ? 8 : size / 2;

  if (isSafePdfDataUrl(avatarUrl) && avatarUrl) {
    return (
      // eslint-disable-next-line jsx-a11y/alt-text
      <Image
        src={avatarUrl}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          objectFit: "cover",
          borderWidth: 1.5,
          borderColor: palette.secondary,
        }}
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: palette.secondary,
        borderWidth: 1.5,
        borderColor: palette.primary,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontFamily: "Helvetica-Bold",
          fontSize: Math.round(size * 0.34),
          color: palette.primary,
        }}
      >
        {getInitials(fullName)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 11 },
  itemBlock: { marginBottom: 8 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 2,
  },
  bulletMark: {
    width: 9,
    fontSize: 8.8,
  },
  bulletText: {
    flex: 1,
    fontSize: 8.8,
    lineHeight: 1.38,
  },
});

function renderChronologySection(
  key: ResumeSectionKey,
  data: ResumeData,
  palette: TemplatePalette,
  fontRegular: string,
  fontBold: string,
  showTimeline = false
) {
  const accent = palette.primary;

  if (key === "summary" && data.summary) {
    return (
      <View key="summary" style={styles.section}>
        <Text
          style={{
            fontFamily: fontBold,
            fontSize: 9,
            textTransform: "uppercase",
            letterSpacing: 1.1,
            color: accent,
            borderBottomWidth: 0.75,
            borderBottomColor: "#E2E8F0",
            paddingBottom: 2.5,
            marginBottom: 4.5,
          }}
        >
          Profile
        </Text>
        <Text
          style={{
            fontFamily: fontRegular,
            fontSize: 9,
            color: palette.text,
            lineHeight: 1.44,
          }}
        >
          {data.summary}
        </Text>
      </View>
    );
  }

  if (key === "experience" && data.experience.length > 0) {
    return (
      <View key="experience" style={styles.section}>
        <Text
          style={{
            fontFamily: fontBold,
            fontSize: 9,
            textTransform: "uppercase",
            letterSpacing: 1.1,
            color: accent,
            borderBottomWidth: 0.75,
            borderBottomColor: "#E2E8F0",
            paddingBottom: 2.5,
            marginBottom: 6,
          }}
        >
          Work Experience
        </Text>
        <View
          style={
            showTimeline
              ? {
                  borderLeftWidth: 1.5,
                  borderLeftColor: accent,
                  paddingLeft: 9,
                }
              : undefined
          }
        >
          {data.experience.map((exp) => (
            <View key={exp.id} wrap={false} style={styles.itemBlock}>
              <View style={styles.rowBetween}>
                <Text
                  style={{ fontFamily: fontBold, fontSize: 9.8, color: "#0F172A" }}
                >
                  {exp.role}
                </Text>
                <Text
                  style={{ fontFamily: "Courier", fontSize: 8, color: "#64748B" }}
                >
                  {[exp.startDate, exp.endDate].filter(Boolean).join(" – ")}
                </Text>
              </View>
              <Text
                style={{
                  fontFamily: fontBold,
                  fontSize: 8.6,
                  color: "#64748B",
                  marginBottom: 2.5,
                }}
              >
                {[exp.company, exp.location].filter(Boolean).join(" · ")}
              </Text>
              {exp.bullets.map((b, i) => (
                <View key={i} style={styles.bulletRow}>
                  <Text style={[styles.bulletMark, { color: accent }]}>•</Text>
                  <Text
                    style={[
                      styles.bulletText,
                      { fontFamily: fontRegular, color: palette.text },
                    ]}
                  >
                    {b}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (key === "projects" && data.projects.length > 0) {
    return (
      <View key="projects" style={styles.section}>
        <Text
          style={{
            fontFamily: fontBold,
            fontSize: 9,
            textTransform: "uppercase",
            letterSpacing: 1.1,
            color: accent,
            borderBottomWidth: 0.75,
            borderBottomColor: "#E2E8F0",
            paddingBottom: 2.5,
            marginBottom: 5.5,
          }}
        >
          Projects
        </Text>
        {data.projects.map((proj) => (
          <View key={proj.id} wrap={false} style={styles.itemBlock}>
            <View style={styles.rowBetween}>
              <Text
                style={{ fontFamily: fontBold, fontSize: 9.5, color: "#0F172A" }}
              >
                {proj.name}
              </Text>
              {proj.techStack ? (
                <Text style={{ fontFamily: fontBold, fontSize: 8, color: accent }}>
                  {proj.techStack}
                </Text>
              ) : null}
            </View>
            {proj.bullets.slice(0, 2).map((b, i) => (
              <View key={i} style={styles.bulletRow}>
                <Text style={[styles.bulletMark, { color: accent }]}>•</Text>
                <Text
                  style={[
                    styles.bulletText,
                    { fontFamily: fontRegular, color: palette.text },
                  ]}
                >
                  {b}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    );
  }

  if (key === "education" && data.education.length > 0) {
    return (
      <View key="education" style={styles.section}>
        <Text
          style={{
            fontFamily: fontBold,
            fontSize: 9,
            textTransform: "uppercase",
            letterSpacing: 1.1,
            color: accent,
            borderBottomWidth: 0.75,
            borderBottomColor: "#E2E8F0",
            paddingBottom: 2.5,
            marginBottom: 5,
          }}
        >
          Education
        </Text>
        {data.education.map((edu) => (
          <View key={edu.id} wrap={false} style={{ marginBottom: 4.5 }}>
            <View style={styles.rowBetween}>
              <Text
                style={{ fontFamily: fontBold, fontSize: 9.4, color: "#0F172A" }}
              >
                {edu.degree}
                {edu.field ? ` · ${edu.field}` : ""}
              </Text>
              <Text style={{ fontFamily: "Courier", fontSize: 8, color: "#64748B" }}>
                {[edu.startDate, edu.endDate].filter(Boolean).join(" – ")}
              </Text>
            </View>
            <Text style={{ fontFamily: fontRegular, fontSize: 8.6, color: "#475569" }}>
              {edu.institution}
              {edu.gpa ? ` · GPA ${edu.gpa}` : ""}
            </Text>
          </View>
        ))}
      </View>
    );
  }

  return null;
}

function renderSkillsList(
  data: ResumeData,
  fontBold: string,
  fontRegular: string,
  labelColor: string,
  textColor: string,
  showBars: boolean,
  barColor: string,
  trackColor = "#CBD5E1"
) {
  if (!data.skills.length) return null;

  return data.skills.map((group) => {
    if (showBars && typeof group.level === "number") {
      return (
        <View key={group.id} style={{ marginBottom: 6 }}>
          <Text
            style={{
              fontFamily: fontBold,
              fontSize: 8.2,
              color: labelColor,
              marginBottom: 2.5,
            }}
          >
            {group.category}
          </Text>
          <View
            style={{
              height: 4,
              backgroundColor: trackColor,
              borderRadius: 2,
            }}
          >
            <View
              style={{
                height: 4,
                width: `${group.level}%`,
                backgroundColor: barColor,
                borderRadius: 2,
              }}
            />
          </View>
        </View>
      );
    }

    return (
      <View key={group.id} style={{ marginBottom: 5 }}>
        <Text style={{ fontFamily: fontBold, fontSize: 8.4, color: labelColor }}>
          {group.category}
        </Text>
        <Text
          style={{
            fontFamily: fontRegular,
            fontSize: 8,
            color: textColor,
            lineHeight: 1.35,
          }}
        >
          {group.items.join(" · ")}
        </Text>
      </View>
    );
  });
}

function PdfSingleColumnPage({
  data,
  preset,
  palette,
}: {
  data: ResumeData;
  preset: TemplatePresetConfig;
  palette: TemplatePalette;
}) {
  const isSerif = preset.typography === "serif";
  const fontRegular = isSerif ? "Times-Roman" : "Helvetica";
  const fontBold = isSerif ? "Times-Bold" : "Helvetica-Bold";
  const contacts = collectContacts(data);

  const isDev = preset.layoutEngine === "DeveloperCompactEngine";
  const isInfographic = preset.layoutEngine === "InfographicCleanEngine";
  const ordered = orderKeys(
    data.sectionOrder,
    isDev || isInfographic ? ["summary", "skills"] : []
  );

  return (
    <Page
      size="A4"
      style={{
        backgroundColor: "#FFFFFF",
        color: palette.text,
        fontFamily: fontRegular,
        fontSize: 9.2,
        paddingTop: 32,
        paddingBottom: 30,
        paddingHorizontal: 36,
        lineHeight: 1.4,
      }}
    >
      {/* Header */}
      <View
        style={{
          borderBottomWidth: isSerif || isDev ? 1.5 : 1,
          borderBottomColor: isInfographic ? "#E2E8F0" : palette.primary,
          paddingBottom: 9,
          marginBottom: 12,
          alignItems: isSerif ? "center" : "flex-start",
        }}
      >
        <Text style={{ fontFamily: fontBold, fontSize: 20, color: "#0F172A" }}>
          {data.personalInfo.fullName || "Candidate Name"}
        </Text>
        {data.personalInfo.role ? (
          <Text
            style={{
              fontFamily: fontBold,
              fontSize: 10.5,
              color: palette.primary,
              marginTop: 2.5,
            }}
          >
            {data.personalInfo.role}
          </Text>
        ) : null}
        {contacts.length > 0 ? (
          <Text
            style={{
              fontFamily: isDev ? "Courier" : fontRegular,
              fontSize: 8.2,
              color: "#475569",
              marginTop: 4.5,
              textAlign: isSerif ? "center" : "left",
            }}
          >
            {contacts.join("  |  ")}
          </Text>
        ) : null}
      </View>

      {ordered.map((key) => {
        if (key === "skills" && data.skills.length > 0) {
          return (
            <View key="skills" style={styles.section}>
              <Text
                style={{
                  fontFamily: fontBold,
                  fontSize: 9,
                  textTransform: "uppercase",
                  letterSpacing: 1.1,
                  color: palette.primary,
                  borderBottomWidth: 0.75,
                  borderBottomColor: "#E2E8F0",
                  paddingBottom: 2.5,
                  marginBottom: 6,
                }}
              >
                {isDev ? "Tech Stack" : "Skills"}
              </Text>
              {isDev ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  {data.skills.map((group) => (
                    <View
                      key={group.id}
                      wrap={false}
                      style={{
                        width: "31%",
                        marginRight: "2%",
                        marginBottom: 6,
                        padding: 6,
                        borderRadius: 4,
                        borderWidth: 0.75,
                        borderColor: "#CBD5E1",
                        backgroundColor: palette.secondary,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: fontBold,
                          fontSize: 8,
                          color: palette.primary,
                          marginBottom: 2,
                        }}
                      >
                        {group.category}
                      </Text>
                      <Text style={{ fontSize: 8, color: "#334155" }}>
                        {group.items.join(" · ")}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : isInfographic ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  {data.skills.map((group) => (
                    <View
                      key={group.id}
                      wrap={false}
                      style={{ width: "47%", marginRight: "3%", marginBottom: 6 }}
                    >
                      <Text
                        style={{
                          fontFamily: fontBold,
                          fontSize: 8.4,
                          color: "#0F172A",
                          marginBottom: 2,
                        }}
                      >
                        {group.category}
                      </Text>
                      {typeof group.level === "number" ? (
                        <View
                          style={{
                            height: 4,
                            backgroundColor: "#E2E8F0",
                            borderRadius: 2,
                          }}
                        >
                          <View
                            style={{
                              height: 4,
                              width: `${group.level}%`,
                              backgroundColor: palette.primary,
                              borderRadius: 2,
                            }}
                          />
                        </View>
                      ) : (
                        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                          {group.items.map((item) => (
                            <Text
                              key={item}
                              style={{
                                fontSize: 7.8,
                                color: "#334155",
                                backgroundColor: palette.secondary,
                                paddingHorizontal: 4,
                                paddingVertical: 1.5,
                                borderRadius: 3,
                                marginRight: 3,
                                marginBottom: 3,
                              }}
                            >
                              {item}
                            </Text>
                          ))}
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              ) : (
                data.skills.map((group) => (
                  <View key={group.id} style={{ flexDirection: "row", marginBottom: 2.5 }}>
                    <Text
                      style={{
                        fontFamily: fontBold,
                        fontSize: 8.8,
                        color: "#0F172A",
                        marginRight: 4,
                      }}
                    >
                      {group.category}:
                    </Text>
                    <Text style={{ flex: 1, fontSize: 8.8, color: palette.text }}>
                      {group.items.join(" · ")}
                    </Text>
                  </View>
                ))
              )}
            </View>
          );
        }

        return renderChronologySection(
          key,
          data,
          palette,
          fontRegular,
          fontBold,
          preset.showTimeline
        );
      })}
    </Page>
  );
}

function PdfSidebarPage({
  data,
  preset,
  palette,
}: {
  data: ResumeData;
  preset: TemplatePresetConfig;
  palette: TemplatePalette;
}) {
  const isColorBlock = preset.layoutEngine === "ColorBlockSplitEngine";
  const isDarkRail = Boolean(palette.sidebarText);
  const railText = palette.sidebarText ?? "#334155";
  const railMuted = isDarkRail ? "#CBD5E1" : "#64748B";
  const railHeading = isDarkRail ? "#FFFFFF" : palette.primary;
  const contacts = collectContacts(data);

  const mainOrder = isColorBlock
    ? orderKeys(data.sectionOrder, ["education", "experience", "projects"]).filter(
        (k) => k !== "skills" && k !== "summary"
      )
    : orderKeys(data.sectionOrder).filter(
        (k) => k === "summary" || k === "experience" || k === "projects"
      );

  return (
    <Page
      size="A4"
      style={{
        flexDirection: "row",
        backgroundColor: palette.mainBg ?? "#FFFFFF",
        padding: 0,
        fontFamily: "Helvetica",
        lineHeight: 1.38,
      }}
    >
      {/* Sidebar */}
      <View
        style={{
          width: "32%",
          backgroundColor: palette.sidebarBg,
          color: railText,
          paddingTop: 28,
          paddingBottom: 28,
          paddingHorizontal: 18,
          minHeight: "100%",
        }}
      >
        {preset.showPhoto ? (
          <View style={{ alignItems: "center", marginBottom: 12 }}>
            <PdfAvatar
              avatarUrl={data.personalInfo.avatarUrl}
              fullName={data.personalInfo.fullName}
              palette={palette}
              size={62}
            />
          </View>
        ) : null}

        {!isColorBlock ? (
          <View
            style={{
              borderBottomWidth: 0.75,
              borderBottomColor: isDarkRail
                ? "rgba(255,255,255,0.2)"
                : "rgba(15,23,42,0.12)",
              paddingBottom: 10,
              marginBottom: 12,
            }}
          >
            <Text
              style={{
                fontFamily: "Helvetica-Bold",
                fontSize: 15,
                color: isDarkRail ? "#FFFFFF" : "#0F172A",
              }}
            >
              {data.personalInfo.fullName}
            </Text>
            {data.personalInfo.role ? (
              <Text
                style={{
                  fontFamily: "Helvetica-Bold",
                  fontSize: 9,
                  color: isDarkRail ? palette.secondary : palette.primary,
                  marginTop: 3,
                }}
              >
                {data.personalInfo.role}
              </Text>
            ) : null}
          </View>
        ) : data.summary ? (
          <View style={{ marginBottom: 12 }}>
            <Text
              style={{
                fontFamily: "Helvetica-Bold",
                fontSize: 8,
                textTransform: "uppercase",
                letterSpacing: 1.1,
                color: railHeading,
                marginBottom: 4,
              }}
            >
              About Me
            </Text>
            <Text style={{ fontSize: 8.2, color: railText, lineHeight: 1.4 }}>
              {data.summary}
            </Text>
          </View>
        ) : null}

        {contacts.length > 0 ? (
          <View style={{ marginBottom: 12 }}>
            <Text
              style={{
                fontFamily: "Helvetica-Bold",
                fontSize: 8,
                textTransform: "uppercase",
                letterSpacing: 1.1,
                color: railHeading,
                marginBottom: 4,
              }}
            >
              Contact
            </Text>
            {contacts.map((c, idx) => (
              <Text
                key={idx}
                style={{ fontSize: 8, color: railMuted, marginBottom: 2 }}
              >
                {c}
              </Text>
            ))}
          </View>
        ) : null}

        {data.skills.length > 0 ? (
          <View style={{ marginBottom: 12 }}>
            <Text
              style={{
                fontFamily: "Helvetica-Bold",
                fontSize: 8,
                textTransform: "uppercase",
                letterSpacing: 1.1,
                color: railHeading,
                marginBottom: 5,
              }}
            >
              Skills
            </Text>
            {renderSkillsList(
              data,
              "Helvetica-Bold",
              "Helvetica",
              isDarkRail ? "#F8FAFC" : "#0F172A",
              railMuted,
              preset.showSkillBars,
              isDarkRail ? palette.secondary : palette.primary,
              isDarkRail ? "rgba(255,255,255,0.22)" : "#CBD5E1"
            )}
          </View>
        ) : null}

        {!isColorBlock && data.education.length > 0 ? (
          <View>
            <Text
              style={{
                fontFamily: "Helvetica-Bold",
                fontSize: 8,
                textTransform: "uppercase",
                letterSpacing: 1.1,
                color: railHeading,
                marginBottom: 5,
              }}
            >
              Education
            </Text>
            {data.education.map((edu) => (
              <View key={edu.id} wrap={false} style={{ marginBottom: 6 }}>
                <Text
                  style={{
                    fontFamily: "Helvetica-Bold",
                    fontSize: 8.3,
                    color: isDarkRail ? "#F8FAFC" : "#0F172A",
                  }}
                >
                  {edu.degree}
                </Text>
                <Text style={{ fontSize: 8, color: railMuted }}>
                  {edu.institution}
                </Text>
                <Text style={{ fontSize: 7.5, color: railMuted }}>
                  {[edu.startDate, edu.endDate].filter(Boolean).join(" – ")}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {/* Main Column */}
      <View style={{ width: "68%" }}>
        {isColorBlock ? (
          <View
            style={{
              backgroundColor: palette.headerBg,
              color: palette.headerText ?? "#0F172A",
              paddingVertical: 22,
              paddingHorizontal: 24,
            }}
          >
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 20 }}>
              {data.personalInfo.fullName}
            </Text>
            {data.personalInfo.role ? (
              <Text
                style={{
                  fontFamily: "Helvetica-Bold",
                  fontSize: 10,
                  marginTop: 3,
                }}
              >
                {data.personalInfo.role}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View
          style={{
            paddingTop: isColorBlock ? 20 : 28,
            paddingBottom: 26,
            paddingHorizontal: 24,
          }}
        >
          {mainOrder.map((key) =>
            renderChronologySection(
              key,
              data,
              palette,
              "Helvetica",
              "Helvetica-Bold",
              preset.showTimeline
            )
          )}
        </View>
      </View>
    </Page>
  );
}

function PdfBannerOrFramedPage({
  data,
  preset,
  palette,
}: {
  data: ResumeData;
  preset: TemplatePresetConfig;
  palette: TemplatePalette;
}) {
  const isSerif = preset.typography === "serif";
  const fontRegular = isSerif ? "Times-Roman" : "Helvetica";
  const fontBold = isSerif ? "Times-Bold" : "Helvetica-Bold";
  const contacts = collectContacts(data);

  const isTopBanner = preset.layoutEngine === "TopBannerDualEngine";
  const isSplitTimeline = preset.layoutEngine === "SplitTimelineEngine";
  const isFramed = preset.layoutEngine === "FramedHeaderBoxEngine";

  const bannerInk = palette.headerText ?? (isTopBanner ? "#FFFFFF" : "#0F172A");

  const mainKeys = isTopBanner
    ? orderKeys(data.sectionOrder).filter(
        (k) => k === "experience" || k === "projects"
      )
    : orderKeys(data.sectionOrder).filter(
        (k) =>
          k === "summary" ||
          k === "experience" ||
          k === "projects"
      );

  const leftKeys = isTopBanner
    ? orderKeys(data.sectionOrder).filter(
        (k) => k === "summary" || k === "education"
      )
    : [];

  return (
    <Page
      size="A4"
      style={{
        backgroundColor: "#FFFFFF",
        fontFamily: fontRegular,
        padding: isTopBanner ? 0 : 24,
        lineHeight: 1.38,
      }}
    >
      <View
        style={{
          flex: 1,
          borderWidth: isFramed ? 1.5 : 0,
          borderColor: palette.primary,
          padding: isFramed ? 14 : 0,
        }}
      >
        {/* Header Band / Box */}
        <View
          style={{
            backgroundColor: palette.headerBg,
            color: bannerInk,
            paddingVertical: isTopBanner ? 20 : 14,
            paddingHorizontal: isTopBanner ? 26 : 16,
            borderRadius: isSplitTimeline ? 6 : 0,
            borderWidth: isFramed ? 1.5 : 0,
            borderColor: palette.primary,
            flexDirection: isSplitTimeline ? "column" : "row",
            justifyContent: isSplitTimeline ? "center" : "space-between",
            alignItems: "center",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            {preset.showPhoto ? (
              <View style={{ marginRight: 12 }}>
                <PdfAvatar
                  avatarUrl={data.personalInfo.avatarUrl}
                  fullName={data.personalInfo.fullName}
                  palette={palette}
                  size={54}
                  square={isFramed}
                />
              </View>
            ) : null}

            <View style={{ alignItems: isSplitTimeline ? "center" : "flex-start" }}>
              <Text
                style={{
                  fontFamily: fontBold,
                  fontSize: 18,
                  color: bannerInk,
                }}
              >
                {data.personalInfo.fullName}
              </Text>
              {data.personalInfo.role ? (
                <Text
                  style={{
                    fontFamily: fontBold,
                    fontSize: 9.5,
                    color: isTopBanner ? bannerInk : palette.primary,
                    marginTop: 2,
                  }}
                >
                  {data.personalInfo.role}
                </Text>
              ) : null}
              {isSplitTimeline && contacts.length > 0 ? (
                <Text style={{ fontSize: 8, color: "#475569", marginTop: 4 }}>
                  {contacts.join("  •  ")}
                </Text>
              ) : null}
            </View>
          </View>

          {!isSplitTimeline && contacts.length > 0 ? (
            <View style={{ maxWidth: 185, alignItems: "flex-end" }}>
              {contacts.map((c, idx) => (
                <Text
                  key={idx}
                  style={{
                    fontSize: 8,
                    color: isTopBanner ? bannerInk : "#475569",
                  }}
                >
                  {c}
                </Text>
              ))}
            </View>
          ) : null}
        </View>

        {/* Two-Column Body */}
        <View
          style={{
            flexDirection: "row",
            flex: 1,
            marginTop: isTopBanner ? 0 : 14,
          }}
        >
          <View
            style={{
              width: "33%",
              backgroundColor: isTopBanner ? palette.sidebarBg : "#FFFFFF",
              borderRightWidth: isTopBanner ? 0 : 0.75,
              borderRightColor: "#E2E8F0",
              paddingTop: isTopBanner ? 18 : 0,
              paddingBottom: 16,
              paddingHorizontal: isTopBanner ? 16 : 0,
              paddingRight: isTopBanner ? 16 : 12,
            }}
          >
            {isTopBanner
              ? leftKeys.map((key) =>
                  renderChronologySection(key, data, palette, fontRegular, fontBold)
                )
              : null}

            {!isTopBanner && data.summary && isSplitTimeline ? (
              <View style={styles.section}>
                <Text
                  style={{
                    fontFamily: fontBold,
                    fontSize: 8.5,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                    color: palette.primary,
                    marginBottom: 3,
                  }}
                >
                  Summary
                </Text>
                <Text style={{ fontSize: 8.4, color: "#475569", lineHeight: 1.4 }}>
                  {data.summary}
                </Text>
              </View>
            ) : null}

            {data.skills.length > 0 ? (
              <View style={styles.section}>
                <Text
                  style={{
                    fontFamily: fontBold,
                    fontSize: 8.5,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                    color: palette.primary,
                    marginBottom: 4,
                  }}
                >
                  Skills
                </Text>
                {renderSkillsList(
                  data,
                  fontBold,
                  fontRegular,
                  "#0F172A",
                  "#475569",
                  false,
                  palette.primary
                )}
              </View>
            ) : null}

            {!isTopBanner && data.education.length > 0
              ? renderChronologySection(
                  "education",
                  data,
                  palette,
                  fontRegular,
                  fontBold
                )
              : null}
          </View>

          <View
            style={{
              width: "67%",
              paddingTop: isTopBanner ? 18 : 0,
              paddingBottom: 16,
              paddingLeft: isTopBanner ? 18 : 14,
              paddingRight: isTopBanner ? 20 : 0,
            }}
          >
            {(isSplitTimeline
              ? mainKeys.filter((k) => k !== "summary")
              : mainKeys
            ).map((key) =>
              renderChronologySection(
                key,
                data,
                palette,
                fontRegular,
                fontBold,
                preset.showTimeline
              )
            )}
          </View>
        </View>
      </View>
    </Page>
  );
}

export function ResumePdfDocument({
  data,
  templateId = "white-minimalist-timeline",
  accentColor,
}: ResumePdfDocumentProps) {
  const preset = getTemplateFromRegistry(templateId);
  const palette = resolveEffectivePalette(preset, accentColor);

  const isSingleColumn =
    preset.layoutEngine === "SingleClassicEngine" ||
    preset.layoutEngine === "DeveloperCompactEngine" ||
    preset.layoutEngine === "InfographicCleanEngine";

  const isLeftOrColorSplit =
    preset.layoutEngine === "LeftSidebarEngine" ||
    preset.layoutEngine === "ColorBlockSplitEngine";

  return (
    <Document
      title={`${data.personalInfo.fullName || "Resume"} — Resumix`}
      author={data.personalInfo.fullName || "Resumix"}
      creator="Resumix AI Resume Builder"
    >
      {isSingleColumn ? (
        <PdfSingleColumnPage data={data} preset={preset} palette={palette} />
      ) : isLeftOrColorSplit ? (
        <PdfSidebarPage data={data} preset={preset} palette={palette} />
      ) : (
        <PdfBannerOrFramedPage data={data} preset={preset} palette={palette} />
      )}
    </Document>
  );
}
