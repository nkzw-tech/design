export function matches(value: string, query: string) {
  const text = value.toLowerCase();
  let start = 0;
  for (const letter of query.trim().toLowerCase()) {
    const index = text.indexOf(letter, start);
    if (index === -1) {
      return false;
    }
    start = index + 1;
  }
  return true;
}
