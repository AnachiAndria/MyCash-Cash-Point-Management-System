// src/screens/gerant/GerantCashPointsScreen.tsx
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

interface CashPoint {
  id: number;
  name: string;
  location: string;
  agent_name: string;
  agent_id: string;
}

export default function GerantCashPointsScreen({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [cashPoints, setCashPoints] = useState<CashPoint[]>([]);

  useFocusEffect(
    useCallback(() => {
      fetchCashPoints();
    }, [])
  );

  async function fetchCashPoints() {
    setLoading(true);

    // On récupère tous les agents et leur cash point
    const { data: agents } = await supabase
      .from('profiles')
      .select('id, full_name, cash_point')
      .eq('role', 'agent');

    if (agents) {
      const formatted: CashPoint[] = agents.map((a: any) => ({
        id: a.id,
        name: a.cash_point || 'Non défini',
        location: '',
        agent_name: a.full_name,
        agent_id: a.id
      }));
      setCashPoints(formatted);
    }
    setLoading(false);
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Cash points</Text>
        <Text style={styles.subtitle}>{cashPoints.length} point(s) de vente</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {cashPoints.length === 0 ? (
          <Text style={styles.emptyText}>Aucun cash point trouvé.</Text>
        ) : (
          cashPoints.map((cp) => (
            <TouchableOpacity
              key={cp.id}
              style={styles.card}
              onPress={() => navigation.navigate('GerantCashPointDetail', { 
                agentId: cp.agent_id, 
                cashPointName: cp.name,
                agentName: cp.agent_name
              })}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{cp.agent_name?.charAt(0) || '?'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cpName}>{cp.name}</Text>
                <Text style={styles.cpAgent}>Agent : {cp.agent_name}</Text>
              </View>
              <Text style={styles.arrow}>→</Text>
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
  body: { padding: 20, gap: 12 },
  emptyText: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border, gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.jadeSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.jade, fontWeight: '700', fontSize: 18 },
  cpName: { fontSize: 16, fontWeight: '700', color: colors.textDark },
  cpAgent: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  arrow: { fontSize: 20, color: colors.textMuted },
});