import { fireEvent, render, screen } from "@testing-library/react";
import { streamAiText } from "@/lib/ai-stream-client";
import { RewriteActions } from "../RewriteActions";

jest.mock("@/lib/ai-stream-client", () => ({ streamAiText: jest.fn() }));
jest.mock("../QuantifyItDialog", () => ({ QuantifyItDialog: () => null }));

const stream = jest.mocked(streamAiText);
const before = "Responsible for building dashboards.";
const after = "Built dashboards.";

function setup() {
  const onApply = jest.fn();
  const onUsage = jest.fn();
  function tools(bullet: string) {
    return (
      <RewriteActions
        mode="cloud"
        request={{ feature: "bullet", bullet, role: "Engineer" }}
        onApply={onApply}
        onUsage={onUsage}
      />
    );
  }
  const view = render(tools(before));
  return { onApply, onUsage, change: (text: string) => view.rerender(tools(text)) };
}

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

beforeEach(() => {
  stream.mockReset().mockImplementation(async (_, { onChunk }) => {
    onChunk("• " + after);
    return { ok: true, text: after, aborted: false };
  });
});

test("choosing a tone costs no action, and applying a draft can be undone", async () => {
  const { onApply, change } = setup();
  click("Leadership");
  expect(stream).not.toHaveBeenCalled();
  click("Rewrite bullet");
  await screen.findByText("Review changes");
  expect(stream.mock.calls[0][0]).toMatchObject({ tone: "leadership", bullet: before });
  expect(onApply).not.toHaveBeenCalled();
  click("Apply");
  expect(onApply).toHaveBeenCalledWith(after);
  change(after);
  click("Undo");
  expect(onApply).toHaveBeenLastCalledWith(before);
});

test("a suggestion cannot overwrite newer edits", async () => {
  const { change } = setup();
  click("Rewrite bullet");
  await screen.findByText("Review changes");
  change("A newer edit.");
  expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
  click("Retry");
  await screen.findByText("Review changes");
  expect(stream.mock.calls[1][0]).toMatchObject({ bullet: "A newer edit." });
});

test("stopping a partial rewrite leaves the original intact", async () => {
  stream.mockImplementationOnce(
    (_, { signal, onChunk }) =>
      new Promise((resolve) => {
        onChunk("Partial draft");
        signal?.addEventListener("abort", () =>
          resolve({ ok: true, text: "Partial draft", aborted: true })
        );
      })
  );
  const { onApply } = setup();
  click("Rewrite bullet");
  click("Stop");
  await screen.findByRole("button", { name: "Rewrite bullet" });
  expect(screen.queryByText("Partial draft")).toBeNull();
  expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
  expect(onApply).not.toHaveBeenCalled();
});
