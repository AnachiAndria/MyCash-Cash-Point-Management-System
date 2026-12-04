// src/screens/agent/AgentHomeScreen.tsx
import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';
import ConfirmModal from '../../components/ConfirmModal';

interface AgentHomeScreenProps {
  onNewReport: () => void;
  profile: any;
}

export default function AgentHomeScreen({ onNewReport, profile }: AgentHomeScreenProps) {
  const [isLogoutModalVisible, setLogoutModalVisible] = useState(false);
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;

  const handleLogout = async () => {
    setLogoutModalVisible(false);
    await supabase.auth.signOut();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ConfirmModal
        visible={isLogoutModalVisible}
        title="Déconnexion"
        message="Voulez-vous vraiment vous déconnecter ?"
        onConfirm={handleLogout}
        onCancel={() => setLogoutModalVisible(false)}
      />

      {/* --- HEADER MOBILE (Caché sur Web) --- */}
      {!isDesktop && (
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerTextContainer}>
              <Text style={styles.headerLabel}>Cash point</Text>
              <Text style={styles.headerTitle}>
                {profile?.cash_point || 'Non défini'} · {profile?.full_name || 'Agent'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setLogoutModalVisible(true)} style={styles.logoutBtn}>
              <Text style={styles.logoutText}>Se déconnecter</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Total encaissé aujourd'hui</Text>
            <Text style={styles.summaryAmount}>68 000 Ar</Text>
            <Text style={styles.summaryStatus}>Rapport pas encore envoyé</Text>
          </View>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.body}>
        
        {/* --- HEADER WEB (Visible uniquement sur PC) --- */}
        {isDesktop && (
          <View style={styles.webHeader}>
            <View>
              <Text style={styles.webTitle}>Bonjour, {profile?.full_name || 'Agent'}</Text>
              <Text style={styles.webSubtitle}>Cash point : {profile?.cash_point || 'Non défini'}</Text>
            </View>
            <TouchableOpacity onPress={() => setLogoutModalVisible(true)} style={styles.webLogoutBtn}>
              <Text style={styles.webLogoutText}>Se déconnecter</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Résumé pour le Web */}
        {isDesktop && (
          <View style={styles.webSummaryRow}>
            <View style={styles.webSummaryCard}>
              <Text style={styles.webSummaryLabel}>Total encaissé aujourd'hui</Text>
              <Text style={styles.webSummaryValue}>68 000 Ar</Text>
              <Text style={styles.webSummaryStatus}>Rapport pas encore envoyé</Text>
            </View>
            <View style={styles.webSummaryCard}>
              <Text style={styles.webSummaryLabel}>Stock produits restant</Text>
              <Text style={styles.webSummaryValue}>612 unités</Text>
            </View>
            <View style={styles.webSummaryCard}>
              <Text style={styles.webSummaryLabel}>Rapports envoyés (mois)</Text>
              <Text style={styles.webSummaryValue}>21 / 22</Text>
            </View>
          </View>
        )}

        {/* Bouton Nouveau rapport */}
        <TouchableOpacity style={styles.cta} onPress={onNewReport}>
          <Text style={styles.ctaText}>＋  Nouveau rapport journalier</Text>
        </TouchableOpacity>

        {/* Stats Mobile (Caché sur Web car déjà dans les cartes résumés) */}
        {!isDesktop && (
          <View style={styles.statsRow}>
            <View style={styles.statCard}><Text style={styles.statLabel}>Stock produits restant</Text><Text style={styles.statValue}>612 unités</Text></View>
            <View style={styles.statCard}><Text style={styles.statLabel}>Rapports envoyés (mois)</Text><Text style={styles.statValue}>21 / 22</Text></View>
          </View>
        )}

        <Text style={styles.sectionTitle}>Mes derniers rapports</Text>
        {[{ date: '21 novembre', heure: '18:40' }, { date: '20 novembre', heure: '19:02' }].map((r) => (
          <View key={r.date} style={styles.reportRow}>
            <View><Text style={styles.reportDate}>{r.date}</Text><Text style={styles.reportTime}>Envoyé à {r.heure}</Text></View>
            <Text style={styles.badge}>Validé</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  // --- MOBILE HEADER ---
  header: { backgroundColor: colors.ink, padding: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  headerTextContainer: { flex: 1, marginRight: 15 },
  headerLabel: { color: colors.textOnDarkMuted, fontSize: 12 },
  headerTitle: { color: colors.textOnDark, fontWeight: '700', fontSize: 19, flexWrap: 'wrap' },
  logoutBtn: { padding: 10, backgroundColor: colors.inkLight, borderRadius: 8, height: 40, justifyContent: 'center', alignItems: 'center' },
  logoutText: { color: colors.textOnDark, fontSize: 11, fontWeight: 'bold' },
  summaryCard: { backgroundColor: colors.inkLight, borderRadius: radius.xl, padding: 16 },
  summaryLabel: { color: colors.textOnDarkMuted, fontSize: 12, marginBottom: 4 },
  summaryAmount: { color: colors.textOnDark, fontWeight: '700', fontSize: 26 },
  summaryStatus: { color: colors.jade, fontSize: 12, fontWeight: '600', marginTop: 6 },
  
  // --- WEB HEADER ---
  webHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  webTitle: { fontSize: 24, fontWeight: '700', color: colors.textDark },
  webSubtitle: { fontSize: 14, color: colors.textMuted, marginTop: 4 },
  webLogoutBtn: { padding: 10, backgroundColor: colors.redSoft, borderRadius: radius.md, borderWidth: 1, borderColor: colors.red },
  webLogoutText: { color: colors.red, fontWeight: '600', fontSize: 13 },
  webSummaryRow: { flexDirection: 'row', gap: 16, marginBottom: 20 },
  webSummaryCard: { flex: 1, backgroundColor: colors.card, padding: 20, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  webSummaryLabel: { fontSize: 13, color: colors.textMuted, marginBottom: 8 },
  webSummaryValue: { fontSize: 24, fontWeight: '700', color: colors.textDark },
  webSummaryStatus: { fontSize: 12, color: colors.jade, fontWeight: '600', marginTop: 4 },

  body: { padding: 20, gap: 14 },
  cta: { backgroundColor: colors.jade, borderRadius: radius.lg, padding: 16, alignItems: 'center' },
  ctaText: { color: colors.ink, fontWeight: '700', fontSize: 15 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12 },
  statLabel: { fontSize: 11, color: colors.textMuted, marginBottom: 4 },
  statValue: { fontWeight: '700', fontSize: 16, color: colors.textDark },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', marginTop: 6 },
  reportRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12 },
  reportDate: { fontWeight: '600', fontSize: 13, color: colors.textDark },
  reportTime: { fontSize: 11, color: colors.textMuted },
  badge: { fontSize: 11, fontWeight: '700', color: colors.jade, backgroundColor: colors.jadeSoft, paddingVertical: 4, paddingHorizontal: 9, borderRadius: radius.pill, overflow: 'hidden' },
});