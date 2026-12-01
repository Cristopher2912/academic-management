// Join conditional class names: cn("a", cond && "b") → "a b"
export function cn(...clases: (string | false | null | undefined)[]) {
  return clases.filter(Boolean).join(" ");
}
