import WebSocket from "ws";
import { v4 as uuidv4 } from "uuid";
import { GameSession } from "./GameSession";
import { ClientMessage, ServerMessage, ClientInfo } from "./types";

export class TicTacToeServer {
  private clients: Map<string, ClientInfo> = new Map();
  private games: Map<string, GameSession> = new Map();
  private waitingPlayers: string[] = [];
  private gameCounter = 0;
  private server: WebSocket.Server;

  constructor(port: number = 8765) {
    this.server = new WebSocket.Server({ port });
    console.log(`WebSocket server starting on ws://localhost:${port}`);

    this.server.on("connection", (ws: WebSocket) => {
      this.handleConnection(ws);
    });

    this.server.on("error", (error) => {
      console.error("WebSocket server error:", error);
    });
  }

  private handleConnection(ws: WebSocket): void {
    const clientId = uuidv4().substring(0, 8);

    console.log(`Client ${clientId} connected`);

    // initialize client
    this.clients.set(clientId, {
      websocket: ws,
      username: "",
      game_id: null,
      connected_at: new Date(),
    });

    // send welcome message
    this.sendMessage(ws, {
      type: "welcome",
      client_id: clientId,
      message: "Connected to Tic-Tac-Toe Server",
    });

    // handle messages
    ws.on("message", (data: WebSocket.Data) => {
      try {
        const message: ClientMessage = JSON.parse(data.toString());
        this.handleMessage(clientId, message);
      } catch (error) {
        console.error(`Error parsing message from ${clientId}:`, error);
        this.sendError(ws, "Invalid JSON format");
      }
    });

    // Handle disconnection
    ws.on("close", () => {
      console.log(`Client ${clientId} disconnected`);
      this.handleDisconnection(clientId);
    });

    ws.on("error", (error) => {
      console.error(`WebSocket error for client ${clientId}:`, error);
    });
  }

  private handleMessage(clientId: string, message: ClientMessage): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    console.log(`Message from ${clientId}:`, message);

    switch (message.type) {
      case "set_username":
        this.handleSetUsername(clientId, message.username || "");
        break;
      case "find_game":
        this.handleFindGame(clientId);
        break;
      case "make_move":
        this.handleMove(clientId, message.row!, message.col!);
        break;
      case "chat_message":
        this.handleChat(clientId, message.message || "");
        break;
      case "get_stats":
        this.sendStats(client.websocket);
        break;
      default:
        this.sendError(
          client.websocket,
          `Unknown message type: ${message.type}`
        );
    }
  }

  private handleSetUsername(clientId: string, username: string): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    client.username = username.trim();
    this.sendMessage(client.websocket, {
      type: "username_set",
      message: `Username set to ${username}`,
    });

    console.log(`Client ${clientId} set username: ${username}`);
  }

  private handleFindGame(clientId: string): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Check if client is already in a game
    if (client.game_id) {
      this.sendError(client.websocket, "You are already in a game");
      return;
    }

    // check if client is already waiting
    if (this.waitingPlayers.includes(clientId)) {
      this.sendMessage(client.websocket, {
        type: "waiting",
        message: "Already waiting for opponent...",
      });
      return;
    }

    // try to match with waiting player
    if (this.waitingPlayers.length > 0) {
      const opponentId = this.waitingPlayers.shift()!;

      // make sure client does not match with self
      if (opponentId !== clientId && this.clients.has(opponentId)) {
        this.createGame(opponentId, clientId);
      } else {
        // add to wait list
        this.waitingPlayers.push(clientId);
        this.sendMessage(client.websocket, {
          type: "waiting",
          message: "Waiting for opponent...",
        });
      }
    } else {
      // add to wait list
      this.waitingPlayers.push(clientId);
      this.sendMessage(client.websocket, {
        type: "waiting",
        message: "Waiting for opponent...",
      });
    }

    console.log(
      `Client ${clientId} looking for game. Waiting players: ${this.waitingPlayers.length}`
    );
  }

  private createGame(player1Id: string, player2Id: string): void {
    this.gameCounter++;
    const gameId = `game_${this.gameCounter}`;

    const game = new GameSession(gameId);
    game.addPlayer(player1Id);
    game.addPlayer(player2Id);

    this.games.set(gameId, game);

    // Update client game_ids
    const player1 = this.clients.get(player1Id)!;
    const player2 = this.clients.get(player2Id)!;

    player1.game_id = gameId;
    player2.game_id = gameId;

    // Send game start messages
    this.sendMessage(player1.websocket, {
      type: "game_start",
      game_id: gameId,
      your_symbol: "X",
      opponent: player2.username || "Anonymous",
      your_turn: true,
      board: game.board,
    });

    this.sendMessage(player2.websocket, {
      type: "game_start",
      game_id: gameId,
      your_symbol: "O",
      opponent: player1.username || "Anonymous",
      your_turn: false,
      board: game.board,
    });

    console.log(`Started game ${gameId} between ${player1Id} and ${player2Id}`);
  }

  private handleMove(clientId: string, row: number, col: number): void {
    const client = this.clients.get(clientId);
    if (!client || !client.game_id) return;

    const game = this.games.get(client.game_id);
    if (!game) return;

    // Find player index
    const playerIndex = game.players.indexOf(clientId);
    if (playerIndex === -1) return;

    // Make the move
    if (game.makeMove(playerIndex, row, col)) {
      // Broadcast game state to both players
      game.players.forEach((playerId, index) => {
        const client = this.clients.get(playerId);
        if (!client) return;

        this.sendMessage(client.websocket, {
          type: "game_update",
          board: game.board,
          your_turn: game.current_player === index,
          game_over: game.game_over,
        });
      });

      if (game.game_over) {
        this.endGame(game);
      }
    } else {
      this.sendError(client.websocket, "Invalid move");
    }
  }

  private endGame(game: GameSession): void {
    game.players.forEach((playerId, index) => {
      const client = this.clients.get(playerId);
      if (!client) return;

      let winnerName: string | null = null;
      let youWon = false;

      if (game.winner !== null) {
        const winnerId = game.players[game.winner];
        const winnerClient = this.clients.get(winnerId);
        winnerName = winnerClient?.username || "Anonymous";
        youWon = index === game.winner;
      }

      this.sendMessage(client.websocket, {
        type: "game_end",
        board: game.board,
        winner: winnerName,
        you_won: youWon,
        game_over: true,
        final_board: game.board,
      });

      // clear client game_id
      client.game_id = null;
    });

    // remove game
    this.games.delete(game.game_id);
    console.log(`Game ${game.game_id} ended`);
  }

  private handleChat(clientId: string, message: string): void {
    const client = this.clients.get(clientId);
    if (!client || !client.game_id) return;

    const game = this.games.get(client.game_id);
    if (!game) return;

    const chatMessage = {
      type: "chat_message" as const,
      username: client.username || "Anonymous",
      message: message,
      timestamp: new Date().toLocaleTimeString(),
    };

    // send to both players in the game
    game.players.forEach((playerId) => {
      const playerClient = this.clients.get(playerId);
      if (playerClient) {
        this.sendMessage(playerClient.websocket, chatMessage);
      }
    });
  }

  private handleDisconnection(clientId: string): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    // remove from waiting list
    const waitingIndex = this.waitingPlayers.indexOf(clientId);
    if (waitingIndex > -1) {
      this.waitingPlayers.splice(waitingIndex, 1);
    }

    // handle game cleanup
    if (client.game_id) {
      const game = this.games.get(client.game_id);
      if (game) {
        // Notify opponent
        game.players.forEach((playerId) => {
          if (playerId !== clientId) {
            const opponentClient = this.clients.get(playerId);
            if (opponentClient) {
              this.sendMessage(opponentClient.websocket, {
                type: "opponent_disconnected",
                message: "Your opponent has disconnected",
              });
              opponentClient.game_id = null;
            }
          }
        });

        // remove game
        this.games.delete(client.game_id);
      }
    }

    // remove client
    this.clients.delete(clientId);
  }

  private sendStats(ws: WebSocket): void {
    const stats = {
      total_connections: this.clients.size,
      active_connections: this.clients.size,
      total_games: this.gameCounter,
      completed_games: this.gameCounter - this.games.size,
      active_games: this.games.size,
      waiting_players: this.waitingPlayers.length,
    };

    this.sendMessage(ws, {
      type: "stats",
      stats,
    });
  }

  private sendMessage(ws: WebSocket, message: ServerMessage): void {
    try {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
      }
    } catch (error) {
      console.error("Error sending message:", error);
    }
  }

  private sendError(ws: WebSocket, error: string): void {
    this.sendMessage(ws, {
      type: "error",
      message: error,
    });
  }

  public close(): void {
    this.server.close();
  }
}
