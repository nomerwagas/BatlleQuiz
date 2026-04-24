import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';

import { Theme } from '@/constants/Theme';

export default function LifelineModal() {
  const router = useRouter();

  const handleConfirm = () => {
    // Logic to be implemented (e.g. update FSM context)
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <ShieldAlert size={48} color={Theme.colors.tertiary} />
      </View>
      
      <Text style={styles.title}>Use 50/50 Lifeline?</Text>
      
      <Text style={styles.description}>
        This will remove two incorrect answers immediately, making the question easier.
      </Text>

      <View style={styles.warningBox}>
        <Text style={styles.warningText}>
          Warning: Using this lifeline will HALVE the points earned from this question.
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={styles.cancelButton}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.confirmButton}
          onPress={handleConfirm}
        >
          <Text style={styles.confirmText}>Use Lifeline</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    padding: Theme.spacing.l,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: `${Theme.colors.tertiary}20`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.l,
    borderWidth: 2,
    borderColor: Theme.colors.tertiary,
  },
  title: {
    fontFamily: Theme.fonts.headline,
    fontSize: 28,
    color: Theme.colors.text,
    marginBottom: Theme.spacing.m,
    textAlign: 'center',
  },
  description: {
    fontFamily: Theme.fonts.body,
    fontSize: 16,
    color: Theme.colors.textDim,
    textAlign: 'center',
    marginBottom: Theme.spacing.l,
    lineHeight: 24,
  },
  warningBox: {
    backgroundColor: `${Theme.colors.warning}20`,
    padding: Theme.spacing.m,
    borderRadius: Theme.rounding.md,
    borderWidth: 1,
    borderColor: Theme.colors.warning,
    marginBottom: Theme.spacing.xl,
    width: '100%',
  },
  warningText: {
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 14,
    color: Theme.colors.warning,
    textAlign: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    width: '100%',
    gap: Theme.spacing.m,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: Theme.rounding.md,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
    alignItems: 'center',
  },
  cancelText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 16,
    color: Theme.colors.textDim,
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: Theme.rounding.md,
    backgroundColor: Theme.colors.tertiary,
    alignItems: 'center',
  },
  confirmText: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 16,
    color: Theme.colors.background,
  },
});
