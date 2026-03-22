import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import type { ColorPalette } from '../theme/colors';
import { supabase } from '../lib/supabaseClient';

type StaffRow = any;

type FilterDept = 'All' | 'KSEB' | 'PWD';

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
    filterRow: {
      marginTop: 16,
      flexDirection: 'row',
      gap: 8,
    },
    chip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    chipActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    chipText: {
      fontSize: 12,
      color: colors.textMuted,
    },
    chipTextActive: {
      color: colors.primary,
      fontWeight: '600',
    },
    list: {
      marginTop: 16,
    },
    card: {
      borderRadius: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      marginBottom: 12,
    },
    nameRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    nameText: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
    },
    roleText: {
      fontSize: 13,
      color: colors.textMuted,
    },
    locationText: {
      marginTop: 6,
      fontSize: 13,
      color: colors.textMuted,
    },
    capacityRow: {
      marginTop: 10,
    },
    capacityLabelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    capacityLabel: {
      fontSize: 12,
      color: colors.textMuted,
    },
    capacityBarTrack: {
      height: 8,
      borderRadius: 999,
      backgroundColor: colors.surfaceSoft,
      overflow: 'hidden',
    },
    capacityBarFill: {
      height: '100%',
      borderRadius: 999,
      backgroundColor: colors.primary,
    },
    loadingRow: {
      marginTop: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: {
      marginTop: 16,
      color: colors.textMuted,
      textAlign: 'center',
    },
    errorText: {
      marginTop: 16,
      color: colors.danger,
      textAlign: 'center',
    },
  });
}

function getField(row: StaffRow, keys: string[], fallback: any = null) {
  for (const key of keys) {
    if (row && row[key] != null) return row[key];
  }
  return fallback;
}

export default function StaffScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterDept, setFilterDept] = useState<FilterDept>('All');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const { data, error } = await supabase.from('staff').select('*');
        if (error) throw error;
        if (!cancelled) {
          setStaff((data ?? []) as StaffRow[]);
        }
      } catch (e: any) {
        if (!cancelled) {
          setError(
            'Unable to load staff. Ensure a `staff` table exists in Supabase with workload information.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredStaff = useMemo(() => {
    if (filterDept === 'All') return staff;
    return staff.filter((row) => {
      const dept =
        getField(row, ['department', 'dept'], '')?.toString().toUpperCase() ?? '';
      return dept.includes(filterDept.toUpperCase());
    });
  }, [staff, filterDept]);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Manage Staff</Text>
      <Text style={styles.subtitle}>
        View field staff and their current workload. Use this to balance assignments.
      </Text>

      <View style={styles.filterRow}>
        {(['All', 'KSEB', 'PWD'] as FilterDept[]).map((dept) => (
          <TouchableOpacity
            key={dept}
            style={[
              styles.chip,
              filterDept === dept && styles.chipActive,
            ]}
            onPress={() => setFilterDept(dept)}
          >
            <Text
              style={[
                styles.chipText,
                filterDept === dept && styles.chipTextActive,
              ]}
            >
              {dept}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading && (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={colors.primary} />
        </View>
      )}

      {error && !loading && <Text style={styles.errorText}>{error}</Text>}

      {!loading && !error && filteredStaff.length === 0 && (
        <Text style={styles.emptyText}>
          No staff records found. Add staff rows in your Supabase `staff` table to see them here.
        </Text>
      )}

      {!loading && !error && filteredStaff.length > 0 && (
        <View style={styles.list}>
          {filteredStaff.map((row) => {
            const name =
              getField(row, ['name', 'full_name', 'display_name'], '') || 'Staff member';
            const role = getField(row, ['role', 'position'], null);
            const department =
              getField(row, ['department', 'dept'], null)?.toString().toUpperCase() ?? null;
            const location = getField(row, ['location'], null);
            const currentTasks =
              Number(getField(row, ['current_tasks', 'current_load'], 0)) || 0;
            const maxTasks =
              Number(getField(row, ['max_tasks', 'max_capacity'], 5)) || 5;
            const pct =
              maxTasks > 0 ? Math.min(100, Math.round((currentTasks / maxTasks) * 100)) : 0;

            return (
              <View key={row.id ?? name} style={styles.card}>
                <View style={styles.nameRow}>
                  <View>
                    <Text style={styles.nameText}>{name}</Text>
                    {role && (
                      <Text style={styles.roleText}>
                        {role}
                        {department ? ` · ${department}` : ''}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.roleText}>
                    {currentTasks}/{maxTasks} tasks
                  </Text>
                </View>

                {location && (
                  <Text style={styles.locationText}>{location}</Text>
                )}

                <View style={styles.capacityRow}>
                  <View style={styles.capacityLabelRow}>
                    <Text style={styles.capacityLabel}>Capacity</Text>
                    <Text style={styles.capacityLabel}>{pct}%</Text>
                  </View>
                  <View style={styles.capacityBarTrack}>
                    <View
                      style={[
                        styles.capacityBarFill,
                        { width: `${pct}%` },
                      ]}
                    />
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

