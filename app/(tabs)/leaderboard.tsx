import { StyleSheet, View, Text, SafeAreaView, FlatList, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { useEffect, useState } from 'react';
import { MonitorPlay, Trophy, TrendingUp, Flame } from 'lucide-react-native';
import { collection, query, orderBy, getDocs, doc, getDoc } from 'firebase/firestore';

import { Theme } from '@/constants/Theme';
import { auth, PlayerProfile } from '@/lib/auth';
import { db } from '@/lib/firebase';
import { getTier, TIERS } from '@/contexts/GameContext';
import { AVATARS, AvatarId } from '@/constants/Avatars';

interface LeaderboardPlayer extends PlayerProfile {
  rank: number;
}

const TIER_COLORS: { [key: string]: string } = {
  'Iron': '#78716C',
  'Bronze': '#CD7F32',
  'Silver': '#C0C0C0',
  'Gold': '#FFD700',
  'Platinum': '#E5E4E2',
  'Diamond': '#B9F2FF',
  'Master': '#9333EA',
};

export default function RankingsScreen() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardPlayer[]>([]);
  const [currentPlayer, setCurrentPlayer] = useState<PlayerProfile | null>(null);
  const [playerRank, setPlayerRank] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const playersRef = collection(db, 'players');
        const q = query(playersRef, orderBy('rating', 'desc'));
        const snapshot = await getDocs(q);
        
        const players: LeaderboardPlayer[] = [];
        let rank = 1;
        
        snapshot.forEach((doc) => {
          const playerData = doc.data() as PlayerProfile;
          players.push({ ...playerData, rank });
          rank++;
        });
        
        setLeaderboard(players);
        
        if (auth.currentUser) {
          const userPlayer = players.find(p => p.uid === auth.currentUser?.uid);
          if (userPlayer) {
            setCurrentPlayer(userPlayer);
            setPlayerRank(userPlayer.rank);
          } else {
            const userDoc = await getDoc(doc(db, 'players', auth.currentUser.uid));
            if (userDoc.exists()) {
              setCurrentPlayer(userDoc.data() as PlayerProfile);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching leaderboard:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  const getCurrentTier = (rating: number) => getTier(rating);
  const winRate = currentPlayer 
    ? currentPlayer.totalGames > 0 
      ? Math.round((currentPlayer.wins / currentPlayer.totalGames) * 100) 
      : 0 
    : 0;

  const currentTier = currentPlayer ? getCurrentTier(currentPlayer.rating) : null;
  const nextTierIndex = currentTier ? TIERS.findIndex(t => t.name === currentTier.name) + 1 : -1;
  const nextTier = nextTierIndex < TIERS.length ? TIERS[nextTierIndex] : null;
  
  const progressToNextTier = currentTier && nextTier 
    ? Math.min(100, Math.max(0, ((currentPlayer?.rating ?? 0) - currentTier.minRating) / (nextTier.minRating - currentTier.minRating) * 100))
    : 0;

  const topThree = leaderboard.slice(0, 3);
  const restOfLeaderboard = leaderboard.slice(3);

  const renderTopThree = () => {
    if (topThree.length < 3) return null;
    
    const second = topThree[1];
    const first = topThree[0];
    const third = topThree[2];

    return (
      <View style={styles.topThreeContainer}>
        <View style={[styles.topThreeItem, { marginTop: 24 }]}>
          <View style={[styles.topThreeAvatar, { borderColor: TIER_COLORS[getCurrentTier(third.rating).name] || Theme.colors.surfaceHighlight, overflow: 'hidden' }]}>
            {third.avatar && AVATARS[third.avatar as AvatarId] ? (
              <Image source={AVATARS[third.avatar as AvatarId]} style={{ width: '100%', height: '100%' }} />
            ) : (
              <Text style={styles.topThreeRankBadge}>3</Text>
            )}
          </View>
          <Trophy size={16} color={TIER_COLORS['Bronze']} style={styles.trophyIcon} />
          <Text style={styles.topThreeName} numberOfLines={1}>{third.username || 'Player'}</Text>
          <Text style={styles.topThreeElo}>{third.rating}</Text>
          <View style={[styles.miniTierBadge, { backgroundColor: TIER_COLORS[getCurrentTier(third.rating).name] + '30' }]}>
            <Text style={[styles.miniTierText, { color: TIER_COLORS[getCurrentTier(third.rating).name] }]}>
              {getCurrentTier(third.rating).name}
            </Text>
          </View>
        </View>

        <View style={styles.topThreeItem}>
          <View style={[styles.topThreeAvatar, styles.firstPlaceAvatar, { borderColor: TIER_COLORS[getCurrentTier(first.rating).name] || Theme.colors.secondary, overflow: 'hidden' }]}>
            {first.avatar && AVATARS[first.avatar as AvatarId] ? (
              <Image source={AVATARS[first.avatar as AvatarId]} style={{ width: '100%', height: '100%' }} />
            ) : (
              <Text style={[styles.topThreeRankBadge, styles.firstPlaceBadge]}>1</Text>
            )}
          </View>
          <Trophy size={24} color={TIER_COLORS['Gold']} style={styles.trophyIcon} />
          <Text style={styles.topThreeName} numberOfLines={1}>{first.username || 'Player'}</Text>
          <Text style={styles.topThreeElo}>{first.rating}</Text>
          <View style={[styles.miniTierBadge, { backgroundColor: TIER_COLORS[getCurrentTier(first.rating).name] + '30' }]}>
            <Text style={[styles.miniTierText, { color: TIER_COLORS[getCurrentTier(first.rating).name] }]}>
              {getCurrentTier(first.rating).name}
            </Text>
          </View>
        </View>

        <View style={[styles.topThreeItem, { marginTop: 24 }]}>
          <View style={[styles.topThreeAvatar, { borderColor: TIER_COLORS[getCurrentTier(second.rating).name] || Theme.colors.surfaceHighlight, overflow: 'hidden' }]}>
            {second.avatar && AVATARS[second.avatar as AvatarId] ? (
              <Image source={AVATARS[second.avatar as AvatarId]} style={{ width: '100%', height: '100%' }} />
            ) : (
              <Text style={styles.topThreeRankBadge}>2</Text>
            )}
          </View>
          <Trophy size={16} color={TIER_COLORS['Silver']} style={styles.trophyIcon} />
          <Text style={styles.topThreeName} numberOfLines={1}>{second.username || 'Player'}</Text>
          <Text style={styles.topThreeElo}>{second.rating}</Text>
          <View style={[styles.miniTierBadge, { backgroundColor: TIER_COLORS[getCurrentTier(second.rating).name] + '30' }]}>
            <Text style={[styles.miniTierText, { color: TIER_COLORS[getCurrentTier(second.rating).name] }]}>
              {getCurrentTier(second.rating).name}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderItem = ({ item }: { item: LeaderboardPlayer }) => {
    const tier = getCurrentTier(item.rating);
    const tierColor = TIER_COLORS[tier.name] || Theme.colors.surfaceHighlight;
    const isCurrentUser = item.uid === auth.currentUser?.uid;

    return (
      <View style={[styles.listItem, isCurrentUser && styles.currentUserItem]}>
        <View style={[styles.rankBadge, { backgroundColor: item.rank <= 10 ? Theme.colors.secondary + '20' : Theme.colors.surfaceHighlight }]}>
          <Text style={[styles.listRank, item.rank <= 10 && { color: Theme.colors.secondary }]}>{item.rank}</Text>
        </View>
        <View style={[styles.avatarSmall, { borderColor: tierColor, overflow: 'hidden', borderWidth: 1 }]}>
          {item.avatar && AVATARS[item.avatar as AvatarId] ? (
            <Image source={AVATARS[item.avatar as AvatarId]} style={{ width: '100%', height: '100%' }} />
          ) : null}
        </View>
        <View style={styles.listInfo}>
          <Text style={styles.listName}>
            {item.username || 'Player'} 
            {isCurrentUser && <Text style={styles.youBadge}> (YOU)</Text>}
          </Text>
          <View style={styles.listStatsRow}>
            <View style={[styles.miniTierBadge, { backgroundColor: tierColor + '30' }]}>
              <Text style={[styles.miniTierText, { color: tierColor }]}>{tier.name}</Text>
            </View>
            <Text style={styles.listGames}>{item.totalGames} games</Text>
          </View>
        </View>
        <View style={styles.listRightInfo}>
          <Text style={styles.listElo}>{item.rating}</Text>
          <Text style={styles.listWinRate}>{item.totalGames > 0 ? Math.round((item.wins / item.totalGames) * 100) : 0}% WR</Text>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
          <Text style={styles.loadingText}>Loading leaderboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <MonitorPlay size={20} color={Theme.colors.primary} />
          <Text style={styles.logoText}>KINETIC ARENA</Text>
        </View>
      </View>

      {/* Hero Card - Your Standing */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View>
            <Text style={styles.heroSubLabel}>YOUR STANDING</Text>
            <View style={styles.heroTierRow}>
              {currentTier && (
                <View style={[styles.miniTierBadge, { backgroundColor: TIER_COLORS[currentTier.name] + '30', marginRight: 8 }]}>
                  <Text style={[styles.heroTierBadge, { color: TIER_COLORS[currentTier.name] }]}>{currentTier.name}</Text>
                </View>
              )}
              <Text style={styles.heroTier}>{currentTier?.name || 'Unranked'}</Text>
            </View>
          </View>
          <View style={styles.heroRankContainer}>
            <Text style={styles.heroRankLabel}>RANK</Text>
            <Text style={styles.heroRank}>#{playerRank || '--'}</Text>
          </View>
        </View>
        
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>PROMOTION TRACKER</Text>
            <Text style={styles.progressValue}>
              {nextTier ? `${currentPlayer?.rating || 0} / ${nextTier.minRating} ELO` : 'MAX RANK'}
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progressToNextTier}%`, backgroundColor: currentTier ? TIER_COLORS[currentTier.name] : Theme.colors.tertiary }]} />
          </View>
          {nextTier && (
            <Text style={styles.progressSubtext}>Need {nextTier.minRating - (currentPlayer?.rating || 0)} more ELO for {nextTier.name}</Text>
          )}
        </View>

        <View style={styles.heroStatsRow}>
          <View style={styles.heroStat}>
            <View style={styles.heroStatIconRow}>
              <TrendingUp size={16} color={Theme.colors.secondary} />
              <Text style={styles.heroStatValue}>{winRate}%</Text>
            </View>
            <Text style={styles.heroStatLabel}>WIN RATE</Text>
            <Text style={styles.heroStatSubtext}>{currentPlayer?.wins || 0}W / {currentPlayer?.losses || 0}L</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStat}>
            <View style={styles.heroStatIconRow}>
              <Flame size={16} color={Theme.colors.warning} />
              <Text style={styles.heroStatValue}>{currentPlayer?.currentStreak || 0}</Text>
            </View>
            <Text style={styles.heroStatLabel}>STREAK</Text>
            <Text style={styles.heroStatSubtext}>Best: {currentPlayer?.bestStreak || 0}</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStat}>
            <View style={styles.heroStatIconRow}>
              <Trophy size={16} color={Theme.colors.tertiary} />
              <Text style={styles.heroStatValue}>{currentPlayer?.totalGames || 0}</Text>
            </View>
            <Text style={styles.heroStatLabel}>GAMES</Text>
            <Text style={styles.heroStatSubtext}>ELO: {currentPlayer?.rating || 1000}</Text>
          </View>
        </View>
      </View>

      {/* Leaderboard Section */}
      <View style={styles.leaderboardHeader}>
        <Text style={styles.leaderboardTitle}>Arena Leaderboard</Text>
        <View style={styles.toggleGroup}>
          <Text style={styles.toggleActive}>GLOBAL</Text>
          <Text style={styles.toggleInactive}>FRIENDS</Text>
        </View>
      </View>

      {/* Top 3 Visual */}
      {renderTopThree()}

      <FlatList
        data={restOfLeaderboard}
        keyExtractor={(item) => item.uid}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyList}>
            <Text style={styles.emptyText}>No players yet. Be the first!</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    paddingHorizontal: Theme.spacing.l,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.m,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 16,
    color: Theme.colors.text,
    letterSpacing: 2,
  },
  heroCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.rounding.lg,
    padding: Theme.spacing.l,
    borderWidth: 1,
    borderColor: Theme.colors.tertiary,
    marginBottom: Theme.spacing.xl,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.m,
  },
  heroSubLabel: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
    marginBottom: 4,
  },
  heroTier: {
    fontFamily: Theme.fonts.headline,
    fontSize: 24,
    color: Theme.colors.tertiary,
  },
  heroRank: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 20,
    color: Theme.colors.text,
  },
  progressSection: {
    marginBottom: Theme.spacing.m,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
  },
  progressValue: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.tertiary,
  },
  progressBar: {
    height: 4,
    backgroundColor: Theme.colors.surfaceHighlight,
    borderRadius: 2,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Theme.colors.tertiary,
    borderRadius: 2,
  },
  heroStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroStat: {
    flex: 1,
  },
  heroStatValue: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 18,
    color: Theme.colors.text,
    marginBottom: 2,
  },
  heroStatLabel: {
    fontFamily: Theme.fonts.body,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
  },
  leaderboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.l,
  },
  leaderboardTitle: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 16,
    color: Theme.colors.text,
  },
  toggleGroup: {
    flexDirection: 'row',
    gap: 12,
  },
  toggleActive: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.tertiary,
  },
  toggleInactive: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
  },
  topThreeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.xl,
  },
  topThreeItem: {
    alignItems: 'center',
  },
  topThreeAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: Theme.colors.surfaceHighlight,
    backgroundColor: Theme.colors.surface,
    marginBottom: 8,
  },
  topThreeName: {
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 12,
    color: Theme.colors.text,
    marginBottom: 2,
  },
  topThreeElo: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.textDim,
  },
  listContent: {
    paddingBottom: 20,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.m,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.surfaceHighlight,
  },
  listRank: {
    width: 30,
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 14,
    color: Theme.colors.textDim,
  },
  avatarSmall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: Theme.colors.surfaceHighlight,
    marginRight: 12,
  },
  listInfo: {
    flex: 1,
  },
  listName: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 14,
    color: Theme.colors.text,
  },
  listTier: {
    fontFamily: Theme.fonts.body,
    fontSize: 10,
    color: Theme.colors.textDim,
  },
  listElo: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 14,
    color: Theme.colors.text,
  },
  heroTierRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroRankContainer: {
    alignItems: 'flex-end',
  },
  heroRankLabel: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
    marginBottom: 4,
  },
  topThreeRankBadge: {
    fontFamily: Theme.fonts.headline,
    fontSize: 16,
    color: Theme.colors.text,
  },
  firstPlaceAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  firstPlaceBadge: {
    fontSize: 20,
  },
  trophyIcon: {
    marginBottom: 4,
  },
  miniTierBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Theme.rounding.sm,
  },
  miniTierText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 8,
  },
  heroTierBadge: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
  },
  heroStatIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heroStatDivider: {
    width: 1,
    backgroundColor: Theme.colors.surfaceHighlight,
    marginHorizontal: Theme.spacing.s,
  },
  heroStatSubtext: {
    fontFamily: Theme.fonts.body,
    fontSize: 10,
    color: Theme.colors.textDim,
    marginTop: 2,
  },
  currentUserItem: {
    backgroundColor: Theme.colors.primary + '10',
    marginHorizontal: -Theme.spacing.l,
    paddingHorizontal: Theme.spacing.l,
    borderRadius: Theme.rounding.sm,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  youBadge: {
    color: Theme.colors.secondary,
    fontSize: 10,
  },
  listStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  listGames: {
    fontFamily: Theme.fonts.body,
    fontSize: 10,
    color: Theme.colors.textDim,
  },
  listRightInfo: {
    alignItems: 'flex-end',
  },
  listWinRate: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.secondary,
    marginTop: 2,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
  },
  progressSubtext: {
    fontFamily: Theme.fonts.body,
    fontSize: 10,
    color: Theme.colors.textDim,
    marginTop: 4,
  },
  emptyList: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.xl,
  },
  emptyText: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
  },
});
