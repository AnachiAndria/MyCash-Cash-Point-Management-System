// src/screens/gerant/GerantReportDetailScreen.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

export default function GerantReportDetailScreen({ route, navigation }: any) {
  const { reportId } = route.params;
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<any>(null);
  const [lines, setLines] = useState<any[]>([]);
  const [mmOps, setMmOps] = useState<any[]>([]);

  useEffect(() => {
    fetchReportDetails();
  }, [reportId]);

  async function fetchReportDetails() {
    setLoading(true);

    // 1. Récupérer le rapport principal
    const { data: reportData } = await supabase
      .from('reports')
      .select('*, profiles(full_name, cash_point)')
      .eq('id', reportId)
      .single();

    // 2. Récupérer les lignes de produits
    const { data: linesData } = await supabase
      .from('report_lines')
      .select('*, products(name)')
      .eq('report_id', reportId);

    // 3. Récupérer les opérations Mobile Money
    const { data: mmData } = await supabase
      .from('mobile_money_ops')
      .select('*')
      .eq('report_id', reportId);

    if (reportData) setReport(reportData);
    if (linesData) setLines(linesData);
    if (mmData) setMmOps(mmData);

    setLoading(false);
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;
  }

  if (!report) {
    return <View style={styles.center}><Text>Rapport introuvable.</Text></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Rapport du jour</Text>
          <Text style={styles.headerSub}>
            {new Date(report.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} · {report.profiles?.cash_point}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {/* Section Produits */}
        <Text style={styles.sectionTitle}>PRODUITS</Text>
        {lines.length === 0 ? (
          <Text style={styles.emptyText}>Aucun produit vendu.</Text>
        ) : (
          lines.map((line: any) => (
            <View key={line.id} style={styles.row}>
              <Text style={styles.rowTitle}>{line.products?.name || 'Produit inconnu'}</Text>
              <Text style={styles.rowValue}>{line.sold_quantity} vendu(s)</Text>
            </View>
          ))
        )}

        {/* Section Mobile Money */}
        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>OPÉRATIONS MOBILE MONEY</Text>
        {mmOps.length === 0 ? (
          <Text style={styles.emptyText}>Aucune opération Mobile Money.</Text>
        ) : (
          mmOps.map((op: any) => (
            <View key={op.id} style={styles.row}>
              <View style={[styles.badgeCircle, { backgroundColor: op.operator === 'OM' ? colors.amberSoft : op.operator === 'MVOLA' ? colors.jadeSoft : colors.redSoft }]}>
                <Text style={{ color: op.operator === 'OM' ? colors.amber : op.operator === 'MVOLA' ? colors.jade : colors.red, fontWeight: '700', fontSize: 10 }}>{op.operator}</Text>
              </View>
              <Text style={[styles.rowTitle, { flex: 1 }]}>{op.operation_type === 'depot' ? 'Dépôt' : 'Retrait'}</Text>
              <Text style={styles.rowValue}>{op.amount.toLocaleString('fr-FR')} Ar</Text>
            </View>
          ))
        )}

        {/* Résumé final */}
        <View style={styles.summary}>
          <View style={styles.summaryLine}>
            <Text style={styles.summaryLabel}>Total espèces compté</Text>
            <Text style={styles.summaryValue}>{report.counted_cash.toLocaleString('fr-FR')} Ar</Text>
          </View>
          <View style={styles.summaryLine}>
            <Text style={styles.summaryLabel}>Écart</Text>
            <Text style={[styles.summaryEcart, { color: report.cash_variance < 0 ? colors.red : colors.jade }]}>
              {report.cash_variance.toLocaleString('fr-FR')} Ar
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Boutons d'action (Valider / Signaler) */}
      {report.status === 'en_attente' && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.btnOutline} onPress={() => { /* Logique à ajouter */ }}>
            <Text style={styles.btnOutlineText}>Signaler un écart</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnPrimary} onPress={() => { /* Logique à ajouter */ }}>
            <Text style={styles.btnPrimaryText}>Valider</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, gap: 15, backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.borderLight, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 20, color: colors.textDark, fontWeight: 'bold' },
  headerTitle: { fontWeight: '700', fontSize: 17, color: colors.textDark },
  headerSub: { fontSize: 12, color: colors.textMuted },
  body: { padding: 20 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', marginBottom: 10 },
  emptyText: { color: colors.textMuted, fontStyle: 'italic', marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 16, marginBottom: 8, gap: 10 },
  rowTitle: { fontWeight: '600', fontSize: 14, color: colors.textDark },
  rowValue: { fontWeight: '700', fontSize: 14, color: colors.textDark },
  badgeCircle: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  summary: { backgroundColor: colors.inkLight, borderRadius: radius.lg, padding: 16, marginTop: 20 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { color: colors.textOnDarkMuted, fontSize: 13 },
  summaryValue: { color: colors.textOnDark, fontWeight: '700', fontSize: 15 },
  summaryEcart: { fontWeight: '700', fontSize: 15 },
  footer: { flexDirection: 'row', gap: 10, padding: 20, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border },
  btnOutline: { flex: 1, borderWidth: 1.5, borderColor: colors.red, borderRadius: radius.md, padding: 14, alignItems: 'center' },
  btnOutlineText: { color: colors.red, fontWeight: '600', fontSize: 14 },
  btnPrimary: { flex: 1, backgroundColor: colors.jade, borderRadius: radius.md, padding: 14, alignItems: 'center' },
  btnPrimaryText: { color: colors.ink, fontWeight: '700', fontSize: 14 },
});