/** A "go here after signing in" value is used only when it is a plain path on this site. */
export function safeNext(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v && /^\/[A-Za-z0-9/_-]*$/.test(v) && !v.startsWith("//") ? v : undefined;
}
