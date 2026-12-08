// src/screens/agent/AgentPayScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

export default function AgentPayScreen({ profile }: { profile: any }) {
  const [loading, setLoading] = useState(true);
  const [payroll, setPayroll] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  const monthName = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  useEffect(() => {
    fetchPayroll();
  }, [profile]);

  async function fetchPayroll() {
    if (!profile?.id) {
      console.log("Pas de profile ID");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    console.log("1. Début fetchPayroll. Agent ID:", profile.id);
    console.log("2. Mois:", currentMonth, "Année:", currentYear);

    try {
      const { data, error } = await supabase.functions.invoke('calculate-payroll', {
        body: { agent_id: profile.id, month: currentMonth, year: currentYear }
      });

      console.log("3. Réponse reçue:", { data, error });

      if (error) {
        console.log("4. Erreur de la fonction:", error);
        setError(error.message);
      } else if (data?.error) {
        console.log("5. Erreur dans les données:", data.error);
        setError(data.error);
      } else {
        console.log("6. Succès, données:", data);
        setPayroll(data);
      }
    } catch (e: any) {
      console.log("7. Exception attrapée:", e);
      setError(e.message || "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ma fiche de paie</Text>
        <Text style={styles.headerSub}>{monthName}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : payroll ? (
          <>
            {/* Carte principale */}
            <View style={styles.mainCard}>
              <Text style={styles.mainCardMonth}>{monthName}</Text>
              <Text style={styles.mainCardAmount}>{payroll.net_a_payer?.toLocaleString('fr-FR')} Ar</Text>
              <Text style={styles.mainCardLabel}>Net à payer</Text>
            </View>

            {/* Détails des gains */}
            <View style={styles.detailsCard}>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Repas <Text style={styles.rowSubLabel}>({payroll.details?.daily_meal} Ar × {payroll.days_worked} j)</Text></Text>
                <Text style={styles.rowValue}>{payroll.meal?.toLocaleString('fr-FR')} Ar</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Salaire de base <Text style={styles.rowSubLabel}>({payroll.details?.daily_salary} Ar × {payroll.days_worked} j)</Text></Text>
                <Text style={styles.rowValue}>{payroll.salary?.toLocaleString('fr-FR')} Ar</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Prime</Text>
                <Text style={styles.rowValue}>{payroll.prime?.toLocaleString('fr-FR')} Ar</Text>
              </View>
              
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total gains</Text>
                <Text style={styles.totalValue}>{payroll.total_gains?.toLocaleString('fr-FR')} Ar</Text>
              </View>
            </View>

            {/* Détails des retenues */}
            <View style={styles.detailsCard}>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Retenue sur écarts</Text>
                <Text style={[styles.rowValue, { color: colors.red }]}>-{payroll.total_retenue?.toLocaleString('fr-FR')} Ar</Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total retenue</Text>
                <Text style={[styles.totalValue, { color: colors.red }]}>-{payroll.total_retenue?.toLocaleString('fr-FR')} Ar</Text>
              </View>
            </View>

            {/* Résumé Net à payer */}
            <View style={styles.netCard}>
              <Text style={styles.netLabel}>Net à payer</Text>
              <Text style={styles.netValue}>{payroll.net_a_payer?.toLocaleString('fr-FR')} Ar</Text>
            </View>
          </>
        ) : (
          <Text style={styles.emptyText}>Aucune donnée de paie disponible.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream },
  header: { padding: 20, paddingTop: 40 },
  headerTitle: { fontSize: 26, fontWeight: '700', color: colors.textDark },
  headerSub: { fontSize: 14, color: colors.textMuted, marginTop: 4 },
  body: { padding: 20, gap: 16 },
  errorCard: { backgroundColor: colors.redSoft, padding: 20, borderRadius: radius.lg },
  errorText: { color: colors.red, textAlign: 'center' },
  emptyText: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
  
  mainCard: { backgroundColor: colors.ink, borderRadius: radius.xl, padding: 24 },
  mainCardMonth: { color: colors.textOnDarkMuted, fontSize: 14, marginBottom: 8 },
  mainCardAmount: { color: colors.textOnDark, fontSize: 36, fontWeight: '700' },
  mainCardLabel: { color: colors.textOnDarkMuted, fontSize: 14, marginTop: 4 },

  detailsCard: { backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  rowLabel: { fontSize: 15, color: colors.textDark },
  rowSubLabel: { fontSize: 13, color: colors.textMuted },
  rowValue: { fontSize: 15, fontWeight: '500', color: colors.textDark },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14 },
  totalLabel: { fontSize: 15, fontWeight: '700', color: colors.textDark },
  totalValue: { fontSize: 15, fontWeight: '700', color: colors.textDark },
  netCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.jadeSoft, borderRadius: radius.lg, padding: 20, marginTop: 4 },
  netLabel: { fontSize: 16, fontWeight: '700', color: colors.ink },
  netValue: { fontSize: 22, fontWeight: '700', color: colors.jade },
});