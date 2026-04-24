import { StyleSheet, View, Text, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { X, Check, Sword, Bell } from 'lucide-react-native';

import { Theme } from '@/constants/Theme';
import { auth } from '@/lib/auth';
import { subscribeToInvites, acceptDuelInvite, declineDuelInvite, DuelInvite } from '@/lib/duel';

export default function InvitesScreen() {
  const router = useRouter();
  const [invites, setInvites] = useState<DuelInvite[]>([]);
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.currentUser) {
      router.replace('/auth/login');
      return;
    }

    const unsubscribe = subscribeToInvites(auth.currentUser.uid, (newInvites) => {
      setInvites(newInvites);
    });

    return () => unsubscribe();
  }, []);

  const handleAccept = async (invite: DuelInvite) => {
    if (!invite.id) return;

    setLoading(invite.id);
    try {
      const result = await acceptDuelInvite(invite.id);
      if (result && result.roomId) {
        router.replace({
          pathname: '/match/quiz',
          params: { roomId: result.roomId, isRealDuel: 'true' }
        });
      } else {
        Alert.alert('Error', 'Failed to accept duel');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to accept duel');
    } finally {
      setLoading(null);
    }
  };

  const handleDecline = async (invite: DuelInvite) => {
    if (!invite.id) return;

    try {
      await declineDuelInvite(invite.id);
    } catch (error) {
      console.log('Failed to decline:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <X size={24} color={Theme.colors.text} />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <Bell size={20} color={Theme.colors.primary} />
          <Text style={styles.title}>DUEL REQUESTS</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      {invites.length === 0 ? (
        <View style={styles.emptyState}>
          <Sword size={64} color={Theme.colors.textDim} />
          <Text style={styles.emptyTitle}>No Duel Requests</Text>
          <Text style={styles.emptyText}>
            When someone challenges you to a duel, their request will appear here.
          </Text>
        </View>
      ) : (
        <View style={styles.invitesList}>
          {invites.map((invite) => (
            <View key={invite.id} style={styles.inviteCard}>
              <View style={styles.inviteHeader}>
                <View style={[styles.avatar, { borderColor: Theme.colors.tertiary }]}>
                  <Text style={styles.avatarText}>
                    {invite.fromUsername.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.inviteInfo}>
                  <Text style={styles.inviteName}>{invite.fromUsername}</Text>
                  <Text style={styles.inviteRating}>
                    {invite.fromRating} ELO
                  </Text>
                </View>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryText}>DUEL</Text>
                </View>
              </View>

              <Text style={styles.inviteMessage}>
                challenges you to a knowledge duel!
              </Text>

              <View style={styles.inviteActions}>
                <TouchableOpacity
                  style={styles.declineButton}
                  onPress={() => handleDecline(invite)}
                  disabled={loading === invite.id}
                >
                  <X size={16} color={Theme.colors.danger} />
                  <Text style={styles.declineText}>DECLINE</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.acceptButton, loading === invite.id && styles.buttonDisabled]}
                  onPress={() => handleAccept(invite)}
                  disabled={loading === invite.id}
                >
                  <Check size={16} color={Theme.colors.background} />
                  <Text style={styles.acceptText}>ACCEPT</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    padding: Theme.spacing.l,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.xl,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: Theme.fonts.headline,
    fontSize: 16,
    color: Theme.colors.text,
    letterSpacing: 1,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Theme.spacing.m,
  },
  emptyTitle: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 20,
    color: Theme.colors.text,
  },
  emptyText: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
    textAlign: 'center',
    paddingHorizontal: Theme.spacing.xl,
  },
  invitesList: {
    gap: Theme.spacing.m,
  },
  inviteCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.rounding.lg,
    padding: Theme.spacing.l,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  inviteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.m,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    backgroundColor: Theme.colors.surfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 20,
    color: Theme.colors.text,
  },
  inviteInfo: {
    flex: 1,
  },
  inviteName: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 18,
    color: Theme.colors.text,
  },
  inviteRating: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
  },
  categoryBadge: {
    backgroundColor: `${Theme.colors.danger}20`,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Theme.rounding.sm,
  },
  categoryText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.danger,
  },
  inviteMessage: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
    marginTop: Theme.spacing.m,
  },
  inviteActions: {
    flexDirection: 'row',
    gap: Theme.spacing.m,
    marginTop: Theme.spacing.l,
  },
  declineButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.danger,
    borderRadius: Theme.rounding.md,
    padding: Theme.spacing.m,
  },
  declineText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 14,
    color: Theme.colors.danger,
  },
  acceptButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Theme.colors.secondary,
    borderRadius: Theme.rounding.md,
    padding: Theme.spacing.m,
  },
  acceptText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 14,
    color: Theme.colors.background,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
