import React, { createContext, useContext, useReducer, ReactNode } from 'react';

export type GameState = 'lobby' | 'searching' | 'match' | 'round' | 'result' | 'gameover';

export interface Tier {
  name: string;
  minRating: number;
  maxRating: number;
  color: string;
}

export const TIERS: Tier[] = [
  { name: 'Iron', minRating: 0, maxRating: 1200, color: '#78716C' },
  { name: 'Bronze', minRating: 1201, maxRating: 1400, color: '#CD7F32' },
  { name: 'Silver', minRating: 1401, maxRating: 1600, color: '#C0C0C0' },
  { name: 'Gold', minRating: 1601, maxRating: 1800, color: '#FFD700' },
  { name: 'Platinum', minRating: 1801, maxRating: 2000, color: '#E5E4E2' },
  { name: 'Diamond', minRating: 2001, maxRating: 2200, color: '#B9F2FF' },
  { name: 'Master', minRating: 2201, maxRating: 99999, color: '#9333EA' },
];

export function getTier(rating: number): Tier {
  for (const tier of TIERS) {
    if (rating >= tier.minRating && rating <= tier.maxRating) {
      return tier;
    }
  }
  return TIERS[TIERS.length - 1];
}

export interface Player {
  id: string;
  name: string;
  rating: number;
  wins: number;
  losses: number;
  streak: number;
}

export interface Match {
  player: Player;
  opponent: Player;
  currentRound: number;
  totalRounds: number;
  timePerRound: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface RoundState {
  questionIndex: number;
  selectedAnswer: number | null;
  isCorrect: boolean | null;
  timeSpent: number;
  usedLifeline: boolean;
}

export interface GameStats {
  correctAnswers: number;
  totalQuestions: number;
  timeBonus: number;
  streakBonus: number;
  difficultyMultiplier: number;
  baseScore: number;
  totalScore: number;
  aiScore: number;
  earnedRating: number;
  newRating: number;
  isWinner: boolean;
}

interface GameContextState {
  state: GameState;
  match: Match | null;
  round: RoundState | null;
  stats: GameStats | null;
}

type GameAction =
  | { type: 'START_SEARCH' }
  | { type: 'FOUND_MATCH'; payload: Match }
  | { type: 'START_MATCH' }
  | { type: 'START_ROUND'; payload: RoundState }
  | { type: 'SELECT_ANSWER'; payload: number }
  | { type: 'REVEAL_ANSWER' }
  | { type: 'END_ROUND' }
  | { type: 'END_MATCH'; payload: GameStats }
  | { type: 'GAME_OVER' }
  | { type: 'RESET' }
  | { type: 'USE_LIFELINE' };

const initialState: GameContextState = {
  state: 'lobby',
  match: null,
  round: null,
  stats: null,
};

function gameReducer(state: GameContextState, action: GameAction): GameContextState {
  switch (action.type) {
    case 'START_SEARCH':
      return { ...state, state: 'searching' };
    case 'FOUND_MATCH':
      return { ...state, match: action.payload, state: 'match' };
    case 'START_MATCH':
      return { ...state, state: 'match' };
    case 'START_ROUND':
      return { ...state, round: action.payload, state: 'round' };
    case 'SELECT_ANSWER':
      if (!state.round) return state;
      return {
        ...state,
        round: { ...state.round, selectedAnswer: action.payload },
      };
    case 'REVEAL_ANSWER':
      if (!state.round) return state;
      return {
        ...state,
        round: { ...state.round, isCorrect: action.type === 'REVEAL_ANSWER' ? true : null },
      };
    case 'END_ROUND':
      return { ...state, state: 'result' };
    case 'END_MATCH':
      return { ...state, stats: action.payload, state: 'result' };
    case 'GAME_OVER':
      return { ...state, state: 'gameover' };
    case 'USE_LIFELINE':
      if (!state.round) return state;
      return {
        ...state,
        round: { ...state.round, usedLifeline: true },
      };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

interface GameContextValue {
  gameState: GameContextState;
  dispatch: React.Dispatch<GameAction>;
}

const GameContext = createContext<GameContextValue | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const [gameState, dispatch] = useReducer(gameReducer, initialState);

  return (
    <GameContext.Provider value={{ gameState, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}

export function calculateElo(
  playerRating: number,
  opponentRating: number,
  actualScore: number,
  kFactor: number = 32
): number {
  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  const newRating = playerRating + kFactor * (actualScore - expectedScore);
  return Math.round(newRating);
}

export function calculateScore(
  isCorrect: boolean,
  timeSpent: number,
  maxTime: number,
  currentStreak: number,
  difficulty: 'easy' | 'medium' | 'hard',
  usedLifeline: boolean
): number {
  const difficultyMultipliers = {
    easy: 1,
    medium: 1.5,
    hard: 2,
  };

  const difficultyMultiplier = difficultyMultipliers[difficulty];
  let finalScore = 0;

  if (isCorrect) {
    const timeBonus = Math.max(0, (maxTime - timeSpent) / maxTime);
    const streakMultiplier = 1 + (currentStreak * 0.5);

    finalScore = 100 * timeBonus * streakMultiplier * difficultyMultiplier;

    if (usedLifeline) {
      finalScore = finalScore * 0.5;
    }
  }

  return Math.round(finalScore);
}