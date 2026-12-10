import type { ResumeSectionKey } from "@/types/resume";
import {
  HighlightedBullet,
  HighlightedText,
} from "../HighlightContext";
import type { EngineRenderProps } from "../types";
import {
  collectContacts,
  getFontStyle,
  orderSections,
  SkillProficiencyBar,
} from "./shared";

/**
 * 1. SingleClassicEngine: Clean 1-column ATS-first layout supporting serif
 * centered (Harvard style) or crisp left-aligned sans with colored rules.
 */
export function SingleClassicEngine({
  data,
  preset,
  palette,
}: EngineRenderProps) {
  const { personalInfo, summary, experience, projects, education, skills, sectionOrder } =
    data;
  const contacts = collectContacts(data);
  const isCenteredHeader = preset.typography === "serif";
  const ordered = orderSections(sectionOrder);

  const renderSection = (key: ResumeSectionKey) => {
    const headingStyle = {
      borderColor: palette.primary,
      color: palette.primary,
    };

    switch (key) {
      case "summary":
        if (!summary) return null;
        return (
          <section key="summary" className="space-y-1.5">
            <h2
              className="border-b pb-1 text-[12px] font-bold uppercase tracking-[0.14em]"
              style={headingStyle}
            >
              Professional Summary
            </h2>
            <p className="text-[12px] leading-[1.55]" style={{ color: palette.text }}>
              <HighlightedText text={summary} />
            </p>
          </section>
        );

      case "experience":
        if (!experience.length) return null;
        return (
          <section key="experience" className="space-y-2.5">
            <h2
              className="border-b pb-1 text-[12px] font-bold uppercase tracking-[0.14em]"
              style={headingStyle}
            >
              Experience
            </h2>
            <div className="space-y-3">
              {experience.map((exp) => (
                <div key={exp.id} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[13px] font-bold text-[#0F172A]">
                      {exp.role}{" "}
                      <span className="font-semibold text-slate-600">
                        — {exp.company}
                      </span>
                    </p>
                    <span className="shrink-0 text-[11px] font-medium text-slate-500">
                      {exp.startDate} – {exp.endDate}
                      {exp.location ? ` · ${exp.location}` : ""}
                    </span>
                  </div>
                  <ul className="space-y-0.5 pl-4 text-[11.8px] leading-[1.5]">
                    {exp.bullets.map((b, i) => (
                      <li
                        key={i}
                        className="list-disc"
                        style={{ color: palette.text }}
                      >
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
          <section key="projects" className="space-y-2.5">
            <h2
              className="border-b pb-1 text-[12px] font-bold uppercase tracking-[0.14em]"
              style={headingStyle}
            >
              Projects
            </h2>
            <div className="space-y-2.5">
              {projects.map((proj) => (
                <div key={proj.id} className="space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[12.5px] font-bold text-[#0F172A]">
                      {proj.name}
                      {proj.techStack && (
                        <span
                          className="ml-2 font-mono text-[10.5px] font-medium"
                          style={{ color: palette.primary }}
                        >
                          ({proj.techStack})
                        </span>
                      )}
                    </p>
                    {proj.link && (
                      <span className="font-mono text-[10.5px] text-slate-500">
                        {proj.link}
                      </span>
                    )}
                  </div>
                  <ul className="space-y-0.5 pl-4 text-[11.5px] leading-[1.48]">
                    {proj.bullets.map((b, i) => (
                      <li
                        key={i}
                        className="list-disc"
                        style={{ color: palette.text }}
                      >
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
                      </li>
                    ))}
                  </ul>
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
              className="border-b pb-1 text-[12px] font-bold uppercase tracking-[0.14em]"
              style={headingStyle}
            >
              Education
            </h2>
            {education.map((edu) => (
              <div key={edu.id} className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-bold text-[#0F172A]">
                    {edu.institution}
                  </p>
                  <p className="text-[11.5px]" style={{ color: palette.text }}>
                    {edu.degree}
                    {edu.field ? ` in ${edu.field}` : ""}
                    {edu.gpa ? ` · GPA: ${edu.gpa}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-slate-500">
                  {edu.startDate} – {edu.endDate}
                </span>
              </div>
            ))}
          </section>
        );

      case "skills":
        if (!skills.length) return null;
        return (
          <section key="skills" className="space-y-1.5">
            <h2
              className="border-b pb-1 text-[12px] font-bold uppercase tracking-[0.14em]"
              style={headingStyle}
            >
              Technical Skills
            </h2>
            <div className="space-y-1 text-[11.5px]" style={{ color: palette.text }}>
              {skills.map((group) => (
                <p key={group.id}>
                  <span className="font-bold text-[#0F172A]">
                    {group.category}:{" "}
                  </span>
                  {group.items.join(" · ")}
                </p>
              ))}
            </div>
          </section>
        );
    }
  };

  return (
    <article
      className="flex min-h-[1123px] w-[794px] flex-col bg-white px-11 py-10 text-[#0F172A]"
      style={getFontStyle(preset.typography)}
    >
      <header
        className={
          isCenteredHeader
            ? "border-b-2 pb-4 text-center"
            : "border-b pb-4 text-left"
        }
        style={{ borderColor: palette.primary }}
      >
        <h1 className="text-[28px] font-bold tracking-tight text-[#0F172A]">
          {personalInfo.fullName || "Candidate Name"}
        </h1>
        {personalInfo.role && (
          <p
            className="mt-0.5 text-[13.5px] font-semibold"
            style={{ color: palette.primary }}
          >
            {personalInfo.role}
          </p>
        )}
        <p className="mt-2 text-[11px] text-slate-600">
          {contacts.join("  |  ")}
        </p>
      </header>

      <div className="mt-5 space-y-4">{ordered.map((key) => renderSection(key))}</div>
    </article>
  );
}

/**
 * 6. DeveloperCompactEngine: Dense 1-page cobalt/slate technical layout with
 * categorized tech cards, project stack tags, and GitHub links.
 */
export function DeveloperCompactEngine({
  data,
  preset,
  palette,
}: EngineRenderProps) {
  const { personalInfo, summary, experience, projects, education, skills, sectionOrder } =
    data;
  const contacts = collectContacts(data);
  const ordered = orderSections(sectionOrder, ["summary", "skills"]);

  const SectionLabel = ({ title }: { title: string }) => (
    <div className="flex items-center gap-2">
      <span
        className="h-3.5 w-1 rounded-full"
        style={{ backgroundColor: palette.primary }}
      />
      <h2 className="text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-[#0F172A]">
        {title}
      </h2>
    </div>
  );

  const renderSection = (key: ResumeSectionKey) => {
    switch (key) {
      case "summary":
        if (!summary) return null;
        return (
          <section key="summary" className="space-y-1.5">
            <SectionLabel title="Engineering Summary" />
            <p className="text-[11.8px] leading-[1.5]" style={{ color: palette.text }}>
              {summary}
            </p>
          </section>
        );

      case "skills":
        if (!skills.length) return null;
        return (
          <section key="skills" className="space-y-2">
            <SectionLabel title="Tech Stack" />
            <div className="grid grid-cols-3 gap-2.5">
              {skills.map((group) => (
                <div
                  key={group.id}
                  className="rounded-lg border px-3 py-2"
                  style={{
                    backgroundColor: palette.secondary,
                    borderColor: `${palette.primary}28`,
                  }}
                >
                  <p
                    className="text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: palette.primary }}
                  >
                    {group.category}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-slate-700">
                    {group.items.join(" · ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        );

      case "experience":
        if (!experience.length) return null;
        return (
          <section key="experience" className="space-y-2.5">
            <SectionLabel title="Experience" />
            <div className="space-y-3">
              {experience.map((exp) => (
                <div key={exp.id} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[13px] font-bold text-[#0F172A]">
                      {exp.role}{" "}
                      <span
                        className="font-semibold"
                        style={{ color: palette.primary }}
                      >
                        @ {exp.company}
                      </span>
                    </p>
                    <span className="font-mono text-[10.5px] text-slate-500">
                      {exp.startDate} – {exp.endDate}
                    </span>
                  </div>
                  <ul className="space-y-0.5 text-[11.5px] leading-[1.48]">
                    {exp.bullets.map((b, i) => (
                      <li
                        key={i}
                        className="flex gap-2"
                        style={{ color: palette.text }}
                      >
                        <span style={{ color: palette.primary }}>›</span>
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
            <SectionLabel title="Selected Projects" />
            <div className="grid grid-cols-2 gap-2.5">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-lg border border-slate-200 bg-white p-2.5"
                >
                  <p className="text-[12px] font-bold text-[#0F172A]">
                    {proj.name}
                  </p>
                  {proj.techStack && (
                    <p
                      className="font-mono text-[10px] font-semibold"
                      style={{ color: palette.primary }}
                    >
                      {proj.techStack}
                    </p>
                  )}
                  <ul className="mt-1 space-y-0.5 text-[10.8px] leading-snug text-slate-600">
                    {proj.bullets.slice(0, 2).map((b, i) => (
                      <li key={i}>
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
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        );

      case "education":
        if (!education.length) return null;
        return (
          <section key="education" className="space-y-1.5">
            <SectionLabel title="Education" />
            {education.map((edu) => (
              <div
                key={edu.id}
                className="flex items-baseline justify-between text-[11.5px]"
              >
                <p className="font-semibold text-[#0F172A]">
                  {edu.degree} —{" "}
                  <span className="font-normal text-slate-600">
                    {edu.institution}
                  </span>
                </p>
                <span className="font-mono text-[10.5px] text-slate-500">
                  {edu.startDate} – {edu.endDate}
                  {edu.gpa ? ` · ${edu.gpa}` : ""}
                </span>
              </div>
            ))}
          </section>
        );
    }
  };

  return (
    <article
      className="flex min-h-[1123px] w-[794px] flex-col bg-white px-9 py-8 text-[#0F172A]"
      style={getFontStyle(preset.typography)}
    >
      <header
        className="flex items-start justify-between gap-4 border-b-2 pb-4"
        style={{ borderColor: palette.primary }}
      >
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-[#0F172A]">
            {personalInfo.fullName}
          </h1>
          <p
            className="text-[13px] font-bold"
            style={{ color: palette.primary }}
          >
            {personalInfo.role}
          </p>
        </div>
        <div className="max-w-[330px] text-right font-mono text-[10px] leading-relaxed text-slate-600">
          {contacts.join(" · ")}
        </div>
      </header>

      <div className="mt-4 space-y-4">{ordered.map((key) => renderSection(key))}</div>
    </article>
  );
}

/**
 * 7. InfographicCleanEngine: Minimal 1-column infographic layout pairing
 * summary narrative, crisp skill bars, and chronological achievements.
 */
export function InfographicCleanEngine({
  data,
  preset,
  palette,
}: EngineRenderProps) {
  const { personalInfo, summary, experience, projects, education, skills, sectionOrder } =
    data;
  const contacts = collectContacts(data);
  const ordered = orderSections(sectionOrder, ["summary", "skills"]);

  const renderSection = (key: ResumeSectionKey) => {
    switch (key) {
      case "summary":
        if (!summary) return null;
        return (
          <section
            key="summary"
            className="rounded-xl border px-4 py-3"
            style={{
              backgroundColor: palette.secondary,
              borderColor: `${palette.primary}22`,
            }}
          >
            <h2
              className="text-[10.5px] font-extrabold uppercase tracking-[0.15em]"
              style={{ color: palette.primary }}
            >
              Profile Overview
            </h2>
            <p className="mt-1 text-[11.8px] leading-[1.55]" style={{ color: palette.text }}>
              {summary}
            </p>
          </section>
        );

      case "skills":
        if (!skills.length) return null;
        return (
          <section key="skills" className="space-y-2">
            <h2
              className="border-b border-slate-200 pb-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
              style={{ color: palette.primary }}
            >
              Core Skills
            </h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
              {skills.map((group) => (
                <div key={group.id} className="space-y-1">
                  {typeof group.level === "number" ? (
                    <SkillProficiencyBar
                      label={`${group.category} — ${group.items.slice(0, 3).join(", ")}`}
                      percent={group.level}
                      color={palette.primary}
                    />
                  ) : (
                    <div className="space-y-1">
                      <p
                        className="text-[10.5px] font-bold"
                        style={{ color: palette.primary }}
                      >
                        {group.category}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {group.items.map((item) => (
                          <span
                            key={item}
                            className="rounded-md border px-1.5 py-0.5 text-[10px] font-medium"
                            style={{
                              backgroundColor: palette.secondary,
                              borderColor: `${palette.primary}25`,
                              color: palette.text,
                            }}
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        );

      case "experience":
        if (!experience.length) return null;
        return (
          <section key="experience" className="space-y-2.5">
            <h2
              className="border-b border-slate-200 pb-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
              style={{ color: palette.primary }}
            >
              Work Experience
            </h2>
            <div className="space-y-3">
              {experience.map((exp) => (
                <div key={exp.id} className="space-y-1">
                  <div className="flex items-baseline justify-between">
                    <p className="text-[13px] font-bold text-[#0F172A]">
                      {exp.role} ·{" "}
                      <span className="font-semibold text-slate-600">
                        {exp.company}
                      </span>
                    </p>
                    <span className="font-mono text-[10.5px] text-slate-500">
                      {exp.startDate} – {exp.endDate}
                    </span>
                  </div>
                  <ul className="space-y-0.5 pl-4 text-[11.5px] leading-[1.5]">
                    {exp.bullets.map((b, i) => (
                      <li key={i} className="list-disc" style={{ color: palette.text }}>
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
              style={{ color: palette.primary }}
            >
              Key Projects
            </h2>
            {projects.map((proj) => (
              <div key={proj.id} className="text-[11.5px]">
                <p className="font-bold text-[#0F172A]">
                  {proj.name}{" "}
                  <span className="font-normal text-slate-500">
                    ({proj.techStack})
                  </span>
                </p>
                {proj.bullets[0] && (
                  <p className="text-slate-600">
                    •{" "}
                    <HighlightedBullet
                      text={proj.bullets[0]}
                      target={{
                        section: "projects",
                        itemId: proj.id,
                        bulletIndex: 0,
                        text: proj.bullets[0],
                        roleOrProject: proj.name,
                      }}
                    />
                  </p>
                )}
              </div>
            ))}
          </section>
        );

      case "education":
        if (!education.length) return null;
        return (
          <section key="education" className="space-y-1.5">
            <h2
              className="border-b border-slate-200 pb-1 text-[11px] font-extrabold uppercase tracking-[0.14em]"
              style={{ color: palette.primary }}
            >
              Education
            </h2>
            {education.map((edu) => (
              <div key={edu.id} className="flex justify-between text-[11.5px]">
                <span className="font-semibold text-[#0F172A]">
                  {edu.degree} — {edu.institution}
                </span>
                <span className="font-mono text-[10.5px] text-slate-500">
                  {edu.startDate} – {edu.endDate}
                </span>
              </div>
            ))}
          </section>
        );
    }
  };

  return (
    <article
      className="flex min-h-[1123px] w-[794px] flex-col bg-white px-10 py-9 text-[#0F172A]"
      style={getFontStyle(preset.typography)}
    >
      <header className="border-b border-slate-200 pb-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-extrabold tracking-tight text-[#0F172A]">
              {personalInfo.fullName}
            </h1>
            <p className="text-[13px] font-semibold" style={{ color: palette.primary }}>
              {personalInfo.role}
            </p>
          </div>
          <p className="max-w-[290px] text-right text-[10.5px] leading-relaxed text-slate-500">
            {contacts.join(" · ")}
          </p>
        </div>
      </header>

      <div className="mt-5 space-y-4">{ordered.map((key) => renderSection(key))}</div>
    </article>
  );
}
