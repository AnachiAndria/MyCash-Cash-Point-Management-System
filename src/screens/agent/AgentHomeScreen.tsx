// src/screens/agent/AgentHomeScreen.tsx
// Interface : AGENT — logique de données inchangée (fetchAgentData, pas de cycles)
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

interface AgentHomeScreenProps {
  onNewReport: () => void;
  onNewVersement?: () => void;
  profile: any;
}

export default function AgentHomeScreen({ onNewReport, onNewVersement, profile }: AgentHomeScreenProps) {
  const [loading, setLoading] = useState(true);

  const [todayTotal, setTodayTotal] = useState(0);
  const [reportHistory, setReportHistory] = useState<any[]>([]);
  const [monthCount, setMonthCount] = useState(0);
  const [lastStock, setLastStock] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (profile?.id) {
        fetchAgentData();
      }
    }, [profile])
  );

  async function fetchAgentData() {
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];

    const { data: reports } = await supabase
      .from('reports')
      .select('*')
      .eq('agent_id', profile.id)
      .order('id', { ascending: false })
      .limit(50);

    if (reports && reports.length > 0) {
      setReportHistory(reports.slice(0, 5));

      const todayReports = reports.filter(r => r.date === today);
      const total = todayReports.reduce((sum, r) => sum + (r.theoretical_cash || 0), 0);
      setTodayTotal(total);

      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const monthReports = reports.filter(r => {
        const d = new Date(r.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      });
      setMonthCount(monthReports.length);

      const lastReport = reports[0];
      const { data: lines } = await supabase
        .from('report_lines')
        .select('*')
        .eq('report_id', lastReport.id);

      if (lines && lines.length > 0) {
        let stock = 0;
        lines.forEach((line: any) => {
          stock += (line.initial_stock + line.added_quantity) - line.sold_quantity;
        });
        setLastStock(stock);
      } else {
        setLastStock(0);
      }
    } else {
      setReportHistory([]);
      setTodayTotal(0);
      setMonthCount(0);
      setLastStock(0);
    }
    setLoading(false);
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;
  }

  const todayLabel = new Date()
    .toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .toUpperCase();

  const lastReport = reportHistory[0];
  const lastVariance = lastReport?.cash_variance ?? 0;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.breadcrumb}>Espace agent  /  Accueil</Text>
        <View style={styles.topBarRight}>
          <Feather name="map-pin" size={14} color={colors.violet} />
          <Text style={styles.topBarCashPoint}>Cash point {profile?.cash_point || '—'}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.dateLabel}>{todayLabel}</Text>
        <Text style={styles.greeting}>Bonjour, {profile?.full_name?.split(' ')[0] || 'Agent'}</Text>
        <Text style={styles.subtitle}>Voici le point sur votre caisse aujourd'hui.</Text>

        <View style={styles.mainRow}>
          <View style={styles.heroCard}>
            <Text style={styles.heroLabel}>Rapport du jour</Text>
            <Text style={styles.heroAmount}>{todayTotal.toLocaleString('fr-FR')} Ar</Text>
            <Text style={styles.heroStatus}>
              {todayTotal > 0 ? 'Rapport envoyé aujourd\'hui' : 'Aucun rapport envoyé aujourd\'hui'}
            </Text>
            <TouchableOpacity style={styles.cta} onPress={onNewReport}>
              <Feather name="plus" size={16} color={colors.ink} />
              <Text style={styles.ctaText}>Nouveau rapport journalier</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sideCard}>
            <Text style={styles.sideTitle}>Mon cash point</Text>
            <Text style={styles.sideSubtitle}>Aujourd'hui</Text>

            <View style={styles.sideRow}>
              <Text style={styles.sideRowLabel}>Stock restant</Text>
              <Text style={styles.sideRowValue}>{lastStock} unités</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.sideRow}>
              <Text style={styles.sideRowLabel}>Rapports ce mois</Text>
              <Text style={styles.sideRowValue}>{monthCount}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.sideRow}>
              <Text style={styles.sideRowLabel}>Écart · dernier rapport</Text>
              <Text style={[styles.sideRowValue, lastVariance !== 0 && { color: colors.red }]}>
                {lastVariance.toLocaleString('fr-FR')} Ar
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.versementCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.versementTitle}>Versement en espèces</Text>
            <Text style={styles.versementSubtitle}>Les espèces remises au gérant sont suivies à part.</Text>
          </View>
          <TouchableOpacity style={styles.versementBtn} onPress={onNewVersement}>
            <Text style={styles.versementBtnText}>Enregistrer un versement</Text>
            <Feather name="arrow-right" size={14} color={colors.violet} />
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Mes derniers rapports</Text>
        {reportHistory.length === 0 ? (
          <Text style={{ color: colors.textMuted, textAlign: 'center', padding: 20 }}>
            Aucun rapport envoyé pour le moment.
          </Text>
        ) : (
          reportHistory.map((r) => (
            <View key={r.id} style={styles.reportRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.reportDate}>
                  {new Date(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                </Text>
                <Text style={styles.reportTime}>
                  Écart: {r.cash_variance?.toLocaleString('fr-FR')} Ar
                </Text>
                {r.status === 'ecart' && r.variance_reason && (
                  <View style={{ marginTop: 8, padding: 8, backgroundColor: colors.redSoft, borderRadius: 8 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.red }}>Motif du gérant :</Text>
                    <Text style={{ fontSize: 12, color: colors.textDark, fontStyle: 'italic' }}>{r.variance_reason}</Text>
                  </View>
                )}
              </View>
              <View style={[styles.badge,
                r.status === 'valide' ? styles.badgeSuccess :
                r.status === 'ecart' ? styles.badgeEcart : styles.badgePending
              ]}>
                <Text style={styles.badgeText}>
                  {r.status === 'valide' ? 'Validé' : r.status === 'ecart' ? 'Écart' : 'En attente'}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream },

  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 16, backgroundColor: colors.card,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  breadcrumb: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  topBarCashPoint: { fontSize: 13, fontWeight: '700', color: colors.textDark },

  body: { padding: 24, gap: 18 },
  dateLabel: { fontSize: 12, fontWeight: '700', color: colors.violet, letterSpacing: 0.4 },
  greeting: { fontSize: 32, fontWeight: '800', color: colors.textDark, marginTop: 2 },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: 2 },

  mainRow: { flexDirection: 'row', gap: 16 },
  heroCard: { flex: 1.4, backgroundColor: colors.ink, borderRadius: radius.xl, padding: 24 },
  heroLabel: { color: colors.textOnDarkMuted, fontSize: 13, marginBottom: 6 },
  heroAmount: { color: colors.textOnDark, fontSize: 34, fontWeight: '800' },
  heroStatus: { color: colors.textOnDarkMuted, fontSize: 13, marginTop: 4, marginBottom: 20 },
  cta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: colors.jade, borderRadius: radius.md, paddingVertical: 13,
  },
  ctaText: { color: colors.ink, fontWeight: '700', fontSize: 14 },

  sideCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.xl, padding: 22, borderWidth: 1, borderColor: colors.border },
  sideTitle: { fontSize: 16, fontWeight: '700', color: colors.textDark, marginBottom: 4 },
  sideSubtitle: { fontSize: 12, color: colors.textMuted, marginBottom: 14 },
  sideRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  sideRowLabel: { fontSize: 13, color: colors.textMuted },
  sideRowValue: { fontSize: 13, fontWeight: '700', color: colors.textDark },
  divider: { height: 1, backgroundColor: colors.border },

  versementCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.card, borderRadius: radius.xl, padding: 20, borderWidth: 1, borderColor: colors.border,
  },
  versementTitle: { fontSize: 15, fontWeight: '700', color: colors.textDark, marginBottom: 2 },
  versementSubtitle: { fontSize: 12, color: colors.textMuted },
  versementBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.violetSoft, borderRadius: radius.md, paddingVertical: 11, paddingHorizontal: 16,
  },
  versementBtnText: { color: colors.violet, fontWeight: '700', fontSize: 13 },

  sectionTitle: { fontSize: 12, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', marginTop: 4 },
  reportRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12 },
  reportDate: { fontWeight: '600', fontSize: 13, color: colors.textDark },
  reportTime: { fontSize: 11, color: colors.textMuted },
  badge: { paddingVertical: 4, paddingHorizontal: 9, borderRadius: radius.pill },
  badgeSuccess: { backgroundColor: colors.jadeSoft },
  badgePending: { backgroundColor: colors.amberSoft },
  badgeEcart: { backgroundColor: colors.redSoft },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.ink },
});