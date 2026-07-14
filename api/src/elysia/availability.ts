export function availableCopies(copies: number, activeBorrows: number): number {
  return copies - activeBorrows;
}

export function hasAvailableCopies(
  copies: number,
  activeBorrows: number,
): boolean {
  return availableCopies(copies, activeBorrows) > 0;
}
