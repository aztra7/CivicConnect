import { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Modal,
  Pressable,
} from 'react-native';
import { supabase } from '../lib/supabaseClient';
import { useTheme } from '../context/ThemeContext';
import type { ColorPalette } from '../theme/colors';

type Complaint = {
  id: string | number;
  code: string | null;
  title: string;
  department: string;
  severity: 'low' | 'medium' | 'high';
  status: 'open' | 'in_progress' | 'resolved';
  location: string | null;
  created_at: string;
};

const STATUS_LABELS: Record<Complaint['status'], string> = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
};

const SEVERITY_COLORS: Record<Complaint['severity'], string> = {
  low: '#A6B1E1',
  medium: '#7C8AD8',
  high: '#424874',
};

function createStyles(colors: ColorPalette) {
  return StyleSheet.create({
    container: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 16,
      backgroundColor: colors.background,
    },
    title: {
      fontSize: 22,
      fontWeight: '600',
      color: colors.text,
    },
    subtitle: {
      marginTop: 4,
      color: colors.textMuted,
    },
    createButton: {
      marginTop: 12,
      alignSelf: 'flex-start',
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: colors.primary,
    },
    createButtonText: {
      color: '#ffffff',
      fontWeight: '500',
    },
    list: { marginTop: 8 },
    centerFill: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    loadingText: { marginTop: 8, color: colors.textMuted },
    emptyText: { fontSize: 16, fontWeight: '500', color: colors.text },
    emptySubtext: {
      marginTop: 6,
      color: colors.textMuted,
      paddingHorizontal: 16,
      textAlign: 'center',
    },
    errorText: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.danger,
    },
    errorDetail: { marginTop: 4, color: colors.danger },
    retryButton: {
      marginTop: 12,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: colors.primary,
    },
    retryText: { color: '#ffffff', fontWeight: '500' },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      shadowColor: '#000',
      shadowOpacity: 0.06,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    cardTitle: {
      flex: 1,
      fontSize: 16,
      fontWeight: '600',
      marginRight: 8,
      color: colors.text,
    },
    cardMeta: { marginTop: 4, color: colors.textMuted, fontSize: 13 },
    cardLocation: { marginTop: 4, color: colors.text, fontSize: 13 },
    cardFooter: {
      marginTop: 10,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    statusPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: colors.surfaceSoft,
    },
    statusPillText: { fontSize: 12, color: colors.text },
    reviewText: { fontSize: 14, color: colors.primary, fontWeight: '500' },
    badgeSeverity: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: colors.surfaceSoft,
    },
    badgeSeverityText: { fontSize: 11, color: colors.primary, fontWeight: '600' },
    severityDot: {
      width: 8,
      height: 8,
      borderRadius: 999,
      marginRight: 4,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.35)',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    modalContent: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 16,
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '600',
      marginBottom: 8,
      color: colors.text,
    },
    modalLabel: { marginTop: 10, fontSize: 13, color: colors.textMuted },
    modalInput: {
      marginTop: 4,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 8,
      fontSize: 14,
      color: colors.text,
      backgroundColor: colors.surface,
    },
    modalError: { marginTop: 4, color: colors.danger, fontSize: 13 },
    modalActions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      marginTop: 16,
    },
    modalButton: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
      marginLeft: 8,
    },
    modalCancel: { backgroundColor: colors.surfaceSoft },
    modalPrimary: { backgroundColor: colors.primary },
    modalButtonText: { fontSize: 14, fontWeight: '500' },
    modalPrimaryText: { color: '#ffffff' },
    chipRow: { flexDirection: 'row', marginTop: 6 },
    chip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      marginRight: 8,
    },
    chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: { fontSize: 13, color: colors.text },
    chipTextActive: { color: '#ffffff', fontWeight: '500' },
  });
}

export default function ComplaintsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDepartment, setNewDepartment] = useState('KSEB');
  const [newSeverity, setNewSeverity] = useState<'low' | 'medium' | 'high'>('medium');
  const [newLocation, setNewLocation] = useState('');

  async function loadComplaints() {
    setError(null);
    const { data, error } = await supabase
      .from('complaints')
      .select('id, code, title, department, severity, status, location, created_at')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      setError(error.message);
      return;
    }

    setComplaints((data as Complaint[]) ?? []);
  }

  useEffect(() => {
    (async () => {
      setLoading(true);
      await loadComplaints();
      setLoading(false);
    })();
  }, []);

  async function handleRefresh() {
    setRefreshing(true);
    await loadComplaints();
    setRefreshing(false);
  }

  function renderComplaint({ item }: { item: Complaint }) {
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <View style={styles.badgeSeverity}>
            <View
              style={[
                styles.severityDot,
                { backgroundColor: SEVERITY_COLORS[item.severity] },
              ]}
            />
            <Text style={styles.badgeSeverityText}>
              {item.severity.toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={styles.cardMeta}>
          {item.department} ·{' '}
          {item.code ?? String(item.id).slice(0, 8).toUpperCase()}
        </Text>
        {item.location && <Text style={styles.cardLocation}>{item.location}</Text>}

        <View style={styles.cardFooter}>
          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>{STATUS_LABELS[item.status]}</Text>
          </View>
          <TouchableOpacity>
            <Text style={styles.reviewText}>Review ›</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Manage Complaints</Text>
      <Text style={styles.subtitle}>Recent complaints from citizens.</Text>

       <TouchableOpacity style={styles.createButton} onPress={() => setCreateOpen(true)}>
        <Text style={styles.createButtonText}>+ New Complaint</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.centerFill}>
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>Loading complaints…</Text>
        </View>
      ) : error ? (
        <View style={styles.centerFill}>
          <Text style={styles.errorText}>Failed to load complaints:</Text>
          <Text style={styles.errorDetail}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadComplaints}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : complaints.length === 0 ? (
        <View style={styles.centerFill}>
          <Text style={styles.emptyText}>No complaints found.</Text>
          <Text style={styles.emptySubtext}>
            Create a complaint from your backend or seed some test data in Supabase.
          </Text>
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={complaints}
          keyExtractor={(item) => item.id}
          renderItem={renderComplaint}
          contentContainerStyle={{ paddingVertical: 16 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        />
      )}

      <Modal visible={createOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>New Complaint</Text>
            {createError && <Text style={styles.modalError}>{createError}</Text>}

            <Text style={styles.modalLabel}>Title</Text>
            <TextInput
              style={styles.modalInput}
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Street light not working"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={styles.modalLabel}>Department</Text>
            <View style={styles.chipRow}>
              {['KSEB', 'PWD', 'Other'].map((dept) => (
                <Pressable
                  key={dept}
                  style={[
                    styles.chip,
                    newDepartment === dept && styles.chipActive,
                  ]}
                  onPress={() => setNewDepartment(dept)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      newDepartment === dept && styles.chipTextActive,
                    ]}
                  >
                    {dept}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.modalLabel}>Severity</Text>
            <View style={styles.chipRow}>
              {(['low', 'medium', 'high'] as const).map((sev) => (
                <Pressable
                  key={sev}
                  style={[
                    styles.chip,
                    newSeverity === sev && styles.chipActive,
                  ]}
                  onPress={() => setNewSeverity(sev)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      newSeverity === sev && styles.chipTextActive,
                    ]}
                  >
                    {sev.charAt(0).toUpperCase() + sev.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.modalLabel}>Location</Text>
            <TextInput
              style={styles.modalInput}
              value={newLocation}
              onChangeText={setNewLocation}
              placeholder="Road / junction / area"
              placeholderTextColor={colors.textMuted}
            />

            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalButton, styles.modalCancel]}
                onPress={() => {
                  if (creating) return;
                  setCreateOpen(false);
                  setCreateError(null);
                }}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalPrimary]}
                onPress={async () => {
                  if (creating) return;
                  setCreateError(null);
                  if (!newTitle.trim()) {
                    setCreateError('Please enter a title.');
                    return;
                  }
                  if (!newDepartment.trim()) {
                    setCreateError('Please enter a department.');
                    return;
                  }

                  setCreating(true);
                  const { error } = await supabase.from('complaints').insert({
                    title: newTitle.trim(),
                    department: newDepartment.trim(),
                    severity: newSeverity,
                    status: 'open',
                    location: newLocation.trim() || null,
                  });
                  setCreating(false);

                  if (error) {
                    setCreateError(error.message);
                    return;
                  }

                  setNewTitle('');
                  setNewDepartment('KSEB');
                  setNewSeverity('medium');
                  setNewLocation('');
                  setCreateOpen(false);
                  await loadComplaints();
                }}
              >
                <Text style={[styles.modalButtonText, styles.modalPrimaryText]}>
                  {creating ? 'Saving…' : 'Create'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}



