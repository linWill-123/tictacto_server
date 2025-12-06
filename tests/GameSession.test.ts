import { GameSession } from "../src/GameSession";

describe("GameSession", () => {
  test("should create new game", () => {
    const game = new GameSession("test_game");
    expect(game.game_id).toBe("test_game");
    expect(game.game_over).toBe(false);
  });

  test("should add players", () => {
    const game = new GameSession("test_game");
    expect(game.addPlayer("player1")).toBe(true);
    expect(game.addPlayer("player2")).toBe(true);
    expect(game.addPlayer("player3")).toBe(false); // max 2 players
  });

  test("should make moves", () => {
    const game = new GameSession("test_game");
    game.addPlayer("player1");
    game.addPlayer("player2");

    expect(game.makeMove(0, 0, 0)).toBe(true);
    expect(game.board[0][0]).toBe("X");
    expect(game.makeMove(-1, 0, 0)).toBe(false); // invalid move
  });
});
