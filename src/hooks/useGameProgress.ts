import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ACHIEVEMENTS } from "@/constants/achievements";
import { useToast } from "@/hooks/use-toast";

interface LeaderboardEntry {
  user_id: string;
  game_id: string;
  score: number;
  username?: string;
  avatar_url?: string;
}

export interface GameResult {
  best_score: number;
  new_achievements: string[];
  challenge_completed: boolean;
  reward_points: number;
}

export const useGameProgress = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [userAchievements, setUserAchievements] = useState<string[]>([]);
  const [leaderboard, setLeaderboard] = useState<Record<string, LeaderboardEntry[]>>({});
  const [userScores, setUserScores] = useState<Record<string, number>>({});
  const [gamesPlayed, setGamesPlayed] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const sessionRef = useRef<{ id: string; gameId: string } | null>(null);

  // Fetch user achievements
  const fetchUserAchievements = useCallback(async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from("user_achievements")
      .select("achievement_id")
      .eq("user_id", user.id);
    
    if (data) {
      setUserAchievements(data.map((a) => a.achievement_id));
    }
  }, [user]);

  // Fetch user scores
  const fetchUserScores = useCallback(async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from("game_scores")
      .select("game_id, score")
      .eq("user_id", user.id);
    
    if (data) {
      const scores: Record<string, number> = {};
      let total = 0;
      data.forEach((s) => {
        scores[s.game_id] = s.score;
        total += s.score;
      });
      setUserScores(scores);
      setTotalScore(total);
      setGamesPlayed(data.length);
    }
  }, [user]);

  // Fetch global leaderboard
  const fetchLeaderboard = useCallback(async (gameId?: string) => {
    let query = supabase
      .from("game_scores")
      .select(`
        user_id,
        game_id,
        score,
        profiles (
          username,
          avatar_url
        )
      `)
      .order("score", { ascending: false })
      .limit(10);
    
    if (gameId) {
      query = query.eq("game_id", gameId);
    }
    
    const { data } = await query;
    
    if (data) {
      const grouped: Record<string, LeaderboardEntry[]> = {};
      data.forEach((entry: any) => {
        const gameKey = entry.game_id;
        if (!grouped[gameKey]) grouped[gameKey] = [];
        grouped[gameKey].push({
          user_id: entry.user_id,
          game_id: entry.game_id,
          score: entry.score,
          username: entry.profiles?.username,
          avatar_url: entry.profiles?.avatar_url,
        });
      });
      setLeaderboard((prev) => ({ ...prev, ...grouped }));
    }
  }, []);

  // Start a server-tracked play; scores are only accepted for a play the server knows about
  const startSession = useCallback(async (gameId: string, matchId?: string | null) => {
    sessionRef.current = null;
    if (!user) return;
    const { data, error } = await supabase.rpc("start_game_session", {
      _game_id: gameId,
      _match_id: matchId ?? undefined,
    });
    if (error) {
      console.error("Error starting game session:", error);
      return;
    }
    sessionRef.current = { id: data as string, gameId };
  }, [user]);

  // Report a finished play. The server records the score, achievements,
  // daily challenge progress and any multiplayer result.
  const submitScore = useCallback(async (gameId: string, score: number, streakMax: number = 0): Promise<GameResult | null> => {
    if (!user) return null;
    const session = sessionRef.current;
    sessionRef.current = null;
    if (!session || session.gameId !== gameId) {
      toast({ title: "Score not saved", description: "We couldn't verify this game. Start a new game to try again.", variant: "destructive" });
      void startSession(gameId);
      return null;
    }

    const { data, error } = await supabase.rpc("finish_game_session", {
      _session_id: session.id,
      _score: Math.round(score),
      _streak: Math.round(streakMax),
    });
    void startSession(gameId);
    if (error) {
      console.error("Error saving score:", error);
      toast({ title: "Score not saved", description: "This result couldn't be verified, so it wasn't added to the leaderboard.", variant: "destructive" });
      return null;
    }

    const result = data as unknown as GameResult;
    const unlocked = ACHIEVEMENTS.filter((a) => result.new_achievements?.includes(a.id));
    unlocked.forEach((achievement) => {
      toast({
        title: `🏆 Achievement Unlocked!`,
        description: `${achievement.icon} ${achievement.name}: ${achievement.description}`,
      });
    });
    if (unlocked.length > 0) setUserAchievements((prev) => [...prev, ...unlocked.map((a) => a.id)]);

    fetchUserScores();
    fetchLeaderboard(gameId);
    return result;
  }, [user, toast, startSession, fetchUserScores, fetchLeaderboard]);

  useEffect(() => {
    if (user) {
      fetchUserAchievements();
      fetchUserScores();
      fetchLeaderboard();
    }
  }, [user, fetchUserAchievements, fetchUserScores, fetchLeaderboard]);

  return {
    userAchievements,
    leaderboard,
    userScores,
    gamesPlayed,
    totalScore,
    submitScore,
    startSession,
    fetchLeaderboard,
    refreshData: () => {
      fetchUserAchievements();
      fetchUserScores();
      fetchLeaderboard();
    },
  };
};