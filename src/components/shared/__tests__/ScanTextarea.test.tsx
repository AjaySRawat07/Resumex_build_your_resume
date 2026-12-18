import { render, screen } from "@testing-library/react";
import { Textarea } from "@/components/ui/textarea";

test("counter and label stay associated with the fixed-height field", () => {
  render(
    <Textarea
      rows={12}
      label="Job description"
      showCount
      maxCount={50000}
      value={"x".repeat(50000)}
      readOnly
      className="h-60 sm:h-72"
    />
  );
  const field = screen.getByRole("textbox", { name: "Job description" });
  expect(field).toHaveAccessibleDescription("50,000 / 50,000");
  expect(field).toHaveClass(
    "resize-none",
    "overflow-y-auto",
    "h-60",
    "sm:h-72",
    "[overflow-wrap:anywhere]"
  );
});
