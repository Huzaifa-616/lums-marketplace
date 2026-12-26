export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function generateUniqueSlug(
  name: string,
  existingSlugs: string[],
  currentSlug?: string,
): string {
  const base = slugify(name) || 'lums-shop';
  const taken = new Set(
    existingSlugs
      .map((s) => s.toLowerCase())
      .filter((s) => !currentSlug || s !== currentSlug.toLowerCase()),
  );

  if (!taken.has(base)) {
    return base;
  }

  for (let i = 2; i < 50; i += 1) {
    const candidate = `${base}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }

  const randomSuffix = Math.random().toString(36).slice(2, 6);
  return `${base}-${randomSuffix}`;
}

export function formatRelativeFreshness(isoDate: string): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) return 'Recently updated';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));

  if (diffSeconds < 60) return 'Updated just now';
  const diffMins = Math.floor(diffSeconds / 60);
  if (diffMins < 60) return `Updated ${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `Updated ${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Updated yesterday';
  if (diffDays < 14) return `Updated ${diffDays}d ago`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 8) return `Updated ${diffWeeks}w ago`;
  return new Date(timestamp).toLocaleDateString('en-PK', {
    month: 'short',
    day: 'numeric',
  });
}

export function isValidLumsEmail(email: string): boolean {
  return /^[A-Za-z0-9._%+-]+@lums\.edu\.pk$/i.test(email.trim());
}
