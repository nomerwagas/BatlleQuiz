import { StyleSheet, View, Text, SafeAreaView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { UserPlus, User, Lock, Mail, MonitorPlay } from 'lucide-react-native';

import { Theme } from '@/constants/Theme';
import { registerPlayer } from '@/lib/auth';

export default function SignupScreen() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (!username || !email || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    
    setLoading(true);
    try {
      await registerPlayer(email, password, username);
      Alert.alert('Success', 'Account created!', [
        { text: 'OK', onPress: () => router.replace('/(tabs)') }
      ]);
    } catch (error: any) {
      Alert.alert('Signup Failed', error.message || 'Could not create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        
        <View style={styles.logoContainer}>
          <Text style={styles.logoTitle}>KINETIC</Text>
          <Text style={styles.logoSubtitle}>ENTER THE INTELLECTUAL ARENA</Text>
        </View>

        <Text style={styles.welcomeText}>Create your profile</Text>

        <View style={styles.form}>
          <Text style={styles.label}>USERNAME</Text>
          <View style={styles.inputContainer}>
            <User size={18} color={Theme.colors.textDim} />
            <TextInput 
              style={styles.input}
              placeholder="Arena_Gladiator"
              placeholderTextColor={Theme.colors.textDim}
              autoCapitalize="none"
              value={username}
              onChangeText={setUsername}
            />
          </View>

          <Text style={styles.label}>EMAIL ADDRESS</Text>
          <View style={styles.inputContainer}>
            <Mail size={18} color={Theme.colors.textDim} />
            <TextInput 
              style={styles.input}
              placeholder="challenger@kinetic.io"
              placeholderTextColor={Theme.colors.textDim}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <Text style={styles.label}>PASSWORD</Text>
          <View style={styles.inputContainer}>
            <Lock size={18} color={Theme.colors.textDim} />
            <TextInput 
              style={styles.input}
              placeholder="••••••••••••••"
              placeholderTextColor={Theme.colors.textDim}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>

          <Text style={styles.label}>CONFIRM PASSWORD</Text>
          <View style={styles.inputContainer}>
            <Lock size={18} color={Theme.colors.textDim} />
            <TextInput 
              style={styles.input}
              placeholder="••••••••••••••••"
              placeholderTextColor={Theme.colors.textDim}
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
          </View>

          <TouchableOpacity 
            style={[styles.primaryButton, loading && styles.buttonDisabled]}
            onPress={handleSignup}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>
              {loading ? 'CREATING...' : 'CREATE ACCOUNT'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.replace('/auth/login')}>
            <Text style={styles.footerLink}>Login</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.systemStatus}>
          <Text style={styles.statusText}>99.8% ONLINE NODE</Text>
        </View>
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
    padding: Theme.spacing.l,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Theme.spacing.xl,
  },
  logoTitle: {
    fontFamily: Theme.fonts.headline,
    fontSize: 24,
    color: Theme.colors.text,
    letterSpacing: 2,
    marginBottom: 4,
  },
  logoSubtitle: {
    fontFamily: Theme.fonts.body,
    fontSize: 10,
    color: Theme.colors.primary,
    letterSpacing: 1.5,
  },
  welcomeText: {
    fontFamily: Theme.fonts.headlineMedium,
    fontSize: 22,
    color: Theme.colors.text,
    marginBottom: Theme.spacing.xl,
  },
  form: {
    width: '100%',
  },
  label: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 12,
    color: Theme.colors.textDim,
    letterSpacing: 1,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.surfaceHighlight,
    borderRadius: Theme.rounding.md,
    paddingHorizontal: Theme.spacing.m,
    height: 54,
    marginBottom: Theme.spacing.l,
    gap: 12,
  },
  input: {
    flex: 1,
    fontFamily: Theme.fonts.bodyMedium,
    fontSize: 16,
    color: Theme.colors.text,
  },
  primaryButton: {
    backgroundColor: Theme.colors.primary,
    height: 56,
    borderRadius: Theme.rounding.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Theme.spacing.m,
    marginBottom: Theme.spacing.xl,
    shadowColor: Theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: {
    fontFamily: Theme.fonts.headline,
    color: Theme.colors.text,
    fontSize: 16,
    letterSpacing: 1,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: Theme.spacing.xl,
  },
  footerText: {
    fontFamily: Theme.fonts.body,
    fontSize: 14,
    color: Theme.colors.textDim,
  },
  footerLink: {
    fontFamily: Theme.fonts.bodyBold,
    fontSize: 14,
    color: Theme.colors.primary,
  },
  systemStatus: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  statusText: {
    fontFamily: Theme.fonts.body,
    fontSize: 10,
    color: Theme.colors.secondary,
    letterSpacing: 1,
  },
});
