// src/screens/gerant/GerantReportsScreen.tsx
import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Modal, TextInput, Platform, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';

const COLORS = {
  bg: '#F8F7F4',
  card: '#FFFFFF',
  text: '#1A1D29',
  textMuted: '#8B8FA3',
  purple: '#6C5CE7',
  purpleLight: '#EFE9FE',
  green: '#A8E063',
  red: '#E74C3C',
  border: '#E5E5EA',
};

const PAGE_SIZE = 5;

export default function GerantReportsScreen({ navigation }: any) {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;
  const isMobile = !isDesktop;

  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [selectedLines, setSelectedLines] = useState<any[]>([]);
  const [selectedMmOps, setSelectedMmOps] = useState<any[]>([]);
  const [cashPoints, setCashPoints] = useState<string[]>([]);

  // Filtres
  const [filterCashPoint, setFilterCashPoint] = useState<string>('tous');
  const [filterStatus, setFilterStatus] = useState<'tous' | 'en_attente' | 'valide' | 'ecart'>('tous');
  const [filterDate, setFilterDate] = useState<string>('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // Dropdowns
  const [showCashPointDropdown, setShowCashPointDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);

  // Modales
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [modalType, setModalType] = useState<'success' | 'error'>('success');
  const [varianceModalVisible, setVarianceModalVisible] = useState(false);
  const [varianceReason, setVarianceReason] = useState('');

  // État local pour le mobile (afficher le détail)
  const [showMobileDetail, setShowMobileDetail] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchReports();
    }, [])
  );

  async function fetchReports() {
    setLoading(true);
    const { data, error } = await supabase
      .from('reports')
      .select(`*, profiles (full_name, cash_point)`)
      .order('date', { ascending: false })
      .limit(100);

    if (error) console.log("Erreur:", error);

    if (data) {
      const formatted = data.map((r: any) => ({ ...r, agent: r.profiles }));
      setReports(formatted);

      const uniqueCashPoints = Array.from(new Set(formatted.map((r: any) => r.agent?.cash_point).filter(Boolean)));
      setCashPoints(uniqueCashPoints as string[]);

      if (selectedReport) {
        const updated = formatted.find((r: any) => r.id === selectedReport.id);
        if (updated) {
          setSelectedReport(updated);
          loadReportDetails(updated);
        }
      } else if (formatted.length > 0) {
        selectReport(formatted[0]);
      }
    }
    setLoading(false);
  }

  async function selectReport(report: any) {
    setSelectedReport(report);
    if (isMobile) setShowMobileDetail(true); 
    loadReportDetails(report);
  }

  async function loadReportDetails(report: any) {
    const { data: lines } = await supabase
      .from('report_lines')
      .select('*, products(name)')
      .eq('report_id', report.id);
    setSelectedLines(lines || []);

    const { data: mmData } = await supabase
      .from('mobile_money_ops')
      .select('*')
      .eq('report_id', report.id);
    setSelectedMmOps(mmData || []);
  }

  async function handleValidate() {
    if (!selectedReport) return;
    const { error } = await supabase
      .from('reports')
      .update({ status: 'valide', variance_reason: null })
      .eq('id', selectedReport.id);

    if (error) {
      setModalType('error');
      setModalMessage(`Erreur: ${error.message}`);
      setModalVisible(true);
    } else {
      setModalType('success');
      setModalMessage('Rapport validé avec succès !');
      setModalVisible(true);
      fetchReports();
    }
  }

  async function handleSignalVariance() {
    if (!varianceReason.trim()) return;
    const { error } = await supabase
      .from('reports')
      .update({ status: 'ecart', variance_reason: varianceReason })
      .eq('id', selectedReport.id);

    if (error) {
      setModalType('error');
      setModalMessage(`Erreur: ${error.message}`);
      setModalVisible(true);
    } else {
      setVarianceModalVisible(false);
      setVarianceReason('');
      setModalType('success');
      setModalMessage('Écart signalé à l\'agent.');
      setModalVisible(true);
      fetchReports();
    }
  }

  const filteredReports = reports.filter(r => {
    if (filterCashPoint !== 'tous' && r.agent?.cash_point !== filterCashPoint) return false;
    if (filterStatus !== 'tous' && r.status !== filterStatus) return false;
    if (filterDate && r.date !== filterDate) return false;
    return true;
  });

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE));
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedReports = filteredReports.slice(startIndex, startIndex + PAGE_SIZE);

  // Réinitialiser la page quand les filtres changent
  useEffect(() => {
    setCurrentPage(1);
  }, [filterCashPoint, filterStatus, filterDate]);

  // Si la page courante est > totalPages (ex: après validation), on revient à la dernière page
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [totalPages]);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={COLORS.purple} /></View>;
  }

  const renderDetail = () => {
    if (!selectedReport) return <Text style={styles.emptyText}>Sélectionnez un rapport pour voir le détail.</Text>;

    return (
      <>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>
              {selectedReport.agent?.cash_point} · Cycle {selectedReport.cycle_number || '01'}
            </Text>
            <Text style={styles.cardSubtitle}>
              {selectedReport.agent?.full_name} · {new Date(selectedReport.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
          </View>
          <View style={[styles.statusBadge, 
            selectedReport.status === 'valide' ? styles.statusValid : 
            selectedReport.status === 'ecart' ? styles.statusEcart : styles.statusPending
          ]}>
            <Text style={styles.statusText}>
              {selectedReport.status === 'valide' ? 'Validé' : selectedReport.status === 'ecart' ? 'Écart' : 'À valider'}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Produits et opérations</Text>
        <View style={styles.tableHeader}>
          <Text style={[styles.th, { flex: 1, textAlign: 'left' }]}>SAISIE</Text>
          <Text style={styles.th}>DÉTAIL</Text>
          <Text style={styles.th}>RÉSULTAT</Text>
        </View>

        {selectedLines.map((line: any) => (
          <View key={line.id} style={styles.tr}>
            <Text style={[styles.td, { flex: 1, textAlign: 'left' }]}>{line.products?.name}</Text>
            <Text style={styles.td}>{line.initial_stock} + {line.added_quantity} - {line.returned_quantity}</Text>
            <Text style={[styles.td, { fontWeight: '700' }]}>{line.sold_quantity} vendues</Text>
          </View>
        ))}

        {selectedMmOps.map((op: any) => (
          <View key={op.id} style={styles.tr}>
            <Text style={[styles.td, { flex: 1, textAlign: 'left' }]}>{op.operator} · {op.operation_type}</Text>
            <Text style={styles.td}>{op.amount?.toLocaleString('fr-FR')} Ar</Text>
            <Text style={styles.td}>{op.calculated_bonus?.toLocaleString('fr-FR')} Ar de bonus</Text>
          </View>
        ))}

        <View style={styles.ecartBox}>
          <Text style={styles.ecartBoxTitle}>Écart constaté : {selectedReport.cash_variance?.toLocaleString('fr-FR')} Ar</Text>
          <Text style={styles.ecartBoxSub}>Espèces théoriques : {selectedReport.theoretical_cash?.toLocaleString('fr-FR')} Ar</Text>
        </View>

        {/* DÉTAIL DES BILLETS */}
        {selectedReport.cash_breakdown && Object.keys(selectedReport.cash_breakdown).length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Détail des billets</Text>
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { flex: 1, textAlign: 'left' }]}>COUPURE</Text>
              <Text style={styles.th}>QUANTITÉ</Text>
              <Text style={styles.th}>TOTAL</Text>
            </View>
            {Object.entries(selectedReport.cash_breakdown)
              .sort((a, b) => Number(b[0]) - Number(a[0]))
              .map(([coupure, qty]: [string, any]) => (
                <View key={coupure} style={styles.tr}>
                  <Text style={[styles.td, { flex: 1, textAlign: 'left', fontWeight: '600' }]}>
                    {Number(coupure).toLocaleString('fr-FR')} Ar
                  </Text>
                  <Text style={styles.td}>{qty}</Text>
                  <Text style={[styles.td, { fontWeight: '700' }]}>
                    {(Number(coupure) * Number(qty)).toLocaleString('fr-FR')} Ar
                  </Text>
                </View>
              ))}
          </>
        )}

        {selectedReport.status === 'en_attente' && (
          <View style={[styles.actions, isMobile && { flexDirection: 'column' }]}>
            <TouchableOpacity style={[styles.actionBtn, styles.actionBtnReject]} onPress={() => setVarianceModalVisible(true)}>
              <Ionicons name="flag-outline" size={16} color={COLORS.red} />
              <Text style={styles.actionBtnRejectText}>Signaler l'écart</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, styles.actionBtnValidate]} onPress={handleValidate}>
              <Ionicons name="checkmark-circle-outline" size={16} color="#FFFFFF" />
              <Text style={styles.actionBtnValidateText}>Valider le rapport</Text>
            </TouchableOpacity>
          </View>
        )}
      </>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* MODALES */}
      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={[styles.modalIconBox, { backgroundColor: modalType === 'success' ? '#E7F5EC' : '#FBE9E9' }]}>
              <Ionicons 
                name={modalType === 'success' ? 'checkmark-circle' : 'close-circle'} 
                size={32} 
                color={modalType === 'success' ? COLORS.green : COLORS.red} 
              />
            </View>
            <Text style={styles.modalTitle}>{modalType === 'success' ? 'Succès' : 'Erreur'}</Text>
            <Text style={styles.modalMessage}>{modalMessage}</Text>
            <TouchableOpacity style={styles.modalBtn} onPress={() => setModalVisible(false)}>
              <Text style={styles.modalBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal transparent visible={varianceModalVisible} animationType="fade" onRequestClose={() => setVarianceModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={[styles.modalTitle, { color: COLORS.red }]}>Signaler un écart</Text>
            <Text style={styles.modalMessage}>Expliquez le motif de l'écart :</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ex: Il manque 5000 Ar..."
              multiline
              value={varianceReason}
              onChangeText={setVarianceReason}
            />
            <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.border, flex: 1 }]} onPress={() => setVarianceModalVisible(false)}>
                <Text style={[styles.modalBtnText, { color: COLORS.text }]}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.red, flex: 1 }]} onPress={handleSignalVariance}>
                <Text style={styles.modalBtnText}>Confirmer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView contentContainerStyle={[styles.body, isMobile && styles.bodyMobile]}>
        
        {/* HEADER */}
        <View style={styles.header}>
          <Text style={[styles.title, isMobile && styles.titleMobile]}>Rapports journaliers</Text>
          <Text style={styles.subtitle}>Consultez l'historique du réseau et validez les rapports transmis.</Text>
        </View>

        {/* FILTRES */}
        <View style={[styles.filtersRow, isMobile && styles.filtersRowMobile]}>
          
          {/* Filtre Cash Point */}
          <View style={{ zIndex: 10, flex: isMobile ? 1 : undefined }}>
            <TouchableOpacity style={styles.filterBtn} onPress={() => setShowCashPointDropdown(!showCashPointDropdown)}>
              <Ionicons name="wallet-outline" size={14} color={COLORS.text} />
              <Text style={styles.filterText} numberOfLines={1}>
                {filterCashPoint === 'tous' ? 'Tous les cash points' : filterCashPoint}
              </Text>
              <Ionicons name="chevron-down" size={14} color={COLORS.textMuted} />
            </TouchableOpacity>
            {showCashPointDropdown && (
              <View style={[styles.dropdown, isMobile && styles.dropdownMobile]}>
                <TouchableOpacity style={styles.dropdownItem} onPress={() => { setFilterCashPoint('tous'); setShowCashPointDropdown(false); }}>
                  <Text style={[styles.dropdownText, filterCashPoint === 'tous' && { color: COLORS.purple, fontWeight: '700' }]}>Tous les cash points</Text>
                </TouchableOpacity>
                {cashPoints.map((cp) => (
                  <TouchableOpacity key={cp} style={styles.dropdownItem} onPress={() => { setFilterCashPoint(cp); setShowCashPointDropdown(false); }}>
                    <Text style={[styles.dropdownText, filterCashPoint === cp && { color: COLORS.purple, fontWeight: '700' }]}>{cp}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Filtre Statut */}
          <View style={{ zIndex: 10, flex: isMobile ? 1 : undefined }}>
            <TouchableOpacity style={styles.filterBtn} onPress={() => setShowStatusDropdown(!showStatusDropdown)}>
              <Ionicons name="chevron-down" size={14} color={COLORS.text} />
              <Text style={styles.filterText} numberOfLines={1}>
                {filterStatus === 'tous' ? 'Tous les statuts' : 
                 filterStatus === 'en_attente' ? 'À valider' : 
                 filterStatus === 'valide' ? 'Validés' : 'Écarts'}
              </Text>
            </TouchableOpacity>
            {showStatusDropdown && (
              <View style={[styles.dropdown, isMobile && styles.dropdownMobile]}>
                {['tous', 'en_attente', 'valide', 'ecart'].map((s) => (
                  <TouchableOpacity key={s} style={styles.dropdownItem} onPress={() => { setFilterStatus(s as any); setShowStatusDropdown(false); }}>
                    <Text style={[styles.dropdownText, filterStatus === s && { color: COLORS.purple, fontWeight: '700' }]}>
                      {s === 'tous' ? 'Tous les statuts' : s === 'en_attente' ? 'À valider' : s === 'valide' ? 'Validés' : 'Écarts'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Filtre Date */}
          <View style={[styles.dateFilterContainer, isMobile && { width: '100%' }]}>
            <Ionicons name="calendar-outline" size={14} color={COLORS.text} />
            {Platform.OS === 'web' ? (
              // @ts-ignore
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                style={{
                  border: 'none', outline: 'none', fontSize: 13, fontWeight: '600',
                  color: COLORS.text, backgroundColor: 'transparent', fontFamily: 'inherit', flex: 1, width: '100%'
                }}
              />
            ) : (
              <TextInput
                style={styles.dateInput}
                placeholder="AAAA-MM-JJ"
                value={filterDate}
                onChangeText={setFilterDate}
              />
            )}
            {filterDate !== '' && (
              <TouchableOpacity onPress={() => setFilterDate('')}>
                <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* CONTENU PRINCIPAL */}
        <View style={[styles.mainRow, isMobile && styles.mainRowMobile]}>
          
          {/* LISTE DES RAPPORTS */}
          <View style={[styles.card, isDesktop && { flex: 1 }, isMobile && styles.cardMobile, isMobile && showMobileDetail && { display: 'none' }]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Rapports reçus</Text>
              <Text style={styles.cardLink}>{filteredReports.filter(r => r.status === 'en_attente').length} à valider</Text>
            </View>
            
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { flex: 2, textAlign: 'left' }]}>AGENT / POINT</Text>
              <Text style={styles.th}>CYCLE</Text>
              <Text style={styles.th}>ÉCART</Text>
              <Text style={styles.th}>STATUT</Text>
            </View>

            {filteredReports.length === 0 ? (
              <Text style={styles.emptyText}>Aucun rapport trouvé avec ces filtres.</Text>
            ) : (
              paginatedReports.map((r) => (
                <TouchableOpacity 
                  key={r.id} 
                  style={[styles.tr, selectedReport?.id === r.id && styles.trSelected]}
                  onPress={() => selectReport(r)}
                >
                  <View style={{ flex: 2 }}>
                    <Text style={[styles.td, { textAlign: 'left', fontWeight: '600' }]}>{r.agent?.full_name}</Text>
                    <Text style={styles.tdSub}>{r.agent?.cash_point}</Text>
                  </View>
                  <Text style={styles.td}>{r.cycle_number || '01'}</Text>
                  <Text style={[styles.td, { color: r.cash_variance < 0 ? COLORS.red : COLORS.text }]}>
                    {r.cash_variance?.toLocaleString('fr-FR')} Ar
                  </Text>
                  <View style={{ flex: 1, alignItems: 'flex-end' }}>
                    <View style={[styles.statusBadge, 
                      r.status === 'valide' ? styles.statusValid : 
                      r.status === 'ecart' ? styles.statusEcart : styles.statusPending
                    ]}>
                      <Text style={styles.statusText}>
                        {r.status === 'valide' ? 'Validé' : r.status === 'ecart' ? 'Écart' : 'À valider'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}

            {/* PAGINATION */}
            {filteredReports.length > PAGE_SIZE && (
              <View style={styles.pagination}>
                <TouchableOpacity 
                  style={[styles.pageBtn, currentPage === 1 && styles.pageBtnDisabled]}
                  onPress={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <Ionicons name="chevron-back" size={16} color={currentPage === 1 ? COLORS.textMuted : COLORS.text} />
                </TouchableOpacity>

                <Text style={styles.pageInfo}>
                  Page {currentPage} / {totalPages}
                </Text>

                <TouchableOpacity 
                  style={[styles.pageBtn, currentPage === totalPages && styles.pageBtnDisabled]}
                  onPress={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <Ionicons name="chevron-forward" size={16} color={currentPage === totalPages ? COLORS.textMuted : COLORS.text} />
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* DÉTAIL DU RAPPORT */}
          <View style={[styles.card, isDesktop && { flex: 1 }, isMobile && styles.cardMobile, isMobile && !showMobileDetail && { display: 'none' }]}>
            
            {isMobile && (
              <TouchableOpacity style={styles.backBtn} onPress={() => setShowMobileDetail(false)}>
                <Ionicons name="arrow-back" size={16} color={COLORS.purple} />
                <Text style={styles.backBtnText}>Retour à la liste</Text>
              </TouchableOpacity>
            )}

            {renderDetail()}
          </View>
        </View>

        {/* JOURNAL DES CORRECTIONS */}
        <View style={[styles.card, isMobile && styles.cardMobile]}>
          <Text style={styles.cardTitle}>Journal des corrections</Text>
          <Text style={styles.cardSubtitle}>Aucune correction enregistrée pour ce cycle.</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  body: { padding: 32, gap: 24 },
  bodyMobile: { padding: 16, gap: 16 },
  
  header: { marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  titleMobile: { fontSize: 24 },
  subtitle: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },

  // FILTRES (Desktop et Mobile)
  filtersRow: { flexDirection: 'row', gap: 12, zIndex: 10 },
  filtersRowMobile: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, zIndex: 10 },
  filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.card, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, paddingVertical: 10, paddingHorizontal: 16 },
  filterText: { fontSize: 13, fontWeight: '600', color: COLORS.text },

  dateFilterContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.card, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, paddingVertical: 10, paddingHorizontal: 16 },
  dateInput: { fontSize: 13, fontWeight: '600', color: COLORS.text, minWidth: 100 },

  dropdown: { position: 'absolute', top: 45, left: 0, backgroundColor: COLORS.card, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, minWidth: 220, zIndex: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
  dropdownMobile: { minWidth: 0, width: '100%' },
  dropdownItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  dropdownText: { fontSize: 13, color: COLORS.text },

  mainRow: { flexDirection: 'row', gap: 16 },
  mainRowMobile: { flexDirection: 'column', gap: 16 },
  
  card: { backgroundColor: COLORS.card, borderRadius: 12, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  cardMobile: { padding: 16, borderRadius: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cardSubtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  cardLink: { fontSize: 13, color: COLORS.purple, fontWeight: '600' },

  tableHeader: { flexDirection: 'row', backgroundColor: '#F8F7F4', padding: 8, borderRadius: 6, marginBottom: 4 },
  th: { flex: 1, fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textAlign: 'right', textTransform: 'uppercase' },
  tr: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8F7F4', alignItems: 'center' },
  trSelected: { backgroundColor: '#F8F7F4' },
  td: { flex: 1, fontSize: 13, color: COLORS.text, textAlign: 'right' },
  tdSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },

  statusBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  statusPending: { backgroundColor: '#FCEFDD' },
  statusValid: { backgroundColor: '#E7F5EC' },
  statusEcart: { backgroundColor: '#FBE9E9' },
  statusText: { fontSize: 10, fontWeight: '700', color: COLORS.text },

  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 16, marginBottom: 8 },

  ecartBox: { backgroundColor: '#FCEFDD', padding: 16, borderRadius: 8, marginTop: 16 },
  ecartBoxTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  ecartBoxSub: { fontSize: 12, color: COLORS.textMuted },

  actions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  actionBtn: { flex: 1, flexDirection: 'row', gap: 8, padding: 12, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  actionBtnReject: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  actionBtnRejectText: { color: COLORS.text, fontWeight: '600', fontSize: 13 },
  actionBtnValidate: { backgroundColor: COLORS.text },
  actionBtnValidateText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },

  emptyText: { textAlign: 'center', color: COLORS.textMuted, padding: 40 },

  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  backBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.purple },

  // PAGINATION
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  pageBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.purpleLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnDisabled: {
    backgroundColor: COLORS.border,
    opacity: 0.5,
  },
  pageInfo: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },

  // Modales
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: COLORS.card, borderRadius: 16, padding: 30, width: '100%', maxWidth: 400, alignItems: 'center' },
  modalIconBox: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 10 },
  modalMessage: { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginBottom: 20 },
  modalInput: { width: '100%', borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 12, minHeight: 80, textAlignVertical: 'top', marginBottom: 15 },
  modalBtn: { width: '100%', padding: 15, borderRadius: 8, alignItems: 'center', backgroundColor: COLORS.purple },
  modalBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});