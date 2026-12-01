export function safePersonHref(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith("//") || /[\u0000-\u001f\u007f\\]/.test(trimmed)) return undefined;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

export function safePersonImage(value?: string): string | undefined {
  return safePersonHref(value);
}

export function personLinks(value?: Array<{ label: string; href: string }>): Array<{ label: string; href: string }> {
  return (value ?? [])
    .map((link) => ({ label: link.label.trim(), href: safePersonHref(link.href) }))
    .filter((link): link is { label: string; href: string } => Boolean(link.label && link.href));
}
