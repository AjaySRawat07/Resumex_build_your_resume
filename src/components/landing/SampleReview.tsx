import { Check } from "lucide-react";
import { ATS_CHECKER_SAMPLE_PREVIEW } from "@/config/sample-data";

import { Waves } from "@/components/shared/Waves";

export function SampleReview() {
  const score = ATS_CHECKER_SAMPLE_PREVIEW.overallScore;
  return (
    <figure
      className="sample-review"
      role="img"
      aria-label={`Sample review. ATS score ${score}. Cutting page load time by 44% shows measurable impact.`}
    >
      <div aria-hidden>
        <Waves />
        <div className="sample-label absolute top-[5%] left-[6%] flex items-center gap-[1.5cqw] text-[2.35cqw] font-bold text-white">
          <span className="size-[1.5cqw] rounded-full bg-(--highlight)" /> Sample review
        </div>
        <div className="sample-paper">
          <strong className="text-[4.65cqw] tracking-[-.05em]">Rohan Deshmukh</strong>
          <p className="text-[2.4cqw] font-bold text-[#234ced]">Full-Stack Engineer</p>
          <p className="my-[2cqw] text-[#53627a]">Bengaluru, India　 /　 rohan@example.com</p>
          <hr className="my-[3cqw] border-[#dae1ef]" />
          <strong className="tracking-widest text-[#234ced]">EXPERIENCE</strong>
          <div className="my-[1.2cqw] flex items-center justify-between">
            <strong className="text-[2.2cqw]">Software Engineer</strong>
            <span className="text-[#53627a]">2024 – Present</span>
          </div>
          CloudVault Systems
          <ul className="mt-[2cqw] list-disc space-y-[2cqw] pl-[2.5cqw] text-[2.15cqw] leading-relaxed">
            <li>
              Moved document views to Next.js,{" "}
              <mark className="bg-(--highlight) text-inherit">
                cutting median page load time by 44%.
              </mark>
            </li>
            <li>Built 18 reusable React components across four client portals.</li>
          </ul>
          <hr className="my-[2cqw] border-[#dae1ef]" />
          <strong className="tracking-widest text-[#234ced]">SKILLS</strong>
          <p className="mt-[1cqw]">TypeScript　 React　 PostgreSQL</p>
        </div>
        <div className="sample-callout top-[10%] right-[5.5%] bg-white text-[#101d37]">
          <div className="relative grid size-[8.8cqw] place-items-center text-[3.3cqw] font-bold">
            <svg viewBox="0 0 56 56" fill="none" strokeWidth="5" className="absolute inset-0">
              <circle cx="28" cy="28" r="25" stroke="#dcf3e9" />
              <circle
                cx="28"
                cy="28"
                r="25"
                pathLength="100"
                strokeDasharray={`${score} 100`}
                strokeLinecap="round"
                stroke="#057854"
                transform="rotate(-90 28 28)"
              />
            </svg>
            {score}
          </div>
          <div>
            <strong>ATS score</strong>
            <p className="text-[2cqw] text-[#53627a]">Strong match</p>
          </div>
        </div>
        <div className="sample-callout bottom-[5%] left-[6%] bg-(--navy) text-white">
          <span className="grid size-[6.5cqw] place-items-center rounded-full bg-(--highlight) text-[#101d37]">
            <Check className="size-[4cqw]" />
          </span>
          <div>
            <strong>Clear impact</strong>
            <p className="text-[2.15cqw] text-blue-100">
              The 44% drop shows a measurable result.
            </p>
          </div>
        </div>
      </div>
    </figure>
  );
}
