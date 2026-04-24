import { StyleSheet, View, Text, SafeAreaView, TouchableOpacity, Dimensions, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, RefreshCcw, Home as HomeIcon, Trophy, XCircle, Star, Target, Zap, Clock, Award, Shield } from 'lucide-react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  withTiming, 
  interpolate,
  Extrapolation
} from 'react-native-reanimated';

import { Theme } from '@/constants/Theme';
import { useGame, getTier, TIERS } from '@/contexts/GameContext';
import { auth, updatePlayerStats } from '@/lib/auth';

const { width } = Dimensions.get('window');

export default function ResultScreen() {
  const router = useRouter();
  const { gameState, dispatch } = useGame();
  const [isAnimating, setIsAnimating] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  
  const stats = gameState.stats;
  
  const isWinner = stats?.isWinner ?? false;
  
  const playerScore = stats?.totalScore ?? 0;
  const aiScore = stats?.aiScore ?? 0;
  const earnedRating = stats?.earnedRating ?? 0;
  const previousRating = stats?.newRating ? stats.newRating - earnedRating : 1000;
  const newRating = stats?.newRating ?? 1000;
  const correctAnswers = stats?.correctAnswers ?? 0;
  const totalQuestions = stats?.totalQuestions ?? 10;
  const timeBonus = stats?.timeBonus ?? 0;
  const streakBonus = stats?.streakBonus ?? 0;
  const baseScore = stats?.baseScore ?? 0;
  const accuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  
  const currentTier = getTier(newRating);
  const previousTier = getTier(previousRating);
  const tierChanged = currentTier.name !== previousTier.name;
  
  const titleScale = useSharedValue(0);
  const titleOpacity = useSharedValue(0);
  const statsOpacity = useSharedValue(0);
  const scoreOpacity = useSharedValue(0);
  const actionsOpacity = useSharedValue(0);
  
  useEffect(() => {
    if (stats && !hasLoaded) {
      titleScale.value = withSpring(1, { damping: 12, stiffness: 100 });
      titleOpacity.value = withTiming(1, { duration: 500 });
      
      setTimeout(() => {
        statsOpacity.value = withTiming(1, { duration: 600 });
        scoreOpacity.value = withTiming(1, { duration: 600 });
      }, 300);
      
      setTimeout(() => {
        actionsOpacity.value = withTiming(1, { duration: 500 });
        setIsAnimating(false);
      }, 800);
      
      if (auth.currentUser) {
        updatePlayerStats(auth.currentUser.uid, isWinner, earnedRating);
      }
      
      setHasLoaded(true);
    }
  }, [stats, hasLoaded]);

  const titleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: titleScale.value }],
    opacity: titleOpacity.value,
  }));

  const statsAnimatedStyle = useAnimatedStyle(() => ({
    opacity: statsOpacity.value,
    transform: [
      { translateY: interpolate(statsOpacity.value, [0, 1], [30, 0], Extrapolation.CLAMP) }
    ],
  }));

  const scoreAnimatedStyle = useAnimatedStyle(() => ({
    opacity: scoreOpacity.value,
    transform: [
      { translateY: interpolate(scoreOpacity.value, [0, 1], [20, 0], Extrapolation.CLAMP) }
    ],
  }));

  const actionsAnimatedStyle = useAnimatedStyle(() => ({
    opacity: actionsOpacity.value,
    transform: [
      { translateY: interpolate(actionsOpacity.value, [0, 1], [20, 0], Extrapolation.CLAMP) }
    ],
  }));

  const handleRematch = () => {
    router.replace('/match/searching');
  };

  const handleHome = () => {
    router.push('/(tabs)');
  };

  if (!stats) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
          <Text style={styles.loadingText}>Loading results...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoText}>KINETIC</Text>
              <Text style={styles.logoSubtext}>QUIZ BATTLE</Text>
            </View>
            <View style={styles.eloContainer}>
              <Text style={styles.eloLabel}>YOUR RATING</Text>
              <View style={styles.eloRow}>
                <Text style={styles.eloRating}>{newRating}</Text>
                <View style={[styles.tierBadge, { backgroundColor: currentTier.color + '30', borderColor: currentTier.color }]}>
                  <Text style={[styles.tierBadgeText, { color: currentTier.color }]}>{currentTier.name}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Main Result Title */}
          <Animated.View style={[styles.titleSection, titleAnimatedStyle]}>
            <View style={[
              styles.resultIconContainer,
              { backgroundColor: isWinner ? Theme.colors.secondary + '20' : Theme.colors.danger + '20' }
            ]}>
              {isWinner ? (
                <Trophy size={40} color={Theme.colors.secondary} />
              ) : (
                <XCircle size={40} color={Theme.colors.danger} />
              )}
            </View>
            <Text style={[
              styles.mainTitle,
              { color: isWinner ? Theme.colors.secondary : Theme.colors.danger }
            ]}>
              {isWinner ? 'VICTORY!' : 'DEFEAT'}
            </Text>
            <Text style={styles.subTitle}>
              {isWinner ? 'Congratulations! You dominated the battle.' : 'Better luck next time! Keep practicing.'}
            </Text>
          </Animated.View>

          {/* Score Comparison */}
          <Animated.View style={[styles.scoreSection, scoreAnimatedStyle]}>
            <View style={styles.scoreComparison}>
              {/* Player Score */}
              <View style={styles.scoreCard}>
                <View style={[styles.scoreAvatar, { borderColor: Theme.colors.tertiary }]}>
                  <Text style={styles.avatarLabel}>YOU</Text>
                </View>
                <Text style={styles.scoreLabel}>PLAYER</Text>
                <Text style={[styles.scoreValue, isWinner && styles.winnerScore]}>{playerScore}</Text>
                {isWinner && (
                  <View style={styles.winnerBadge}>
                    <Trophy size={12} color={Theme.colors.secondary} />
                  </View>
                )}
              </View>

              {/* VS Divider */}
              <View style={styles.vsContainer}>
                <View style={styles.vsLine} />
                <View style={styles.vsCircle}>
                  <Text style={styles.vsText}>VS</Text>
                </View>
                <View style={styles.vsLine} />
              </View>

              {/* AI Score */}
              <View style={styles.scoreCard}>
                <View style={[styles.scoreAvatar, { borderColor: Theme.colors.danger }]}>
                  <Text style={styles.avatarLabel}>AI</Text>
                </View>
                <Text style={styles.scoreLabel}>OPPONENT</Text>
                <Text style={[styles.scoreValue, !isWinner && styles.winnerScore]}>{aiScore}</Text>
                {!isWinner && (
                  <View style={styles.winnerBadge}>
                    <Trophy size={12} color={Theme.colors.danger} />
                  </View>
                )}
              </View>
            </View>

            {/* Score Difference */}
            <View style={styles.scoreDifference}>
              <Text style={styles.scoreDifferenceText}>
                {playerScore > aiScore ? `+${playerScore - aiScore}` : `-${aiScore - playerScore}`} points difference
              </Text>
            </View>
          </Animated.View>

          {/* Rating Change */}
          <Animated.View style={[styles.ratingSection, statsAnimatedStyle]}>
            <View style={styles.ratingCard}>
              <View style={styles.ratingHeader}>
                <Text style={styles.ratingTitle}>RATING CHANGE</Text>
                {tierChanged && (
                  <View style={[styles.promotionBadge, { backgroundColor: Theme.colors.secondary + '20' }]}>
                    <Star size={12} color={Theme.colors.secondary} />
                    <Text style={styles.promotionText}>TIER UP!</Text>
                  </View>
                )}
              </View>
              
              <View style={styles.ratingChangeContainer}>
                <View style={styles.ratingColumn}>
                  <Text style={styles.ratingColumnLabel}>BEFORE</Text>
                  <Text style={styles.ratingOldValue}>{previousRating}</Text>
                  <View style={[styles.miniTierBadge, { backgroundColor: previousTier.color + '30' }]}>
                    <Text style={[styles.miniTierText, { color: previousTier.color }]}>{previousTier.name}</Text>
                  </View>
                </View>
                
                <View style={styles.ratingArrow}>
                  <View style={[
                    styles.ratingChangeBadge,
                    earnedRating >= 0 ? styles.ratingGain : styles.ratingLoss
                  ]}>
                    {earnedRating >= 0 ? (
                      <TrendingUp size={16} color={Theme.colors.secondary} />
                    ) : (
                      <TrendingDown size={16} color={Theme.colors.danger} />
                    )}
                    <Text style={[
                      styles.ratingChangeValue,
                      { color: earnedRating >= 0 ? Theme.colors.secondary : Theme.colors.danger }
                    ]}>
                      {earnedRating >= 0 ? '+' : ''}{earnedRating}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.ratingColumn}>
                  <Text style={styles.ratingColumnLabel}>AFTER</Text>
                  <Text style={styles.ratingNewValue}>{newRating}</Text>
                  <View style={[styles.miniTierBadge, { backgroundColor: currentTier.color + '30' }]}>
                    <Text style={[styles.miniTierText, { color: currentTier.color }]}>{currentTier.name}</Text>
                  </View>
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Performance Stats Grid */}
          <Animated.View style={[styles.statsSection, statsAnimatedStyle]}>
            <Text style={styles.sectionTitle}>PERFORMANCE BREAKDOWN</Text>
            
            <View style={styles.statsGrid}>
              {/* Accuracy */}
              <View style={styles.statCard}>
                <View style={[styles.statIconContainer, { backgroundColor: Theme.colors.tertiary + '20' }]}>
                  <Target size={20} color={Theme.colors.tertiary} />
                </View>
                <Text style={styles.statValue}>{accuracy}%</Text>
                <Text style={styles.statLabel}>ACCURACY</Text>
                <Text style={styles.statDetail}>{correctAnswers}/{totalQuestions} correct</Text>
              </View>

              {/* Time Bonus */}
              <View style={styles.statCard}>
                <View style={[styles.statIconContainer, { backgroundColor: Theme.colors.warning + '20' }]}>
                  <Clock size={20} color={Theme.colors.warning} />
                </View>
                <Text style={styles.statValue}>{timeBonus}</Text>
                <Text style={styles.statLabel}>TIME BONUS</Text>
                <Text style={styles.statDetail}>Speed bonus points</Text>
              </View>

              {/* Streak Bonus */}
              <View style={styles.statCard}>
                <View style={[styles.statIconContainer, { backgroundColor: Theme.colors.secondary + '20' }]}>
                  <Zap size={20} color={Theme.colors.secondary} />
                </View>
                <Text style={styles.statValue}>{streakBonus}</Text>
                <Text style={styles.statLabel}>STREAK BONUS</Text>
                <Text style={styles.statDetail}>Consecutive wins</Text>
              </View>

              {/* Base Score */}
              <View style={styles.statCard}>
                <View style={[styles.statIconContainer, { backgroundColor: Theme.colors.primary + '20' }]}>
                  <Award size={20} color={Theme.colors.primary} />
                </View>
                <Text style={styles.statValue}>{baseScore}</Text>
                <Text style={styles.statLabel}>BASE SCORE</Text>
                <Text style={styles.statDetail}>Before bonuses</Text>
              </View>
            </View>
          </Animated.View>

          {/* Tier Progress */}
          <Animated.View style={[styles.tierProgressSection, statsAnimatedStyle]}>
            <View style={styles.tierProgressCard}>
              <View style={styles.tierProgressHeader}>
                <Text style={styles.tierProgressTitle}>TIER PROGRESS</Text>
                <View style={[styles.currentTierBadge, { backgroundColor: currentTier.color + '30', borderColor: currentTier.color }]}>
                  <Shield size={14} color={currentTier.color} />
                  <Text style={[styles.currentTierText, { color: currentTier.color }]}>{currentTier.name}</Text>
                </View>
              </View>
              
              <View style={styles.tierProgressBar}>
                <View style={[styles.tierProgressFill, { 
                  width: `${Math.min(100, ((newRating - currentTier.minRating) / (currentTier.maxRating - currentTier.minRating)) * 100)}%`,
                  backgroundColor: currentTier.color 
                }]} />
              </View>
              
              <View style={styles.tierLabels}>
                <Text style={styles.tierLabelText}>{currentTier.name}</Text>
                <Text style={styles.tierLabelNext}>
                  {currentTier.name !== 'Master' ? `${TIERS[TIERS.findIndex(t => t.name === currentTier.name) + 1]?.name || 'Max'}` : 'Max Rank'}
                </Text>
              </View>
            </View>
          </Animated.View>
        </ScrollView>

        {/* Action Buttons - Fixed at bottom */}
        <Animated.View style={[styles.actionsSection, actionsAnimatedStyle]}>
          <TouchableOpacity 
            style={styles.rematchButton}
            onPress={handleRematch}
            activeOpacity={0.8}
          >
            <RefreshCcw size={18} color={Theme.colors.background} />
            <Text style={styles.rematchButtonText}>PLAY AGAIN</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.homeButton}
            onPress={handleHome}
            activeOpacity={0.8}
          >
            <HomeIcon size={18} color={Theme.colors.text} />
            <Text style={styles.homeButtonText}>HOME</Text>
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  content: {
    flex: 1,
    padding: Theme.spacing.l,
  },
  
  // Loading State
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingSpinner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: Theme.colors.primary,
    borderTopColor: 'transparent',
  },
  loadingText: {
    marginTop: 16,
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
  },

  // ScrollView
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: Theme.spacing.l,
    paddingBottom: 100,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.xl,
    paddingTop: Theme.spacing.s,
  },
  logoContainer: {
    alignItems: 'flex-start',
  },
  logoText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 20,
    color: Theme.colors.text,
    letterSpacing: 2,
  },
  logoSubtext: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
  },
  eloContainer: {
    alignItems: 'flex-end',
  },
  eloLabel: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
  },
  eloRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eloRating: {
    fontFamily: Theme.fonts.headline,
    fontSize: 24,
    color: Theme.colors.text,
    fontWeight: '700',
  },
  tierBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Theme.rounding.sm,
    borderWidth: 1,
  },
  tierBadgeText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    fontWeight: '600',
  },

  // Title Section
  titleSection: {
    alignItems: 'center',
    marginBottom: Theme.spacing.xl,
  },
  resultIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.m,
  },
  mainTitle: {
    fontFamily: Theme.fonts.headline,
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 8,
  },
  subTitle: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
    textAlign: 'center',
  },

  // Score Section
  scoreSection: {
    marginBottom: Theme.spacing.xl,
  },
  scoreComparison: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.rounding.lg,
    padding: Theme.spacing.l,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  scoreCard: {
    alignItems: 'center',
    flex: 1,
  },
  scoreAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    backgroundColor: Theme.colors.surfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatarLabel: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.text,
  },
  scoreLabel: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 11,
    color: Theme.colors.textDim,
    marginBottom: 4,
  },
  scoreValue: {
    fontFamily: Theme.fonts.headline,
    fontSize: 32,
    color: Theme.colors.text,
    fontWeight: '700',
  },
  winnerScore: {
    color: Theme.colors.secondary,
  },
  winnerBadge: {
    marginTop: 4,
  },
  vsContainer: {
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.m,
  },
  vsLine: {
    width: 20,
    height: 2,
    backgroundColor: Theme.colors.surfaceHighlight,
  },
  vsCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Theme.colors.surfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  vsText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 12,
    color: Theme.colors.textDim,
  },
  scoreDifference: {
    alignItems: 'center',
    marginTop: Theme.spacing.m,
  },
  scoreDifferenceText: {
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 12,
    color: Theme.colors.textDim,
  },

  // Rating Section
  ratingSection: {
    marginBottom: Theme.spacing.xl,
  },
  ratingCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.rounding.lg,
    padding: Theme.spacing.l,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  ratingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.m,
  },
  ratingTitle: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.textDim,
    letterSpacing: 1,
  },
  promotionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Theme.rounding.sm,
  },
  promotionText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.secondary,
  },
  ratingChangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingColumn: {
    alignItems: 'center',
    flex: 1,
  },
  ratingColumnLabel: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    marginBottom: 4,
  },
  ratingOldValue: {
    fontFamily: Theme.fonts.headline,
    fontSize: 24,
    color: Theme.colors.textDim,
  },
  ratingNewValue: {
    fontFamily: Theme.fonts.headline,
    fontSize: 24,
    color: Theme.colors.text,
    fontWeight: '700',
  },
  miniTierBadge: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Theme.rounding.sm,
  },
  miniTierText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 9,
  },
  ratingArrow: {
    alignItems: 'center',
  },
  ratingChangeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Theme.rounding.pill,
  },
  ratingGain: {
    backgroundColor: Theme.colors.secondary + '20',
  },
  ratingLoss: {
    backgroundColor: Theme.colors.danger + '20',
  },
  ratingChangeValue: {
    fontFamily: Theme.fonts.headline,
    fontSize: 16,
    fontWeight: '700',
  },

  // Stats Section
  statsSection: {
    marginBottom: Theme.spacing.xl,
  },
  sectionTitle: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.textDim,
    letterSpacing: 1,
    marginBottom: Theme.spacing.m,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.m,
  },
  statCard: {
    width: (width - Theme.spacing.l * 2 - Theme.spacing.m) / 2 - Theme.spacing.m / 2,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.rounding.md,
    padding: Theme.spacing.m,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontFamily: Theme.fonts.headline,
    fontSize: 22,
    color: Theme.colors.text,
    fontWeight: '700',
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  statDetail: {
    fontFamily: Theme.fonts.body,
    fontSize: 10,
    color: Theme.colors.textDim,
  },

  // Tier Progress Section
  tierProgressSection: {
    marginBottom: Theme.spacing.xl,
  },
  tierProgressCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.rounding.lg,
    padding: Theme.spacing.l,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  tierProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.m,
  },
  tierProgressTitle: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.textDim,
    letterSpacing: 1,
  },
  currentTierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.rounding.sm,
    borderWidth: 1,
  },
  currentTierText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 11,
  },
  tierProgressBar: {
    height: 8,
    backgroundColor: Theme.colors.surfaceHighlight,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  tierProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  tierLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tierLabelText: {
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 11,
    color: Theme.colors.text,
  },
  tierLabelNext: {
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 11,
    color: Theme.colors.textDim,
  },

  // Actions Section
  actionsSection: {
    flexDirection: 'row',
    gap: Theme.spacing.m,
    paddingHorizontal: Theme.spacing.l,
    paddingVertical: Theme.spacing.m,
    backgroundColor: Theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.surfaceHighlight,
  },
  rematchButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    backgroundColor: Theme.colors.primary,
    borderRadius: Theme.rounding.md,
  },
  rematchButtonText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 14,
    color: Theme.colors.background,
    fontWeight: '700',
  },
  homeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.rounding.md,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  homeButtonText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 14,
    color: Theme.colors.text,
    fontWeight: '700',
  },
});
