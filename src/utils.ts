// Simple utility functions
export function isValidMove(row: number, col: number): boolean {
  return row >= 0 && row <= 2 && col >= 0 && col <= 2;
}

export function createEmptyBoard(): string[][] {
  return [
    ["", "", ""],
    ["", "", ""],
    ["", "", ""],
  ];
}
