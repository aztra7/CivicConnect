import { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import type { ColorPalette } from '../theme/colors';
import { supabase } from '../lib/supabaseClient';

type ComplaintRow = {
  status: string;
  severity: string | null;
  department: string | null;
  location: string | null;
  created_at: string;
  resolved_at: string | null;
};

type Summary = {
  total: number;
  resolved: number;
  open: number;
  inProgress: number;
  avgResolutionHours: number | null;
  criticalOpen: number;
};

type MonthlyPoint = {
  label: string;
  total: number;
};

type RangeKey = '7d' | '30d' | '6m' | '1y' | 'all';

const RANGE_LABELS: Record<RangeKey, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '6m': 'Last 6 months',
  '1y': 'Last year',
  all: 'All time',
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
    subtitleRow: {
      marginTop: 8,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    subtitle: {
      color: colors.textMuted,
      flex: 1,
      marginRight: 12,
    },
    period: {
      fontSize: 13,
      color: colors.textMuted,
    },
    rangeRow: {
      marginTop: 12,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    rangeChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    rangeChipActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    rangeChipText: {
      fontSize: 12,
      color: colors.textMuted,
    },
    rangeChipTextActive: {
      color: colors.primary,
      fontWeight: '600',
    },
    metricsRow: {
      marginTop: 16,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    metricCard: {
      flexBasis: '48%',
      padding: 12,
      borderRadius: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    metricLabel: {
      fontSize: 12,
      color: colors.textMuted,
    },
    metricValue: {
      marginTop: 6,
      fontSize: 20,
      fontWeight: '600',
      color: colors.text,
    },
    metricBadge: {
      marginTop: 4,
      fontSize: 12,
      color: colors.textMuted,
    },
    sectionTitle: {
      marginTop: 24,
      fontSize: 16,
      fontWeight: '600',
      color: colors.text,
    },
    sectionCard: {
      marginTop: 12,
      padding: 16,
      borderRadius: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chartRow: {
      marginTop: 4,
      flexDirection: 'row',
      alignItems: 'flex-end',
      height: 140,
    },
    chartBar: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'flex-end',
    },
    chartBarFill: {
      width: 16,
      borderRadius: 999,
      backgroundColor: colors.primary,
    },
    chartLabel: {
      marginTop: 6,
      fontSize: 11,
      color: colors.textMuted,
    },
    loadingRow: {
      marginTop: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    errorText: {
      marginTop: 8,
      color: colors.danger,
      textAlign: 'center',
    },
    listRow: {
      marginTop: 12,
    },
    listItemRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8,
    },
    listItemLabel: {
      color: colors.text,
      flex: 1,
      marginRight: 12,
    },
    listItemValue: {
      color: colors.textMuted,
    },
    pill: {
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 2,
      backgroundColor: colors.surfaceSoft,
      alignSelf: 'flex-start',
      marginTop: 4,
    },
    pillText: {
      fontSize: 11,
      color: colors.textMuted,
    },
  });
}

function filterByRange(data: ComplaintRow[], range: RangeKey): ComplaintRow[] {
  if (range === 'all') return data;
  const now = Date.now();
  let cutoff = 0;
  if (range === '7d') cutoff = now - 7 * 24 * 60 * 60 * 1000;
  if (range === '30d') cutoff = now - 30 * 24 * 60 * 60 * 1000;
  if (range === '6m') cutoff = now - 182 * 24 * 60 * 60 * 1000; // approx 6 months
  if (range === '1y') cutoff = now - 365 * 24 * 60 * 60 * 1000;

  return data.filter((row) => {
    const t = new Date(row.created_at).getTime();
    return !Number.isNaN(t) && t >= cutoff;
  });
}

function computeSummary(rows: ComplaintRow[]): Summary {
  let resolved = 0;
  let open = 0;
  let inProgress = 0;
  let criticalOpen = 0;
  let resolutionHoursSum = 0;
  let resolutionCount = 0;

  rows.forEach((row) => {
    const status = row.status;
    const severity = row.severity;
    if (status === 'resolved') resolved += 1;
    if (status === 'open') open += 1;
    if (status === 'in_progress') inProgress += 1;

    if (status !== 'resolved' && severity === 'high') {
      criticalOpen += 1;
    }

    if (status === 'resolved' && row.created_at && row.resolved_at) {
      const created = new Date(row.created_at).getTime();
      const resolvedAt = new Date(row.resolved_at).getTime();
      if (!Number.isNaN(created) && !Number.isNaN(resolvedAt) && resolvedAt > created) {
        const hours = (resolvedAt - created) / (1000 * 60 * 60);
        resolutionHoursSum += hours;
        resolutionCount += 1;
      }
    }
  });

  return {
    total: rows.length,
    resolved,
    open,
    inProgress,
    avgResolutionHours: resolutionCount ? resolutionHoursSum / resolutionCount : null,
    criticalOpen,
  };
}

function computeMonthly(rows: ComplaintRow[]): MonthlyPoint[] {
  if (!rows.length) return [];
  const counts: Record<string, number> = {};

  rows.forEach((row) => {
    const d = new Date(row.created_at);
    if (Number.isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    counts[key] = (counts[key] ?? 0) + 1;
  });

  const entries = Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1));
  const last = entries.slice(-6);

  return last.map(([key, total]) => {
    const [, monthStr] = key.split('-');
    const monthIndex = Number(monthStr) - 1;
    const label =
      ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][
        monthIndex
      ];
    return { label, total };
  });
}

export default function AnalyticsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [allRows, setAllRows] = useState<ComplaintRow[]>([]);
  const [range, setRange] = useState<RangeKey>('6m');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const { data, error } = await supabase
          .from('complaints')
          .select('status,severity,department,location,created_at,resolved_at');
        if (error) throw error;
        if (!cancelled) {
          setAllRows((data ?? []) as ComplaintRow[]);
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? 'Failed to load analytics.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => filterByRange(allRows, range), [allRows, range]);
  const summary = useMemo(() => computeSummary(filtered), [filtered]);
  const monthly = useMemo(() => computeMonthly(filtered), [filtered]);

  const maxMonthly = monthly.reduce((max, p) => Math.max(max, p.total), 0) || 1;

  const departmentStats = useMemo(() => {
    const map: Record<
      string,
      {
        total: number;
        open: number;
      }
    > = {};
    filtered.forEach((row) => {
      const key = (row.department || 'Other').toUpperCase();
      if (!map[key]) map[key] = { total: 0, open: 0 };
      map[key].total += 1;
      if (row.status !== 'resolved') map[key].open += 1;
    });
    return Object.entries(map)
      .sort(([, a], [, b]) => b.total - a.total)
      .slice(0, 4);
  }, [filtered]);

  const severityStats = useMemo(() => {
    const order = ['high', 'medium', 'low'] as const;
    const counts: Record<string, number> = { high: 0, medium: 0, low: 0 };
    filtered.forEach((row) => {
      const sev = (row.severity || 'medium').toLowerCase();
      if (sev === 'high' || sev === 'medium' || sev === 'low') {
        counts[sev] += 1;
      }
    });
    const total = order.reduce((sum, key) => sum + counts[key], 0) || 1;
    return order.map((key) => ({
      key,
      count: counts[key],
      pct: (counts[key] / total) * 100,
    }));
  }, [filtered]);

  const locationStats = useMemo(() => {
    const map: Record<string, number> = {};
    filtered.forEach((row) => {
      const loc = row.location?.trim();
      if (!loc) return;
      map[loc] = (map[loc] ?? 0) + 1;
    });
    return Object.entries(map)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 4);
  }, [filtered]);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>System Analytics</Text>
      <View style={styles.subtitleRow}>
        <Text style={styles.subtitle}>Overview of complaints activity.</Text>
        <Text style={styles.period}>{RANGE_LABELS[range]}</Text>
      </View>

      <View style={styles.rangeRow}>
        {(Object.keys(RANGE_LABELS) as RangeKey[]).map((key) => (
          <TouchableOpacity
            key={key}
            style={[
              styles.rangeChip,
              range === key && styles.rangeChipActive,
            ]}
            onPress={() => setRange(key)}
          >
            <Text
              style={[
                styles.rangeChipText,
                range === key && styles.rangeChipTextActive,
              ]}
            >
              {RANGE_LABELS[key]}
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

      {!loading && !error && (
        <>
          <View style={styles.metricsRow}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Total Reports</Text>
              <Text style={styles.metricValue}>{summary.total}</Text>
              <Text style={styles.metricBadge}>
                Open: {summary.open} · In progress: {summary.inProgress}
              </Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Resolved</Text>
              <Text style={styles.metricValue}>{summary.resolved}</Text>
              <Text style={styles.metricBadge}>
                {summary.avgResolutionHours != null
                  ? `Avg time: ${summary.avgResolutionHours.toFixed(1)}h`
                  : 'Avg time: N/A'}
              </Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Critical Issues</Text>
              <Text style={styles.metricValue}>{summary.criticalOpen}</Text>
              <Text style={styles.metricBadge}>Open, severity = High</Text>
            </View>
          </View>

          {monthly.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Monthly Complaints</Text>
              <View style={styles.sectionCard}>
                <View style={styles.chartRow}>
                  {monthly.map((point) => (
                    <View key={point.label} style={styles.chartBar}>
                      <View
                        style={[
                          styles.chartBarFill,
                          { height: (point.total / maxMonthly) * 100 + 8 },
                        ]}
                      />
                      <Text style={styles.chartLabel}>{point.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </>
          )}

          <Text style={styles.sectionTitle}>By Department</Text>
          <View style={styles.sectionCard}>
            <View style={styles.listRow}>
              {departmentStats.length === 0 && (
                <Text style={styles.metricBadge}>No data in this range.</Text>
              )}
              {departmentStats.map(([dept, stats]) => (
                <View key={dept} style={styles.listItemRow}>
                  <Text style={styles.listItemLabel}>{dept}</Text>
                  <Text style={styles.listItemValue}>
                    {stats.total} total · {stats.open} open
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <Text style={styles.sectionTitle}>By Severity</Text>
          <View style={styles.sectionCard}>
            <View style={styles.listRow}>
              {severityStats.map((s) => (
                <View key={s.key} style={styles.listItemRow}>
                  <Text style={styles.listItemLabel}>
                    {s.key === 'high'
                      ? 'High'
                      : s.key === 'medium'
                      ? 'Medium'
                      : 'Low'}
                  </Text>
                  <Text style={styles.listItemValue}>
                    {s.count} ({s.pct.toFixed(0)}%)
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <Text style={styles.sectionTitle}>Top Locations</Text>
          <View style={styles.sectionCard}>
            <View style={styles.listRow}>
              {locationStats.length === 0 && (
                <Text style={styles.metricBadge}>No locations recorded.</Text>
              )}
              {locationStats.map(([loc, count]) => (
                <View key={loc} style={styles.listItemRow}>
                  <Text style={styles.listItemLabel}>{loc}</Text>
                  <Text style={styles.listItemValue}>{count} complaints</Text>
                </View>
              ))}
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

