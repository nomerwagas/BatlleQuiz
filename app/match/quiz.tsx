import { StyleSheet, View, Text, SafeAreaView, TouchableOpacity, Alert, Image } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import { X, Users, Bot } from 'lucide-react-native';

import { Theme } from '@/constants/Theme';
import { useGame, calculateScore } from '@/contexts/GameContext';
import { getRandomQuestions } from '@/data/questions';
import { auth, getPlayerProfile, PlayerProfile } from '@/lib/auth';
import { subscribeToRoom, updateRoomAnswer, setRoomStatus, forfeitDuel, DuelRoom } from '@/lib/duel';
import { setInGame, goOffline } from '@/lib/presence';
import { AVATARS, AvatarId } from '@/constants/Avatars';

const MAX_TIME = 10;
const TOTAL_ROUNDS = 10;

export default function LiveMatchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { dispatch } = useGame();
  
  const isRealDuel = params.isRealDuel === 'true';
  const roomId = params.roomId as string | undefined;
  
  const [playerProfile, setPlayerProfile] = useState<PlayerProfile | null>(null);
  const [opponentName, setOpponentName] = useState<string>('');
  const [opponentRating, setOpponentRating] = useState<number>(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [opponentAnswer, setOpponentAnswer] = useState<number | null>(null);
  
  const [timeLeft, setTimeLeft] = useState(MAX_TIME);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [currentRound, setCurrentRound] = useState(1);
  const [streak, setStreak] = useState(0);
  const [roundScores, setRoundScores] = useState<number[]>([]);
  const [usedLifeline, setUsedLifeline] = useState(false);
  const [eliminatedOptions, setEliminatedOptions] = useState<number[]>([]);
  const [currentCategory, setCurrentCategory] = useState<string>('');
  const [matchQuestions, setMatchQuestions] = useState<ReturnType<typeof getRandomQuestions>>([]);
  const [aiAnswer, setAiAnswer] = useState<number | null>(null);
  const [aiScore, setAiScore] = useState(0);
  const [playerScore, setPlayerScore] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isGameOver, setIsGameOver] = useState(false);
  const [bothAnswered, setBothAnswered] = useState(false);
  
  const playerScoreRef = useRef(0);
  const aiScoreRef = useRef(0);
  const roundScoresRef = useRef<number[]>([]);
  const hasAnsweredRef = useRef(false);
  const opponentAnsweredRef = useRef(false);
  const currentRoundRef = useRef(1);

  useEffect(() => {
    const loadProfile = async () => {
      if (auth.currentUser) {
        const profile = await getPlayerProfile(auth.currentUser.uid);
        setPlayerProfile(profile);
        
        setInGame(auth.currentUser.uid);
      }
    };
    loadProfile();

    const questions = getRandomQuestions(TOTAL_ROUNDS);
    setMatchQuestions(questions);
    
    playerScoreRef.current = 0;
    aiScoreRef.current = 0;
    roundScoresRef.current = [];
    
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!isRealDuel || !roomId) return;

    const unsubscribe = subscribeToRoom(roomId, (room: DuelRoom | null) => {
      if (!room) return;

      if (room.status === 'finished') {
        handleGameEnd(room);
        return;
      }

      const isPlayer1 = auth.currentUser?.uid === room.player1Uid;
      const opponentAns = isPlayer1 ? room.player1Answer : room.player2Answer;
      const oppScore = isPlayer1 ? room.player1Score : room.player2Score;
      const oppName = isPlayer1 ? room.player1Username : room.player1Username;
      const oppRat = isPlayer1 ? room.player1Rating : room.player1Rating;
      const otherPlayerAns = isPlayer1 ? room.player2Answer : room.player1Answer;
      const otherPlayerScore = isPlayer1 ? room.player2Score : room.player1Score;

      setOpponentAnswer(opponentAns ?? null);
      setOpponentScore(oppScore ?? 0);
      setOpponentName(oppName || 'Opponent');
      setOpponentRating(oppRat ?? 0);

      if (selectedOption !== null) {
        opponentAnsweredRef.current = otherPlayerAns !== null;
        setBothAnswered(otherPlayerAns !== null);
        
        if (otherPlayerAns !== null && !isRevealed) {
          const isCorrect = selectedOption === room.currentRound ? 0 : 0;
          const q = matchQuestions[currentRound - 1];
          if (q) {
            const isAnswerCorrect = selectedOption === q.correctIndex;
            const isOpponentCorrect = otherPlayerAns === q.correctIndex;
            
            setAiAnswer(otherPlayerAns);
            
            if (isAnswerCorrect) {
              const score = calculateScore(true, MAX_TIME - timeLeft, MAX_TIME, streak, 'medium', false);
              playerScoreRef.current = playerScoreRef.current + score;
              setPlayerScore(playerScoreRef.current);
            }
            
            if (isOpponentCorrect) {
              const oppScoreCalc = calculateScore(true, MAX_TIME - timeLeft, MAX_TIME, 0, 'medium', false);
              setOpponentScore(playerScoreRef.current > 0 ? playerScoreRef.current + oppScoreCalc : otherPlayerScore);
            }
            
            setIsRevealed(true);
            
            setTimeout(() => {
              if (currentRound >= TOTAL_ROUNDS) {
                endMatch();
              } else {
                nextRound();
              }
            }, 2000);
          }
        }
      }
    });

    return () => unsubscribe();
  }, [isRealDuel, roomId, selectedOption, currentRound]);

  const handleGameEnd = (room: DuelRoom) => {
    if (isGameOver) return;
    setIsGameOver(true);
    
    const isPlayer1 = auth.currentUser?.uid === room.player1Uid;
    const finalPlayerScore = isPlayer1 ? room.player1Score : room.player2Score;
    const finalOpponentScore = isPlayer1 ? room.player2Score : room.player1Score;
    const winner = room.winner;
    
    let isWinner = false;
    if (winner === 'player1' || winner === 'player2') {
      isWinner = (winner === 'player1') === isPlayer1;
    } else {
      isWinner = finalPlayerScore > finalOpponentScore;
    }
    
    const totalScore = roundScoresRef.current.reduce((a, b) => a + b, 0);
    const avgTimeBonus = totalScore / TOTAL_ROUNDS;
    const currentRating = playerProfile?.rating ?? 1000;
    const earnedRating = isWinner ? 32 : -32;
    const newRating = currentRating + earnedRating;
    
    const stats = {
      correctAnswers: roundScoresRef.current.filter(s => s > 0).length,
      totalQuestions: TOTAL_ROUNDS,
      timeBonus: Math.round(avgTimeBonus),
      streakBonus: Math.round(streak * 10),
      difficultyMultiplier: 1.5,
      baseScore: totalScore,
      totalScore: finalPlayerScore,
      aiScore: finalOpponentScore,
      earnedRating: earnedRating,
      newRating: newRating,
      isWinner: isWinner,
    };
    
    dispatch({ type: 'END_MATCH', payload: stats });
    
    if (auth.currentUser) {
      goOffline(auth.currentUser.uid);
    }
    
    router.replace('/match/result');
  };

  useEffect(() => {
    if (matchQuestions.length > 0) {
      setCurrentCategory(matchQuestions[currentRound - 1]?.category || '');
      currentRoundRef.current = currentRound;
    }
  }, [currentRound, matchQuestions]);

  useEffect(() => {
    if (isLoading || matchQuestions.length === 0 || isGameOver) return;
    if (isRealDuel && bothAnswered) return;
    
    if (timeLeft > 0 && selectedOption === null && !hasAnsweredRef.current) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && selectedOption === null && !hasAnsweredRef.current) {
      handleTimeoutAnswer();
    }
  }, [timeLeft, selectedOption, isLoading, matchQuestions.length, isGameOver, bothAnswered]);

  const handleTimeoutAnswer = () => {
    if (!matchQuestions[currentRound - 1] || hasAnsweredRef.current) return;
    const q = matchQuestions[currentRound - 1];
    handleAnswer(q.correctIndex + 1);
  };

  const nextRound = () => {
    setCurrentRound(prev => prev + 1);
    setTimeLeft(MAX_TIME);
    setSelectedOption(null);
    setIsRevealed(false);
    setAiAnswer(null);
    setOpponentAnswer(null);
    setEliminatedOptions([]);
    setUsedLifeline(false);
    setBothAnswered(false);
    hasAnsweredRef.current = false;
    opponentAnsweredRef.current = false;
  };

  const currentQuestion = matchQuestions[currentRound - 1];

  const handleAnswer = (index: number) => {
    if (selectedOption !== null || hasAnsweredRef.current) return;
    hasAnsweredRef.current = true;
    
    const timeSpent = MAX_TIME - timeLeft;
    const isCorrect = index === currentQuestion.correctIndex;
    
    const score = calculateScore(
      isCorrect,
      timeSpent,
      MAX_TIME,
      streak,
      currentQuestion.difficulty,
      usedLifeline
    );
    
    setSelectedOption(index);
    setIsRevealed(true);
    
    let currentStreak = streak;
    if (isCorrect) {
      currentStreak += 1;
      setStreak(currentStreak);
      const newScore = playerScoreRef.current + score;
      playerScoreRef.current = newScore;
      setPlayerScore(newScore);
    } else {
      setStreak(0);
    }
    
    roundScoresRef.current = [...roundScoresRef.current, score];
    setRoundScores(roundScoresRef.current);
    
    if (isRealDuel && roomId) {
      updateRoomAnswer(roomId, index, isCorrect, playerScoreRef.current);
    } else {
      const aiTime = Math.floor(Math.random() * 8) + 2;
      const aiCorrect = Math.random() > 0.3;
      let aiAnswerIndex = currentQuestion.correctIndex;
      if (!aiCorrect) {
        const wrongOptions = [0, 1, 2, 3].filter(i => i !== currentQuestion.correctIndex);
        aiAnswerIndex = wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
      }
      setAiAnswer(aiAnswerIndex);
      
      const aiScoreAmount = aiCorrect ? calculateScore(true, aiTime, MAX_TIME, 0, currentQuestion.difficulty, false) : 0;
      aiScoreRef.current = aiScoreRef.current + aiScoreAmount;
      setAiScore(aiScoreRef.current);
      
      setTimeout(() => {
        if (currentRound >= TOTAL_ROUNDS) {
          endMatch();
        } else {
          nextRound();
        }
      }, 2000);
    }
  };

  const endMatch = () => {
    if (isGameOver) return;
    setIsGameOver(true);
    
    const finalPlayerScore = playerScoreRef.current;
    const finalAiScore = aiScoreRef.current;
    const finalOpponentScore = opponentScore;
    const totalScore = roundScoresRef.current.reduce((a, b) => a + b, 0);
    
    const isWinner = isRealDuel 
      ? finalPlayerScore > finalOpponentScore
      : finalPlayerScore > finalAiScore;
    
    const avgTimeBonus = totalScore / TOTAL_ROUNDS;
    const currentRating = playerProfile?.rating ?? 1000;
    const earnedRating = isWinner ? 32 : -32;
    const newRating = currentRating + earnedRating;
    
    const opponentFinalScore = isRealDuel ? finalOpponentScore : finalAiScore;
    
    const stats = {
      correctAnswers: roundScoresRef.current.filter(s => s > 0).length,
      totalQuestions: TOTAL_ROUNDS,
      timeBonus: Math.round(avgTimeBonus),
      streakBonus: Math.round(streak * 10),
      difficultyMultiplier: 1.5,
      baseScore: totalScore,
      totalScore: finalPlayerScore,
      aiScore: opponentFinalScore,
      earnedRating: earnedRating,
      newRating: newRating,
      isWinner: isWinner,
    };
    
    dispatch({ type: 'END_MATCH', payload: stats });
    
    if (auth.currentUser) {
      goOffline(auth.currentUser.uid);
    }
    
    router.replace('/match/result');
  };

  const handleForfeit = () => {
    Alert.alert(
      'Forfeit Match',
      isRealDuel 
        ? 'Are you sure you want to forfeit? Your opponent will win!'
        : 'Are you sure you want to forfeit this match?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Forfeit', 
          style: 'destructive',
          onPress: () => {
            if (isRealDuel && roomId) {
              const isPlayer1 = auth.currentUser?.uid;
              const forfeitUid = isPlayer1 ? 'player1' : 'player2';
              forfeitDuel(roomId, forfeitUid);
              
              setIsGameOver(true);
              const stats = {
                correctAnswers: roundScoresRef.current.filter(s => s > 0).length,
                totalQuestions: TOTAL_ROUNDS,
                timeBonus: 0,
                streakBonus: 0,
                difficultyMultiplier: 1.5,
                baseScore: playerScoreRef.current,
                totalScore: playerScoreRef.current,
                aiScore: opponentScore + 1000,
                earnedRating: -32,
                newRating: (playerProfile?.rating ?? 1000) - 32,
                isWinner: false,
              };
              
              dispatch({ type: 'END_MATCH', payload: stats });
              
              if (auth.currentUser) {
                goOffline(auth.currentUser.uid);
              }
              
              router.replace('/match/result');
            } else {
              playerScoreRef.current = 0;
              aiScoreRef.current = 9999;
              endMatch();
            }
          }
        },
      ]
    );
  };

  if (isLoading || !currentQuestion) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading match...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        {/* Player 1 */}
        <View style={styles.playerContainer}>
          <View style={[styles.avatar, { borderColor: Theme.colors.tertiary, overflow: 'hidden' }]}>
            {playerProfile?.avatar && AVATARS[playerProfile.avatar as AvatarId] ? (
              <Image 
                source={AVATARS[playerProfile.avatar as AvatarId]} 
                style={{ width: '100%', height: '100%' }}
              />
            ) : (
              <Text style={styles.avatarText}>
                {playerProfile?.username?.charAt(0).toUpperCase() || 'Y'}
              </Text>
            )}
          </View>
          <Text style={styles.playerScore}>{playerScore}</Text>
          <Text style={styles.playerLabel}>YOU</Text>
        </View>

        {/* Timer */}
        <View style={[styles.timerCircle, timeLeft <= 3 && styles.timerWarning]}>
          <View style={styles.timerInner}>
            <Text style={[styles.timerText, timeLeft <= 3 && styles.timerTextWarning]}>
              0{timeLeft}
            </Text>
          </View>
        </View>

        {/* Player 2 (Opponent) */}
        <View style={styles.playerContainer}>
          <View style={[styles.avatar, { borderColor: Theme.colors.danger }]}>
            {isRealDuel ? (
              <Users size={20} color={Theme.colors.danger} />
            ) : (
              <Bot size={20} color={Theme.colors.danger} />
            )}
          </View>
          <Text style={styles.playerScore}>
            {isRealDuel ? opponentScore : aiScore}
          </Text>
          <Text style={styles.playerLabel}>{isRealDuel ? opponentName : 'AI'}</Text>
        </View>
      </View>

      {/* Round Progress */}
      <View style={styles.roundProgress}>
        {Array.from({ length: TOTAL_ROUNDS }, (_, i) => (
          <View 
            key={i} 
            style={[
              styles.roundDot,
              i < currentRound && styles.roundDotCompleted,
              i === currentRound - 1 && styles.roundDotCurrent,
            ]} 
          />
        ))}
      </View>

      {/* Opponent Answer Indicator */}
      {aiAnswer !== null && isRevealed && (
        <View style={styles.opponentIndicator}>
          <Text style={styles.opponentIndicatorText}>
            {isRealDuel 
              ? `${opponentName} answered: ${String.fromCharCode(65 + (aiAnswer ?? 0))}`
              : `AI answered: ${String.fromCharCode(65 + (aiAnswer ?? 0))}`
            }
          </Text>
        </View>
      )}

      {/* Waiting for opponent */}
      {selectedOption !== null && !isRevealed && isRealDuel && !bothAnswered && (
        <View style={styles.waitingIndicator}>
          <Text style={styles.waitingText}>Waiting for {opponentName}...</Text>
        </View>
      )}

      {/* Question Card */}
      <View style={styles.questionCard}>
        <View style={styles.roundIndicator}>
          <Text style={styles.roundText}>ROUND {currentRound}/{TOTAL_ROUNDS}</Text>
        </View>
        <Text style={styles.questionText}>{currentQuestion.question}</Text>
        <View style={styles.questionFooter}>
          <Text style={styles.categoryBadge}>{currentCategory}</Text>
          <View style={[styles.difficultyBadge, 
            currentQuestion.difficulty === 'easy' && styles.difficultyEasy,
            currentQuestion.difficulty === 'medium' && styles.difficultyMedium,
            currentQuestion.difficulty === 'hard' && styles.difficultyHard
          ]}>
            <Text style={[
              styles.difficultyText,
              currentQuestion.difficulty === 'easy' && styles.difficultyEasyText,
              currentQuestion.difficulty === 'medium' && styles.difficultyMediumText,
              currentQuestion.difficulty === 'hard' && styles.difficultyHardText
            ]}>
              {currentQuestion.difficulty.toUpperCase()}
            </Text>
          </View>
          {isRealDuel && (
            <View style={styles.duelBadge}>
              <Users size={10} color={Theme.colors.secondary} />
              <Text style={styles.duelBadgeText}>REAL DUEL</Text>
            </View>
          )}
        </View>
      </View>

      {/* Options */}
      <View style={styles.optionsContainer}>
        {currentQuestion.options.map((opt, index) => {
          const isSelected = selectedOption === index;
          const isEliminated = eliminatedOptions.includes(index);
          const isCorrect = isRevealed && index === currentQuestion.correctIndex;
          const isWrong = isRevealed && isSelected && index !== currentQuestion.correctIndex;
          const opponentChoseThis = (aiAnswer === index || opponentAnswer === index);
          
          if (isEliminated) return null;
          
          return (
            <TouchableOpacity 
              key={index}
              style={[
                styles.optionButton,
                isSelected && styles.optionSelected,
                isCorrect && styles.optionCorrect,
                isWrong && styles.optionWrong,
                opponentChoseThis && !isSelected && isRevealed && styles.optionOpponentChose
              ]}
              onPress={() => handleAnswer(index)}
              activeOpacity={0.9}
              disabled={selectedOption !== null}
            >
              <Text style={[
                styles.optionLetter,
                isSelected && styles.optionLetterSelected,
                isCorrect && styles.optionLetterCorrect,
                isWrong && styles.optionLetterWrong
              ]}>
                {String.fromCharCode(65 + index)}
              </Text>
              <Text style={[
                styles.optionText,
                isSelected && styles.optionTextSelected
              ]}>
                {opt}
              </Text>
              {opponentChoseThis && !isSelected && isRevealed && (
                <View style={styles.opponentBadge}>
                  {isRealDuel ? (
                    <Users size={12} color={Theme.colors.danger} />
                  ) : (
                    <Bot size={12} color={Theme.colors.danger} />
                  )}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Bottom Nav / Utility area */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.forfeitButton}
          onPress={handleForfeit}
        >
          <X size={18} color={Theme.colors.danger} />
          <Text style={styles.forfeitText}>FORFEIT</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    padding: Theme.spacing.l,
    paddingTop: Theme.spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.l,
    paddingHorizontal: Theme.spacing.s,
  },
  playerContainer: {
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    backgroundColor: `${Theme.colors.surfaceHighlight}`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 16,
    color: Theme.colors.text,
  },
  playerScore: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 20,
    color: Theme.colors.text,
  },
  playerLabel: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
  },
  timerCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  timerWarning: {
    borderColor: Theme.colors.danger,
  },
  timerInner: {
    width: '100%',
    height: '100%',
    borderRadius: 99,
    backgroundColor: Theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 24,
    color: Theme.colors.text,
  },
  timerTextWarning: {
    color: Theme.colors.danger,
  },
  roundProgress: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: Theme.spacing.l,
  },
  roundDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Theme.colors.surfaceHighlight,
  },
  roundDotCompleted: {
    backgroundColor: Theme.colors.secondary,
  },
  roundDotCurrent: {
    backgroundColor: Theme.colors.tertiary,
    width: 24,
  },
  opponentIndicator: {
    backgroundColor: `${Theme.colors.danger}20`,
    padding: Theme.spacing.s,
    borderRadius: Theme.rounding.sm,
    marginBottom: Theme.spacing.m,
    alignItems: 'center',
  },
  opponentIndicatorText: {
    fontFamily: Theme.fonts.body,
    fontSize: 12,
    color: Theme.colors.danger,
  },
  waitingIndicator: {
    backgroundColor: `${Theme.colors.warning}20`,
    padding: Theme.spacing.s,
    borderRadius: Theme.rounding.sm,
    marginBottom: Theme.spacing.m,
    alignItems: 'center',
  },
  waitingText: {
    fontFamily: Theme.fonts.body,
    fontSize: 12,
    color: Theme.colors.warning,
  },
  questionCard: {
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.xl,
    borderRadius: Theme.rounding.lg,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
    marginBottom: Theme.spacing.xl,
    minHeight: 140,
    justifyContent: 'center',
  },
  questionText: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 16,
    color: Theme.colors.text,
    lineHeight: 26,
    textAlign: 'center',
  },
  questionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Theme.spacing.m,
  },
  categoryBadge: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.tertiary,
    backgroundColor: `${Theme.colors.tertiary}20`,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Theme.rounding.sm,
  },
  difficultyBadge: {
    backgroundColor: `${Theme.colors.secondary}20`,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Theme.rounding.sm,
  },
  difficultyText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.secondary,
  },
  difficultyEasy: {
    backgroundColor: `${Theme.colors.secondary}20`,
  },
  difficultyEasyText: {
    color: Theme.colors.secondary,
  },
  difficultyMedium: {
    backgroundColor: `${Theme.colors.warning}20`,
  },
  difficultyMediumText: {
    color: Theme.colors.warning,
  },
  difficultyHard: {
    backgroundColor: `${Theme.colors.danger}20`,
  },
  difficultyHardText: {
    color: Theme.colors.danger,
  },
  duelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: `${Theme.colors.secondary}20`,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Theme.rounding.sm,
  },
  duelBadgeText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.secondary,
  },
  optionsContainer: {
    gap: Theme.spacing.m,
    flex: 1,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
    borderRadius: Theme.rounding.md,
    padding: Theme.spacing.m,
    gap: 16,
  },
  optionSelected: {
    backgroundColor: Theme.colors.secondary,
    borderColor: Theme.colors.secondary,
  },
  optionCorrect: {
    backgroundColor: Theme.colors.secondary,
    borderColor: Theme.colors.secondary,
  },
  optionWrong: {
    backgroundColor: Theme.colors.danger,
    borderColor: Theme.colors.danger,
  },
  optionOpponentChose: {
    borderColor: Theme.colors.danger,
    borderWidth: 2,
  },
  optionLetter: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 16,
    color: Theme.colors.tertiary,
  },
  optionLetterSelected: {
    color: Theme.colors.background,
  },
  optionLetterCorrect: {
    color: Theme.colors.background,
  },
  optionLetterWrong: {
    color: Theme.colors.background,
  },
  optionText: {
    flex: 1,
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 16,
    color: Theme.colors.text,
  },
  optionTextSelected: {
    color: Theme.colors.background,
    fontFamily: Theme.fonts.bodyBold,
  },
  opponentBadge: {
    marginLeft: 'auto',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: Theme.spacing.m,
  },
  forfeitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: Theme.rounding.md,
    borderWidth: 1,
    borderColor: Theme.colors.danger,
  },
  forfeitText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.danger,
  },
  roundIndicator: {
    alignItems: 'center',
    marginBottom: Theme.spacing.s,
  },
  roundText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.background,
  },
  loadingText: {
    fontFamily: Theme.fonts.body,
    fontSize: 16,
    color: Theme.colors.textDim,
  },
});
