import { TicTacToeServer } from "./TicTacToeServer";

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8765;

console.log("Starting Tic-Tac-Toe WebSocket Server...");

const server = new TicTacToeServer(PORT);

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n Shutting down server...");
  server.close();
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\n Shutting down server...");
  server.close();
  process.exit(0);
});

console.log(`Server running on ws://localhost:${PORT}`);
