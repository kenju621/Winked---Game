// /lib/types.ts

export type SessionRow = {
  id: string;
  code: string;
  status: 'lobby' | 'active' | 'over';
  created_at: string;
};

export type PlayerRow = {
  id: string;
  session_id: string;
  name: string;
  is_killer: boolean;
  is_alive: boolean;
  joined_at: string;
};

export type EventRow = {
  id: number;
  session_id: string;
  type:
    | 'player_joined'
    | 'player_died'
    | 'guess_made'
    | 'killer_found'
    | 'all_victims_dead'
    | 'game_started'
    | 'game_over'
    | 'killer_ack_death'
    | 'killer_survived';
  actor_name: string | null;
  payload: Record<string, any>;
  created_at: string;
};
