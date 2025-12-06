import { Game } from "./types";

export class GameSession {
  public game_id: string;
  public players: string[] = [];
  public board: string[][] = [
    ["", "", ""],
    ["", "", ""],
    ["", "", ""],
  ];
  public current_player: number = 0;
  public game_over: boolean = false;
  public winner: number | null = null;
  public created_at: Date;

  constructor(game_id: string) {
    this.game_id = game_id;
    this.created_at = new Date();
  }

  addPlayer(client_id: string): boolean {
    if (this.players.length >= 2) {
      return false;
    }

    this.players.push(client_id);
    return true;
  }

  makeMove(player_index: number, row: number, col: number): boolean {
    // Validate move
    if (
      this.game_over ||
      player_index !== this.current_player ||
      row < 0 ||
      row > 2 ||
      col < 0 ||
      col > 2 ||
      this.board[row][col] !== ""
    ) {
      return false;
    }

    // Make the move
    const symbol = player_index === 0 ? "X" : "O";
    this.board[row][col] = symbol;

    // Check for win or draw
    if (this.checkWinner()) {
      this.game_over = true;
      this.winner = player_index;
    } else if (this.isBoardFull()) {
      this.game_over = true;
      this.winner = null; // Draw
    } else {
      // Switch turns
      this.current_player = 1 - this.current_player;
    }

    return true;
  }

  private checkWinner(): boolean {
    const board = this.board;

    // Check rows
    for (const row of board) {
      if (row[0] === row[1] && row[1] === row[2] && row[0] !== "") {
        return true;
      }
    }

    // Check columns
    for (let col = 0; col < 3; col++) {
      if (
        board[0][col] === board[1][col] &&
        board[1][col] === board[2][col] &&
        board[0][col] !== ""
      ) {
        return true;
      }
    }

    // Check diagonals
    if (
      board[0][0] === board[1][1] &&
      board[1][1] === board[2][2] &&
      board[0][0] !== ""
    ) {
      return true;
    }

    if (
      board[0][2] === board[1][1] &&
      board[1][1] === board[2][0] &&
      board[0][2] !== ""
    ) {
      return true;
    }

    return false;
  }

  private isBoardFull(): boolean {
    for (const row of this.board) {
      for (const cell of row) {
        if (cell === "") {
          return false;
        }
      }
    }
    return true;
  }

  getGameState(): Game {
    return {
      game_id: this.game_id,
      players: this.players,
      board: this.board,
      current_player: this.current_player,
      game_over: this.game_over,
      winner: this.winner,
      created_at: this.created_at,
    };
  }
}
