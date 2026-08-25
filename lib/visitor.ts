const VISITOR_KEY = "pyp_vid";
const SESSION_KEY = "pyp_sid";

function randomId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export function getVisitorId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem(VISITOR_KEY);
  if (!id) {
    id = randomId();
    localStorage.setItem(VISITOR_KEY, id);
  }
  document.cookie = `${VISITOR_KEY}=${id}; path=/; max-age=31536000; samesite=lax`;
  return id;
}

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = randomId();
    sessionStorage.setItem(SESSION_KEY, id);
  }
  document.cookie = `${SESSION_KEY}=${id}; path=/; samesite=lax`;
  return id;
}

export function readVisitorCookies(cookieHeader: string | null): {
  visitorId: string | null;
  sessionId: string | null;
} {
  if (!cookieHeader) return { visitorId: null, sessionId: null };
  const map = Object.fromEntries(
    cookieHeader.split(";").map((part) => {
      const [k, ...rest] = part.trim().split("=");
      return [k, rest.join("=")];
    }),
  );
  return {
    visitorId: map[VISITOR_KEY] ?? null,
    sessionId: map[SESSION_KEY] ?? null,
  };
}
