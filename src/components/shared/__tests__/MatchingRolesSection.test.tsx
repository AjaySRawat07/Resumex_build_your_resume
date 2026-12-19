import { fireEvent, render, screen } from "@testing-library/react";
import { MatchingRolesSection } from "@/components/shared/MatchingRolesSection";
import type { RecommendedRole } from "@/server/ai/role-matcher";

const MOCK_ROLES: RecommendedRole[] = [
  {
    id: "frontend-developer",
    title: "Frontend Developer",
    matchScore: 84,
    summary:
      'You have strong expertise in React and Next.js, demonstrated by "Engineered 15+ reusable React components and cut load time by 40%" across production web apps.',
    matchedSkills: ["React", "Next.js", "TypeScript"],
    targetJobDescription: "Frontend Developer building React and Next.js apps.",
  },
  {
    id: "backend-developer",
    title: "Backend Developer",
    matchScore: 76,
    summary: "Short backend summary.",
    matchedSkills: ["Node.js", "PostgreSQL"],
    targetJobDescription: "Backend Developer building Node.js APIs.",
  },
];

describe("MatchingRolesSection", () => {
  it("renders matching roles, blurs scores when logged out, expands summaries, and triggers evaluation", () => {
    const onEvaluateRole = jest.fn();
    render(
      <MatchingRolesSection
        roles={MOCK_ROLES}
        isSignedIn={false}
        onEvaluateRole={onEvaluateRole}
      />
    );

    expect(
      screen.getByRole("heading", {
        name: "Other Roles That Match Your Experience",
      })
    ).toBeInTheDocument();
    expect(screen.getByText("Frontend Developer")).toBeInTheDocument();
    expect(screen.getByText("Backend Developer")).toBeInTheDocument();

    // Locked gauge aria-label when signed out
    expect(
      screen.getByLabelText(/Frontend Developer match score locked/i)
    ).toBeInTheDocument();

    // Expand truncated summary with "more..."
    const moreBtn = screen.getByRole("button", { name: "more..." });
    fireEvent.click(moreBtn);
    expect(
      screen.getByRole("button", { name: "show less" })
    ).toBeInTheDocument();
    expect(screen.getByText("TypeScript")).toBeInTheDocument();

    // Clicking CTA calls handler with exact role
    const ctaButtons = screen.getAllByRole("button", {
      name: /Get Resume Score and Evaluation/i,
    });
    fireEvent.click(ctaButtons[0]);
    expect(onEvaluateRole).toHaveBeenCalledWith(MOCK_ROLES[0]);
  });

  it("shows unlocked match scores when signed in", () => {
    render(
      <MatchingRolesSection
        roles={MOCK_ROLES}
        isSignedIn={true}
        onEvaluateRole={jest.fn()}
      />
    );
    expect(
      screen.getByLabelText(/Frontend Developer estimated match score 84 percent/i)
    ).toBeInTheDocument();
  });
});
