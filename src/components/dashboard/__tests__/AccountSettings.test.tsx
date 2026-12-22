import { fireEvent, render, screen } from "@testing-library/react";
import { AccountSettings } from "../AccountSettings";

const mockTheme = jest.fn();
const mockSend = jest.fn();
const mockRemove = jest.fn();
const mockProfile = jest.fn();
const mockSignOut = jest.fn();
jest.mock("@clerk/nextjs", () => ({
  useClerk: () => ({ openUserProfile: mockProfile, signOut: mockSignOut }),
  useReverification: () => mockRemove,
}));
jest.mock("@/actions/account", () => ({ deleteAccountAction: jest.fn() }));
jest.mock("next-themes", () => ({ useTheme: () => ({ theme: "light", setTheme: mockTheme }) }));
jest.mock("@/actions/feedback", () => ({ sendFeedback: (input: unknown) => mockSend(input) }));

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

test("profile management opens separately from account deletion", () => {
  render(<AccountSettings />);
  click("Account settings");
  expect(screen.queryByRole("textbox")).toBeNull();
  click("Profile and sign-in");
  expect(mockProfile).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("cancellation and failed verification both reset deletion confirmation", async () => {
  mockRemove.mockResolvedValueOnce({ ok: false, error: "Verification cancelled." });
  render(<AccountSettings />);
  click("Account settings");
  click("Delete account");
  const input = () => screen.getByLabelText("Type DELETE to confirm");
  const confirm = () => screen.getByRole("button", { name: "Delete account" });
  fireEvent.change(input(), { target: { value: "delete" } });
  expect(confirm()).toBeDisabled();
  fireEvent.change(input(), { target: { value: "DELETE" } });
  expect(confirm()).toBeEnabled();
  click("Cancel");
  expect(mockRemove).not.toHaveBeenCalled();
  click("Account settings");
  click("Delete account");
  expect(input()).toHaveValue("");
  fireEvent.change(input(), { target: { value: "DELETE" } });
  click("Delete account");
  expect(await screen.findByRole("alert")).toHaveTextContent("Verification cancelled.");
  expect(mockRemove).toHaveBeenCalledWith("DELETE");
  expect(input()).toHaveValue("");
  expect(confirm()).toBeDisabled();
  expect(mockSignOut).not.toHaveBeenCalled();
});

test("appearance and feedback work without closing account settings", async () => {
  mockSend.mockResolvedValueOnce({ success: true });
  render(<AccountSettings />);
  click("Account settings");
  click("System");
  expect(mockTheme).toHaveBeenCalledWith("system");
  click("Report an AI suggestion");
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "Skills" } });
  fireEvent.change(screen.getByLabelText(/What was incorrect/), {
    target: { value: "  The tool added a language.  " },
  });
  click("Send feedback");
  expect(await screen.findByText("Feedback sent")).toBeVisible();
  expect(mockSend).toHaveBeenCalledWith({
    area: "Skills",
    message: "The tool added a language.",
  });
  click("Done");
  expect(screen.getByRole("dialog", { name: "Account settings" })).toBeVisible();
  click("Report an AI suggestion");
  expect(screen.getByLabelText(/What was incorrect/)).toHaveValue("");
  expect(screen.getByRole("combobox")).toHaveValue("Other");
});
