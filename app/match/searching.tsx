import { StyleSheet, View, Text, SafeAreaView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter as useExpoRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { X, Users, Clock, Bot } from 'lucide-react-native';

import { Theme } from '@/constants/Theme';
import { subscribeToRoom, subscribeToMySentInvites, DuelInvite } from '@/lib/duel';

export default function SearchingScreen() {
  const router = useExpoRouter();
  const params = useLocalSearchParams();
  const [dots, setDots] = useState('');
  const [status, setStatus] = useState<'ai' | 'searching' | 'waiting' | 'found' | 'declined' | 'expired'>('searching');
  const [opponentUsername, setOpponentUsername] = useState<string>('');

  const isAI = !params.roomId;

  useEffect(() => {
    if (isAI) {
      setStatus('ai');
    } else if (params.opponentUsername) {
      setOpponentUsername(params.opponentUsername as string);
      setStatus('waiting');
    }
  }, [isAI, params.opponentUsername]);

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 500);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isAI) {
      const timeout = setTimeout(() => {
        router.replace('/match/quiz');
      }, 3000);
      return () => clearTimeout(timeout);
    }
  }, [isAI]);

  useEffect(() => {
    if (!params.roomId || isAI) {
      return;
    }

    const unsubscribe = subscribeToRoom(params.roomId as string, (room) => {
      if (room) {
        if (room.status === 'ready') {
          setStatus('found');
          setTimeout(() => {
            router.replace({
              pathname: '/match/quiz',
              params: { roomId: params.roomId, isRealDuel: 'true' }
            });
          }, 1500);
        }
      } else {
        setStatus('expired');
        setTimeout(() => {
          router.back();
        }, 2000);
      }
    });

    return () => unsubscribe();
  }, [params.roomId, isAI]);

  const handleCancel = () => {
    router.back();
  };

  const getStatusText = () => {
    switch (status) {
      case 'ai':
        return 'Finding an AI opponent' + dots;
      case 'searching':
        return 'Searching for opponent' + dots;
      case 'waiting':
        return `Waiting for ${opponentUsername}${dots}`;
      case 'found':
        return 'Opponent found! Starting match...';
      case 'declined':
        return `${opponentUsername} declined the challenge`;
      case 'expired':
        return 'Challenge expired';
      default:
        return 'Loading...';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.statusContainer}>
          {status === 'found' ? (
            <View style={[styles.statusCircle, styles.statusCircleFound]}>
              <Users size={40} color={Theme.colors.background} />
            </View>
          ) : status === 'declined' || status === 'expired' ? (
            <View style={[styles.statusCircle, styles.statusCircleDeclined]}>
              <X size={40} color={Theme.colors.danger} />
            </View>
          ) : status === 'ai' ? (
            <View style={styles.radarContainer}>
              <View style={[styles.radarRing, styles.ring1]} />
              <View style={[styles.radarRing, styles.ring2]} />
              <View style={[styles.radarRing, styles.ring3]} />
              <View style={[styles.centerDot, { backgroundColor: Theme.colors.tertiary }]}>
                <Bot size={40} color={Theme.colors.background} />
              </View>
            </View>
          ) : (
            <View style={styles.radarContainer}>
              <View style={[styles.radarRing, styles.ring1]} />
              <View style={[styles.radarRing, styles.ring2]} />
              <View style={[styles.radarRing, styles.ring3]} />
              <View style={styles.centerDot}>
                <ActivityIndicator size="large" color={Theme.colors.background} />
              </View>
            </View>
          )}
        </View>

        <Text style={[
          styles.statusText,
          status === 'found' && styles.statusFound,
          (status === 'declined' || status === 'expired') && styles.statusDeclined,
          status === 'ai' && styles.statusAI
        ]}>
          {getStatusText()}
        </Text>

        {status === 'waiting' && (
          <View style={styles.infoCard}>
            <Clock size={20} color={Theme.colors.tertiary} />
            <Text style={styles.infoText}>
              Your challenge has been sent!{'\n'}
              Waiting for {opponentUsername} to accept...
            </Text>
          </View>
        )}

        {status === 'ai' && (
          <View style={styles.infoCard}>
            <Bot size={20} color={Theme.colors.tertiary} />
            <Text style={styles.infoText}>
              You will be matched against{'\n'}
              an AI opponent
            </Text>
          </View>
        )}

        {(status === 'searching' || status === 'waiting' || status === 'ai') && (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleCancel}
          >
            <X size={20} color={Theme.colors.danger} />
            <Text style={styles.cancelText}>
              {status === 'ai' ? 'Cancel' : 'Cancel Challenge'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.l,
  },
  statusContainer: {
    marginBottom: Theme.spacing.xl,
  },
  radarContainer: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRing: {
    position: 'absolute',
    borderRadius: 100,
    borderWidth: 2,
    borderColor: Theme.colors.primary,
  },
  ring1: {
    width: 200,
    height: 200,
    opacity: 0.15,
  },
  ring2: {
    width: 150,
    height: 150,
    opacity: 0.3,
  },
  ring3: {
    width: 100,
    height: 100,
    opacity: 0.5,
  },
  centerDot: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCircleFound: {
    backgroundColor: Theme.colors.secondary,
  },
  statusCircleDeclined: {
    backgroundColor: Theme.colors.danger + '20',
    borderWidth: 3,
    borderColor: Theme.colors.danger,
  },
  statusText: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 22,
    color: Theme.colors.text,
    marginBottom: Theme.spacing.m,
    textAlign: 'center',
  },
  statusFound: {
    color: Theme.colors.secondary,
  },
  statusDeclined: {
    color: Theme.colors.danger,
  },
  statusAI: {
    color: Theme.colors.tertiary,
  },
  infoCard: {
    backgroundColor: Theme.colors.surface,
    paddingHorizontal: Theme.spacing.xl,
    paddingVertical: Theme.spacing.m,
    borderRadius: Theme.rounding.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Theme.spacing.xxl,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
  },
  infoText: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
    textAlign: 'center',
    lineHeight: 20,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: Theme.rounding.pill,
    borderWidth: 1,
    borderColor: Theme.colors.danger,
    backgroundColor: `${Theme.colors.danger}10`,
    gap: 10,
  },
  cancelText: {
    fontFamily: Theme.fonts.bodyBold,
    color: Theme.colors.danger,
    fontSize: 16,
  },
});
