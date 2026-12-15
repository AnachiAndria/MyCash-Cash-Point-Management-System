// src/screens/gerant/GerantHomeScreen.tsx
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, useWindowDimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';

const COLORS = {
  bg: '#F8F7F4',
  card: '#FFFFFF',
  text: '#1A1D29',
  textMuted: '#8B8FA3',
  purple: '#6C5CE7',
  purpleLight: '#EFE9FE',
  green: '#A8E063',
  greenDark: '#1A1D29',
  red: '#E74C3C',
  border: '#E5E5EA',
  chartBg: '#1A1D29',
  chartBar: '#8B7FD9',
  chartBarActive: '#A8E063',
};

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MONTHS_SHORT = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

export default function GerantHomeScreen({ profile, navigation }: { profile: any, navigation: any }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;
  const isMobile = !isDesktop;

  const [currentDate, setCurrentDate] = useState(new Date());
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();
  const monthName = currentDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [hoveredRevenue, setHoveredRevenue] = useState<number>(0);

  useFocusEffect(
    useCallback(() => {
      fetchDashboardStats();
    }, [currentMonth, currentYear])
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

  function changeMonth(delta: number) {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + delta);
    setCurrentDate(newDate);
  }

  const normalize = (s: string) => s
    .toLowerCase()
    .replace(/\./g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // 🔥 FILTRE PAR ANNÉE : on ne garde que les données de l'année sélectionnée
  // Si l'Edge Function ne renvoie pas de champ "annee", on suppose que toutes les
  // données de revenue_chart correspondent à l'année demandée (comportement actuel).
  const chartData = (stats?.revenue_chart || []).filter((r: any) => {
    if (r.annee !== undefined && r.annee !== null) {
      return Number(r.annee) === currentYear;
    }
    // Si pas de champ annee, on garde tout (mais on filtrera ci-dessous par mois uniquement)
    return true;
  });

  const maxRevenue = chartData.length > 0
    ? Math.max(...chartData.map((r: any) => Number(r.revenu) || 0), 1)
    : 1;

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={COLORS.purple} /></View>;
  }

  // Debug : on affiche la structure du chartData pour vérifier si "annee" existe
  console.log("chartData (année " + currentYear + ") :", chartData);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={[styles.body, isMobile && styles.bodyMobile]}>
        
        {/* HEADER */}
        <View style={[styles.header, isMobile && styles.headerMobile]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, isMobile && styles.titleMobile]}>Pilotage du réseau</Text>
            <Text style={[styles.subtitle, isMobile && styles.subtitleMobile]}>
              Suivez les revenus, le stock et les écarts de vos cash points.
            </Text>
          </View>
          
          <View style={[styles.monthSelector, isMobile && styles.monthSelectorMobile]}>
            <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.monthBtn}>
              <Ionicons name="chevron-back" size={16} color={COLORS.text} />
            </TouchableOpacity>
            <View style={styles.monthDisplay}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.purple} />
              <Text style={[styles.monthText, isMobile && { fontSize: 12 }]}>{monthName}</Text>
            </View>
            <TouchableOpacity onPress={() => changeMonth(1)} style={styles.monthBtn}>
              <Ionicons name="chevron-forward" size={16} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* SUMMARY CARDS */}
        <View style={[styles.summaryRow, isMobile && styles.summaryRowMobile]}>
          
          <View style={[styles.summaryCard, isMobile && styles.summaryCardMobile]}>
            <View style={styles.summaryHeader}>
              <Text style={[styles.summaryLabel, isMobile && styles.summaryLabelMobile]} numberOfLines={1}>
                Revenu du mois
              </Text>
              <Ionicons name="trending-up" size={isMobile ? 14 : 18} color={COLORS.purple} />
            </View>
            <Text 
              style={[styles.summaryValue, isMobile && styles.summaryValueMobile]} 
              numberOfLines={1} 
              adjustsFontSizeToFit
            >
              {stats?.total_revenue?.toLocaleString('fr-FR') || 0} Ar
            </Text>
            <Text style={[styles.summarySub, isMobile && styles.summarySubMobile]} numberOfLines={1}>
              83 % objectif
            </Text>
          </View>

          <View style={[styles.summaryCard, isMobile && styles.summaryCardMobile]}>
            <View style={styles.summaryHeader}>
              <Text style={[styles.summaryLabel, isMobile && styles.summaryLabelMobile]} numberOfLines={1}>
                Écart de caisse
              </Text>
              <Ionicons name="flag-outline" size={isMobile ? 14 : 18} color={COLORS.red} />
            </View>
            <Text 
              style={[styles.summaryValue, isMobile && styles.summaryValueMobile, { color: COLORS.red }]} 
              numberOfLines={1} 
              adjustsFontSizeToFit
            >
              {stats?.total_variance?.toLocaleString('fr-FR') || 0} Ar
            </Text>
            <Text style={[styles.summarySub, isMobile && styles.summarySubMobile]} numberOfLines={1}>
              2 à contrôler
            </Text>
          </View>

          <View style={[styles.summaryCard, isMobile && styles.summaryCardMobile]}>
            <View style={styles.summaryHeader}>
              <Text style={[styles.summaryLabel, isMobile && styles.summaryLabelMobile]} numberOfLines={1}>
                À valider
              </Text>
              <Ionicons name="document-text-outline" size={isMobile ? 14 : 18} color={COLORS.textMuted} />
            </View>
            <Text 
              style={[styles.summaryValue, isMobile && styles.summaryValueMobile]} 
              numberOfLines={1} 
              adjustsFontSizeToFit
            >
              {stats?.reports_count || 0} rapp.
            </Text>
            <Text style={[styles.summarySub, isMobile && styles.summarySubMobile]} numberOfLines={1}>
              Tous points
            </Text>
          </View>

        </View>

        {/* GRAPHIQUE + VERSEMENTS */}
        <View style={[styles.chartRow, isMobile && styles.chartRowMobile]}>
          <View style={[styles.card, styles.chartCard, { flex: 2 }, isMobile && styles.cardMobile]}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: '#FFFFFF' }]}>Revenus mensuels</Text>
                <Text style={[styles.cardSubtitle, { color: '#8B8FA3' }]}>
                  {currentYear} / Revenu réalisé en ariary
                </Text>
              </View>
              <View style={styles.legend}>
                <View style={styles.legendDot} />
                <Text style={styles.legendText}>{monthName.split(' ')[0]}</Text>
              </View>
            </View>
            
            <View style={[styles.chartArea, isMobile && styles.chartAreaMobile]}>
              {MONTHS.map((m, index) => {
                // 🔥 On cherche uniquement dans chartData (filtré par année)
                const monthData = chartData.find((r: any) => normalize(r.mois) === normalize(m));
                const revenue = Number(monthData?.revenu) || 0;
                const pct = (revenue / maxRevenue) * 100;
                const isActive = index === currentMonth - 1;
                const isHovered = hoveredMonth === m;
                const label = isMobile ? MONTHS_SHORT[index] : m;
                
                return (
                  <View 
                    key={m} 
                    style={styles.barColumn}
                    // @ts-ignore
                    onMouseEnter={() => {
                      setHoveredMonth(m);
                      setHoveredRevenue(revenue);
                    }}
                    // @ts-ignore
                    onMouseLeave={() => {
                      setHoveredMonth(null);
                      setHoveredRevenue(0);
                    }}
                  >
                    {isHovered && (
                      <View style={styles.tooltip}>
                        <Text style={styles.tooltipText}>{revenue.toLocaleString('fr-FR')} Ar</Text>
                      </View>
                    )}
                    <View style={[styles.bar, { 
                      height: `${Math.max(pct, 5)}%`, 
                      backgroundColor: isActive ? COLORS.chartBarActive : COLORS.chartBar 
                    }]} />
                    <Text style={[
                      styles.barLabel, 
                      isActive && { color: COLORS.chartBarActive, fontWeight: '700' },
                      isMobile && { fontSize: 9 }
                    ]}>
                      {label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={[styles.card, { flex: 1 }, isMobile && styles.cardMobile]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Versements</Text>
              <Text style={styles.cardSubtitle}>{monthName}</Text>
            </View>
            <Text style={styles.versementInfo}>Espèces remises au gérant</Text>
            
            {stats?.transfers_list?.length === 0 ? (
              <Text style={styles.emptyText}>Aucun versement ce mois.</Text>
            ) : (
              stats?.transfers_list?.map((t: any, index: number) => {
                const pct = (t.total / (stats.total_transfers || 1)) * 100;
                return (
                  <View key={index} style={styles.progressBlock}>
                    <View style={styles.progressHeader}>
                      <Text style={styles.progressLabel} numberOfLines={1}>{t.cash_point}</Text>
                      <Text style={styles.progressValue}>{t.total.toLocaleString('fr-FR')} Ar</Text>
                      <Text style={styles.progressPct}>{Math.round(pct)}%</Text>
                    </View>
                    <View style={styles.progressBarBg}>
                      <View style={[styles.progressBarFill, { width: `${pct}%` }]} />
                    </View>
                    <Text style={styles.progressAgent}>Agent : {t.agent_name}</Text>
                  </View>
                );
              })
            )}
          </View>
        </View>

        {/* TABLEAU PRODUITS + TOP AGENTS */}
        <View style={[styles.chartRow, isMobile && styles.chartRowMobile]}>
          <View style={[styles.card, { flex: 2 }, isMobile && styles.cardMobile]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Stocks par produit</Text>
              <Text style={styles.cardSubtitle}>{monthName}</Text>
            </View>
            
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { flex: 2, textAlign: 'left' }]}>PRODUIT</Text>
              <Text style={styles.th}>APPRO</Text>
              <Text style={styles.th}>VENTE</Text>
              <Text style={styles.th}>STOCK</Text>
            </View>

            {stats?.product_stats?.map((p: any, index: number) => (
              <View key={index} style={styles.tr}>
                <Text style={[styles.td, { flex: 2, textAlign: 'left', fontWeight: '600' }]}>{p.name}</Text>
                <Text style={styles.td}>{p.appro}</Text>
                <Text style={styles.td}>{p.vente}</Text>
                <Text style={styles.td}>{p.stock}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.card, { flex: 1 }, isMobile && styles.cardMobile]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Top Agents</Text>
              <Text style={styles.cardSubtitle}>{monthName}</Text>
            </View>
            
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { flex: 1, textAlign: 'left' }]}>AGENT</Text>
              <Text style={styles.th}>REVENU</Text>
            </View>

            {stats?.top_agents?.length === 0 ? (
              <Text style={styles.emptyText}>Aucun agent ce mois.</Text>
            ) : (
              stats?.top_agents?.map((a: any, index: number) => (
                <View key={index} style={styles.tr}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.td, { textAlign: 'left', fontWeight: '600' }]}>{a.name}</Text>
                    <Text style={{ fontSize: 11, color: COLORS.textMuted }}>{a.cash_point}</Text>
                  </View>
                  <Text style={[styles.td, { color: COLORS.purple, fontWeight: '700' }]}>
                    {a.revenue.toLocaleString('fr-FR')} Ar
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// ... (styles inchangés)
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  
  body: { padding: 32, gap: 24 },
  bodyMobile: { padding: 16, gap: 16 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  headerMobile: { flexDirection: 'column', gap: 12 },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  titleMobile: { fontSize: 24 },
  subtitle: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },
  subtitleMobile: { fontSize: 13 },
  
  monthSelector: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 4 },
  monthSelectorMobile: { alignSelf: 'flex-start' },
  monthBtn: { padding: 6 },
  monthDisplay: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  monthText: { fontSize: 14, fontWeight: '600', color: COLORS.text, textTransform: 'capitalize' },

  summaryRow: { flexDirection: 'row', gap: 16 },
  summaryRowMobile: { flexDirection: 'row', gap: 8 }, 
  summaryCard: { flex: 1, backgroundColor: COLORS.card, borderRadius: 12, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  summaryCardMobile: { padding: 10, borderRadius: 10 },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  summaryLabel: { fontSize: 14, color: COLORS.textMuted, fontWeight: '500' },
  summaryLabelMobile: { fontSize: 10, marginBottom: 0 },
  summaryValue: { fontSize: 28, fontWeight: '700', color: COLORS.text },
  summaryValueMobile: { fontSize: 15 },
  summarySub: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  summarySubMobile: { fontSize: 9, marginTop: 2 },

  chartRow: { flexDirection: 'row', gap: 16 },
  chartRowMobile: { flexDirection: 'column', gap: 16 },
  card: { backgroundColor: COLORS.card, borderRadius: 12, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  cardMobile: { padding: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cardSubtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },

  chartCard: { backgroundColor: COLORS.chartBg },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.chartBarActive },
  legendText: { fontSize: 12, color: COLORS.chartBarActive, fontWeight: '600' },
  
  chartArea: { flexDirection: 'row', height: 200, alignItems: 'flex-end', gap: 8, marginTop: 20 },
  chartAreaMobile: { height: 160, gap: 4, marginTop: 12 },
  barColumn: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative' },
  bar: { width: '70%', borderRadius: 4, minHeight: 20 },
  barLabel: { fontSize: 10, color: COLORS.textMuted, marginTop: 8 },

  tooltip: { position: 'absolute', top: -30, backgroundColor: COLORS.text, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6, zIndex: 10 },
  tooltipText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },

  versementInfo: { fontSize: 12, color: COLORS.textMuted, marginBottom: 16 },
  progressBlock: { marginBottom: 16 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  progressLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text, flex: 1 },
  progressValue: { fontSize: 13, fontWeight: '700', color: COLORS.purple },
  progressPct: { fontSize: 13, fontWeight: '700', color: COLORS.purple, marginLeft: 8 },
  progressBarBg: { height: 8, backgroundColor: COLORS.purpleLight, borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: 8, backgroundColor: COLORS.purple, borderRadius: 4 },
  progressAgent: { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },

  tableHeader: { flexDirection: 'row', backgroundColor: '#F8F7F4', padding: 8, borderRadius: 6, marginBottom: 4 },
  th: { flex: 1, fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textAlign: 'right', textTransform: 'uppercase' },
  tr: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F8F7F4' },
  td: { flex: 1, fontSize: 13, color: COLORS.text, textAlign: 'right' },
  emptyText: { textAlign: 'center', color: COLORS.textMuted, padding: 20 },
});