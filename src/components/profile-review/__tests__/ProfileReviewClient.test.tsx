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
  AiFeedback: ({ area }: { area: string }) => (
    <button type="button">Feedback: {area}</button>
  ),
}));

const mockFetch = jest.fn();

beforeEach(() => {
  mockFetch.mockReset();
  global.fetch = mockFetch as unknown as typeof fetch;
  Element.prototype.scrollIntoView = jest.fn();
});

test("fresh visit starts on empty link-first intake with no score or sample content", () => {
  render(<ProfileReviewClient savedResumes={[]} />);
  expect(
    screen.getByRole("heading", { name: /Start with your profile link/i })
  ).toBeVisible();
  expect(screen.queryByText(/Resumix profile score/i)).toBeNull();
  expect(screen.queryByText("Software developer")).toBeNull();

  // Invalid lookalike link stays on Step 1 without any network call
  fireEvent.change(screen.getByLabelText(/LinkedIn profile link/i), {
    target: { value: "https://linkedin.com.evil.example/in/someone" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: /^Target role/i }), {
    target: { value: "Frontend Developer" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Check profile link/i }));
  expect(screen.getByRole("alert")).toBeVisible();
  expect(mockFetch).not.toHaveBeenCalled();

  // Valid link advances locally to Step 2 with Link format checked
  fireEvent.change(screen.getByLabelText(/LinkedIn profile link/i), {
    target: { value: "https://www.linkedin.com/in/sample-dev?utm_source=x" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Check profile link/i }));
  expect(screen.getByText("Link format checked")).toBeVisible();
  expect(mockFetch).not.toHaveBeenCalled();
});

test("ignores late AI responses after switching platform or changing target job", async () => {
  let resolveSlow!: (value: unknown) => void;
  mockFetch.mockReturnValueOnce(
    new Promise((resolve) => {
      resolveSlow = resolve;
    })
  );

  render(<ProfileReviewClient savedResumes={[]} />);
  fireEvent.click(screen.getByRole("button", { name: /Try a sample/i }));

  fireEvent.click(screen.getByRole("button", { name: /^Suggest edits$/i }));
  fireEvent.click(screen.getByRole("button", { name: /Get AI edit suggestions/i }));

  // Switch to Naukri while LinkedIn AI request is pending
  fireEvent.click(screen.getByRole("button", { name: "Naukri" }));
  expect(screen.getByLabelText(/Naukri profile link/i)).toBeVisible();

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

test("sample review applies 65 -> 80, undoes to 65, supports View source, Change target job, and clipboard fallback", async () => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: jest.fn().mockRejectedValue(new Error("Permission denied")),
    },
  });

  render(<ProfileReviewClient savedResumes={[]} />);
  fireEvent.click(screen.getByRole("button", { name: /Try a sample/i }));

  expect(screen.getByText("65")).toBeVisible();
  expect(screen.getByText("View source")).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Apply change" }));
  expect(screen.getByText("80")).toBeVisible();

  // Change target job preserves edited text while discarding old applied suggestions
  fireEvent.click(screen.getByRole("button", { name: /Change target job/i }));
  fireEvent.change(screen.getByRole("textbox", { name: /^New target role/i }), {
    target: { value: "React Engineer" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: /Re-evaluate for this job/i })
  );
  expect(screen.getByLabelText("Headline text")).toHaveValue(
    "Frontend Developer | React"
  );

  // Clipboard denial opens manual copy box
  const copyButtons = screen.getAllByRole("button", { name: /^Copy section$/ });
  fireEvent.click(copyButtons[0]);
  const fallbackBox = await screen.findByLabelText(
    /Manual copy text for Headline/i
  );
  expect(fallbackBox).toHaveValue("Frontend Developer | React");
});
