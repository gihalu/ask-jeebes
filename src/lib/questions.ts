/**
 * Reduces a question to a comparable form, so "What's Aaron's tech stack?"
 * and "whats aarons tech stack" match. Used for prepared answers and for the
 * saved-answer cache.
 */
export function normalizeQuestion(question: string): string {
  return question
    .toLowerCase()
    .replace(/['‘’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
