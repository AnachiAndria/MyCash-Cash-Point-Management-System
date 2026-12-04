// src/screens/gerant/GerantHomeScreen.tsx
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '../../theme';

interface GerantHomeScreenProps {
  profile: any;
  navigation: any;
}

export default function GerantHomeScreen({ navigation, profile }: GerantHomeScreenProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768; // Détection du mode Web

  return (
    <SafeAreaView style={styles.container}>
      
      {/* --- EN-TÊTE FONCÉ (Caché sur Web) --- */}
      {!isDesktop && (
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.headerDate}>Novembre 2026</Text>
              <Text style={styles.headerTitle}>Tableau de bord</Text>
            </View>
            <TouchableOpacity style={styles.notifBtn}>
              <Text style={{fontSize: 20}}>🔔</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.summaryCard}>
            <View>
              <Text style={styles.summaryLabel}>Revenu du mois</Text>
              <Text style={styles.summaryAmount}>1 098 812 Ar</Text>
              <Text style={styles.summaryObjective}>73 % objectif</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.summaryLabel}>Écart</Text>
              <Text style={[styles.summaryAmount, { color: colors.amber }]}>-15 000 Ar</Text>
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
              <Text style={styles.webSubtitle}>Novembre 2026 · 6 cash points</Text>
            </View>
            
            {/* Résumé intégré directement dans le flux */}
            <View style={styles.webSummaryRow}>
              <View style={styles.webSummaryCard}>
                <Text style={styles.webSummaryLabel}>Revenu du mois</Text>
                <Text style={styles.webSummaryValue}>1 098 812 Ar</Text>
                <Text style={styles.webSummaryObjective}>73 % de l'objectif</Text>
              </View>
              <View style={styles.webSummaryCard}>
                <Text style={styles.webSummaryLabel}>Écart cumulé (mois)</Text>
                <Text style={[styles.webSummaryValue, { color: colors.amber }]}>-15 000 Ar</Text>
                <Text style={styles.webSummarySub}>2 cycles signalés</Text>
              </View>
              <View style={styles.webSummaryCard}>
                <Text style={styles.webSummaryLabel}>Versements reçus</Text>
                <Text style={styles.webSummaryValue}>40 352 Ar</Text>
                <Text style={styles.webSummarySub}>Cash 1 + Cash 2</Text>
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

          <View style={styles.tr}>
            <Text style={[styles.td, { flex: 2 }]}>A1000</Text>
            <Text style={styles.td}>160</Text>
            <Text style={styles.td}>160</Text>
            <Text style={styles.td}>0</Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.td, { flex: 2 }]}>FIRST</Text>
            <Text style={styles.td}>540</Text>
            <Text style={styles.td}>540</Text>
            <Text style={styles.td}>0</Text>
          </View>
          <View style={styles.tr}>
            <Text style={[styles.td, { flex: 2 }]}>NEWS MENA</Text>
            <Text style={styles.td}>1 660</Text>
            <Text style={styles.td}>1 660</Text>
            <Text style={styles.td}>0</Text>
          </View>
          <View style={[styles.tr, { borderBottomWidth: 0 }]}>
            <Text style={[styles.td, { flex: 2 }]}>GOOD LOOK MENA</Text>
            <Text style={styles.td}>800</Text>
            <Text style={styles.td}>800</Text>
            <Text style={styles.td}>0</Text>
          </View>
        </View>

        {/* --- CARTES ÉCART & VERSEMENT --- */}
        <View style={styles.row}>
          {/* Carte Écart */}
          <View style={[styles.card, { flex: 1, marginRight: 10 }]}>
            <Text style={styles.cardTitle}>ÉCART</Text>
            <View style={styles.ecartRow}>
              <Text style={styles.ecartText}>Novembre</Text>
              <Text style={[styles.ecartValue, { color: colors.red }]}>-15 000</Text>
            </View>
            <View style={styles.ecartRow}>
              <Text style={styles.ecartText}>Octobre</Text>
              <Text style={[styles.ecartValue, { color: colors.jade }]}>0</Text>
            </View>
          </View>

          {/* Carte Versement */}
          <View style={[styles.card, { flex: 1 }]}>
            <Text style={styles.cardTitle}>VERSEMENT</Text>
            <View style={styles.ecartRow}>
              <Text style={styles.ecartText}>Cash 1</Text>
              <Text style={styles.versementValue}>2 352</Text>
            </View>
            <View style={styles.ecartRow}>
              <Text style={styles.ecartText}>Cash 2</Text>
              <Text style={styles.versementValue}>38 000</Text>
            </View>
            <View style={styles.ecartRow}>
              <Text style={styles.ecartText}>Sigara</Text>
              <Text style={styles.versementValue}>233 000</Text>
            </View>
          </View>
        </View>

        {/* --- REVENU PAR MOIS --- */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>REVENU PAR MOIS (CASH 1)</Text>
          
          {[
            { mois: 'Mai', val: 873038, pct: 80 },
            { mois: 'Juin', val: 829053, pct: 75 },
            { mois: 'Juil.', val: 951046, pct: 85 },
            { mois: 'Août', val: 924077, pct: 82 },
            { mois: 'Sept.', val: 1098812, pct: 100 },
            { mois: 'Nov.', val: 711364, pct: 65 },
          ].map((item, index) => (
            <View key={index} style={styles.chartRow}>
              <Text style={styles.chartLabel}>{item.mois}</Text>
              <View style={styles.chartBarBg}>
                <View style={[styles.chartBarFill, { width: `${item.pct}%` }]} />
              </View>
              <Text style={styles.chartValue}>{item.val.toLocaleString('fr-FR')}</Text>
            </View>
          ))}
        </View>

        {/* --- RÉSUMÉ BAS DE PAGE --- */}
        <View style={[styles.card, styles.bottomSummary]}>
          <View style={styles.bottomItem}>
            <Text style={styles.bottomLabel}>Cash points</Text>
            <Text style={styles.bottomValue}>6</Text>
          </View>
          <View style={styles.bottomDivider} />
          <View style={styles.bottomItem}>
            <Text style={styles.bottomLabel}>Rapports reçus</Text>
            <Text style={styles.bottomValue}>5/6</Text>
          </View>
          <View style={styles.bottomDivider} />
          <View style={styles.bottomItem}>
            <Text style={styles.bottomLabel}>Agents</Text>
            <Text style={styles.bottomValue}>6</Text>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  
  // --- HEADER MOBILE ---
  header: { backgroundColor: colors.ink, padding: 24, paddingTop: 40, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  headerDate: { color: colors.textOnDarkMuted, fontSize: 13, marginBottom: 4 },
  headerTitle: { color: colors.textOnDark, fontWeight: '700', fontSize: 22 },
  notifBtn: { backgroundColor: colors.inkLight, padding: 10, borderRadius: 12 },
  summaryCard: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.inkLight, borderRadius: radius.xl, padding: 20 },
  summaryLabel: { color: colors.textOnDarkMuted, fontSize: 13, marginBottom: 8 },
  summaryAmount: { color: colors.textOnDark, fontWeight: '700', fontSize: 24, marginBottom: 4 },
  summaryObjective: { color: colors.jade, fontSize: 13, fontWeight: '600' },

  // --- HEADER WEB ---
  webHeader: { marginBottom: 20 },
  webTitle: { fontSize: 24, fontWeight: '700', color: colors.textDark, marginBottom: 4 },
  webSubtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 20 },
  webSummaryRow: { flexDirection: 'row', gap: 16 },
  webSummaryCard: { flex: 1, backgroundColor: colors.card, padding: 20, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  webSummaryLabel: { fontSize: 13, color: colors.textMuted, marginBottom: 8 },
  webSummaryValue: { fontSize: 24, fontWeight: '700', color: colors.textDark, marginBottom: 4 },
  webSummaryObjective: { fontSize: 12, color: colors.jade, fontWeight: '600' },
  webSummarySub: { fontSize: 12, color: colors.textMuted },

  // --- CORPS ---
  body: { padding: 20, gap: 16 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 11, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', marginBottom: 16 },
  
  // Tableau
  tableHeader: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 8, marginBottom: 8 },
  th: { flex: 1, fontSize: 12, fontWeight: '600', color: colors.textMuted, textAlign: 'right' },
  tr: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  td: { flex: 1, fontSize: 14, color: colors.textDark, textAlign: 'right' },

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