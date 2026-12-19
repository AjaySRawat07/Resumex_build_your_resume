import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CopilotPanel } from "@/components/editor/CopilotPanel";
import { streamCopilotResponse } from "@/lib/copilot-stream-client";
import { DEFAULT_RESUME_DESIGN, PERSONA_SEEDS } from "@/types/resume";

jest.mock("@/actions/feedback", () => ({ sendFeedback: jest.fn() }));

jest.mock("@/lib/copilot-stream-client", () => ({
  streamCopilotResponse: jest.fn(),
}));

jest.mock("@/components/shared/AiUsageMeter", () => ({
  AiUsageMeter: () => <div data-testid="mock-usage-meter" />,
}));

const mockedStream = streamCopilotResponse as jest.MockedFunction<
  typeof streamCopilotResponse
>;

describe("CopilotPanel", () => {
  const sampleData = PERSONA_SEEDS["fullstack-engineer"];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("streams explanation, renders validated diffs, supports Accept all, and marks proposals Outdated when resume changes", async () => {
    mockedStream.mockImplementation(async (_payload, callbacks) => {
      callbacks.onExplanationDelta(
        "I will reorder Skills above Education and switch spacing to compact."
      );
      const ops = [
        {
          op: "reorder_sections" as const,
          sectionOrder: [
            "summary" as const,
            "experience" as const,
            "skills" as const,
            "projects" as const,
            "education" as const,
          ],
          reason: "Place Skills ahead of Education",
        },
        {
          op: "set_design" as const,
          patch: { spacing: "compact" as const },
          reason: "Tighten vertical spacing",
        },
      ];
      callbacks.onOperations?.(ops, 0);
      return {
        ok: true,
        explanation:
          "I will reorder Skills above Education and switch spacing to compact.",
        operations: ops,
        rejectedCount: 0,
        aborted: false,
      };
    });

    const onApplyOperation = jest.fn();
    const onApplyAllOperations = jest.fn();

    const { rerender } = render(
      <CopilotPanel
        open
        onOpenChange={jest.fn()}
        mode="cloud"
        data={sampleData}
        designConfig={DEFAULT_RESUME_DESIGN}
        accentColor="#334155"
        jobDescription=""
        currentFingerprint="fp-initial"
        onApplyOperation={onApplyOperation}
        onApplyAllOperations={onApplyAllOperations}
      />
    );

    const input = screen.getByLabelText(/Ask Resumix Copilot/i);
    fireEvent.change(input, {
      target: { value: "Move Skills above Education and use compact spacing" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Propose edits/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/I will reorder Skills above Education/i)
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Accept all/i })
      ).toBeEnabled();
    });

    // Simulate manual edit changing the resume fingerprint -> proposal becomes Outdated!
    rerender(
      <CopilotPanel
        open
        onOpenChange={jest.fn()}
        mode="cloud"
        data={sampleData}
        designConfig={DEFAULT_RESUME_DESIGN}
        accentColor="#334155"
        jobDescription=""
        currentFingerprint="fp-modified-by-user"
        onApplyOperation={onApplyOperation}
        onApplyAllOperations={onApplyAllOperations}
      />
    );

    expect(screen.getByText("Outdated")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Accept all/i })).toBeDisabled();

    // Restore fingerprint so Accept all is clickable and applies through state path
    rerender(
      <CopilotPanel
        open
        onOpenChange={jest.fn()}
        mode="cloud"
        data={sampleData}
        designConfig={DEFAULT_RESUME_DESIGN}
        accentColor="#334155"
        jobDescription=""
        currentFingerprint="fp-initial"
        onApplyOperation={onApplyOperation}
        onApplyAllOperations={onApplyAllOperations}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Accept all/i }));
    expect(onApplyAllOperations).toHaveBeenCalledTimes(1);
    expect(onApplyAllOperations.mock.calls[0][0]).toHaveLength(2);
  });
});
