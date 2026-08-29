import { http } from "./http";

export interface LeaderboardEntry {
  userId: number;
  username: string;
  gamesPlayed: number;
  gamesWon: number;
  totalScore: number;
}

export const getLeaderboard = () =>
  http.get<LeaderboardEntry[]>("/stats/leaderboard");
