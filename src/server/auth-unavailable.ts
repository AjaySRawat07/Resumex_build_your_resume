// Answer directly before routing so a retry page cannot re-enter the sign-in limiter.
export function authUnavailable(seconds?: number) {
  const message = seconds
    ? `Too many attempts. Try again in ${Math.ceil(seconds)} ${seconds === 1 ? "second" : "seconds"}.`
    : "Sign-in is temporarily unavailable. Please try again shortly.";
  const headers = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex",
  });
  if (seconds) headers.set("Retry-After", String(seconds));

  return new Response(
    `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sign-in paused | Resumix</title>
<style>
  body { margin:0; padding:16px; min-height:100dvh; box-sizing:border-box; display:grid; place-items:center;
    font:500 1rem/1.5 system-ui,sans-serif; color:#101d37; background:#f4f7fc }
  main { width:min(100%,30rem); text-align:center; overflow:hidden; border-radius:24px;
    background:white; box-shadow:0 14px 44px #14399815 }
  header { padding:20px; background:#234ced; color:white; font-size:22px; font-weight:700 }
  h1 { font-size:28px; letter-spacing:-.04em; margin:28px 12px 0 }
  p { margin:8px 20px 20px }
  nav { display:flex; flex-wrap:wrap; justify-content:center; gap:10px; padding:0 16px 28px }
  a { display:block; padding:12px 18px; font-size:15px; font-weight:700; border-radius:11px; color:inherit }
  a:first-child { background:#234ced; color:white; text-decoration:none }
  a:focus-visible { outline:3px solid currentColor; outline-offset:3px; box-shadow:0 0 0 6px #8290aa }
  @media(prefers-color-scheme:dark){body{background:#0c1425;color:#f4f7ff}main{background:#15213a}}
</style>
<main>
  <header>Resumix</header>
  <h1>Sign-in paused</h1>
  <p>${message}</p>
  <nav><a href="">Try again</a><a href="/ats-checker">Check a resume</a></nav>
</main>
</html>`,
    { status: seconds ? 429 : 503, headers }
  );
}
