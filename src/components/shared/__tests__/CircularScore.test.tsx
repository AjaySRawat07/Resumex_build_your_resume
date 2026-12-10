import { render, screen } from "@testing-library/react";

jest.mock("framer-motion", () => ({
  useReducedMotion: () => true,
  animate: jest.fn(() => ({ stop: jest.fn() })),
}));

import { CircularScore } from "@/components/shared/CircularScore";

describe("CircularScore", () => {
  it("renders the large score ring with clamped percentage and label", () => {
    render(<CircularScore score={86} label="Strong Match" size="lg" />);
    expect(screen.getByText("86")).toBeInTheDocument();
    expect(screen.getByText("/100")).toBeInTheDocument();
    expect(screen.getByText("Strong Match")).toBeInTheDocument();
  });

  it("clamps out-of-range scores and renders compact sm badge", () => {
    render(<CircularScore score={140} size="sm" />);
    expect(screen.getByText(/ATS Match:/)).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
  });
});
