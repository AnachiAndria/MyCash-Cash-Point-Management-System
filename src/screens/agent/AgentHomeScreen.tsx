// src/screens/agent/AgentHomeScreen.tsx
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, useWindowDimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';
import ConfirmModal from '../../components/ConfirmModal';

interface AgentHomeScreenProps {
  onNewReport: () => void;
  profile: any;
}

export default function AgentHomeScreen({ onNewReport, profile }: AgentHomeScreenProps) {
  const [isLogoutModalVisible, setLogoutModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;

  const [todayTotal, setTodayTotal] = useState(0);
  const [reportHistory, setReportHistory] = useState<any[]>([]);
  const [monthCount, setMonthCount] = useState(0);
  const [lastStock, setLastStock] = useState(0);

  const handleLogout = async () => {
    setLogoutModalVisible(false);
    await supabase.auth.signOut();
  };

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

  return (
    <SafeAreaView style={styles.container}>
      <ConfirmModal
        visible={isLogoutModalVisible}
        title="Déconnexion"
        message="Voulez-vous vraiment vous déconnecter ?"
        onConfirm={handleLogout}
        onCancel={() => setLogoutModalVisible(false)}
      />

      <View style={styles.webHeader}>
        <View>
          <Text style={styles.webTitle}>Bonjour, {profile?.full_name || 'Agent'}</Text>
          <Text style={styles.webSubtitle}>Cash point : {profile?.cash_point || 'Non défini'}</Text>
        </View>
        <TouchableOpacity onPress={() => setLogoutModalVisible(true)} style={styles.webLogoutBtn}>
          <Text style={styles.webLogoutText}>Se déconnecter</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        
        <View style={styles.webSummaryRow}>
          <View style={styles.webSummaryCard}>
            <Text style={styles.webSummaryLabel}>Total encaissé aujourd'hui</Text>
            <Text style={styles.webSummaryValue}>{todayTotal.toLocaleString('fr-FR')} Ar</Text>
            <Text style={styles.webSummaryStatus}>{todayTotal > 0 ? 'Rapport envoyé' : 'Aucun rapport'}</Text>
          </View>
          <View style={styles.webSummaryCard}>
            <Text style={styles.webSummaryLabel}>Stock produits restant</Text>
            <Text style={styles.webSummaryValue}>{lastStock} unités</Text>
          </View>
          <View style={styles.webSummaryCard}>
            <Text style={styles.webSummaryLabel}>Rapports envoyés (mois)</Text>
            <Text style={styles.webSummaryValue}>{monthCount}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.cta} onPress={onNewReport}>
          <Text style={styles.ctaText}>＋  Nouveau rapport journalier</Text>
        </TouchableOpacity>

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
                {/* AFFICHAGE DU MOTIF D'ÉCART */}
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
  webHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, padding: 20 },
  webTitle: { fontSize: 24, fontWeight: '700', color: colors.textDark },
  webSubtitle: { fontSize: 14, color: colors.textMuted, marginTop: 4 },
  webLogoutBtn: { padding: 10, backgroundColor: colors.redSoft, borderRadius: radius.md, borderWidth: 1, borderColor: colors.red },
  webLogoutText: { color: colors.red, fontWeight: '600', fontSize: 13 },
  webSummaryRow: { flexDirection: 'row', gap: 16, marginBottom: 20, paddingHorizontal: 20 },
  webSummaryCard: { flex: 1, backgroundColor: colors.card, padding: 20, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  webSummaryLabel: { fontSize: 13, color: colors.textMuted, marginBottom: 8 },
  webSummaryValue: { fontSize: 24, fontWeight: '700', color: colors.textDark },
  webSummaryStatus: { fontSize: 12, color: colors.jade, fontWeight: '600', marginTop: 4 },
  body: { padding: 20, gap: 14 },
  cta: { backgroundColor: colors.jade, borderRadius: radius.lg, padding: 16, alignItems: 'center' },
  ctaText: { color: colors.ink, fontWeight: '700', fontSize: 15 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', marginTop: 6 },
  reportRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12 },
  reportDate: { fontWeight: '600', fontSize: 13, color: colors.textDark },
  reportTime: { fontSize: 11, color: colors.textMuted },
  badge: { paddingVertical: 4, paddingHorizontal: 9, borderRadius: radius.pill },
  badgeSuccess: { backgroundColor: colors.jadeSoft },
  badgePending: { backgroundColor: colors.amberSoft },
  badgeEcart: { backgroundColor: colors.redSoft }, // <-- NOUVEAU STYLE
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.ink },
});