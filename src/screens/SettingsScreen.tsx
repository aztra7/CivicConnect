import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { ColorPalette } from '../theme/colors';
import { supabase } from '../lib/supabaseClient';

type Preferences = {
  notify_status_updates: boolean;
  notify_assignment: boolean;
  notify_critical: boolean;
  use_location: boolean;
  default_department: string | null;
  default_severity: string | null;
  max_tasks_per_staff: number | null;
  warn_over_capacity: boolean;
};

function createStyles(colors: ColorPalette) {
  return StyleSheet.create({
    container: {
      flex: 1,
      padding: 24,
      backgroundColor: colors.background,
    },
    title: {
      fontSize: 22,
      fontWeight: '600',
      color: colors.text,
    },
    subtitle: {
      marginTop: 8,
      color: colors.textMuted,
    },
    roleText: {
      marginTop: 4,
      fontSize: 13,
      color: colors.textMuted,
    },
    section: {
      marginTop: 24,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 12,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    labelColumn: {
      flex: 1,
      marginRight: 16,
    },
    rowLabel: {
      fontSize: 14,
      color: colors.text,
    },
    rowHint: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
    },
    textInput: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
      fontSize: 14,
      color: colors.text,
      backgroundColor: colors.surface,
      marginBottom: 10,
    },
    twoColumnRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    halfInput: {
      flex: 1,
      marginRight: 8,
    },
    halfInputRight: {
      flex: 1,
      marginLeft: 8,
    },
    saveButton: {
      marginTop: 8,
      alignSelf: 'flex-start',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 999,
      backgroundColor: colors.primary,
    },
    saveButtonText: {
      color: '#ffffff',
      fontWeight: '600',
    },
    themeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    themeOption: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 12,
      borderWidth: 2,
      alignItems: 'center',
    },
    themeOptionActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    themeOptionInactive: {
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    themeOptionText: {
      fontSize: 14,
      fontWeight: '500',
    },
    themeOptionTextActive: {
      color: colors.primary,
    },
    themeOptionTextInactive: {
      color: colors.textMuted,
    },
    signOutButton: {
      marginTop: 32,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 999,
      backgroundColor: colors.danger,
      alignItems: 'center',
      alignSelf: 'flex-start',
    },
    signOutText: {
      color: '#ffffff',
      fontWeight: '600',
    },
    smallButton: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    smallButtonText: {
      fontSize: 13,
      color: colors.text,
      fontWeight: '500',
    },
    helpText: {
      fontSize: 14,
      color: colors.text,
      marginBottom: 4,
    },
    helpHint: {
      fontSize: 13,
      color: colors.textMuted,
      marginBottom: 8,
    },
    loadingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 8,
    },
  });
}

export default function SettingsScreen() {
  const navigation = useNavigation();
  const { user, signOut, isOfficial } = useAuth();
  const { theme, setTheme, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('');

  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        setLoadingProfile(true);
        const [{ data: profileData }, { data: prefsData }] = await Promise.all([
          supabase
            .from('profiles')
            .select('full_name,phone,department')
            .eq('user_id', user.id)
            .maybeSingle(),
          supabase
            .from('user_preferences')
            .select(
              'notify_status_updates,notify_assignment,notify_critical,use_location,default_department,default_severity,max_tasks_per_staff,warn_over_capacity'
            )
            .eq('user_id', user.id)
            .maybeSingle(),
        ]);

        if (cancelled) return;

        if (profileData) {
          setFullName(profileData.full_name ?? '');
          setPhone(profileData.phone ?? '');
          setDepartment(profileData.department ?? '');
        }

        setPrefs({
          notify_status_updates: prefsData?.notify_status_updates ?? true,
          notify_assignment: prefsData?.notify_assignment ?? true,
          notify_critical: prefsData?.notify_critical ?? false,
          use_location: prefsData?.use_location ?? false,
          default_department: prefsData?.default_department ?? null,
          default_severity: prefsData?.default_severity ?? null,
          max_tasks_per_staff: prefsData?.max_tasks_per_staff ?? 5,
          warn_over_capacity: prefsData?.warn_over_capacity ?? true,
        });
      } catch {
        // ignore, keep defaults
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  async function handleSaveProfile() {
    if (!user?.id) return;
    try {
      setSavingProfile(true);
      const { error } = await supabase.from('profiles').upsert({
        user_id: user.id,
        full_name: fullName || null,
        phone: phone || null,
        department: department || null,
      });
      if (error) {
        Alert.alert('Profile', error.message);
      } else {
        Alert.alert('Profile', 'Profile updated.');
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function upsertPrefs(next: Partial<Preferences>) {
    if (!user?.id) return;
    if (!prefs) {
      setPrefs({
        notify_status_updates: true,
        notify_assignment: true,
        notify_critical: false,
        use_location: false,
        default_department: null,
        default_severity: null,
        max_tasks_per_staff: 5,
        warn_over_capacity: true,
        ...next,
      });
    } else {
      setPrefs({ ...prefs, ...next });
    }

    try {
      setSavingPrefs(true);
      const body = { ...(prefs ?? {}), ...next, user_id: user.id };
      const { error } = await supabase.from('user_preferences').upsert(body);
      if (error) {
        Alert.alert('Preferences', error.message);
      }
    } finally {
      setSavingPrefs(false);
    }
  }

  function handleMyComplaints() {
    // Navigate to Complaints tab; assumes tab name is "Complaints"
    // and that screen can optionally use a param like { mine: true }
    // @ts-ignore
    navigation.navigate('Complaints', { mine: true });
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>
        Signed in as {user?.email ?? user?.id ?? 'Unknown user'}.
      </Text>
      <Text style={styles.roleText}>
        Role: {user?.role === 'admin' ? 'Admin' : user?.role === 'official' ? 'Official' : 'Citizen'}
      </Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Full name"
          placeholderTextColor={colors.textMuted}
          value={fullName}
          onChangeText={setFullName}
        />
        <View style={styles.twoColumnRow}>
          <View style={styles.halfInput}>
            <TextInput
              style={styles.textInput}
              placeholder="Phone"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
          </View>
          {isOfficial && (
            <View style={styles.halfInputRight}>
              <TextInput
                style={styles.textInput}
                placeholder="Department (e.g. KSEB)"
                placeholderTextColor={colors.textMuted}
                value={department}
                onChangeText={setDepartment}
              />
            </View>
          )}
        </View>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSaveProfile}
          disabled={savingProfile}
        >
          <Text style={styles.saveButtonText}>
            {savingProfile ? 'Saving…' : 'Save profile'}
          </Text>
        </TouchableOpacity>
        {loadingProfile && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.textMuted} />
            <Text style={styles.rowHint}> Loading profile…</Text>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Appearance</Text>
        <View style={styles.themeRow}>
          <TouchableOpacity
            style={[
              styles.themeOption,
              theme === 'light' ? styles.themeOptionActive : styles.themeOptionInactive,
              { marginRight: 8 },
            ]}
            onPress={() => setTheme('light')}
          >
            <Text
              style={[
                styles.themeOptionText,
                theme === 'light' ? styles.themeOptionTextActive : styles.themeOptionTextInactive,
              ]}
            >
              ☀️ Light
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.themeOption,
              theme === 'dark' ? styles.themeOptionActive : styles.themeOptionInactive,
            ]}
            onPress={() => setTheme('dark')}
          >
            <Text
              style={[
                styles.themeOptionText,
                theme === 'dark' ? styles.themeOptionTextActive : styles.themeOptionTextInactive,
              ]}
            >
              🌙 Dark
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>

        <View style={styles.row}>
          <View style={styles.labelColumn}>
            <Text style={styles.rowLabel}>Status updates</Text>
            <Text style={styles.rowHint}>When your complaint status changes.</Text>
          </View>
          <Switch
            value={prefs?.notify_status_updates ?? true}
            onValueChange={(v) => upsertPrefs({ notify_status_updates: v })}
          />
        </View>

        <View style={styles.row}>
          <View style={styles.labelColumn}>
            <Text style={styles.rowLabel}>Assignment updates</Text>
            <Text style={styles.rowHint}>When your complaint is assigned.</Text>
          </View>
          <Switch
            value={prefs?.notify_assignment ?? true}
            onValueChange={(v) => upsertPrefs({ notify_assignment: v })}
          />
        </View>

        {isOfficial && (
          <View style={styles.row}>
            <View className="label" style={styles.labelColumn}>
              <Text style={styles.rowLabel}>Critical alerts</Text>
              <Text style={styles.rowHint}>High-severity complaints in your area.</Text>
            </View>
            <Switch
              value={prefs?.notify_critical ?? false}
              onValueChange={(v) => upsertPrefs({ notify_critical: v })}
            />
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Citizen</Text>
        <View style={styles.row}>
          <View style={styles.labelColumn}>
            <Text style={styles.rowLabel}>My complaints</Text>
            <Text style={styles.rowHint}>Quickly view all complaints you created.</Text>
          </View>
          <TouchableOpacity style={styles.smallButton} onPress={handleMyComplaints}>
            <Text style={styles.smallButtonText}>Open</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.row}>
          <View style={styles.labelColumn}>
            <Text style={styles.rowLabel}>Use my location</Text>
            <Text style={styles.rowHint}>
              Allow the app to include your location when creating complaints.
            </Text>
          </View>
          <Switch
            value={prefs?.use_location ?? false}
            onValueChange={(v) => upsertPrefs({ use_location: v })}
          />
        </View>
      </View>

      {isOfficial && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Official preferences</Text>

          <View style={styles.row}>
            <View style={styles.labelColumn}>
              <Text style={styles.rowLabel}>Default department filter</Text>
              <Text style={styles.rowHint}>Which department to show first in lists.</Text>
            </View>
          </View>
          <View style={styles.themeRow}>
            {['All', 'KSEB', 'PWD'].map((dept) => (
              <TouchableOpacity
                key={dept}
                style={[
                  styles.themeOption,
                  (prefs?.default_department ?? 'All') === dept
                    ? styles.themeOptionActive
                    : styles.themeOptionInactive,
                  dept !== 'PWD' && { marginRight: 8 },
                ]}
                onPress={() =>
                  upsertPrefs({
                    default_department: dept === 'All' ? null : dept,
                  })
                }
              >
                <Text
                  style={[
                    styles.themeOptionText,
                    (prefs?.default_department ?? 'All') === dept
                      ? styles.themeOptionTextActive
                      : styles.themeOptionTextInactive,
                  ]}
                >
                  {dept}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.row, { marginTop: 16 }]}>
            <View style={styles.labelColumn}>
              <Text style={styles.rowLabel}>Warn over capacity</Text>
              <Text style={styles.rowHint}>
                Show a warning when staff exceed their recommended task load.
              </Text>
            </View>
            <Switch
              value={prefs?.warn_over_capacity ?? true}
              onValueChange={(v) => upsertPrefs({ warn_over_capacity: v })}
            />
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Help & About</Text>
        <Text style={styles.helpText}>Report an issue with the app</Text>
        <Text style={styles.helpHint}>
          Email us at thomsonluis88@gmail.com with a short description and screenshots.
        </Text>
        <Text style={styles.helpText}>About CivicConnect</Text>
        <Text style={styles.helpHint}>Version 1.0.0 · Powered by Supabase and Expo.</Text>
      </View>

      <TouchableOpacity style={styles.signOutButton} onPress={signOut}>
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>

      {savingPrefs && (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.textMuted} />
          <Text style={styles.rowHint}> Saving preferences…</Text>
        </View>
      )}
    </ScrollView>
  );
}

