import { StyleSheet, View, Text, SafeAreaView, ScrollView, TouchableOpacity, Modal, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { MonitorPlay, UserPlus, Zap, Bell, X, Check, Sword } from 'lucide-react-native';

import { Theme } from '@/constants/Theme';
import { subscribeToOnlinePlayers, OnlinePlayer } from '@/lib/presence';
import { sendDuelInvite, subscribeToInvites, acceptDuelInvite, declineDuelInvite, DuelInvite } from '@/lib/duel';
import { getTier } from '@/contexts/GameContext';
import { auth, getPlayerProfile, PlayerProfile } from '@/lib/auth';
import { subscribeToPlayerList, PlayerInfo } from '@/lib/players';
import { AVATARS, AvatarId } from '@/constants/Avatars';

export default function ArenaLobbyScreen() {
  const router = useRouter();
  const [allPlayers, setAllPlayers] = useState<PlayerInfo[]>([]);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [pendingInvites, setPendingInvites] = useState<DuelInvite[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteLoading, setInviteLoading] = useState<string | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      if (auth.currentUser) {
        const data = await getPlayerProfile(auth.currentUser.uid);
        setProfile(data);
      }
    };
    loadProfile();
  }, []);

  useEffect(() => {
    console.log('Loading players...');
    const unsubscribe = subscribeToPlayerList((players) => {
      console.log('✅ Players loaded:', players.length);
      const currentUid = profile?.uid;
      if (currentUid) {
        const filtered = players.filter(p => p.uid !== currentUid);
        console.log('✅ After filter:', filtered.length);
        setAllPlayers(filtered);
      } else {
        setAllPlayers(players);
      }
    });
    return unsubscribe;
  }, [profile]);

  useEffect(() => {
    if (!auth.currentUser) return;

    const unsubscribe = subscribeToInvites(auth.currentUser.uid, (invites) => {
      const pending = invites.filter(inv => inv.status === 'pending');
      setPendingInvites(pending);
      
      if (pending.length > 0) {
        setShowInviteModal(true);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleAcceptInvite = async (invite: DuelInvite) => {
    if (!invite.id) return;
    
    setInviteLoading(invite.id);
    try {
      const result = await acceptDuelInvite(invite.id);
      if (result && result.roomId) {
        setShowInviteModal(false);
        router.replace({
          pathname: '/match/quiz',
          params: { roomId: result.roomId, isRealDuel: 'true' }
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to accept duel');
    } finally {
      setInviteLoading(null);
    }
  };

  const handleDeclineInvite = async (invite: DuelInvite) => {
    if (!invite.id) return;
    
    try {
      await declineDuelInvite(invite.id);
      setPendingInvites(prev => prev.filter(inv => inv.id !== invite.id));
      if (pendingInvites.length <= 1) {
        setShowInviteModal(false);
      }
    } catch (error) {
      console.log('Failed to decline:', error);
    }
  };

  const currentUser = profile || { uid: '', username: 'Guest', rating: 1000, avatar: undefined };
  const tier = getTier(currentUser.rating);

  const handleChallenge = async (player: PlayerInfo) => {
    if (!player.isOnline) return;
    
    try {
      const { roomId } = await sendDuelInvite(
        currentUser.uid,
        currentUser.username,
        currentUser.rating,
        player.uid,
        player.username
      );
      router.push({
        pathname: '/match/searching',
        params: { roomId: roomId, opponentUsername: player.username }
      });
    } catch (error) {
      console.log('Failed to send challenge:', error);
    }
  };

  const handlePlayNow = () => {
    router.push('/match/searching');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <MonitorPlay size={20} color={tier.color} />
            <Text style={styles.logoText}>KINETIC</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              style={styles.bellButton}
              onPress={() => router.push('/match/invites')}
            >
              <Bell size={24} color={Theme.colors.text} />
              {pendingInvites.length > 0 && (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>{pendingInvites.length}</Text>
                </View>
              )}
            </TouchableOpacity>
            <Text style={[styles.eloBadge, { borderColor: tier.color }]}>
              {currentUser.rating.toLocaleString()} ELO
            </Text>
          </View>
        </View>

        {/* Hero Card */}
        <View style={[styles.heroCard, { borderColor: tier.color }]}>
          <Text style={styles.seasonText}>CURRENT SEASON</Text>
          <Text style={[styles.rankTitle, { color: tier.color }]}>{tier.name}</Text>
          <Text style={styles.heroDescription}>
            Crush the competition in real-time knowledge duels. You're 45 points away from reaching Grandmaster STATUS.
          </Text>
          
          <TouchableOpacity 
            style={styles.playButton}
            onPress={handlePlayNow}
          >
            <Text style={styles.playButtonText}>PLAY NOW ✦</Text>
          </TouchableOpacity>
        </View>

        {/* Active Players */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>ACTIVE PLAYERS</Text>
          <Text style={styles.viewAll}>{allPlayers.length} ONLINE</Text>
        </View>

        {allPlayers.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No players registered yet!</Text>
          </View>
        ) : (
          allPlayers.map((player) => {
            const tier = getTier(player.rating);
            const potentialElo = Math.abs(player.rating - currentUser.rating);
            return (
              <View key={player.uid} style={[styles.challengeCard, !player.isOnline && styles.challengeCardOffline]}>
                <View style={styles.challengeInfo}>
                  <View style={[styles.avatarPlaceholder, { borderColor: player.isOnline ? tier.color : Theme.colors.textDim, overflow: 'hidden' }]}>
                    {player.avatar && AVATARS[player.avatar as AvatarId] ? (
                      <Image 
                        source={AVATARS[player.avatar as AvatarId]} 
                        style={{ width: '100%', height: '100%' }}
                      />
                    ) : null}
                    {!player.isOnline && <View style={styles.offlineIndicator} />}
                  </View>
                  <View>
                    <Text style={[styles.challengerName, !player.isOnline && { color: Theme.colors.textDim }]}>
                      {player.username}
                      {!player.isOnline && <Text style={styles.offlineText}> (Offline)</Text>}
                    </Text>
                    <Text style={[styles.challengerRank, !player.isOnline && { color: Theme.colors.textDim }]}>
                      #{player.rating.toLocaleString()} • {tier.name}
                    </Text>
                  </View>
                </View>
                <View style={styles.challengeAction}>
                  <Text style={[styles.challengeStake, { color: potentialElo > 100 ? Theme.colors.danger : Theme.colors.secondary }]}>
                    {potentialElo > 100 ? '-' : '+'}{Math.abs(potentialElo)} ELO
                  </Text>
                  <TouchableOpacity 
                    style={[styles.acceptButton, !player.isOnline && styles.acceptButtonDisabled]} 
                    onPress={() => handleChallenge(player)}
                    disabled={!player.isOnline}
                  >
                    <Text style={[styles.acceptText, !player.isOnline && styles.acceptTextDisabled]}>
                      {player.isOnline ? 'CHALLENGE' : 'OFFLINE'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        {/* Global Top Preview */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>MY STATS</Text>
        </View>
        
        <View style={styles.globalTopCard}>
          <View style={styles.topRow}>
            <Text style={styles.topRank}>1</Text>
            <View style={[styles.avatarSmall, { backgroundColor: tier.color, overflow: 'hidden' }]}>
              {currentUser.avatar && AVATARS[currentUser.avatar as AvatarId] && (
                <Image 
                  source={AVATARS[currentUser.avatar as AvatarId]} 
                  style={{ width: '100%', height: '100%' }}
                />
              )}
            </View>
            <Text style={[styles.topName, { color: tier.color }]}>{currentUser.username}</Text>
            <Text style={[styles.topElo, { color: tier.color }]}>{currentUser.rating}</Text>
          </View>
          
          <View style={styles.topDivider} />
          
          <View style={styles.topRow}>
            <Text style={styles.topRank}>W</Text>
            <View style={[styles.avatarSmall, { backgroundColor: Theme.colors.secondary }]} />
            <Text style={[styles.topName, { color: Theme.colors.secondary }]}>Wins</Text>
            <Text style={[styles.topElo, { color: Theme.colors.secondary }]}>{profile?.wins || 0}</Text>
          </View>
          
          <View style={styles.topRow}>
            <Text style={styles.topRank}>L</Text>
            <View style={[styles.avatarSmall, { backgroundColor: Theme.colors.danger }]} />
            <Text style={[styles.topName, { color: Theme.colors.danger }]}>Losses</Text>
            <Text style={[styles.topElo, { color: Theme.colors.danger }]}>{profile?.losses || 0}</Text>
          </View>
        </View>

      </ScrollView>

      {/* Challenge Notification Modal */}
      <Modal
        visible={showInviteModal && pendingInvites.length > 0}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInviteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Sword size={24} color={Theme.colors.danger} />
              <Text style={styles.modalTitle}>CHALLENGE INCOMING!</Text>
              <TouchableOpacity onPress={() => setShowInviteModal(false)}>
                <X size={24} color={Theme.colors.textDim} />
              </TouchableOpacity>
            </View>

            {pendingInvites.map((invite) => (
              <View key={invite.id} style={styles.inviteCard}>
                <View style={styles.inviteHeader}>
                  <View style={[styles.inviteAvatar, { borderColor: Theme.colors.primary }]}>
                    <Text style={styles.inviteAvatarText}>
                      {invite.fromUsername.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.inviteInfo}>
                    <Text style={styles.inviteName}>{invite.fromUsername}</Text>
                    <Text style={styles.inviteRating}>{invite.fromRating} ELO</Text>
                  </View>
                </View>
                
                <Text style={styles.inviteMessage}>
                  challenges you to a duel!
                </Text>

                <View style={styles.inviteActions}>
                  <TouchableOpacity
                    style={styles.declineButton}
                    onPress={() => handleDeclineInvite(invite)}
                  >
                    <X size={18} color={Theme.colors.danger} />
                    <Text style={styles.declineButtonText}>DECLINE</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.acceptChallengeButton, inviteLoading === invite.id && styles.acceptButtonDisabled]}
                    onPress={() => handleAcceptInvite(invite)}
                    disabled={inviteLoading === invite.id}
                  >
                    <Check size={18} color={Theme.colors.background} />
                    <Text style={styles.acceptChallengeButtonText}>ACCEPT</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  scrollContent: {
    padding: Theme.spacing.l,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.xl,
    marginTop: Theme.spacing.s,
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
    letterSpacing: 1,
  },
  eloBadge: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.tertiary,
    backgroundColor: `${Theme.colors.tertiary}20`,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Theme.rounding.pill,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.m,
  },
  bellButton: {
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: Theme.colors.danger,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadgeText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.text,
  },
  heroCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.rounding.lg,
    padding: Theme.spacing.l,
    marginBottom: Theme.spacing.l,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  seasonText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.secondary,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  rankTitle: {
    fontFamily: Theme.fonts.headline,
    fontSize: 32,
    color: Theme.colors.text,
    marginBottom: Theme.spacing.s,
  },
  heroDescription: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
    lineHeight: 20,
    marginBottom: Theme.spacing.l,
  },
  playButton: {
    backgroundColor: Theme.colors.primary,
    paddingVertical: 14,
    borderRadius: Theme.rounding.md,
    alignItems: 'center',
  },
  playButtonText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 14,
    color: Theme.colors.text,
    letterSpacing: 1,
  },
  worldRankingCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.rounding.lg,
    padding: Theme.spacing.l,
    marginBottom: Theme.spacing.xl,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  wrHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.l,
  },
  wrTitle: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
    marginBottom: 4,
  },
  wrValue: {
    fontFamily: Theme.fonts.headline,
    fontSize: 32,
    color: Theme.colors.text,
  },
  wrIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: `${Theme.colors.secondary}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  wrProgressTitle: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
  },
  wrProgressValue: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 18,
    color: Theme.colors.secondary,
  },
  wrProgressBar: {
    height: 6,
    backgroundColor: Theme.colors.surfaceHighlight,
    borderRadius: 3,
    marginBottom: Theme.spacing.l,
  },
  wrProgressFill: {
    height: '100%',
    backgroundColor: Theme.colors.secondary,
    borderRadius: 3,
  },
  wrFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  wrAvatars: {
    flexDirection: 'row',
  },
  wrAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.textDim,
    borderWidth: 2,
    borderColor: Theme.colors.surface,
  },
  wrAvatarContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.primary,
    borderWidth: 2,
    borderColor: Theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wrAvatarText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 8,
    color: Theme.colors.text,
  },
  wrFooterText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.m,
  },
  sectionTitle: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.text,
    letterSpacing: 1,
  },
  viewAll: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
  },
  challengeCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.m,
    borderRadius: Theme.rounding.md,
    marginBottom: Theme.spacing.s,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  challengeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${Theme.colors.tertiary}30`,
  },
  challengerName: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 14,
    color: Theme.colors.text,
  },
  challengerRank: {
    fontFamily: Theme.fonts.body,
    fontSize: 10,
    color: Theme.colors.textDim,
    marginTop: 2,
  },
  challengeAction: {
    alignItems: 'flex-end',
    gap: 8,
  },
  challengeStake: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.tertiary,
  },
  acceptButton: {
    backgroundColor: `${Theme.colors.primary}30`,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: Theme.rounding.sm,
    borderWidth: 1,
    borderColor: Theme.colors.primary,
  },
acceptText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.text,
  },
  emptyState: {
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.l,
    borderRadius: Theme.rounding.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  emptyText: {
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 14,
    color: Theme.colors.textDim,
  },
  globalTopCard: {
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.m,
    borderRadius: Theme.rounding.md,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  topRank: {
    width: 30,
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.textDim,
  },
  avatarSmall: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: `${Theme.colors.secondary}30`,
    marginRight: 12,
  },
  topName: {
    flex: 1,
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 14,
    color: Theme.colors.text,
  },
  topElo: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 14,
    color: Theme.colors.text,
  },
  topDivider: {
    height: 1,
    backgroundColor: Theme.colors.surfaceHighlight,
    marginVertical: 4,
  },
  challengeCardOffline: {
    opacity: 0.6,
  },
  offlineIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Theme.colors.danger,
    position: 'absolute',
    top: -2,
    right: -2,
  },
  offlineText: {
    fontFamily: Theme.fonts.body,
    fontSize: 10,
    color: Theme.colors.textDim,
  },
  acceptButtonDisabled: {
    backgroundColor: Theme.colors.textDim,
    borderColor: Theme.colors.textDim,
  },
  acceptTextDisabled: {
    color: Theme.colors.background,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Theme.colors.background,
    borderTopLeftRadius: Theme.rounding.xl,
    borderTopRightRadius: Theme.rounding.xl,
    padding: Theme.spacing.l,
    paddingBottom: Theme.spacing.xxl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Theme.spacing.l,
  },
  modalTitle: {
    fontFamily: Theme.fonts.headline,
    fontSize: 18,
    color: Theme.colors.danger,
    letterSpacing: 1,
  },
  inviteCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.rounding.lg,
    padding: Theme.spacing.l,
    borderWidth: 2,
    borderColor: Theme.colors.danger,
  },
  inviteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.m,
    marginBottom: Theme.spacing.m,
  },
  inviteAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 3,
    backgroundColor: Theme.colors.surfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteAvatarText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 24,
    color: Theme.colors.text,
  },
  inviteInfo: {
    flex: 1,
  },
  inviteName: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 20,
    color: Theme.colors.text,
  },
  inviteRating: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
  },
  inviteMessage: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
    marginBottom: Theme.spacing.l,
  },
  inviteActions: {
    flexDirection: 'row',
    gap: Theme.spacing.m,
  },
  declineButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: Theme.spacing.m,
    borderRadius: Theme.rounding.md,
    borderWidth: 2,
    borderColor: Theme.colors.danger,
    backgroundColor: 'transparent',
  },
  declineButtonText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 14,
    color: Theme.colors.danger,
  },
  acceptChallengeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: Theme.spacing.m,
    borderRadius: Theme.rounding.md,
    backgroundColor: Theme.colors.secondary,
  },
  acceptChallengeButtonText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 14,
    color: Theme.colors.background,
  },
});
