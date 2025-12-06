export interface Player {
  client_id: string;
  username: string;
  symbol: "X" | "O";
}

export interface GameState {
  game_id: string;
  board: string[][];
  current_player: number;
  game_over: boolean;
  winner: number | null;
  players: Player[];
}

export interface ServerMessage {
  type:
    | "welcome"
    | "username_set"
    | "waiting"
    | "game_start"
    | "game_update"
    | "game_end"
    | "chat_message"
    | "opponent_disconnected"
    | "error"
    | "stats";
  client_id?: string;
  message?: string;
  game_id?: string;
  your_symbol?: "X" | "O";
  opponent?: string;
  your_turn?: boolean;
  board?: string[][];
  winner?: string | null;
  you_won?: boolean;
  final_board?: string[][];
  username?: string;
  timestamp?: string;
  game_over?: boolean;
  stats?: {
    total_connections: number;
    active_connections: number;
    total_games: number;
    completed_games: number;
    active_games: number;
    waiting_players: number;
  };
}

export interface ClientMessage {
  type:
    | "set_username"
    | "find_game"
    | "make_move"
    | "chat_message"
    | "get_stats";
  username?: string;
  row?: number;
  col?: number;
  message?: string;
}

export interface ConnectionState {
  connected: boolean;
  clientId: string | null;
  username: string;
}

export interface ChatMessage {
  username: string;
  message: string;
  timestamp: string;
}

export interface ClientInfo {
  websocket: any;
  username: string;
  game_id: string | null;
  connected_at: Date;
}

export interface Game {
  game_id: string;
  players: string[];
  board: string[][];
  current_player: number;
  game_over: boolean;
  winner: number | null;
  created_at: Date;
}
