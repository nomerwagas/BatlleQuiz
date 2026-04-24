import { StyleSheet, View, Text, SafeAreaView, TouchableOpacity, Alert, Image, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { User, LogOut, Trophy } from 'lucide-react-native';
import { useEffect, useState } from 'react';

import { Theme } from '@/constants/Theme';
import { getTier, TIERS } from '@/contexts/GameContext';
import { auth, getPlayerProfile, PlayerProfile, logoutPlayer, updatePlayerAvatar } from '@/lib/auth';
import { goOffline } from '@/lib/presence';
import { AVATARS, AvatarId } from '@/constants/Avatars';

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [isAvatarModalVisible, setIsAvatarModalVisible] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      if (auth.currentUser) {
        const data = await getPlayerProfile(auth.currentUser.uid);
        setProfile(data);
      }
    };
    loadProfile();
  }, []);

  const tier = profile ? getTier(profile.rating) : getTier(1000);
  const rating = profile?.rating || 1000;

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Logout', 
        style: 'destructive',
        onPress: async () => {
          if (auth.currentUser) {
            goOffline(auth.currentUser.uid);
          }
          await logoutPlayer();
          router.replace('/auth/login');
        } 
      },
    ]);
  };

  const handleSelectAvatar = async (avatarId: string) => {
    if (auth.currentUser && profile) {
      setProfile({ ...profile, avatar: avatarId });
      setIsAvatarModalVisible(false);
      try {
        await updatePlayerAvatar(auth.currentUser.uid, avatarId);
      } catch (error) {
        console.error('Failed to update avatar', error);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <User size={28} color={Theme.colors.primary} />
        <Text style={styles.title}>My Profile</Text>
      </View>

      <View style={styles.profileCard}>
        <TouchableOpacity 
          onPress={() => setIsAvatarModalVisible(true)}
          style={[styles.avatarPlaceholder, { borderColor: tier.color, borderWidth: 3 }]}
        >
          {profile?.avatar && AVATARS[profile.avatar as AvatarId] ? (
            <Image 
              source={AVATARS[profile.avatar as AvatarId]} 
              style={{ width: '100%', height: '100%', borderRadius: 40 }}
            />
          ) : (
            <Text style={styles.avatarText}>
              {profile?.username?.charAt(0).toUpperCase() || 'U'}
            </Text>
          )}
        </TouchableOpacity>
        <View style={[styles.tierBadge, { backgroundColor: `${tier.color}20`, borderColor: tier.color }]}>
          <Trophy size={14} color={tier.color} />
          <Text style={[styles.tierText, { color: tier.color }]}>{tier.name}</Text>
        </View>
        <Text style={styles.username}>{profile?.username || 'Unknown'}</Text>
        <Text style={styles.ratingText}>{rating} ELO</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statBox, { borderTopColor: tier.color, borderTopWidth: 3 }]}>
          <Text style={styles.statValue}>{rating}</Text>
          <Text style={styles.statLabel}>Current Rating</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{profile?.totalGames || 0}</Text>
          <Text style={styles.statLabel}>Matches Played</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>
            {profile && profile.totalGames > 0 
              ? Math.round((profile.wins / profile.totalGames) * 100) + '%' 
              : '--%'}
          </Text>
          <Text style={styles.statLabel}>Win Rate</Text>
        </View>
      </View>

      <View style={styles.settingsList}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <LogOut size={20} color={Theme.colors.danger} />
          <Text style={styles.logoutText}>SIGN OUT</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={isAvatarModalVisible}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Choose Avatar</Text>
            <View style={styles.avatarGrid}>
              {Object.entries(AVATARS).map(([id, source]) => (
                <TouchableOpacity
                  key={id}
                  style={[
                    styles.avatarOption,
                    profile?.avatar === id && styles.avatarOptionSelected
                  ]}
                  onPress={() => handleSelectAvatar(id)}
                >
                  <Image source={source} style={styles.avatarImage} />
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity 
              style={styles.modalCloseButton}
              onPress={() => setIsAvatarModalVisible(false)}
            >
              <Text style={styles.modalCloseText}>Cancel</Text>
            </TouchableOpacity>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Theme.spacing.m,
    gap: 12,
    marginTop: Theme.spacing.s,
  },
  title: {
    fontFamily: Theme.fonts.headline,
    fontSize: 24,
    color: Theme.colors.text,
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.xl,
    paddingHorizontal: Theme.spacing.m,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.m,
  },
  avatarText: {
    fontFamily: Theme.fonts.headline,
    fontSize: 32,
    color: Theme.colors.text,
  },
  username: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 22,
    color: Theme.colors.text,
    marginBottom: 4,
  },
  joinedText: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Theme.spacing.m,
    gap: Theme.spacing.s,
    marginBottom: Theme.spacing.xl,
  },
  statBox: {
    flex: 1,
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.m,
    borderRadius: Theme.rounding.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  statValue: {
    fontFamily: Theme.fonts.headline,
    fontSize: 20,
    color: Theme.colors.text,
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: Theme.fonts.body,
    fontSize: 12,
    color: Theme.colors.textDim,
    textAlign: 'center',
  },
  settingsList: {
    paddingHorizontal: Theme.spacing.m,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.m,
    borderRadius: Theme.rounding.md,
    marginBottom: Theme.spacing.s,
    gap: 12,
  },
  settingsText: {
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 16,
    color: Theme.colors.text,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Theme.rounding.pill,
    borderWidth: 1,
    gap: 6,
    marginBottom: Theme.spacing.s,
  },
  tierText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 1,
  },
  ratingText: {
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 14,
    color: Theme.colors.textDim,
  },
  tierList: {
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.m,
    borderRadius: Theme.rounding.md,
    marginHorizontal: Theme.spacing.m,
    marginBottom: Theme.spacing.xl,
  },
  tierListTitle: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 10,
    color: Theme.colors.textDim,
    letterSpacing: 1,
    marginBottom: Theme.spacing.m,
  },
  tierItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 12,
  },
  tierItemActive: {
    backgroundColor: Theme.colors.background,
    marginHorizontal: -Theme.spacing.m,
    paddingHorizontal: Theme.spacing.m,
    borderRadius: Theme.rounding.sm,
  },
  tierDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  tierItemText: {
    flex: 1,
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 14,
    color: Theme.colors.text,
  },
  tierRange: {
    fontFamily: Theme.fonts.body,
    fontSize: 12,
    color: Theme.colors.textDim,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.m,
    borderRadius: Theme.rounding.md,
    marginBottom: Theme.spacing.s,
    gap: 12,
    borderWidth: 1,
    borderColor: Theme.colors.danger,
  },
  logoutText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 16,
    color: Theme.colors.danger,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Theme.colors.surface,
    padding: Theme.spacing.xl,
    borderRadius: Theme.rounding.lg,
    width: '80%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  modalTitle: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 20,
    color: Theme.colors.text,
    marginBottom: Theme.spacing.l,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Theme.spacing.m,
    marginBottom: Theme.spacing.xl,
  },
  avatarOption: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: Theme.colors.surfaceHighlight,
    overflow: 'hidden',
  },
  avatarOptionSelected: {
    borderColor: Theme.colors.primary,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  modalCloseButton: {
    paddingVertical: Theme.spacing.s,
    paddingHorizontal: Theme.spacing.xl,
  },
  modalCloseText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 16,
    color: Theme.colors.textDim,
  },
});
