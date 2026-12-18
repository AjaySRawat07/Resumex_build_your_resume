import { render, screen } from "@testing-library/react";
import { SessionGuard } from "../SessionGuard";
import { loginPath, redirectExpiredSession } from "@/lib/access";

jest.mock("@/lib/access", () => ({
  ...jest.requireActual("@/lib/access"),
  redirectExpiredSession: jest.fn(),
}));
let mockPath = "/dashboard";
let mockSignedIn = false;
jest.mock("next/navigation", () => ({ usePathname: () => mockPath }));
jest.mock("@clerk/nextjs", () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: mockSignedIn }),
}));

test("expired sessions hide private content and clear drafts", () => {
  localStorage.setItem("resumix_guest_draft", "cached");
  const { rerender } = render(<SessionGuard>private content</SessionGuard>);
  expect(redirectExpiredSession).toHaveBeenCalledWith(mockPath);
  expect(screen.queryByText("private content")).toBeNull();
  expect(localStorage.getItem("resumix_guest_draft")).toBeNull();
  expect(loginPath(mockPath, true)).toBe(
    "/login?redirect_url=%2Fdashboard&expired=1"
  );
  mockPath = "/login";
  rerender(<SessionGuard>login</SessionGuard>);
  expect(screen.getByText("login")).toBeVisible();
  mockPath = "/dashboard";
  mockSignedIn = true;
  rerender(<SessionGuard>private content</SessionGuard>);
  expect(screen.getByText("private content")).toBeVisible();
});
