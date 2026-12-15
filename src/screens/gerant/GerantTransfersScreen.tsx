// src/screens/gerant/GerantTransfersScreen.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, useWindowDimensions, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

const PAGE_SIZE = 10;

export default function GerantTransfersScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;
  const isMobile = !isDesktop;

  const [loading, setLoading] = useState(true);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    fetchTransfers();
  }, []);

  async function fetchTransfers() {
    setLoading(true);
    const { data, error } = await supabase
      .from('transfers')
      .select(`
        *,
        profiles:agent_id ( full_name, cash_point )
      `)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTransfers(data);
    }
    setLoading(false);
  }

  // Calcul du total
  const totalTransfers = transfers.reduce((sum, t) => sum + Number(t.amount || 0), 0);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(transfers.length / PAGE_SIZE));
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedTransfers = transfers.slice(startIndex, startIndex + PAGE_SIZE);

  // Si la page courante dépasse le total (ex: après un filtre), on revient à la dernière page
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [totalPages]);

  const renderPagination = () => {
    if (transfers.length <= PAGE_SIZE) return null;
    return (
      <View style={styles.pagination}>
        <TouchableOpacity
          style={[styles.pageBtn, currentPage === 1 && styles.pageBtnDisabled]}
          onPress={() => setCurrentPage(p => Math.max(1, p - 1))}
          disabled={currentPage === 1}
        >
          <Ionicons name="chevron-back" size={16} color={currentPage === 1 ? colors.textMuted : colors.textDark} />
        </TouchableOpacity>

        <Text style={styles.pageInfo}>
          Page {currentPage} / {totalPages}
        </Text>

        <TouchableOpacity
          style={[styles.pageBtn, currentPage === totalPages && styles.pageBtnDisabled]}
          onPress={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
        >
          <Ionicons name="chevron-forward" size={16} color={currentPage === totalPages ? colors.textMuted : colors.textDark} />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={[styles.body, isMobile && styles.bodyMobile]}>
        <Text style={styles.kicker}>TRÉSORERIE</Text>
        <Text style={[styles.title, isMobile && styles.titleMobile]}>Versements reçus</Text>
        <Text style={styles.subtitle}>Historique de tous les versements physiques effectués par vos agents.</Text>

        {/* STATS */}
        <View style={[styles.statsRow, isMobile && styles.statsRowMobile]}>
          <View style={[styles.statCard, isMobile && styles.statCardMobile]}>
            <Text style={styles.statLabel}>Total des versements</Text>
            <Text style={[styles.statValue, isMobile && { fontSize: 22 }]}>
              {totalTransfers.toLocaleString('fr-FR')} Ar
            </Text>
          </View>
          <View style={[styles.statCard, isMobile && styles.statCardMobile]}>
            <Text style={styles.statLabel}>Nombre de versements</Text>
            <Text style={[styles.statValue, isMobile && { fontSize: 22 }]}>
              {transfers.length}
            </Text>
          </View>
        </View>

        {/* TABLEAU DESKTOP */}
        {isDesktop && (
          <View style={styles.table}>
            <View style={styles.thead}>
              <Text style={[styles.th, { flex: 1.2 }]}>DATE</Text>
              <Text style={[styles.th, { flex: 1.8 }]}>AGENT</Text>
              <Text style={[styles.th, { flex: 1.8 }]}>CASH POINT</Text>
              <Text style={[styles.th, { flex: 1.4, textAlign: 'right', paddingRight: 24 }]}>MONTANT</Text>
              <Text style={[styles.th, { flex: 2, paddingLeft: 12 }]}>NOTE</Text>
            </View>

            {loading ? (
              <ActivityIndicator style={{ margin: 24 }} color={colors.jade} />
            ) : transfers.length === 0 ? (
              <Text style={styles.empty}>Aucun versement reçu pour l'instant.</Text>
            ) : (
              paginatedTransfers.map((t) => (
                <View key={t.id} style={styles.tr}>
                  <Text style={[styles.td, { flex: 1.2 }]}>
                    {new Date(t.transfer_date || t.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric', month: 'short', year: 'numeric'
                    })}
                  </Text>
                  <Text style={[styles.td, { flex: 1.8, fontWeight: '600' }]} numberOfLines={1}>
                    {t.profiles?.full_name || 'Inconnu'}
                  </Text>
                  <Text style={[styles.td, { flex: 1.8 }]} numberOfLines={1}>
                    {t.cashpoint_name || t.profiles?.cash_point || '—'}
                  </Text>
                  <Text style={[styles.td, { flex: 1.4, textAlign: 'right', fontWeight: '700', color: colors.jade, paddingRight: 24 }]} numberOfLines={1}>
                    {Number(t.amount).toLocaleString('fr-FR')} Ar
                  </Text>
                  <Text style={[styles.td, { flex: 2, color: colors.textMuted, fontStyle: 'italic', paddingLeft: 12 }]} numberOfLines={2}>
                    {t.notes || '—'}
                  </Text>
                </View>
              ))
            )}

            {renderPagination()}
          </View>
        )}

        {/* LISTE MOBILE (Cartes empilées) */}
        {isMobile && (
          <View style={{ gap: 10 }}>
            {loading ? (
              <ActivityIndicator style={{ margin: 24 }} color={colors.jade} />
            ) : transfers.length === 0 ? (
              <View style={styles.table}>
                <Text style={styles.empty}>Aucun versement reçu pour l'instant.</Text>
              </View>
            ) : (
              <>
                {paginatedTransfers.map((t) => (
                  <View key={t.id} style={styles.mobileCard}>
                    <View style={styles.mobileCardHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.mobileAgentName} numberOfLines={1}>
                          {t.profiles?.full_name || 'Inconnu'}
                        </Text>
                        <Text style={styles.mobileCashPoint} numberOfLines={1}>
                          {t.cashpoint_name || t.profiles?.cash_point || '—'}
                        </Text>
                      </View>
                      <Text style={styles.mobileAmount}>
                        {Number(t.amount).toLocaleString('fr-FR')} Ar
                      </Text>
                    </View>

                    <View style={styles.mobileCardFooter}>
                      <Text style={styles.mobileDate}>
                        {new Date(t.transfer_date || t.created_at).toLocaleDateString('fr-FR', {
                          day: 'numeric', month: 'long', year: 'numeric'
                        })}
                      </Text>
                      {t.notes && (
                        <Text style={styles.mobileNote} numberOfLines={2}>
                          {t.notes}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
                {renderPagination()}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  body: { padding: 28, gap: 12 },
  bodyMobile: { padding: 16, gap: 12 },
  kicker: { fontSize: 11, letterSpacing: 1.5, fontWeight: '700', color: colors.violet },
  title: { fontSize: 34, fontWeight: '800', color: colors.ink },
  titleMobile: { fontSize: 26 },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 8 },

  // Stats
  statsRow: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  statsRowMobile: { flexDirection: 'column', gap: 10 },
  statCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 20, borderWidth: 1, borderColor: colors.border },
  statCardMobile: { padding: 16 },
  statLabel: { fontSize: 13, color: colors.textMuted, marginBottom: 6 },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.ink },

  // Table Desktop
  table: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  thead: { flexDirection: 'row', backgroundColor: colors.borderLight, borderRadius: radius.sm, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 4 },
  th: { fontSize: 11, letterSpacing: 1, fontWeight: '700', color: colors.textMuted },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  td: { fontSize: 14, color: colors.textDark },
  empty: { textAlign: 'center', color: colors.textMuted, paddingVertical: 24 },

  // Mobile cartes
  mobileCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mobileCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  mobileAgentName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textDark,
  },
  mobileCashPoint: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  mobileAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.jade,
    marginLeft: 12,
  },
  mobileCardFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: 10,
    gap: 4,
  },
  mobileDate: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  mobileNote: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
  },

  // Pagination
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pageBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnDisabled: {
    backgroundColor: colors.border,
    opacity: 0.5,
  },
  pageInfo: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textDark,
  },
});