import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

export default function AgentHistoryScreen({ profile }: { profile: any }) {
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'en_attente' | 'valide'>('all');

  useEffect(() => {
    fetchReports();
  }, [profile, filterStatus]);

  async function fetchReports() {
    if (!profile?.id) { setLoading(false); return; }
    setLoading(true);

    // On récupère toutes les colonnes pour être sûrs d'avoir le bon écart
    let query = supabase
      .from('reports')
      .select('*') 
      .eq('agent_id', profile.id)
      .order('date', { ascending: false });

    // On adapte le filtre aux vrais statuts de ta base
    if (filterStatus !== 'all') {
      query = query.eq('status', filterStatus);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Erreur Supabase:", error);
    } else if (data) {
      console.log("Données brutes reçues de Supabase:", data); // Ouvre la console (F12) pour voir les vrais noms
      setReports(data);
    }
    setLoading(false);
  }

  // Fonction pour trouver l'écart peu importe le nom de la colonne
  function getEcart(r: any) {
    return Number(r.cash_variance || r.ecart || r.variance || 0);
  }

  function statusBadge(status: string) {
    if (!status) return null;
    const s = status.toLowerCase().replace(' ', '_'); // Normalise en minuscules

    // On mappe les vrais statuts ("valide", "en_attente")
    const map: Record<string, { label: string; bg: string; fg: string }> = {
      valide: { label: 'Validé', bg: colors.jadeSoft || '#E8F5E9', fg: colors.jade || '#4CAF50' },
      validated: { label: 'Validé', bg: colors.jadeSoft || '#E8F5E9', fg: colors.jade || '#4CAF50' },
      en_attente: { label: 'En attente', bg: '#FFF3E0', fg: '#F57C00' }, // Orange clair
      sent: { label: 'Envoyé', bg: colors.violetSoft || '#EDE7F6', fg: colors.violet || '#6C5CE7' },
      flagged: { label: 'Signalé', bg: colors.redSoft || '#FFEBEE', fg: colors.red || '#F44336' },
      draft: { label: 'Brouillon', bg: colors.borderLight || '#F5F5F5', fg: colors.textMuted || '#9E9E9E' },
    };
    
    const b = map[s] || { label: status, bg: '#F5F5F5', fg: '#9E9E9E' };

    return (
      <View style={[styles.badge, { backgroundColor: b.bg }]}>
        <Text style={[styles.badgeText, { color: b.fg }]}>{b.label}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.kicker}>MES RAPPORTS</Text>
        <Text style={styles.title}>Historique</Text>
        <Text style={styles.subtitle}>Consultez vos rapports transmis au gérant.</Text>

        <View style={styles.filters}>
          {/* Filtres mis à jour avec tes vrais statuts */}
          <TouchableOpacity
            onPress={() => setFilterStatus('all')}
            style={[styles.filterBtn, filterStatus === 'all' && styles.filterBtnActive]}
          >
            <Text style={[styles.filterText, filterStatus === 'all' && styles.filterTextActive]}>Tous les statuts</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setFilterStatus('en_attente')}
            style={[styles.filterBtn, filterStatus === 'en_attente' && styles.filterBtnActive]}
          >
            <Text style={[styles.filterText, filterStatus === 'en_attente' && styles.filterTextActive]}>En attente</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setFilterStatus('valide')}
            style={[styles.filterBtn, filterStatus === 'valide' && styles.filterBtnActive]}
          >
            <Text style={[styles.filterText, filterStatus === 'valide' && styles.filterTextActive]}>Validés</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.table}>
          <Text style={styles.tableTitle}>Rapports transmis</Text>
          <View style={styles.thead}>
            <Text style={[styles.th, { flex: 2 }]}>DATE</Text>
            <Text style={[styles.th, { flex: 2, textAlign: 'right' }]}>ÉCART</Text>
            <Text style={[styles.th, { flex: 1.5, textAlign: 'right' }]}>STATUT</Text>
          </View>

          {loading ? (
            <ActivityIndicator style={{ margin: 24 }} color={colors.jade} />
          ) : reports.length === 0 ? (
            <Text style={styles.empty}>Aucun rapport pour l'instant.</Text>
          ) : (
            reports.map((r) => {
              const ecartValue = getEcart(r);
              return (
                <View key={r.id} style={styles.tr}>
                  <Text style={[styles.td, { flex: 2 }]}>
                    {new Date(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                  </Text>
                  
                  {/* On affiche l'écart calculé */}
                  <Text style={[styles.td, { flex: 2, textAlign: 'right',
                    color: ecartValue === 0 ? colors.textDark : colors.red }]}>
                    {ecartValue.toLocaleString('fr-FR')} Ar
                  </Text>

                  <View style={{ flex: 1.5, alignItems: 'flex-end' }}>
                    {statusBadge(r.status)}
                  </View>
                </View>
              );
            })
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

  filters: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  filterBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  filterBtnActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  filterText: { fontSize: 13, fontWeight: '600', color: colors.textDark },
  filterTextActive: { color: colors.textOnDark },

  table: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16,
    borderWidth: 1, borderColor: colors.border },
  tableTitle: { fontSize: 16, fontWeight: '700', color: colors.ink, marginBottom: 12 },
  thead: { flexDirection: 'row', backgroundColor: colors.borderLight || '#F0F0F0',
    borderRadius: radius.sm, paddingVertical: 10, paddingHorizontal: 12 },
  th: { fontSize: 11, letterSpacing: 1, fontWeight: '700', color: colors.textMuted },
  tr: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14,
    paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight || '#F0F0F0' },
  td: { fontSize: 14, color: colors.textDark },
  empty: { textAlign: 'center', color: colors.textMuted, paddingVertical: 24 },

  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  badgeText: { fontSize: 12, fontWeight: '600' },
});