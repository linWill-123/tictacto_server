import { isValidMove, createEmptyBoard } from "../src/utils";

describe("Utils", () => {
  test("should validate moves", () => {
    expect(isValidMove(0, 0)).toBe(true);
    expect(isValidMove(-1, 0)).toBe(false);
  });

  test("should create empty board", () => {
    const board = createEmptyBoard();
    expect(board).toHaveLength(3);
    expect(board[0][0]).toBe("");
  });
});
