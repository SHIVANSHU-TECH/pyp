const BLOCKED_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "[::1]",
  "metadata.google.internal",
]);

const PRIVATE_IPV4 =
  /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

const BLOCKED_PROTOCOLS = new Set(["javascript:", "data:", "file:", "vbscript:", "blob:"]);

export class UnsafeUrlError extends Error {
  constructor(message = "UNSAFE_URL") {
    super(message);
    this.name = "UnsafeUrlError";
  }
}

export function normalizeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new UnsafeUrlError("EMPTY_URL");
  return trimmed;
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    parseSafeHttpUrl(raw);
    return true;
  } catch {
    return false;
  }
}

export function parseSafeHttpUrl(raw: string): URL {
  const trimmed = normalizeHttpUrl(raw);
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new UnsafeUrlError("INVALID_URL");
  }

  const protocol = url.protocol.toLowerCase();
  if (BLOCKED_PROTOCOLS.has(protocol)) {
    throw new UnsafeUrlError("BLOCKED_PROTOCOL");
  }
  if (protocol !== "https:" && protocol !== "http:") {
    throw new UnsafeUrlError("BLOCKED_PROTOCOL");
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (BLOCKED_HOSTS.has(hostname)) {
    throw new UnsafeUrlError("BLOCKED_HOST");
  }
  if (hostname.endsWith(".localhost") || hostname.endsWith(".local")) {
    throw new UnsafeUrlError("BLOCKED_HOST");
  }
  if (PRIVATE_IPV4.test(hostname)) {
    throw new UnsafeUrlError("PRIVATE_IP");
  }
  if (hostname === "0" || hostname.startsWith("::ffff:127.")) {
    throw new UnsafeUrlError("PRIVATE_IP");
  }

  return url;
}

export function isOurStorageImageUrl(url: string, supabaseUrl?: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const isSupabase = host.endsWith(".supabase.co") || host.endsWith(".supabase.in");
    const matchesProject =
      !supabaseUrl || parsed.origin === new URL(supabaseUrl).origin;
    return (
      (isSupabase || matchesProject) &&
      parsed.pathname.includes("/storage/v1/object/public/promotion-images/")
    );
  } catch {
    return false;
  }
}
