import { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { ColorPalette } from '../theme/colors';
import { supabase } from '../lib/supabaseClient';

type Mode = 'citizen' | 'official';

function createStyles(colors: ColorPalette) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: 24,
      justifyContent: 'center',
    },
    header: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'flex-end',
      paddingHorizontal: 24,
      paddingTop: 56,
      zIndex: 10,
    },
    themeButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    themeButtonText: {
      fontSize: 22,
    },
    content: {
      alignItems: 'stretch',
    },
    appNameWrapper: {
      alignSelf: 'center',
      paddingHorizontal: 24,
      paddingVertical: 10,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.primarySoft,
      backgroundColor: colors.surface,
      shadowColor: '#000',
      shadowOpacity: 0.06,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 3,
    },
    appName: {
      fontSize: 26,
      fontWeight: '600',
      textAlign: 'center',
      color: colors.text,
    },
    subtitle: {
      marginTop: 4,
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
    },
    toggleRow: {
      flexDirection: 'row',
      marginTop: 24,
      borderRadius: 999,
      backgroundColor: colors.surface,
      padding: 4,
    },
    toggleButton: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 999,
      alignItems: 'center',
    },
    toggleButtonActive: {
      backgroundColor: colors.primary,
    },
    toggleText: {
      fontSize: 14,
      color: colors.textMuted,
      fontWeight: '500',
    },
    toggleTextActive: {
      color: '#ffffff',
    },
    welcome: {
      marginTop: 32,
      fontSize: 20,
      fontWeight: '600',
      textAlign: 'center',
      color: colors.text,
    },
    fieldGroup: {
      marginTop: 20,
      width: '100%',
    },
    label: {
      fontSize: 14,
      color: colors.textMuted,
      marginBottom: 4,
      textAlign: 'left',
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      width: '100%',
      color: colors.text,
      backgroundColor: colors.surface,
    },
    signInButton: {
      marginTop: 32,
      backgroundColor: colors.primary,
      borderRadius: 999,
      paddingVertical: 14,
      alignItems: 'center',
    },
    signInText: {
      color: '#ffffff',
      fontSize: 16,
      fontWeight: '600',
    },
    errorText: {
      marginTop: 12,
      color: colors.danger,
      fontSize: 13,
    },
    secondaryButton: {
      marginTop: 12,
      borderRadius: 999,
      paddingVertical: 12,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    secondaryButtonText: {
      fontSize: 14,
      color: colors.text,
      fontWeight: '500',
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 24,
    },
    divider: {
      flex: 1,
      height: 1,
      backgroundColor: colors.border,
    },
    dividerText: {
      marginHorizontal: 8,
      color: colors.textMuted,
      fontSize: 13,
    },
    googleButton: {
      marginTop: 16,
      borderRadius: 999,
      paddingVertical: 12,
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    googleButtonText: {
      fontSize: 14,
      color: colors.text,
      fontWeight: '500',
    },
  });
}

export default function LoginScreen() {
  const { theme, toggleTheme, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [mode, setMode] = useState<Mode>('citizen');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signIn, signUp } = useAuth();

  async function handleSignIn() {
    setError(null);
    if (!email || !password) {
      setError('Please enter email and password.');
      return;
    }

    setSubmitting(true);
    const role = mode === 'official' ? 'official' : 'user';
    const { error } = await signIn({ email, password, role });
    setSubmitting(false);

    if (error) {
      setError(error);
    }
  }

  async function handleSignUp() {
    setError(null);
    if (!email || !password) {
      setError('Please enter email and password.');
      return;
    }

    setSubmitting(true);
    const role = mode === 'official' ? 'official' : 'user';
    const { error } = await signUp({ email, password, role });
    setSubmitting(false);

    if (error) {
      setError(error);
    } else {
      setError('Check your email to confirm your account, then sign in.');
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    try {
      const redirectTo =
        Platform.OS === 'web'
          ? window.location.origin
          : 'exp://localhost';

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
        },
      });

      if (error) {
        setError(error.message);
      }
    } catch (e: any) {
      setError(e.message ?? 'Failed to start Google sign-in.');
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.themeButton} onPress={toggleTheme} accessibilityLabel={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}>
          <Text style={styles.themeButtonText}>{theme === 'light' ? '🌙' : '☀️'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.appNameWrapper}>
          <Text style={styles.appName}>Civic Connect</Text>
        </View>
        <Text style={styles.subtitle}>Smart Reporting for KSEB &amp; PWD</Text>

        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[styles.toggleButton, mode === 'citizen' && styles.toggleButtonActive]}
            onPress={() => setMode('citizen')}
          >
            <Text style={[styles.toggleText, mode === 'citizen' && styles.toggleTextActive]}>Citizen</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleButton, mode === 'official' && styles.toggleButtonActive]}
            onPress={() => setMode('official')}
          >
            <Text style={[styles.toggleText, mode === 'official' && styles.toggleTextActive]}>Official</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.welcome}>Welcome Back</Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Email or phone</Text>
          <TextInput
            style={styles.input}
            placeholder="rahul@citizen.com"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="********"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        {error && <Text style={styles.errorText}>{error}</Text>}

        <TouchableOpacity style={styles.signInButton} onPress={handleSignIn} disabled={submitting}>
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.signInText}>Sign In</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={handleSignUp}
          disabled={submitting}
        >
          <Text style={styles.secondaryButtonText}>Sign Up with Email</Text>
        </TouchableOpacity>

        <View style={styles.dividerRow}>
          <View style={styles.divider} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.divider} />
        </View>

        <TouchableOpacity
          style={styles.googleButton}
          onPress={handleGoogleSignIn}
          disabled={submitting}
        >
          <Text style={styles.googleButtonText}>Continue with Google</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
