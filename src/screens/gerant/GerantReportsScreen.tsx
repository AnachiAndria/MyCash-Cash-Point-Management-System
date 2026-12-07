// src/screens/gerant/GerantReportsScreen.tsx
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Modal, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

interface Report {
  id: number;
  date: string;
  status: string;
  cash_variance: number;
  theoretical_cash: number;
  counted_cash: number;
  variance_reason: string | null;
  agent: { full_name: string; cash_point: string };
}

export default function GerantReportsScreen({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<Report[]>([]);
  const [filter, setFilter] = useState<'tous' | 'en_attente' | 'valide' | 'ecart'>('tous');
  
  // États pour la modale de feedback (succès)
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState('');

  // États pour la modale de signalement d'écart
  const [varianceModalVisible, setVarianceModalVisible] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [varianceReason, setVarianceReason] = useState('');

  useFocusEffect(
    useCallback(() => {
      fetchReports();
    }, [])
  );

  async function fetchReports() {
    setLoading(true);
    const { data, error } = await supabase
      .from('reports')
      .select(`
        id, date, status, cash_variance, theoretical_cash, counted_cash, variance_reason,
        profiles (full_name, cash_point)
      `)
      .order('date', { ascending: false })
      .limit(50);

    if (error) {
      console.log("Erreur chargement rapports:", error);
    }

    if (data) {
      const formatted = data.map((r: any) => ({
        ...r,
        agent: r.profiles
      }));
      setReports(formatted);
    }
    setLoading(false);
  }

  async function handleValidate(reportId: number) {
    const { error } = await supabase
      .from('reports')
      .update({ status: 'valide', variance_reason: null })
      .eq('id', reportId);

    if (error) {
      setModalMessage(`Erreur: ${error.message}`);
      setModalVisible(true);
    } else {
      setModalMessage('Rapport validé avec succès !');
      setModalVisible(true);
      fetchReports();
    }
  }

  function openVarianceModal(reportId: number) {
    setSelectedReportId(reportId);
    setVarianceReason('');
    setVarianceModalVisible(true);
  }

  async function handleSignalVariance() {
    if (!varianceReason.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir un motif pour l\'écart.');
      return;
    }

    const { error } = await supabase
      .from('reports')
      .update({ status: 'ecart', variance_reason: varianceReason })
      .eq('id', selectedReportId);

    if (error) {
      Alert.alert('Erreur', error.message);
    } else {
      setVarianceModalVisible(false);
      setVarianceReason('');
      setModalMessage('Écart signalé à l\'agent.');
      setModalVisible(true);
      fetchReports();
    }
  }

  const filteredReports = reports.filter(r => filter === 'tous' || r.status === filter);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* MODALE DE FEEDBACK SUCCÈS */}
      <Modal transparent={true} visible={modalVisible} animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalIcon}>✅</Text>
            <Text style={styles.modalTitle}>Succès</Text>
            <Text style={styles.modalMessage}>{modalMessage}</Text>
            <TouchableOpacity style={styles.modalBtn} onPress={() => setModalVisible(false)}>
              <Text style={styles.modalBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODALE DE SIGNALEMENT D'ÉCART */}
      <Modal transparent={true} visible={varianceModalVisible} animationType="fade" onRequestClose={() => setVarianceModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={[styles.modalTitle, { color: colors.red }]}>Signaler un écart</Text>
            <Text style={styles.modalMessage}>Expliquez le motif de l'écart à l'agent :</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ex: Il manque 5000 Ar en caisse..."
              multiline
              value={varianceReason}
              onChangeText={setVarianceReason}
            />
            <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
              <TouchableOpacity 
                style={[styles.modalBtn, { backgroundColor: colors.borderLight, flex: 1 }]} 
                onPress={() => setVarianceModalVisible(false)}
              >
                <Text style={[styles.modalBtnText, { color: colors.textDark }]}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtn, { backgroundColor: colors.red, flex: 1 }]} 
                onPress={handleSignalVariance}
              >
                <Text style={styles.modalBtnText}>Confirmer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.header}>
        <Text style={styles.title}>Rapports reçus</Text>
        <Text style={styles.subtitle}>{filteredReports.length} rapport(s)</Text>

        <View style={styles.filters}>
          {['tous', 'en_attente', 'valide', 'ecart'].map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
              onPress={() => setFilter(f as any)}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f === 'tous' ? 'Tous' : f === 'en_attente' ? 'En attente' : f === 'valide' ? 'Validés' : 'Écarts'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {filteredReports.length === 0 ? (
          <Text style={styles.emptyText}>Aucun rapport trouvé.</Text>
        ) : (
          filteredReports.map((report) => (
            <View key={report.id} style={styles.reportCard}>
              <View style={styles.reportHeader}>
                <View>
                  <Text style={styles.agentName}>{report.agent?.full_name || 'Agent inconnu'}</Text>
                  <Text style={styles.agentPoint}>{report.agent?.cash_point || 'Cash point inconnu'}</Text>
                </View>
                <View style={[styles.statusBadge, 
                  report.status === 'valide' ? styles.statusValid : 
                  report.status === 'ecart' ? styles.statusEcart : styles.statusPending
                ]}>
                  <Text style={styles.statusText}>
                    {report.status === 'valide' ? 'Validé' : report.status === 'ecart' ? 'Écart' : 'En attente'}
                  </Text>
                </View>
              </View>

              <View style={styles.reportDetails}>
                <Text style={styles.reportDate}>
                  {new Date(report.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </Text>
                <Text style={styles.reportAmount}>
                  Écart: <Text style={{ color: report.cash_variance < 0 ? colors.red : colors.jade, fontWeight: '700' }}>
                    {report.cash_variance?.toLocaleString('fr-FR')} Ar
                  </Text>
                </Text>
                <Text style={styles.reportCash}>
                  Cash théorique: {report.theoretical_cash?.toLocaleString('fr-FR')} Ar | Compté: {report.counted_cash?.toLocaleString('fr-FR')} Ar
                </Text>
                {/* Afficher le motif si écart signalé */}
                {report.status === 'ecart' && report.variance_reason && (
                  <View style={styles.reasonBox}>
                    <Text style={styles.reasonLabel}>Motif :</Text>
                    <Text style={styles.reasonText}>{report.variance_reason}</Text>
                  </View>
                )}
              </View>

              {report.status === 'en_attente' && (
                <View style={styles.actions}>
                  <TouchableOpacity 
                    style={[styles.actionBtn, styles.actionBtnReject]} 
                    onPress={() => openVarianceModal(report.id)}
                  >
                    <Text style={styles.actionBtnRejectText}>Signaler un écart</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.actionBtn, styles.actionBtnValidate]} 
                    onPress={() => handleValidate(report.id)}
                  >
                    <Text style={styles.actionBtnValidateText}>Valider</Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity 
                style={styles.detailBtn}
                onPress={() => navigation.navigate('GerantReportDetail', { reportId: report.id })}
              >
                <Text style={styles.detailBtnText}>Voir le détail du rapport</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream },
  header: { padding: 20, paddingTop: 40, backgroundColor: colors.cream },
  title: { fontSize: 28, fontWeight: '700', color: colors.textDark },
  subtitle: { fontSize: 14, color: colors.textMuted, marginTop: 4, marginBottom: 16 },
  filters: { flexDirection: 'row', gap: 8, marginTop: 10 },
  filterBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  filterBtnActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  filterText: { fontSize: 13, fontWeight: '600', color: colors.textDark },
  filterTextActive: { color: colors.textOnDark },
  body: { padding: 20, gap: 16 },
  emptyText: { textAlign: 'center', color: colors.textMuted, marginTop: 40 },
  reportCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  reportHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  agentName: { fontSize: 16, fontWeight: '700', color: colors.textDark },
  agentPoint: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  statusBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: radius.pill },
  statusPending: { backgroundColor: colors.amberSoft },
  statusValid: { backgroundColor: colors.jadeSoft },
  statusEcart: { backgroundColor: colors.redSoft },
  statusText: { fontSize: 11, fontWeight: '700', color: colors.ink },
  reportDetails: { marginBottom: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  reportDate: { fontSize: 14, fontWeight: '600', color: colors.textDark, marginBottom: 4 },
  reportAmount: { fontSize: 14, color: colors.textDark, marginBottom: 4 },
  reportCash: { fontSize: 12, color: colors.textMuted },
  reasonBox: { marginTop: 10, padding: 10, backgroundColor: colors.redSoft, borderRadius: radius.md },
  reasonLabel: { fontSize: 12, fontWeight: '700', color: colors.red, marginBottom: 4 },
  reasonText: { fontSize: 13, color: colors.textDark, fontStyle: 'italic' },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  actionBtn: { flex: 1, padding: 12, borderRadius: radius.md, alignItems: 'center' },
  actionBtnReject: { backgroundColor: colors.redSoft, borderWidth: 1, borderColor: colors.red },
  actionBtnRejectText: { color: colors.red, fontWeight: '700', fontSize: 13 },
  actionBtnValidate: { backgroundColor: colors.jade },
  actionBtnValidateText: { color: colors.ink, fontWeight: '700', fontSize: 13 },
  detailBtn: { padding: 12, borderRadius: radius.md, backgroundColor: colors.borderLight, alignItems: 'center' },
  detailBtnText: { color: colors.textDark, fontWeight: '600', fontSize: 13 },
  // Styles Modale
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 30, width: '100%', maxWidth: 400, alignItems: 'center' },
  modalIcon: { fontSize: 50, marginBottom: 15 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: colors.textDark, marginBottom: 10 },
  modalMessage: { fontSize: 14, color: colors.textMuted, textAlign: 'center', marginBottom: 20 },
  modalInput: { width: '100%', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, minHeight: 80, textAlignVertical: 'top', marginBottom: 15 },
  modalBtn: { width: '100%', padding: 15, borderRadius: radius.md, alignItems: 'center', backgroundColor: colors.jade },
  modalBtnText: { color: colors.ink, fontWeight: '700', fontSize: 15 },
});