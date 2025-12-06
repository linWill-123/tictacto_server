import { TicTacToeServer } from "../src/TicTacToeServer";

// Mock WebSocket to avoid actual server startup
jest.mock("ws", () => ({
  Server: jest.fn().mockImplementation(() => ({
    on: jest.fn(),
    close: jest.fn(),
  })),
}));

describe("TicTacToeServer", () => {
  test("should create server", () => {
    const server = new TicTacToeServer(8765);
    expect(server).toBeDefined();
    server.close();
  });
});
