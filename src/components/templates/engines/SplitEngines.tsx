import type { ResumeData, ResumeSectionKey } from "@/types/resume";
import {
  HighlightedBullet,
  HighlightedText,
} from "../HighlightContext";
import type { EngineRenderProps, TemplatePalette } from "../types";
import {
  collectContacts,
  getFontStyle,
  orderSections,
  ProfileAvatar,
  SkillProficiencyBar,
} from "./shared";

function renderMainChronologySection(
  key: ResumeSectionKey,
  data: ResumeData,
  palette: TemplatePalette,
  options: { showTimeline?: boolean } = {}
) {
  const { summary, experience, projects, education } = data;
  const accent = palette.primary;

  switch (key) {
    case "summary":
      if (!summary) return null;
      return (
        <section key="summary" className="space-y-1.5">
          <h2
            className="border-b border-slate-200 pb-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
            style={{ color: accent }}
          >
            Profile
          </h2>
          <p className="text-[11.8px] leading-[1.56]" style={{ color: palette.text }}>
            <HighlightedText text={summary} />
          </p>
        </section>
      );

    case "experience":
      if (!experience.length) return null;
      return (
        <section key="experience" className="space-y-2.5">
          <h2
            className="border-b border-slate-200 pb-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
            style={{ color: accent }}
          >
            Work Experience
          </h2>
          <div
            className={
              options.showTimeline
                ? "relative space-y-3.5 border-l-2 pl-4"
                : "space-y-3"
            }
            style={options.showTimeline ? { borderColor: `${accent}35` } : undefined}
          >
            {experience.map((exp) => (
              <div key={exp.id} className="relative space-y-1">
                {options.showTimeline && (
                  <span
                    className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white"
                    style={{ backgroundColor: accent }}
                  />
                )}
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[12.8px] font-bold text-[#0F172A]">
                    {exp.role}
                  </p>
                  <span className="shrink-0 font-mono text-[10px] text-slate-500">
                    {exp.startDate} – {exp.endDate}
                  </span>
                </div>
                <p className="text-[11.5px] font-semibold text-slate-500">
                  {exp.company}
                  {exp.location ? ` · ${exp.location}` : ""}
                </p>
                <ul className="space-y-0.5 text-[11.3px] leading-[1.48]">
                  {exp.bullets.map((b, i) => (
                    <li
                      key={i}
                      className="flex gap-1.5"
                      style={{ color: palette.text }}
                    >
                      <span style={{ color: accent }}>•</span>
                      <span>
                        <HighlightedBullet
                          text={b}
                          target={{
                            section: "experience",
                            itemId: exp.id,
                            bulletIndex: i,
                            text: b,
                            roleOrProject: exp.role || exp.company,
                          }}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      );

    case "projects":
      if (!projects.length) return null;
      return (
        <section key="projects" className="space-y-2">
          <h2
            className="border-b border-slate-200 pb-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
            style={{ color: accent }}
          >
            Projects
          </h2>
          <div className="space-y-2">
            {projects.map((proj) => (
              <div key={proj.id} className="space-y-0.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[12px] font-bold text-[#0F172A]">
                    {proj.name}
                  </p>
                  {proj.techStack && (
                    <span
                      className="text-[10px] font-semibold"
                      style={{ color: accent }}
                    >
                      {proj.techStack}
                    </span>
                  )}
                </div>
                {proj.bullets.slice(0, 2).map((b, i) => (
                  <p
                    key={i}
                    className="text-[11px] leading-snug"
                    style={{ color: palette.text }}
                  >
                    •{" "}
                    <HighlightedBullet
                      text={b}
                      target={{
                        section: "projects",
                        itemId: proj.id,
                        bulletIndex: i,
                        text: b,
                        roleOrProject: proj.name,
                      }}
                    />
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>
      );

    case "education":
      if (!education.length) return null;
      return (
        <section key="education" className="space-y-2">
          <h2
            className="border-b border-slate-200 pb-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
            style={{ color: accent }}
          >
            Education
          </h2>
          {education.map((edu) => (
            <div key={edu.id} className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-[12px] font-bold text-[#0F172A]">
                  {edu.degree}
                  {edu.field ? ` · ${edu.field}` : ""}
                </p>
                <p className="text-[11px] text-slate-600">{edu.institution}</p>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-slate-500">
                {edu.startDate} – {edu.endDate}
              </span>
            </div>
          ))}
        </section>
      );

    case "skills":
      return null;
  }
}

/**
 * 2. LeftSidebarEngine: Light or dark full-height left rail + clean white body.
 */
export function LeftSidebarEngine({
  data,
  preset,
  palette,
}: EngineRenderProps) {
  const { personalInfo, education, skills, sectionOrder } = data;
  const contacts = collectContacts(data);
  const isDarkRail = Boolean(palette.sidebarText);
  const railText = palette.sidebarText ?? "#334155";
  const railHeading = isDarkRail ? "#FFFFFF" : palette.primary;
  const railMuted = isDarkRail ? "#CBD5E1" : "#64748B";
  const mainSections = orderSections(sectionOrder).filter(
    (k) => k === "summary" || k === "experience" || k === "projects"
  );

  return (
    <article
      className="grid min-h-[1123px] w-[794px] grid-cols-[248px_1fr] bg-white"
      style={getFontStyle(preset.typography)}
    >
      <aside
        className="flex flex-col gap-5 px-6 py-8"
        style={{ backgroundColor: palette.sidebarBg, color: railText }}
      >
        {preset.showPhoto && (
          <div className="flex justify-center pt-1">
            <ProfileAvatar
              avatarUrl={personalInfo.avatarUrl}
              fullName={personalInfo.fullName}
              palette={palette}
              size={88}
            />
          </div>
        )}

        <div
          className="border-b pb-4"
          style={{
            borderColor: isDarkRail
              ? "rgba(255,255,255,0.16)"
              : "rgba(15,23,42,0.1)",
          }}
        >
          <h1
            className="text-[20px] font-extrabold leading-tight"
            style={{ color: isDarkRail ? "#FFFFFF" : "#0F172A" }}
          >
            {personalInfo.fullName}
          </h1>
          <p
            className="mt-1 text-[11.5px] font-semibold"
            style={{ color: isDarkRail ? palette.secondary : palette.primary }}
          >
            {personalInfo.role}
          </p>
        </div>

        <div className="space-y-1.5">
          <h3
            className="text-[10px] font-extrabold uppercase tracking-[0.15em]"
            style={{ color: railHeading }}
          >
            Contact
          </h3>
          <ul className="space-y-1 text-[10.5px]" style={{ color: railMuted }}>
            {contacts.map((c, idx) => (
              <li key={idx} className="break-all">
                {c}
              </li>
            ))}
          </ul>
        </div>

        {skills.length > 0 && (
          <div className="space-y-2.5">
            <h3
              className="text-[10px] font-extrabold uppercase tracking-[0.15em]"
              style={{ color: railHeading }}
            >
              Skills
            </h3>
            <div className="space-y-2.5">
              {skills.map((group) =>
                preset.showSkillBars && typeof group.level === "number" ? (
                  <SkillProficiencyBar
                    key={group.id}
                    label={group.category}
                    percent={group.level}
                    color={isDarkRail ? palette.secondary : palette.primary}
                    trackColor={isDarkRail ? "rgba(255,255,255,0.18)" : "#CBD5E1"}
                    textColor={railText}
                  />
                ) : preset.showSkillBars ? (
                  <div key={group.id} className="space-y-1">
                    <p
                      className="text-[10.5px] font-bold"
                      style={{ color: isDarkRail ? "#F8FAFC" : "#0F172A" }}
                    >
                      {group.category}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {group.items.map((item) => (
                        <span
                          key={item}
                          className="rounded px-1.5 py-0.5 text-[9.5px] font-medium"
                          style={{
                            backgroundColor: isDarkRail
                              ? "rgba(255,255,255,0.12)"
                              : palette.secondary,
                            color: isDarkRail ? "#F8FAFC" : "#1E293B",
                          }}
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div key={group.id}>
                    <p
                      className="text-[10.5px] font-bold"
                      style={{ color: isDarkRail ? "#F8FAFC" : "#0F172A" }}
                    >
                      {group.category}
                    </p>
                    <p className="text-[10px]" style={{ color: railMuted }}>
                      {group.items.join(" · ")}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {education.length > 0 && (
          <div className="space-y-2">
            <h3
              className="text-[10px] font-extrabold uppercase tracking-[0.15em]"
              style={{ color: railHeading }}
            >
              Education
            </h3>
            {education.map((edu) => (
              <div key={edu.id} className="text-[10.5px]">
                <p
                  className="font-bold"
                  style={{ color: isDarkRail ? "#F8FAFC" : "#0F172A" }}
                >
                  {edu.degree}
                </p>
                <p style={{ color: railMuted }}>{edu.institution}</p>
                <p className="text-[9.5px]" style={{ color: railMuted }}>
                  {edu.startDate} – {edu.endDate}
                </p>
              </div>
            ))}
          </div>
        )}
      </aside>

      <main className="space-y-4 px-7 py-8">
        {mainSections.map((key) =>
          renderMainChronologySection(key, data, palette, {
            showTimeline: preset.showTimeline,
          })
        )}
      </main>
    </article>
  );
}

/**
 * 3. TopBannerDualEngine: Bold colored top header banner + optional photo +
 * balanced 2-column body.
 */
export function TopBannerDualEngine({
  data,
  preset,
  palette,
}: EngineRenderProps) {
  const { personalInfo, skills, sectionOrder } = data;
  const contacts = collectContacts(data);
  const bannerInk = palette.headerText ?? "#FFFFFF";
  const leftKeys = orderSections(sectionOrder).filter(
    (k) => k === "summary" || k === "education"
  );
  const rightKeys = orderSections(sectionOrder).filter(
    (k) => k === "experience" || k === "projects"
  );

  return (
    <article
      className="flex min-h-[1123px] w-[794px] flex-col bg-white"
      style={getFontStyle(preset.typography)}
    >
      <header
        className="flex items-center justify-between gap-6 px-9 py-7"
        style={{ backgroundColor: palette.headerBg, color: bannerInk }}
      >
        <div className="flex items-center gap-5">
          {preset.showPhoto && (
            <ProfileAvatar
              avatarUrl={personalInfo.avatarUrl}
              fullName={personalInfo.fullName}
              palette={palette}
              size={84}
            />
          )}
          <div>
            <h1 className="text-[26px] font-extrabold tracking-tight">
              {personalInfo.fullName}
            </h1>
            <p className="mt-0.5 text-[13px] font-semibold opacity-90">
              {personalInfo.role}
            </p>
          </div>
        </div>
        <div className="max-w-[230px] text-right text-[10.5px] leading-relaxed opacity-90">
          {contacts.map((c, idx) => (
            <p key={idx} className="truncate">
              {c}
            </p>
          ))}
        </div>
      </header>

      <div className="grid flex-1 grid-cols-[250px_1fr]">
        <aside
          className="space-y-4 px-6 py-7"
          style={{ backgroundColor: palette.sidebarBg }}
        >
          {leftKeys.map((key) => renderMainChronologySection(key, data, palette))}
          {skills.length > 0 && (
            <section className="space-y-2">
              <h2
                className="border-b border-slate-200 pb-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
                style={{ color: palette.primary }}
              >
                Skills
              </h2>
              {skills.map((sg) => (
                <div key={sg.id} className="text-[11px]">
                  <p className="font-bold text-[#0F172A]">{sg.category}</p>
                  <p className="text-slate-600">{sg.items.join(" · ")}</p>
                </div>
              ))}
            </section>
          )}
        </aside>

        <main className="space-y-4 px-7 py-7">
          {rightKeys.map((key) => renderMainChronologySection(key, data, palette))}
        </main>
      </div>
    </article>
  );
}

/**
 * 4. SplitTimelineEngine: Soft neutral top header band paired with 2-column
 * vertical timeline milestones and centered contact strip.
 */
export function SplitTimelineEngine({
  data,
  preset,
  palette,
}: EngineRenderProps) {
  const { personalInfo, education, skills, sectionOrder } = data;
  const contacts = collectContacts(data);
  const mainKeys = orderSections(sectionOrder).filter(
    (k) => k === "experience" || k === "projects"
  );

  return (
    <article
      className="flex min-h-[1123px] w-[794px] flex-col bg-white px-8 py-8"
      style={getFontStyle(preset.typography)}
    >
      <header
        className="rounded-xl px-6 py-5 text-center"
        style={{ backgroundColor: palette.headerBg }}
      >
        <h1 className="text-[24px] font-extrabold uppercase tracking-[0.12em] text-[#0F172A]">
          {personalInfo.fullName}
        </h1>
        <p
          className="mt-1 text-[12px] font-semibold uppercase tracking-widest"
          style={{ color: palette.primary }}
        >
          {personalInfo.role}
        </p>
        <p className="mt-2 text-[10.5px] text-slate-600">
          {contacts.join("  •  ")}
        </p>
      </header>

      <div className="mt-6 grid flex-1 grid-cols-[240px_1fr] gap-7">
        <aside className="space-y-5 border-r border-slate-200 pr-5">
          {data.summary && (
            <section className="space-y-1.5">
              <h2
                className="text-[10.5px] font-extrabold uppercase tracking-[0.15em]"
                style={{ color: palette.primary }}
              >
                Summary
              </h2>
              <p className="text-[11px] leading-[1.55] text-slate-600">
                {data.summary}
              </p>
            </section>
          )}

          {skills.length > 0 && (
            <section className="space-y-2">
              <h2
                className="text-[10.5px] font-extrabold uppercase tracking-[0.15em]"
                style={{ color: palette.primary }}
              >
                Skills
              </h2>
              {skills.map((sg) => (
                <div key={sg.id} className="text-[10.8px]">
                  <p className="font-bold text-[#0F172A]">{sg.category}</p>
                  <p className="text-slate-600">{sg.items.join(", ")}</p>
                </div>
              ))}
            </section>
          )}

          {education.length > 0 && (
            <section className="space-y-2">
              <h2
                className="text-[10.5px] font-extrabold uppercase tracking-[0.15em]"
                style={{ color: palette.primary }}
              >
                Education
              </h2>
              {education.map((edu) => (
                <div key={edu.id} className="text-[10.8px]">
                  <p className="font-bold text-[#0F172A]">{edu.degree}</p>
                  <p className="text-slate-600">{edu.institution}</p>
                  <p className="font-mono text-[9.5px] text-slate-400">
                    {edu.startDate} – {edu.endDate}
                  </p>
                </div>
              ))}
            </section>
          )}
        </aside>

        <main className="space-y-4">
          {mainKeys.map((key) =>
            renderMainChronologySection(key, data, palette, {
              showTimeline: preset.showTimeline,
            })
          )}
        </main>
      </div>
    </article>
  );
}

/**
 * 5. ColorBlockSplitEngine: Editorial color-blocked composition (Sage/Peach
 * or Ivory/Blush) pairing bold header block, sidebar, and soft tinted main card.
 */
export function ColorBlockSplitEngine({
  data,
  preset,
  palette,
}: EngineRenderProps) {
  const { personalInfo, skills, sectionOrder } = data;
  const contacts = collectContacts(data);
  const isDarkRail = Boolean(palette.sidebarText);
  const railText = palette.sidebarText ?? "#1E293B";
  const orderedMain = orderSections(sectionOrder, [
    "education",
    "experience",
    "projects",
  ]).filter((k) => k !== "skills" && k !== "summary");

  return (
    <article
      className="grid min-h-[1123px] w-[794px] grid-cols-[248px_1fr]"
      style={{
        ...getFontStyle(preset.typography),
        backgroundColor: palette.mainBg ?? "#FFFFFF",
      }}
    >
      <aside
        className="flex flex-col gap-5 px-6 py-8"
        style={{ backgroundColor: palette.sidebarBg, color: railText }}
      >
        {preset.showPhoto && (
          <div className="flex justify-center">
            <ProfileAvatar
              avatarUrl={personalInfo.avatarUrl}
              fullName={personalInfo.fullName}
              palette={palette}
              size={92}
            />
          </div>
        )}

        {data.summary && (
          <section className="space-y-1.5">
            <h2 className="text-[10.5px] font-extrabold uppercase tracking-[0.15em] opacity-90">
              About Me
            </h2>
            <p className="text-[11px] leading-[1.52] opacity-90">
              {data.summary}
            </p>
          </section>
        )}

        <section className="space-y-1.5">
          <h2 className="text-[10.5px] font-extrabold uppercase tracking-[0.15em] opacity-90">
            Contact
          </h2>
          <ul className="space-y-1 text-[10.5px] opacity-85">
            {contacts.map((c, idx) => (
              <li key={idx} className="break-all">
                {c}
              </li>
            ))}
          </ul>
        </section>

        {skills.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-[10.5px] font-extrabold uppercase tracking-[0.15em] opacity-90">
              Skills
            </h2>
            {skills.map((sg) => (
              <div key={sg.id} className="text-[10.5px]">
                <p className="font-bold">{sg.category}</p>
                <p className={isDarkRail ? "opacity-80" : "text-slate-600"}>
                  {sg.items.join(" · ")}
                </p>
              </div>
            ))}
          </section>
        )}
      </aside>

      <div className="flex flex-col">
        <header
          className="px-8 py-8"
          style={{
            backgroundColor: palette.headerBg,
            color: palette.headerText ?? "#0F172A",
          }}
        >
          <h1 className="text-[28px] font-extrabold uppercase tracking-tight">
            {personalInfo.fullName}
          </h1>
          <p className="mt-1 text-[13px] font-semibold tracking-wide opacity-85">
            {personalInfo.role}
          </p>
        </header>

        <main className="flex-1 space-y-4 px-8 py-7">
          {orderedMain.map((key) => renderMainChronologySection(key, data, palette))}
        </main>
      </div>
    </article>
  );
}

/**
 * 8. FramedHeaderBoxEngine: Crisp framed header block with subtle border box,
 * optional photo, and structured 2-column executive/corporate layout.
 */
export function FramedHeaderBoxEngine({
  data,
  preset,
  palette,
}: EngineRenderProps) {
  const { personalInfo, skills, education, sectionOrder } = data;
  const contacts = collectContacts(data);
  const mainKeys = orderSections(sectionOrder).filter(
    (k) => k === "summary" || k === "experience" || k === "projects"
  );

  return (
    <article
      className="flex min-h-[1123px] w-[794px] flex-col bg-white p-8"
      style={getFontStyle(preset.typography)}
    >
      <div
        className="flex flex-1 flex-col border-2 p-6"
        style={{ borderColor: `${palette.primary}30` }}
      >
        <header
          className="flex items-center justify-between gap-5 border-2 px-6 py-5"
          style={{
            borderColor: palette.primary,
            backgroundColor: palette.headerBg,
          }}
        >
          <div className="flex items-center gap-4">
            {preset.showPhoto && (
              <ProfileAvatar
                avatarUrl={personalInfo.avatarUrl}
                fullName={personalInfo.fullName}
                palette={palette}
                size={74}
                square
              />
            )}
            <div>
              <h1 className="text-[24px] font-extrabold uppercase tracking-wider text-[#0F172A]">
                {personalInfo.fullName}
              </h1>
              <p
                className="mt-0.5 text-[12px] font-bold uppercase tracking-widest"
                style={{ color: palette.primary }}
              >
                {personalInfo.role}
              </p>
            </div>
          </div>

          <div className="max-w-[230px] text-right text-[10.5px] leading-relaxed text-slate-600">
            {contacts.map((c, idx) => (
              <p key={idx} className="truncate">
                {c}
              </p>
            ))}
          </div>
        </header>

        <div className="mt-6 grid flex-1 grid-cols-[215px_1fr] gap-6">
          <aside className="space-y-5 border-r border-slate-200 pr-5">
            {skills.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-[10.5px] font-extrabold uppercase tracking-[0.14em]"
                  style={{ color: palette.primary }}
                >
                  Expertise
                </h2>
                {skills.map((sg) => (
                  <div key={sg.id} className="text-[10.8px]">
                    <p className="font-bold text-[#0F172A]">{sg.category}</p>
                    <p className="text-slate-600">{sg.items.join(" · ")}</p>
                  </div>
                ))}
              </section>
            )}

            {education.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-[10.5px] font-extrabold uppercase tracking-[0.14em]"
                  style={{ color: palette.primary }}
                >
                  Education
                </h2>
                {education.map((edu) => (
                  <div key={edu.id} className="text-[10.8px]">
                    <p className="font-bold text-[#0F172A]">{edu.degree}</p>
                    <p className="text-slate-600">{edu.institution}</p>
                    <p className="font-mono text-[9.5px] text-slate-400">
                      {edu.startDate} – {edu.endDate}
                    </p>
                  </div>
                ))}
              </section>
            )}
          </aside>

          <main className="space-y-4">
            {mainKeys.map((key) => renderMainChronologySection(key, data, palette))}
          </main>
        </div>
      </div>
    </article>
  );
}
