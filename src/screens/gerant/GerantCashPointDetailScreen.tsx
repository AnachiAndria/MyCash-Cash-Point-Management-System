// src/screens/gerant/GerantCashPointDetailScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

export default function GerantCashPointDetailScreen({ route, navigation }: any) {
  const { agentId, cashPointName, agentName } = route.params;
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalSales: 0, totalVariance: 0, reportsCount: 0 });

  useEffect(() => {
    fetchCashPointDetails();
  }, [agentId]);

  async function fetchCashPointDetails() {
    setLoading(true);

    const { data } = await supabase
      .from('reports')
      .select('*')
      .eq('agent_id', agentId)
      .order('date', { ascending: false })
      .limit(20);

    if (data) {
      setReports(data);
      
      const totalSales = data.reduce((sum, r) => sum + (r.theoretical_cash || 0), 0);
      const totalVariance = data.reduce((sum, r) => sum + (r.cash_variance || 0), 0);
      setStats({
        totalSales,
        totalVariance,
        reportsCount: data.length
      });
    }
    setLoading(false);
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>{cashPointName}</Text>
          <Text style={styles.headerSub}>Agent : {agentName}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {/* Stats Cards */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Ventes totales</Text>
            <Text style={styles.summaryValue}>{stats.totalSales.toLocaleString('fr-FR')} Ar</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Écart cumulé</Text>
            <Text style={[styles.summaryValue, { color: stats.totalVariance < 0 ? colors.red : colors.jade }]}>
              {stats.totalVariance.toLocaleString('fr-FR')} Ar
            </Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Rapports</Text>
            <Text style={styles.summaryValue}>{stats.reportsCount}</Text>
          </View>
        </View>

        {/* Historique des rapports */}
        <Text style={styles.sectionTitle}>HISTORIQUE DES RAPPORTS</Text>
        {reports.length === 0 ? (
          <Text style={styles.emptyText}>Aucun rapport envoyé.</Text>
        ) : (
          reports.map((r) => (
            <View key={r.id} style={styles.reportRow}>
              <View>
                <Text style={styles.reportDate}>
                  {new Date(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                </Text>
                <Text style={styles.reportInfo}>
                  Écart: {r.cash_variance?.toLocaleString('fr-FR')} Ar
                </Text>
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
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, gap: 15, backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.borderLight, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 20, color: colors.textDark, fontWeight: 'bold' },
  headerTitle: { fontWeight: '700', fontSize: 18, color: colors.textDark },
  headerSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  body: { padding: 20, gap: 16 },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryCard: { flex: 1, backgroundColor: colors.card, padding: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  summaryLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  summaryValue: { fontSize: 18, fontWeight: '700', color: colors.textDark },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', marginTop: 10 },
  emptyText: { textAlign: 'center', color: colors.textMuted, marginTop: 20 },
  reportRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, padding: 16, borderWidth: 1, borderColor: colors.border },
  reportDate: { fontWeight: '600', fontSize: 14, color: colors.textDark },
  reportInfo: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  badge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: radius.pill },
  badgeSuccess: { backgroundColor: colors.jadeSoft },
  badgePending: { backgroundColor: colors.amberSoft },
  badgeEcart: { backgroundColor: colors.redSoft },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.ink },
});