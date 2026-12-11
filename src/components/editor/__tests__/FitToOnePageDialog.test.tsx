import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FitToOnePageDialog } from "@/components/editor/FitToOnePageDialog";
import {
  measureRealPdfPageCount,
  runBrowserFitToOnePage,
} from "@/lib/pdf-page-counter";
import { DEFAULT_RESUME_DESIGN, PERSONA_SEEDS } from "@/types/resume";

jest.mock("@/lib/pdf-page-counter", () => ({
  runBrowserFitToOnePage: jest.fn(),
  measureRealPdfPageCount: jest.fn(),
}));

const mockedRunFit = runBrowserFitToOnePage as jest.MockedFunction<
  typeof runBrowserFitToOnePage
>;
const mockedMeasure = measureRealPdfPageCount as jest.MockedFunction<
  typeof measureRealPdfPageCount
>;

describe("FitToOnePageDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const baseProps = () => ({
    open: true,
    onOpenChange: jest.fn(),
    data: PERSONA_SEEDS["fullstack-engineer"],
    templateId: "harvard-ats-classic",
    accentColor: "#0F172A",
    designConfig: DEFAULT_RESUME_DESIGN,
    jobDescription: "Hiring for TypeScript, React, Next.js, and PostgreSQL.",
    onApplyFitChanges: jest.fn(),
    onMeasuredPdfPages: jest.fn(),
    onUndo: jest.fn(),
    onJumpToDesign: jest.fn(),
  });

  it("reports already-one-page without modifying layout when attempt 1 is 1 PDF page", async () => {
    mockedRunFit.mockResolvedValue({
      status: "already_one_page",
      initialPageCount: 1,
      finalPageCount: 1,
      attempts: [
        {
          attempt: 1,
          label: "Current layout",
          design: DEFAULT_RESUME_DESIGN,
          pageCount: 1,
        },
      ],
      recommendedDesign: DEFAULT_RESUME_DESIGN,
      trimSuggestions: [],
    });

    const props = baseProps();
    render(<FitToOnePageDialog {...props} />);

    expect(
      await screen.findByTestId("fit-result-already-one-page")
    ).toBeInTheDocument();
    expect(props.onApplyFitChanges).not.toHaveBeenCalled();
    expect(props.onMeasuredPdfPages).toHaveBeenCalledWith(1, expect.any(Object));
  });

  it("auto-applies the safe fitted layout and allows one-click undo", async () => {
    const fittedDesign = {
      ...DEFAULT_RESUME_DESIGN,
      spacing: "compact" as const,
      margins: "narrow" as const,
    };

    mockedRunFit.mockResolvedValue({
      status: "fitted",
      initialPageCount: 2,
      finalPageCount: 1,
      attempts: [
        {
          attempt: 1,
          label: "Current layout",
          design: DEFAULT_RESUME_DESIGN,
          pageCount: 2,
        },
        {
          attempt: 2,
          label: "Compact spacing + narrow margins",
          design: fittedDesign,
          pageCount: 1,
        },
      ],
      recommendedDesign: fittedDesign,
      trimSuggestions: [],
    });

    const props = baseProps();
    render(<FitToOnePageDialog {...props} />);

    expect(await screen.findByTestId("fit-result-fitted")).toBeInTheDocument();
    expect(props.onApplyFitChanges).toHaveBeenCalledWith({
      designConfig: fittedDesign,
    });

    fireEvent.click(screen.getByRole("button", { name: /undo changes/i }));
    expect(props.onUndo).toHaveBeenCalledTimes(1);
    expect(props.onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows ranked bullet trim suggestions when still > 1 page and re-verifies real PDF after user accepts", async () => {
    const floorDesign = {
      ...DEFAULT_RESUME_DESIGN,
      spacing: "compact" as const,
      margins: "narrow" as const,
      fontSize: "compact" as const,
    };

    mockedRunFit.mockResolvedValue({
      status: "needs_trim",
      initialPageCount: 2,
      finalPageCount: 2,
      attempts: [
        {
          attempt: 1,
          label: "Current layout",
          design: DEFAULT_RESUME_DESIGN,
          pageCount: 2,
        },
        {
          attempt: 2,
          label: "Readable minimum",
          design: floorDesign,
          pageCount: 2,
        },
      ],
      recommendedDesign: floorDesign,
      trimSuggestions: [
        {
          id: "exp:demo-fse-exp-2:0",
          section: "experience",
          itemId: "demo-fse-exp-2",
          bulletIndex: 0,
          entryTitle: "Full-Stack Developer — StackForge Labs",
          text: PERSONA_SEEDS["fullstack-engineer"].experience[1].bullets[0],
          jdKeywordHits: 0,
          hasMetric: false,
          isLastBulletInEntry: false,
          reasons: ["No JD keyword match", "Earlier role"],
          estimatedLinesSaved: 2,
          keepScore: 3,
        },
      ],
    });
    mockedMeasure.mockResolvedValue({ pageCount: 1, byteLength: 4200 });

    const props = baseProps();
    render(<FitToOnePageDialog {...props} />);

    expect(
      await screen.findByTestId("fit-result-needs-trim")
    ).toBeInTheDocument();

    const trimBtn = screen.getByRole("button", {
      name: /trim selected \(0\) & re-check pdf/i,
    });
    expect(trimBtn).toBeDisabled();

    // Accept the suggested bullet
    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox);

    const activeTrimBtn = screen.getByRole("button", {
      name: /trim selected \(1\) & re-check pdf/i,
    });
    expect(activeTrimBtn).toBeEnabled();
    fireEvent.click(activeTrimBtn);

    await waitFor(() => {
      expect(props.onApplyFitChanges).toHaveBeenCalledWith(
        expect.objectContaining({
          designConfig: floorDesign,
          data: expect.any(Object),
        })
      );
      expect(mockedMeasure).toHaveBeenCalledTimes(1);
    });

    expect(await screen.findByTestId("fit-result-fitted")).toBeInTheDocument();
  });

  it("renders accessible error state with Retry recovery", async () => {
    mockedRunFit
      .mockRejectedValueOnce(new Error("Worker load failed"))
      .mockResolvedValueOnce({
        status: "already_one_page",
        initialPageCount: 1,
        finalPageCount: 1,
        attempts: [
          {
            attempt: 1,
            label: "Current layout",
            design: DEFAULT_RESUME_DESIGN,
            pageCount: 1,
          },
        ],
        recommendedDesign: DEFAULT_RESUME_DESIGN,
        trimSuggestions: [],
      });

    const props = baseProps();
    render(<FitToOnePageDialog {...props} />);

    expect(await screen.findByRole("alert")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /retry/i }));

    expect(
      await screen.findByTestId("fit-result-already-one-page")
    ).toBeInTheDocument();
  });
});
