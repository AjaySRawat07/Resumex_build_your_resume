import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ProfileReviewClient } from "../ProfileReviewClient";

jest.mock("@/components/layout/Navbar", () => ({
  Navbar: () => <header>Mock Navbar</header>,
}));
jest.mock("@/components/dashboard/AccountSettings", () => ({
  AccountSettings: () => null,
}));
jest.mock("@/components/providers/AppProviders", () => ({
  useClerkMounted: () => false,
}));
jest.mock("@/components/shared/AiFeedback", () => ({
  AiFeedback: ({ area }: { area: string }) => <button type="button">Feedback: {area}</button>,
}));

const mockFetch = jest.fn();

beforeEach(() => {
  mockFetch.mockReset();
  global.fetch = mockFetch as unknown as typeof fetch;
});

test("ignores late AI responses after switching platform or editing draft", async () => {
  let resolveSlow!: (value: unknown) => void;
  mockFetch.mockReturnValueOnce(
    new Promise((resolve) => {
      resolveSlow = resolve;
    })
  );

  render(<ProfileReviewClient savedResumes={[]} />);

  // Open AI panel and request LinkedIn edits
  fireEvent.click(screen.getByRole("button", { name: /^Suggest edits$/i }));
  fireEvent.click(screen.getByRole("button", { name: /Get AI edit suggestions/i }));

  // Switch to Naukri while LinkedIn AI request is still pending
  fireEvent.click(screen.getByRole("button", { name: "Naukri" }));
  expect(screen.getByText(/Paste & edit Naukri sections/i)).toBeVisible();

  // Resolve the stale LinkedIn AI response
  resolveSlow({
    ok: true,
    status: 200,
    json: async () => ({
      requestId: "late-1",
      rejectedCount: 0,
      suggestions: [
        {
          id: "ai-late-headline",
          section: "headline",
          title: "STALE LINKEDIN TITLE",
          before: "Software developer",
          after: "Frontend Developer | React",
          reason: "Late response.",
          evidence: "React",
          source: "ai",
          fingerprint: "headline:old",
        },
      ],
    }),
  });

  await waitFor(() => {
    expect(screen.queryByText("STALE LINKEDIN TITLE")).toBeNull();
  });
});

test("applies, recalculates 65 -> 80, undoes back to 65, and offers manual fallback on clipboard denial", async () => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: jest.fn().mockRejectedValue(new Error("Permission denied")),
    },
  });

  render(<ProfileReviewClient savedResumes={[]} />);

  expect(screen.getByText("65")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Apply change" }));
  expect(screen.getByText("80")).toBeVisible();

  // Undo restores original score 65
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(screen.getByText("65")).toBeVisible();

  // Clipboard denial opens manual copy box with section text
  const copyButtons = screen.getAllByRole("button", { name: /Copy section/i });
  fireEvent.click(copyButtons[0]);
  const fallbackBox = await screen.findByLabelText(/Manual copy text for Headline/i);
  expect(fallbackBox).toHaveValue("Software developer");
});
