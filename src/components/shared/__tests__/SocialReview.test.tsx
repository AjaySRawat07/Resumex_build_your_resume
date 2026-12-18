import { render, screen, within } from "@testing-library/react";
import { SocialReview } from "../SocialReview";

test.each([true, false])(
  "social review is disabled (navigation %s)",
  (navigation) => {
    render(<SocialReview navigation={navigation} />);
    const group = screen.getByRole("group", {
      name: /Social Profile Review & Rating \(LinkedIn, Naukri\)/,
    });
    expect(group).toHaveAttribute("aria-disabled", "true");
    expect(within(group).getByText("Coming Soon")).toBeVisible();
    expect(group.querySelector("a,button,[tabindex]")).toBeNull();
    if (!navigation)
      expect(within(group).getAllByRole("listitem")).toHaveLength(3);
  }
);
