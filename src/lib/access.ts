export function isPublicPage(path: string) {
  return (
    path === "/" ||
    /^\/(login|sign-up|sign-in|ats-checker)(\/|$)/.test(path)
  );
}

export function loginPath(path: string, expired = false) {
  const params = new URLSearchParams({ redirect_url: path });
  if (expired) params.set("expired", "1");
  return "/login?" + params;
}

export function clearDraft() {
  try {
    localStorage.removeItem("resumix_guest_draft");
  } catch {
    /* Storage disabled */
  }
}

export function redirectExpiredSession(path: string) {
  window.location.replace(loginPath(path, true));
}

export async function authenticatedFetch(input: string, init?: RequestInit) {
  const response = await fetch(input, init);
  if (response.status === 401 && typeof window !== "undefined") {
    clearDraft();
    redirectExpiredSession(location.pathname + location.search);
  }
  return response;
}
