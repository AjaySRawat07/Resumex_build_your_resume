import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QuantifyItDialog } from "@/components/editor/QuantifyItDialog";
import {
  askQuantifyQuestionsAction,
  writeQuantifiedBulletAction,
} from "@/actions/ai";

jest.mock("@/actions/ai", () => ({
  askQuantifyQuestionsAction: jest.fn(),
  writeQuantifiedBulletAction: jest.fn(),
}));

jest.mock("@/components/shared/AiUsageMeter", () => ({
  AiUsageMeter: () => <div data-testid="mock-usage-meter" />,
}));

const mockedAsk = askQuantifyQuestionsAction as jest.MockedFunction<
  typeof askQuantifyQuestionsAction
>;
const mockedWrite = writeQuantifiedBulletAction as jest.MockedFunction<
  typeof writeQuantifiedBulletAction
>;

describe("QuantifyItDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("loads questions, fills answers + 'I don't know', displays answers beside verified rewrite, and applies on Accept", async () => {
    mockedAsk.mockResolvedValue({
      ok: true,
      questions: [
        {
          id: "q1",
          dimension: "scale",
          prompt: "How many requests per day did the API handle?",
          placeholder: "e.g. 50,000 daily requests",
        },
        {
          id: "q2",
          dimension: "tools",
          prompt: "Which database or caching tool did you use?",
          placeholder: "e.g. PostgreSQL, Redis",
        },
      ],
    });

    mockedWrite.mockResolvedValue({
      ok: true,
      bullet:
        "Refactored slow PostgreSQL and Redis queries across backend endpoints to improve responsiveness.",
    });

    const onApplyBullet = jest.fn();
    const onOpenChange = jest.fn();

    render(
      <QuantifyItDialog
        open
        onOpenChange={onOpenChange}
        originalBullet="Worked on backend queries."
        role="Backend Engineer"
        onApplyBullet={onApplyBullet}
      />
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Ask quantifying questions/i })
    );

    const q1Input = await screen.findByLabelText(
      /How many requests per day did the API handle\?/i
    );
    const q2Input = screen.getByLabelText(
      /Which database or caching tool did you use\?/i
    );

    // Click "I don't know" on Q1 and fill real tools on Q2
    const idkButtons = screen.getAllByRole("button", { name: /I don't know/i });
    fireEvent.click(idkButtons[0]);
    expect(q1Input).toHaveValue("I don't know");

    fireEvent.change(q2Input, { target: { value: "PostgreSQL and Redis" } });

    fireEvent.click(
      screen.getByRole("button", { name: /Write quantified bullet/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Your answers \(source of truth\)/i)
      ).toBeInTheDocument();
      expect(screen.getByText("I don't know")).toBeInTheDocument();
      expect(screen.getByText("PostgreSQL and Redis")).toBeInTheDocument();
      expect(
        screen.getByText(/Zero unverified numbers/i)
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Accept bullet/i }));
    expect(onApplyBullet).toHaveBeenCalledWith(
      "Refactored slow PostgreSQL and Redis queries across backend endpoints to improve responsiveness."
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
