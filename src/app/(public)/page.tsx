import type { Metadata } from "next";
import { buildResumixMetadata, getAppBaseUrl } from "@/lib/seo";
import { HeroActions, RewriteExample } from "@/components/landing/HeroWorkbenchClient";
import { SampleReview } from "@/components/landing/SampleReview";
import { LazyHomeTemplateShowcase } from "@/components/landing/LazyHomeTemplateShowcase";
import { TEMPLATE_REGISTRY } from "@/components/templates/registry";
import "@/components/landing/home.css";

const description =
  "Check your resume against a job description, improve your bullet points and build a tailored PDF with 20 resume templates.";

export const metadata: Metadata = buildResumixMetadata({
  title: "Resumix — Resume builder and ATS checker",
  description,
  path: "/",
});

export default function HomePage() {
  const software = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Resumix",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: getAppBaseUrl(),
    description,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    featureList: ["Resume checks", "Job matching", "Resume templates", "PDF export"],
    author: {
      "@type": "Person",
      name: "Ajay Singh Rawat",
      url: "https://github.com/AjaySRawat07",
      sameAs: ["https://github.com/AjaySRawat07", "https://linkedin.com/in/engineer-ajay"],
    },
  };

  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(software) }}
      />
      <section className="bg-surface">
        <div className="home-width home-hero">
          <div>
            <h1>
              A sharper resume
              <br />
              for your{" "}
              <em className="relative inline-block font-display font-semibold text-accent-ink">
                next role.
                <svg
                  aria-hidden
                  viewBox="0 0 280 16"
                  className="absolute inset-x-0 bottom-0 w-full fill-current"
                >
                  <path d="M0 16Q134 -10 280 10Q134 3 0 16" />
                </svg>
              </em>
            </h1>
            <p className="mt-6 max-w-[465px] text-base leading-relaxed text-ink-muted sm:text-xl sm:leading-relaxed">
              Find missing keywords and turn vague bullet points into clear achievements.
            </p>
            <HeroActions />
          </div>
          <SampleReview />
        </div>
      </section>
      <section id="templates" className="home-width py-10 md:py-12">
        <LazyHomeTemplateShowcase total={TEMPLATE_REGISTRY.length} />
      </section>
      <section id="how-it-works" className="bg-surface">
        <div className="home-width grid items-center gap-8 py-12 md:grid-cols-2 md:py-20">
          <div>
            <h2 className="text-3xl sm:text-[32px]">How it works</h2>
            <ol className="mt-6 space-y-4">
              {[
                "Upload your resume or paste the text.",
                "Add a job description to check your match.",
                "Review suggestions and choose what to change.",
              ].map((step, i) => (
                <li key={step} className="flex items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-tint text-sm font-bold text-accent-ink">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
          <RewriteExample />
        </div>
      </section>
    </main>
  );
}
