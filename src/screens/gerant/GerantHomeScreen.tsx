// src/screens/gerant/GerantHomeScreen.tsx
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, useWindowDimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

interface ProductStat {
  name: string;
  appro: number;
  vente: number;
  stock: number;
}

export default function GerantHomeScreen({ profile, navigation }: { profile: any, navigation: any }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  const monthName = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  useFocusEffect(
    useCallback(() => {
      fetchDashboardStats();
    }, [])
  );

  async function fetchDashboardStats() {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke('get-dashboard-stats', {
      body: { month: currentMonth, year: currentYear }
    });

    if (error) {
      console.log("Erreur:", error);
    } else {
      setStats(data);
    }
    setLoading(false);
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      
      {/* --- EN-TÊTE FONCÉ (Caché sur Web) --- */}
      {!isDesktop && (
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.headerDate}>{monthName}</Text>
              <Text style={styles.headerTitle}>Tableau de bord</Text>
            </View>
            <TouchableOpacity style={styles.notifBtn}>
              <Text style={{fontSize: 20}}>🔔</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.summaryCard}>
            <View>
              <Text style={styles.summaryLabel}>Revenu du mois</Text>
              <Text style={styles.summaryAmount}>{stats?.total_revenue?.toLocaleString('fr-FR') || 0} Ar</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.summaryLabel}>Écart</Text>
              <Text style={[styles.summaryAmount, { color: colors.amber }]}>
                {stats?.total_variance?.toLocaleString('fr-FR') || 0} Ar
              </Text>
            </View>
          </View>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.body}>
        
        {/* --- EN-TÊTE WEB (Visible uniquement sur PC) --- */}
        {isDesktop && (
          <View style={styles.webHeader}>
            <View>
              <Text style={styles.webTitle}>Tableau de bord</Text>
              <Text style={styles.webSubtitle}>{monthName} · {stats?.agents_count || 0} cash points</Text>
            </View>
            
            <View style={styles.webSummaryRow}>
              <View style={styles.webSummaryCard}>
                <Text style={styles.webSummaryLabel}>Revenu du mois</Text>
                <Text style={styles.webSummaryValue}>{stats?.total_revenue?.toLocaleString('fr-FR') || 0} Ar</Text>
              </View>
              <View style={styles.webSummaryCard}>
                <Text style={styles.webSummaryLabel}>Écart cumulé (mois)</Text>
                <Text style={[styles.webSummaryValue, { color: stats?.total_variance < 0 ? colors.red : colors.jade }]}>
                  {stats?.total_variance?.toLocaleString('fr-FR') || 0} Ar
                </Text>
              </View>
              <View style={styles.webSummaryCard}>
                <Text style={styles.webSummaryLabel}>Versements reçus</Text>
                <Text style={styles.webSummaryValue}>{stats?.total_transfers?.toLocaleString('fr-FR') || 0} Ar</Text>
              </View>
            </View>
          </View>
        )}

        {/* --- TABLEAU DES PRODUITS --- */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>PRODUITS · APPRO / VENTE / STOCK</Text>
          
          <View style={styles.tableHeader}>
            <Text style={[styles.th, { flex: 2 }]}>Produit</Text>
            <Text style={styles.th}>Appro</Text>
            <Text style={styles.th}>Vente</Text>
            <Text style={styles.th}>Stock</Text>
          </View>

          {stats?.product_stats?.length === 0 ? (
            <Text style={styles.emptyText}>Aucun produit vendu ce mois.</Text>
          ) : (
            stats?.product_stats?.map((p: ProductStat, index: number) => (
              <View key={index} style={[styles.tr, index === stats.product_stats.length - 1 && { borderBottomWidth: 0 }]}>
                <Text style={[styles.td, { flex: 2 }]}>{p.name}</Text>
                <Text style={styles.td}>{p.appro}</Text>
                <Text style={styles.td}>{p.vente}</Text>
                <Text style={styles.td}>{p.stock}</Text>
              </View>
            ))
          )}
        </View>

        {/* --- CARTES ÉCART & VERSEMENT --- */}
        <View style={styles.row}>
          {/* Carte Écart */}
          <View style={[styles.card, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.cardTitle}>ÉCART</Text>
            <View style={styles.ecartRow}>
              <Text style={styles.ecartText}>{monthName}</Text>
              <Text style={[styles.ecartValue, { color: stats?.total_variance < 0 ? colors.red : colors.jade }]}>
                {stats?.total_variance?.toLocaleString('fr-FR') || 0}
              </Text>
            </View>
          </View>

          {/* Carte Versement */}
          <View style={[styles.card, { flex: 1 }]}>
            <Text style={styles.cardTitle}>VERSEMENT</Text>
            <View style={styles.ecartRow}>
              <Text style={styles.ecartText}>Total reçu</Text>
              <Text style={styles.versementValue}>{stats?.total_transfers?.toLocaleString('fr-FR') || 0}</Text>
            </View>
          </View>
        </View>

        {/* --- REVENU PAR MOIS (Graphique) --- */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>REVENU PAR MOIS</Text>
          
          {stats?.revenue_chart?.length === 0 ? (
            <Text style={styles.emptyText}>Aucune donnée de revenu.</Text>
          ) : (
            stats?.revenue_chart?.map((item: any, index: number) => {
              const maxRevenue = Math.max(...stats.revenue_chart.map((r: any) => r.revenu), 1);
              const pct = (item.revenu / maxRevenue) * 100;
              return (
                <View key={index} style={styles.chartRow}>
                  <Text style={styles.chartLabel}>{item.mois}</Text>
                  <View style={styles.chartBarBg}>
                    <View style={[styles.chartBarFill, { width: `${pct}%` }]} />
                  </View>
                  <Text style={styles.chartValue}>{item.revenu.toLocaleString('fr-FR')}</Text>
                </View>
              );
            })
          )}
        </View>

        {/* --- RÉSUMÉ BAS DE PAGE --- */}
        <View style={[styles.card, styles.bottomSummary]}>
          <View style={styles.bottomItem}>
            <Text style={styles.bottomLabel}>Cash points</Text>
            <Text style={styles.bottomValue}>{stats?.agents_count || 0}</Text>
          </View>
          <View style={styles.bottomDivider} />
          <View style={styles.bottomItem}>
            <Text style={styles.bottomLabel}>Rapports reçus</Text>
            <Text style={styles.bottomValue}>{stats?.reports_count || 0}</Text>
          </View>
          <View style={styles.bottomDivider} />
          <View style={styles.bottomItem}>
            <Text style={styles.bottomLabel}>Agents</Text>
            <Text style={styles.bottomValue}>{stats?.agents_count || 0}</Text>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream },
  
  // --- HEADER MOBILE ---
  header: { backgroundColor: colors.ink, padding: 24, paddingTop: 40, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  headerDate: { color: colors.textOnDarkMuted, fontSize: 13, marginBottom: 4 },
  headerTitle: { color: colors.textOnDark, fontWeight: '700', fontSize: 22 },
  notifBtn: { backgroundColor: colors.inkLight, padding: 10, borderRadius: 12 },
  summaryCard: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.inkLight, borderRadius: radius.xl, padding: 20 },
  summaryLabel: { color: colors.textOnDarkMuted, fontSize: 13, marginBottom: 8 },
  summaryAmount: { color: colors.textOnDark, fontWeight: '700', fontSize: 24, marginBottom: 4 },

  // --- HEADER WEB ---
  webHeader: { marginBottom: 20 },
  webTitle: { fontSize: 24, fontWeight: '700', color: colors.textDark, marginBottom: 4 },
  webSubtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 20 },
  webSummaryRow: { flexDirection: 'row', gap: 16 },
  webSummaryCard: { flex: 1, backgroundColor: colors.card, padding: 20, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  webSummaryLabel: { fontSize: 13, color: colors.textMuted, marginBottom: 8 },
  webSummaryValue: { fontSize: 24, fontWeight: '700', color: colors.textDark },

  // --- CORPS ---
  body: { padding: 20, gap: 16 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 11, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', marginBottom: 16 },
  
  // Tableau
  tableHeader: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 8, marginBottom: 8 },
  th: { flex: 1, fontSize: 12, fontWeight: '600', color: colors.textMuted, textAlign: 'right' },
  tr: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  td: { flex: 1, fontSize: 14, color: colors.textDark, textAlign: 'right' },
  emptyText: { textAlign: 'center', color: colors.textMuted, padding: 20 },

  // Écart & Versement
  row: { flexDirection: 'row' },
  ecartRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  ecartText: { fontSize: 14, color: colors.textDark },
  ecartValue: { fontSize: 14, fontWeight: '700' },
  versementValue: { fontSize: 14, fontWeight: '700', color: colors.ink },

  // Graphique
  chartRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  chartLabel: { width: 40, fontSize: 13, color: colors.textDark },
  chartBarBg: { flex: 1, height: 8, backgroundColor: colors.borderLight, borderRadius: 4, marginHorizontal: 10, overflow: 'hidden' },
  chartBarFill: { height: 8, backgroundColor: colors.jade, borderRadius: 4 },
  chartValue: { width: 80, fontSize: 13, color: colors.textMuted, textAlign: 'right' },

  // Bottom
  bottomSummary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 20 },
  bottomItem: { flex: 1, alignItems: 'center' },
  bottomLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 4 },
  bottomValue: { fontSize: 18, fontWeight: '700', color: colors.ink },
  bottomDivider: { width: 1, height: 30, backgroundColor: colors.border },
});