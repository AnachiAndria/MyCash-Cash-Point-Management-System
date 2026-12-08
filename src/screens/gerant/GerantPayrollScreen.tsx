// src/screens/gerant/GerantPayrollScreen.tsx
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

interface AgentPayroll {
  agent_id: string;
  full_name: string;
  cash_point: string;
  net_a_payer: number;
  total_gains: number;
  total_retenue: number;
  days_worked: number;
}

export default function GerantPayrollScreen({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [agents, setAgents] = useState<AgentPayroll[]>([]);
  const [monthName, setMonthName] = useState('');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  useFocusEffect(
    useCallback(() => {
      fetchAllPayrolls();
    }, [month, year])
  );

  async function fetchAllPayrolls() {
    setLoading(true);
    setMonthName(new Date(year, month - 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));

    // 1. Récupérer tous les agents
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, cash_point')
      .eq('role', 'agent');

    if (!profiles) {
      setLoading(false);
      return;
    }

    // 2. Pour chaque agent, appeler l'Edge Function calculate-payroll
    const payrolls = await Promise.all(
      profiles.map(async (profile: any) => {
        const { data, error } = await supabase.functions.invoke('calculate-payroll', {
          body: { agent_id: profile.id, month, year }
        });

        if (error || data?.error) {
          return {
            agent_id: profile.id,
            full_name: profile.full_name,
            cash_point: profile.cash_point,
            net_a_payer: 0,
            total_gains: 0,
            total_retenue: 0,
            days_worked: 0
          };
        }

        return {
          agent_id: profile.id,
          full_name: profile.full_name,
          cash_point: profile.cash_point,
          net_a_payer: data.net_a_payer || 0,
          total_gains: data.total_gains || 0,
          total_retenue: data.total_retenue || 0,
          days_worked: data.days_worked || 0
        };
      })
    );

    setAgents(payrolls);
    setLoading(false);
  }

  function changeMonth(delta: number) {
    let newMonth = month + delta;
    let newYear = year;
    if (newMonth > 12) { newMonth = 1; newYear++; }
    if (newMonth < 1) { newMonth = 12; newYear--; }
    setMonth(newMonth);
    setYear(newYear);
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Fiches de paie</Text>
        <Text style={styles.subtitle}>{agents.length} agent(s)</Text>

        {/* Sélecteur de mois */}
        <View style={styles.monthSelector}>
          <TouchableOpacity style={styles.monthBtn} onPress={() => changeMonth(-1)}>
            <Text style={styles.monthBtnText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.monthText}>{monthName}</Text>
          <TouchableOpacity style={styles.monthBtn} onPress={() => changeMonth(1)}>
            <Text style={styles.monthBtnText}>→</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {agents.length === 0 ? (
          <Text style={styles.emptyText}>Aucun agent trouvé.</Text>
        ) : (
          agents.map((agent) => (
            <TouchableOpacity
              key={agent.agent_id}
              style={styles.agentCard}
              onPress={() => navigation.navigate('GerantPayrollDetail', { agentId: agent.agent_id, month, year })}
            >
              <View style={styles.agentHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{agent.full_name?.charAt(0) || '?'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.agentName}>{agent.full_name}</Text>
                  <Text style={styles.agentPoint}>{agent.cash_point}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.netValue}>{agent.net_a_payer?.toLocaleString('fr-FR')} Ar</Text>
                  <Text style={styles.netLabel}>Net à payer</Text>
                </View>
              </View>

              <View style={styles.detailsRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Jours</Text>
                  <Text style={styles.detailValue}>{agent.days_worked}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Gains</Text>
                  <Text style={styles.detailValue}>{agent.total_gains?.toLocaleString('fr-FR')} Ar</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Retenues</Text>
                  <Text style={[styles.detailValue, { color: colors.red }]}>-{agent.total_retenue?.toLocaleString('fr-FR')} Ar</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream },
  header: { padding: 20, paddingTop: 40 },
  title: { fontSize: 28, fontWeight: '700', color: colors.textDark },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: 4 },
  monthSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 16, gap: 20 },
  monthBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  monthBtnText: { fontSize: 18, color: colors.textDark },
  monthText: { fontSize: 16, fontWeight: '700', color: colors.textDark, textTransform: 'capitalize' },
  body: { padding: 20, gap: 16 },
  emptyText: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
  
  agentCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  agentHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  avatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.jadeSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.jade, fontWeight: '700', fontSize: 18 },
  agentName: { fontSize: 16, fontWeight: '700', color: colors.textDark },
  agentPoint: { fontSize: 13, color: colors.textMuted },
  netValue: { fontSize: 18, fontWeight: '700', color: colors.jade },
  netLabel: { fontSize: 11, color: colors.textMuted },
  
  detailsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.borderLight },
  detailItem: { alignItems: 'center' },
  detailLabel: { fontSize: 11, color: colors.textMuted, marginBottom: 4 },
  detailValue: { fontSize: 14, fontWeight: '600', color: colors.textDark },
});