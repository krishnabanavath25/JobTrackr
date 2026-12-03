type ClassValue = string | false | null | undefined

/** Tiny className joiner — no dependency needed for this app. */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(' ')
}
