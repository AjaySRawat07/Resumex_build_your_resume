import {
  getOnboardingRecommendation,
  inferPersonaKey,
} from "@/store/useGuestResumeStore";

describe("inferPersonaKey", () => {
  it("routes all 5 personas accurately", () => {
    expect(inferPersonaKey("Senior Frontend Engineer")).toBe("frontend-engineer");
    expect(inferPersonaKey("React UI/UX Developer")).toBe("frontend-engineer");
    expect(inferPersonaKey("Backend Node.js Engineer")).toBe("backend-developer");
    expect(inferPersonaKey("API Platform Developer")).toBe("backend-developer");
    expect(inferPersonaKey("Product Manager")).toBe("product-manager");
    expect(inferPersonaKey("Technical PM")).toBe("product-manager");
    expect(inferPersonaKey("Data Analyst")).toBe("data-analyst");
    expect(inferPersonaKey("BI Developer")).toBe("data-analyst");
    expect(inferPersonaKey("Full Stack Software Engineer")).toBe(
      "fullstack-engineer"
    );
  });

  it("does not misclassify substring matches like Web Development as PM", () => {
    expect(inferPersonaKey("Web Development Engineer")).toBe(
      "fullstack-engineer"
    );
    expect(inferPersonaKey("Deployment Engineer")).toBe("fullstack-engineer");
  });
});

describe("getOnboardingRecommendation", () => {
  it("prioritizes education and projects for students and entry-level roles", () => {
    const rec = getOnboardingRecommendation("first-job", "entry");
    expect(rec.templateId).toBe("sage-peach-student");
    expect(rec.sectionOrder[0]).toBe("education");
    expect(rec.sectionOrder[1]).toBe("projects");
  });

  it("prioritizes summary and skills for career switchers", () => {
    const rec = getOnboardingRecommendation("career-switch", "mid");
    expect(rec.templateId).toBe("bw-infographic-bars");
    expect(rec.sectionOrder.slice(0, 2)).toEqual(["summary", "skills"]);
  });

  it("recommends executive and senior templates for senior/lead profiles", () => {
    expect(getOnboardingRecommendation("freelance-exec", "lead").templateId).toBe(
      "charcoal-dark-sidebar"
    );
    expect(getOnboardingRecommendation("next-job", "senior").templateId).toBe(
      "cobalt-developer-pro"
    );
    expect(getOnboardingRecommendation("next-job", "mid").templateId).toBe(
      "white-minimalist-timeline"
    );
  });
});
