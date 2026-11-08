/** Joins truthy CSS class tokens without introducing external runtime dependencies. */
export function cn(...inputs: Array<string | false | null | undefined>): string {
  let out = '';
  for (const item of inputs) {
    if (typeof item === 'string' && item.length > 0) {
      out = out.length > 0 ? `${out} ${item}` : item;
    }
  }
  return out;
}
