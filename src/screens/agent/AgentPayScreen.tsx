import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

export default function AgentPayScreen({ profile }: { profile: any }) {
  const [loading, setLoading] = useState(true);
  const [payroll, setPayroll] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  const monthName = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  useEffect(() => { fetchPayroll(); }, [profile]);

  async function fetchPayroll() {
    if (!profile?.id) { setLoading(false); return; }
    setLoading(true); setError(null);
    try {
      const { data, error } = await supabase.functions.invoke('calculate-payroll', {
        body: { agent_id: profile.id, month: currentMonth, year: currentYear }
      });
      if (error) setError(error.message);
      else if (data?.error) setError(data.error);
      else setPayroll(data);
    } catch (e: any) {
      setError(e.message || 'Erreur inconnue');
    } finally { setLoading(false); }
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.kicker}>ESPACE PERSONNEL</Text>
        <Text style={styles.title}>Ma fiche de paie</Text>
        <Text style={styles.subtitle}>
          {profile?.full_name} · Cash point {profile?.cashpoint_name || '—'}
        </Text>

        <View style={styles.filters}>
          <View style={styles.pill}><Text style={styles.pillText}>{monthName} ▾</Text></View>
          <View style={[styles.pill, styles.pillViolet]}>
            <Text style={[styles.pillText, { color: colors.violet }]}>Lecture seule</Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorCard}><Text style={styles.errorText}>{error}</Text></View>
        ) : payroll ? (
          <View style={styles.grid}>
            {/* Colonne gauche : détail des gains */}
            <View style={styles.gainsCard}>
              <Text style={styles.cardTitle}>Détail des gains</Text>
              <View style={styles.thead}>
                <Text style={[styles.th, { flex: 2 }]}>LIBELLÉ</Text>
                <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>MONTANT</Text>
              </View>
              <Row label={`Salaire · ${payroll.days_worked} jours`}
                   value={`${(payroll.salary || 0).toLocaleString('fr-FR')} Ar`} />
              <Row label={`Repas · ${payroll.days_worked} jours`}
                   value={`${(payroll.meal || 0).toLocaleString('fr-FR')} Ar`} />
              <Row label={`Prime · ${payroll.prime_units || 0} unités`}
                   value={`${(payroll.prime || 0).toLocaleString('fr-FR')} Ar`} />
              <Row label="Congé" value="0 Ar" />
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total des gains</Text>
                <Text style={styles.totalValue}>
                  {(payroll.total_gains || 0).toLocaleString('fr-FR')} Ar
                </Text>
              </View>
            </View>

            {/* Colonne droite : net à payer + retenues */}
            <View style={styles.rightCol}>
              <View style={styles.netCard}>
                <Text style={styles.netLabel}>Net à payer</Text>
                <Text style={styles.netValue}>
                  {(payroll.net_a_payer || 0).toLocaleString('fr-FR')} Ar
                </Text>
                <Text style={styles.netHint}>{payroll.days_worked} jours de présence</Text>
              </View>

              <View style={styles.retenueCard}>
                <Text style={styles.retenueTitle}>Retenues</Text>
                <View style={styles.retenueRow}>
                  <Text style={styles.retenueLabel}>Écarts négatifs du mois</Text>
                  <Text style={styles.retenueValue}>
                    −{(payroll.total_retenue || 0).toLocaleString('fr-FR')} Ar
                  </Text>
                </View>
                <Text style={styles.retenueHint}>
                  Seul le gérant peut modifier les paramètres de paie.
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <Text style={styles.empty}>Aucune donnée de paie disponible.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream },
  body: { padding: 28, gap: 8 },
  kicker: { fontSize: 11, letterSpacing: 1.5, fontWeight: '700', color: colors.violet },
  title: { fontSize: 34, fontWeight: '800', color: colors.ink },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 12 },

  filters: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  pill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.md,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  pillViolet: { backgroundColor: colors.violetSoft, borderColor: 'transparent' },
  pillText: { fontSize: 13, fontWeight: '600', color: colors.textDark },

  grid: { flexDirection: 'row', gap: 20, flexWrap: 'wrap' },

  gainsCard: { flex: 2, minWidth: 340, backgroundColor: colors.card,
    borderRadius: radius.lg, padding: 20, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.ink, marginBottom: 12 },
  thead: { flexDirection: 'row', backgroundColor: colors.borderLight,
    borderRadius: radius.sm, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 4 },
  th: { fontSize: 11, letterSpacing: 1, fontWeight: '700', color: colors.textMuted },
  row: { flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 12, paddingHorizontal: 12,
    borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  rowLabel: { fontSize: 14, color: colors.textDark },
  rowValue: { fontSize: 14, fontWeight: '500', color: colors.textDark },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 14, paddingHorizontal: 12 },
  totalLabel: { fontSize: 14, fontWeight: '700', color: colors.textDark },
  totalValue: { fontSize: 14, fontWeight: '700', color: colors.textDark },

  rightCol: { flex: 1, minWidth: 280, gap: 16 },
  netCard: { backgroundColor: colors.ink, borderRadius: radius.lg, padding: 24 },
  netLabel: { color: colors.textOnDarkMuted, fontSize: 13, marginBottom: 10 },
  netValue: { color: colors.textOnDark, fontSize: 34, fontWeight: '800' },
  netHint: { color: colors.textOnDarkMuted, fontSize: 12, marginTop: 8 },
  retenueCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 20,
    borderWidth: 1, borderColor: colors.border },
  retenueTitle: { fontSize: 16, fontWeight: '700', color: colors.ink, marginBottom: 12 },
  retenueRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  retenueLabel: { fontSize: 14, color: colors.textMuted },
  retenueValue: { fontSize: 14, fontWeight: '700', color: colors.red },
  retenueHint: { fontSize: 12, color: colors.textMuted, marginTop: 6 },

  errorCard: { backgroundColor: colors.redSoft, padding: 20, borderRadius: radius.lg },
  errorText: { color: colors.red, textAlign: 'center' },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
});