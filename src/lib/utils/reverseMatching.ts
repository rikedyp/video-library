// Reversing one subset of a list in place, leaving everything else where it was.
// The event roster uses it to put a year-numbered series newest first inside an
// otherwise alphabetical list.

/**
 * Reverses the order of the items that `matches` accepts, in place, and leaves
 * every other item at its index. Returns `arr`.
 *
 * Each item is tested at most once. A predicate rather than a regex, so a `g`
 * or `y` flag's `lastIndex` cannot change what matches between calls.
 *
 * Call it once per subset. One predicate covering two subsets would swap items
 * from one into the other's positions.
 */
export function reverseMatching<T>(
  arr: T[],
  matches: (item: T) => boolean,
): T[] {
  let i = 0;
  let j = arr.length - 1;

  while (true) {
    while (i < j && !matches(arr[i])) i++;
    while (i < j && !matches(arr[j])) j--;
    if (i >= j) return arr;

    [arr[i], arr[j]] = [arr[j], arr[i]];
    i++;
    j--;
  }
}
