import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CommandPalette } from "@/components/editor/CommandPalette";

describe("CommandPalette", () => {
  const createProps = () => ({
    open: true,
    onOpenChange: jest.fn(),
    activeTemplateId: "white-minimalist-timeline",
    activeTab: "profile" as const,
    canUndo: true,
    canRedo: false,
    showKeywordHighlights: false,
    onJumpToTab: jest.fn(),
    onSelectTemplate: jest.fn(),
    onExportPdf: jest.fn().mockResolvedValue(undefined),
    onRunAtsCheck: jest.fn(),
    onToggleKeywordHighlights: jest.fn(),
    onUndo: jest.fn(),
    onRedo: jest.fn(),
    onOpenDashboard: jest.fn(),
  });

  it("filters commands and executes a template switch via keyboard navigation", async () => {
    const props = createProps();
    render(<CommandPalette {...props} />);

    const input = screen.getByRole("combobox", {
      name: /search editor commands/i,
    });
    fireEvent.change(input, { target: { value: "Harvard" } });

    expect(
      screen.getByRole("option", { name: /Classic B&W ATS Simple/i })
    ).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => {
      expect(props.onSelectTemplate).toHaveBeenCalledWith(
        "harvard-ats-classic",
        expect.any(String)
      );
      expect(props.onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("supports ArrowDown + Enter to run actions and renders empty state with Clear recovery", async () => {
    const props = createProps();
    render(<CommandPalette {...props} />);

    const input = screen.getByRole("combobox", {
      name: /search editor commands/i,
    });

    // Empty search state
    fireEvent.change(input, { target: { value: "zzzz-nonexistent-cmd" } });
    expect(screen.getByText(/no commands match/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getAllByRole("button", { name: /clear search/i })[0]
    );
    expect(input).toHaveValue("");

    // Navigate from Export PDF (index 0) -> Run AI ATS check (index 1) -> Enter
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => {
      expect(props.onRunAtsCheck).toHaveBeenCalledTimes(1);
      expect(props.onOpenChange).toHaveBeenCalledWith(false);
    });
  });
});
