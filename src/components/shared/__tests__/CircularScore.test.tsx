import { render, screen } from "@testing-library/react";

jest.mock("framer-motion", () => ({
  useReducedMotion: () => true,
  animate: jest.fn(() => ({ stop: jest.fn() })),
}));

import { CircularScore } from "@/components/shared/CircularScore";
import { ScoreRing } from "@/components/shared/ScoreRing";
import { Input } from "@/components/ui/input";

describe("ScoreRing & CircularScore", () => {
  it("renders honest unscored state when score is null", () => {
    render(<ScoreRing score={null} size="sm" />);
    expect(screen.getByText("Not scored yet")).toBeInTheDocument();
  });

  it("renders the large score ring with clamped percentage and label", () => {
    render(<CircularScore score={86} label="Strong match" size="lg" />);
    expect(screen.getByText("86")).toBeInTheDocument();
    expect(screen.getByText("/100")).toBeInTheDocument();
    expect(screen.getByText("Strong match")).toBeInTheDocument();
  });

  it("clamps out-of-range scores and renders compact sm badge", () => {
    render(<CircularScore score={140} size="sm" />);
    expect(screen.getByText(/ATS Match:/)).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
  });
});

describe("Input accessibility contract", () => {
  it("links label via htmlFor/id and announces error via aria-describedby", () => {
    render(
      <Input
        label="Portfolio URL"
        defaultValue="http://example.com"
        error="Use an https:// URL."
      />
    );
    const input = screen.getByLabelText("Portfolio URL");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Use an https:// URL.");
  });
});
