import { render, screen, within } from "@testing-library/react";
import { SocialReview } from "../SocialReview";

test("renders enabled profile review link in navigation mode", () => {
  render(<SocialReview navigation />);
  const link = screen.getByRole("link", { name: /Profile review/i });
  expect(link).toHaveAttribute("href", "/profile-review");
  expect(screen.queryByText(/Coming Soon/i)).toBeNull();
});

test("renders enabled profile review card linking to /profile-review", () => {
  render(<SocialReview />);
  const region = screen.getByRole("region", {
    name: /Social Profile Review \(LinkedIn & Naukri\)/,
  });
  expect(region).not.toHaveAttribute("aria-disabled");
  expect(within(region).queryByText(/Coming Soon/i)).toBeNull();
  const cta = within(region).getByRole("link", {
    name: /Open Profile review/i,
  });
  expect(cta).toHaveAttribute("href", "/profile-review");
  expect(within(region).getAllByRole("listitem")).toHaveLength(3);
});
