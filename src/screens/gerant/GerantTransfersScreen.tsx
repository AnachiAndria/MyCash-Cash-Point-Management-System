import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

export default function GerantTransfersScreen() {
  const [loading, setLoading] = useState(true);
  const [transfers, setTransfers] = useState<any[]>([]);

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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.kicker}>TRÉSORERIE</Text>
        <Text style={styles.title}>Versements reçus</Text>
        <Text style={styles.subtitle}>Historique de tous les versements physiques effectués par vos agents.</Text>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total des versements</Text>
            <Text style={styles.statValue}>{totalTransfers.toLocaleString('fr-FR')} Ar</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Nombre de versements</Text>
            <Text style={styles.statValue}>{transfers.length}</Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.thead}>
            <Text style={[styles.th, { flex: 1.5 }]}>DATE</Text>
            <Text style={[styles.th, { flex: 2 }]}>AGENT</Text>
            <Text style={[styles.th, { flex: 2 }]}>CASH POINT</Text>
            <Text style={[styles.th, { flex: 1.5, textAlign: 'right' }]}>MONTANT</Text>
            <Text style={[styles.th, { flex: 2 }]}>NOTE</Text>
          </View>

          {loading ? (
            <ActivityIndicator style={{ margin: 24 }} color={colors.jade} />
          ) : transfers.length === 0 ? (
            <Text style={styles.empty}>Aucun versement reçu pour l'instant.</Text>
          ) : (
            transfers.map((t) => (
              <View key={t.id} style={styles.tr}>
                <Text style={[styles.td, { flex: 1.5 }]}>
                  {new Date(t.transfer_date || t.created_at).toLocaleDateString('fr-FR', {
                    day: 'numeric', month: 'short', year: 'numeric'
                  })}
                </Text>
                <Text style={[styles.td, { flex: 2, fontWeight: '600' }]}>
                  {t.profiles?.full_name || 'Inconnu'}
                </Text>
                <Text style={[styles.td, { flex: 2 }]}>
                  {t.cashpoint_name || t.profiles?.cash_point || '—'}
                </Text>
                <Text style={[styles.td, { flex: 1.5, textAlign: 'right', fontWeight: '700', color: colors.jade }]}>
                  {Number(t.amount).toLocaleString('fr-FR')} Ar
                </Text>
                <Text style={[styles.td, { flex: 2, color: colors.textMuted, fontStyle: 'italic' }]} numberOfLines={1}>
                  {t.notes || '—'}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  body: { padding: 28, gap: 12 },
  kicker: { fontSize: 11, letterSpacing: 1.5, fontWeight: '700', color: colors.violet },
  title: { fontSize: 34, fontWeight: '800', color: colors.ink },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 8 },

  statsRow: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 20, borderWidth: 1, borderColor: colors.border },
  statLabel: { fontSize: 13, color: colors.textMuted, marginBottom: 6 },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.ink },

  table: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  thead: { flexDirection: 'row', backgroundColor: colors.borderLight, borderRadius: radius.sm, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 4 },
  th: { fontSize: 11, letterSpacing: 1, fontWeight: '700', color: colors.textMuted },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  td: { fontSize: 14, color: colors.textDark },
  empty: { textAlign: 'center', color: colors.textMuted, paddingVertical: 24 },
});