// src/screens/gerant/GerantPayrollScreen.tsx
import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Platform, useWindowDimensions, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../../../lib/supabase';

const COLORS = {
  bg: '#F8F7F4',
  card: '#FFFFFF',
  text: '#1A1D29',
  textMuted: '#8B8FA3',
  purple: '#6C5CE7',
  purpleLight: '#EFE9FE',
  green: '#A8E063',
  greenSoft: '#E7F5EC',
  red: '#E74C3C',
  border: '#E5E5EA',
};

const PAGE_SIZE = 10;

export default function GerantPayrollScreen({ navigation }: any) {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;
  const isMobile = !isDesktop;

  const [loading, setLoading] = useState(true);
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  const [selectedPayroll, setSelectedPayroll] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [currentDate, setCurrentDate] = useState(new Date());
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();
  const monthName = currentDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  useFocusEffect(
    useCallback(() => {
      fetchAllPayrolls();
    }, [currentMonth, currentYear])
  );

  async function fetchAllPayrolls() {
    setLoading(true);

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name, cash_point')
      .eq('role', 'agent');

    if (!profiles) {
      setLoading(false);
      return;
    }

    const payrolls = await Promise.all(
      profiles.map(async (profile: any) => {
        const { data, error } = await supabase.functions.invoke('calculate-payroll', {
          body: { agent_id: profile.id, month: currentMonth, year: currentYear }
        });

        if (error || data?.error) {
          return {
            ...profile,
            net_a_payer: 0,
            total_gains: 0,
            total_retenue: 0,
            days_worked: 0,
            payroll: null
          };
        }

        return {
          ...profile,
          net_a_payer: data.net_a_payer || 0,
          total_gains: data.total_gains || 0,
          total_retenue: data.total_retenue || 0,
          days_worked: data.days_worked || 0,
          payroll: data
        };
      })
    );

    setAgents(payrolls);
    if (payrolls.length > 0 && !selectedAgent) {
      setSelectedAgent(payrolls[0]);
      setSelectedPayroll(payrolls[0].payroll);
    }
    setLoading(false);
  }

  // Filtre recherche
  const filteredAgents = agents.filter(a => {
    if (searchQuery.trim() === '') return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      a.full_name?.toLowerCase().includes(q) ||
      a.cash_point?.toLowerCase().includes(q)
    );
  });

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredAgents.length / PAGE_SIZE));
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedAgents = filteredAgents.slice(startIndex, startIndex + PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, currentMonth, currentYear]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [totalPages]);

  const renderPagination = () => {
    if (filteredAgents.length <= PAGE_SIZE) return null;
    return (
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
    );
  };

  async function generatePDF() {
    if (!selectedAgent || !selectedPayroll) return;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Fiche de paie - ${selectedAgent.full_name}</title>
          <style>
            @page { size: A4; margin: 0; }
            body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 20mm; color: #1A1D29; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            h1 { font-size: 22px; color: #0E2A24; margin-bottom: 2px; }
            .month { font-size: 13px; color: #8B8FA3; margin-bottom: 20px; }
            .header { display: flex; justify-content: space-between; margin-bottom: 20px; padding-bottom: 15px; border-bottom: 1px solid #E5E5EA; }
            .agent-name { font-size: 17px; font-weight: bold; }
            .agent-detail { color: #8B8FA3; font-size: 12px; margin-top: 4px; }
            .net-label { text-align: right; font-size: 11px; color: #8B8FA3; text-transform: uppercase; }
            .net-value { text-align: right; font-size: 22px; font-weight: bold; color: #6C5CE7; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th { background: #F8F7F4; padding: 10px; font-size: 10px; text-transform: uppercase; color: #8B8FA3; text-align: right; }
            th:first-child { text-align: left; }
            td { padding: 10px; border-bottom: 1px solid #F8F7F4; font-size: 13px; text-align: right; }
            td:first-child { text-align: left; font-weight: 500; }
            .total-row td { font-weight: bold; border-top: 1px solid #E5E5EA; border-bottom: none; }
            .retenue { color: #E74C3C; }
            .net-row { background: #EFE9FE; padding: 15px; margin-top: 15px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; }
            .net-row-label { font-size: 15px; font-weight: bold; }
            .net-row-value { font-size: 20px; font-weight: bold; color: #6C5CE7; }
          </style>
        </head>
        <body>
          <h1>Vola+ - Fiche de paie</h1>
          <p class="month">${monthName}</p>
          <div class="header">
            <div>
              <p class="agent-name">${selectedAgent.full_name}</p>
              <p class="agent-detail">Cash point ${selectedAgent.cash_point} · ${selectedPayroll.days_worked} jours</p>
            </div>
            <div>
              <p class="net-label">Net à payer</p>
              <p class="net-value">${selectedPayroll.net_a_payer?.toLocaleString('fr-FR')} Ar</p>
            </div>
          </div>
          <table>
            <thead>
              <tr><th>Libellé</th><th>Base</th><th>Montant</th></tr>
            </thead>
            <tbody>
              <tr><td>Salaire</td><td>${selectedPayroll.days_worked} × ${selectedPayroll.details?.daily_salary} Ar</td><td>${selectedPayroll.salary?.toLocaleString('fr-FR')} Ar</td></tr>
              <tr><td>Repas</td><td>${selectedPayroll.days_worked} × ${selectedPayroll.details?.daily_meal} Ar</td><td>${selectedPayroll.meal?.toLocaleString('fr-FR')} Ar</td></tr>
              <tr><td>Prime</td><td>${selectedPayroll.days_worked} × ${selectedPayroll.details?.prime_per_unit} Ar</td><td>${selectedPayroll.prime?.toLocaleString('fr-FR')} Ar</td></tr>
              <tr><td>Congé</td><td>—</td><td>0 Ar</td></tr>
              <tr class="total-row"><td>Total gains</td><td>—</td><td>${selectedPayroll.total_gains?.toLocaleString('fr-FR')} Ar</td></tr>
              <tr><td>Retenues</td><td>Écarts négatifs</td><td class="retenue">-${selectedPayroll.total_retenue?.toLocaleString('fr-FR')} Ar</td></tr>
            </tbody>
          </table>
          <div class="net-row">
            <span class="net-row-label">Net à payer</span>
            <span class="net-row-value">${selectedPayroll.net_a_payer?.toLocaleString('fr-FR')} Ar</span>
          </div>
        </body>
      </html>
    `;

    try {
      if (Platform.OS === 'web') {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(html);
          printWindow.document.close();
          printWindow.onload = () => {
            printWindow.focus();
            printWindow.print();
          };
        }
      } else {
        const { uri, base64 } = await Print.printToFileAsync({ html, base64: true });

        if (!base64) {
          Alert.alert('Erreur', 'Impossible de générer le contenu du PDF.');
          return;
        }

        const fileName = `fiche_paie_${selectedAgent.full_name.replace(/\s/g, '_')}.pdf`;
        const newUri = FileSystem.documentDirectory + fileName;

        await FileSystem.writeAsStringAsync(newUri, base64, {
          encoding: FileSystem.EncodingType.Base64,
        });

        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(newUri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Fiche de paie - ' + selectedAgent.full_name,
            UTI: 'com.adobe.pdf'
          });
        } else {
          Alert.alert('Succès', 'PDF généré ici : ' + newUri);
        }
      }
    } catch (error: any) {
      console.error("Erreur génération PDF:", error);
      Alert.alert('Erreur', 'Impossible de générer le PDF : ' + (error?.message || 'Erreur inconnue'));
    }
  }

  function changeMonth(delta: number) {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + delta);
    setCurrentDate(newDate);
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={COLORS.purple} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={[styles.body, isMobile && styles.bodyMobile]}>
        
        {/* HEADER */}
        <View style={[styles.header, isMobile && styles.headerMobile]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, isMobile && styles.titleMobile]}>Fiches de paie</Text>
            <Text style={styles.subtitle}>Consultez et générez les fiches de paie de vos agents.</Text>
          </View>
          
          <View style={[styles.monthSelector, isMobile && styles.monthSelectorMobile]}>
            <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.monthBtn}>
              <Ionicons name="chevron-back" size={16} color={COLORS.text} />
            </TouchableOpacity>
            <View style={styles.monthDisplay}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.purple} />
              <Text style={styles.monthText}>{monthName}</Text>
            </View>
            <TouchableOpacity onPress={() => changeMonth(1)} style={styles.monthBtn}>
              <Ionicons name="chevron-forward" size={16} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* BARRE DE RECHERCHE */}
        <View style={[styles.searchContainer, isMobile && styles.searchContainerMobile]}>
          <Ionicons name="search" size={16} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un agent ou un cash point..."
            placeholderTextColor={COLORS.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery !== '' && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* CONTENU PRINCIPAL */}
        <View style={[styles.mainRow, isMobile && styles.mainRowMobile]}>
          
          {/* COLONNE GAUCHE : LISTE */}
          <View style={[styles.card, isDesktop && { flex: 1 }, isMobile && styles.cardMobile]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Paie par agent</Text>
              <Text style={styles.cardLink}>{filteredAgents.length} agent(s)</Text>
            </View>

            {/* Version Desktop : Tableau */}
            {isDesktop && (
              <>
                <View style={styles.tableHeader}>
                  <Text style={[styles.th, { flex: 2, textAlign: 'left' }]}>AGENT</Text>
                  <Text style={styles.th}>JOURS</Text>
                  <Text style={styles.th}>RETENUES</Text>
                  <Text style={styles.th}>NET À PAYER</Text>
                </View>

                {filteredAgents.length === 0 ? (
                  <Text style={styles.emptyText}>Aucun agent trouvé.</Text>
                ) : (
                  paginatedAgents.map((agent) => (
                    <TouchableOpacity 
                      key={agent.id} 
                      style={[styles.tr, selectedAgent?.id === agent.id && styles.trSelected]}
                      onPress={() => {
                        setSelectedAgent(agent);
                        setSelectedPayroll(agent.payroll);
                      }}
                    >
                      <View style={{ flex: 2 }}>
                        <Text style={[styles.td, { textAlign: 'left', fontWeight: '600' }]}>{agent.full_name}</Text>
                        {agent.cash_point && (
                          <Text style={{ fontSize: 11, color: COLORS.textMuted }}>{agent.cash_point}</Text>
                        )}
                      </View>
                      <Text style={styles.td}>{agent.days_worked}</Text>
                      <Text style={[styles.td, { color: COLORS.red }]}>-{agent.total_retenue?.toLocaleString('fr-FR')} Ar</Text>
                      <Text style={[styles.td, { color: COLORS.purple, fontWeight: '700' }]}>{agent.net_a_payer?.toLocaleString('fr-FR')} Ar</Text>
                    </TouchableOpacity>
                  ))
                )}

                {/* Pagination Desktop */}
                {renderPagination()}
              </>
            )}

            {/* Version Mobile : Cartes empilées */}
            {isMobile && (
              <View style={styles.mobileList}>
                {filteredAgents.length === 0 ? (
                  <Text style={styles.emptyText}>Aucun agent trouvé.</Text>
                ) : (
                  paginatedAgents.map((agent) => (
                    <TouchableOpacity 
                      key={agent.id} 
                      style={[styles.mobileAgentCard, selectedAgent?.id === agent.id && styles.mobileAgentCardSelected]}
                      onPress={() => {
                        setSelectedAgent(agent);
                        setSelectedPayroll(agent.payroll);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.mobileAgentName}>{agent.full_name}</Text>
                        <Text style={styles.mobileAgentDetail}>
                          {agent.cash_point ? agent.cash_point + ' · ' : ''}{agent.days_worked} jours · Retenues: <Text style={{ color: COLORS.red }}>-{agent.total_retenue?.toLocaleString('fr-FR')} Ar</Text>
                        </Text>
                      </View>
                      <View style={styles.mobileAgentRight}>
                        <Text style={styles.mobileAgentNet}>{agent.net_a_payer?.toLocaleString('fr-FR')} Ar</Text>
                        <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
                      </View>
                    </TouchableOpacity>
                  ))
                )}
                {/* Pagination Mobile */}
                {renderPagination()}
              </View>
            )}
          </View>

          {/* COLONNE DROITE : DÉTAIL */}
          <View style={[styles.card, isDesktop && { flex: 1 }, isMobile && styles.cardMobile]}>
            {selectedAgent && selectedPayroll ? (
              <>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.cardTitle}>{selectedAgent.full_name}</Text>
                    <Text style={styles.cardSubtitle}>Cash point {selectedAgent.cash_point} · {selectedPayroll.days_worked} jours</Text>
                  </View>
                </View>

                {/* Version Desktop : Tableau détaillé */}
                {isDesktop && (
                  <>
                    <View style={styles.tableHeader}>
                      <Text style={[styles.th, { flex: 1, textAlign: 'left' }]}>LIBELLÉ</Text>
                      <Text style={styles.th}>BASE</Text>
                      <Text style={styles.th}>MONTANT</Text>
                    </View>

                    <View style={styles.tr}>
                      <Text style={[styles.td, { flex: 1, textAlign: 'left' }]}>Salaire</Text>
                      <Text style={styles.td}>{selectedPayroll.days_worked} × {selectedPayroll.details?.daily_salary} Ar</Text>
                      <Text style={styles.td}>{selectedPayroll.salary?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                    <View style={styles.tr}>
                      <Text style={[styles.td, { flex: 1, textAlign: 'left' }]}>Repas</Text>
                      <Text style={styles.td}>{selectedPayroll.days_worked} × {selectedPayroll.details?.daily_meal} Ar</Text>
                      <Text style={styles.td}>{selectedPayroll.meal?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                    <View style={styles.tr}>
                      <Text style={[styles.td, { flex: 1, textAlign: 'left' }]}>Prime</Text>
                      <Text style={styles.td}>{selectedPayroll.days_worked} × {selectedPayroll.details?.prime_per_unit} Ar</Text>
                      <Text style={styles.td}>{selectedPayroll.prime?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                    <View style={styles.tr}>
                      <Text style={[styles.td, { flex: 1, textAlign: 'left' }]}>Congé</Text>
                      <Text style={styles.td}>—</Text>
                      <Text style={styles.td}>0 Ar</Text>
                    </View>

                    <View style={[styles.tr, styles.trTotal]}>
                      <Text style={[styles.td, { flex: 1, textAlign: 'left', fontWeight: '700' }]}>Total gains</Text>
                      <Text style={styles.td}>—</Text>
                      <Text style={[styles.td, { fontWeight: '700' }]}>{selectedPayroll.total_gains?.toLocaleString('fr-FR')} Ar</Text>
                    </View>

                    <View style={styles.tr}>
                      <Text style={[styles.td, { flex: 1, textAlign: 'left' }]}>Retenues</Text>
                      <Text style={styles.td}>Écarts négatifs</Text>
                      <Text style={[styles.td, { color: COLORS.red }]}>-{selectedPayroll.total_retenue?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                  </>
                )}

                {/* Version Mobile : Cartes empilées pour le détail */}
                {isMobile && (
                  <View style={styles.mobileDetailList}>
                    <View style={styles.mobileDetailRow}>
                      <Text style={styles.mobileDetailLabel}>Salaire</Text>
                      <Text style={styles.mobileDetailBase}>{selectedPayroll.days_worked} × {selectedPayroll.details?.daily_salary} Ar</Text>
                      <Text style={styles.mobileDetailValue}>{selectedPayroll.salary?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                    <View style={styles.mobileDetailRow}>
                      <Text style={styles.mobileDetailLabel}>Repas</Text>
                      <Text style={styles.mobileDetailBase}>{selectedPayroll.days_worked} × {selectedPayroll.details?.daily_meal} Ar</Text>
                      <Text style={styles.mobileDetailValue}>{selectedPayroll.meal?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                    <View style={styles.mobileDetailRow}>
                      <Text style={styles.mobileDetailLabel}>Prime</Text>
                      <Text style={styles.mobileDetailBase}>{selectedPayroll.days_worked} × {selectedPayroll.details?.prime_per_unit} Ar</Text>
                      <Text style={styles.mobileDetailValue}>{selectedPayroll.prime?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                    <View style={styles.mobileDetailRow}>
                      <Text style={styles.mobileDetailLabel}>Congé</Text>
                      <Text style={styles.mobileDetailBase}>—</Text>
                      <Text style={styles.mobileDetailValue}>0 Ar</Text>
                    </View>
                    
                    <View style={[styles.mobileDetailRow, { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 12, marginTop: 8 }]}>
                      <Text style={[styles.mobileDetailLabel, { fontWeight: '700' }]}>Total gains</Text>
                      <Text style={styles.mobileDetailBase}>—</Text>
                      <Text style={[styles.mobileDetailValue, { fontWeight: '700' }]}>{selectedPayroll.total_gains?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                    <View style={styles.mobileDetailRow}>
                      <Text style={styles.mobileDetailLabel}>Retenues</Text>
                      <Text style={styles.mobileDetailBase}>Écarts négatifs</Text>
                      <Text style={[styles.mobileDetailValue, { color: COLORS.red }]}>-{selectedPayroll.total_retenue?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                  </View>
                )}

                <View style={styles.netCard}>
                  <Text style={styles.netLabel}>Net à payer</Text>
                  <Text style={styles.netValue}>{selectedPayroll.net_a_payer?.toLocaleString('fr-FR')} Ar</Text>
                </View>

                <TouchableOpacity style={styles.pdfBtn} onPress={generatePDF}>
                  <Ionicons name="document-text-outline" size={18} color="#FFF" />
                  <Text style={styles.pdfBtnText}>Générer la fiche</Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text style={styles.emptyText}>Sélectionnez un agent.</Text>
            )}
          </View>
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
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  headerMobile: { flexDirection: 'column', gap: 12 },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  titleMobile: { fontSize: 24 },
  subtitle: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },
  
  monthSelector: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, padding: 4 },
  monthSelectorMobile: { alignSelf: 'flex-start' },
  monthBtn: { padding: 6 },
  monthDisplay: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  monthText: { fontSize: 14, fontWeight: '600', color: COLORS.text, textTransform: 'capitalize' },

  // Barre de recherche
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 2,
    paddingHorizontal: 12,
    minWidth: 320,
  },
  searchContainerMobile: { minWidth: 0, width: '100%' },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
    paddingVertical: 8,
  },

  mainRow: { flexDirection: 'row', gap: 16 },
  mainRowMobile: { flexDirection: 'column', gap: 16 },
  
  card: { backgroundColor: COLORS.card, borderRadius: 12, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  cardMobile: { padding: 16, borderRadius: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cardSubtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  cardLink: { fontSize: 13, color: COLORS.purple, fontWeight: '600' },

  // Desktop tableau
  tableHeader: { flexDirection: 'row', backgroundColor: '#F8F7F4', padding: 8, borderRadius: 6, marginBottom: 4 },
  th: { flex: 1, fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textAlign: 'right', textTransform: 'uppercase' },
  tr: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8F7F4', alignItems: 'center' },
  trSelected: { backgroundColor: '#F8F7F4' },
  trTotal: { borderTopWidth: 1, borderTopColor: COLORS.border },
  td: { flex: 1, fontSize: 13, color: COLORS.text, textAlign: 'right' },

  // Mobile liste agents
  mobileList: { gap: 8 },
  mobileAgentCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8F7F4' },
  mobileAgentCardSelected: { backgroundColor: '#F8F7F4', borderRadius: 8, paddingHorizontal: 8, marginHorizontal: -8 },
  mobileAgentName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  mobileAgentDetail: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  mobileAgentRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mobileAgentNet: { fontSize: 13, fontWeight: '700', color: COLORS.purple },

  // Mobile détail
  mobileDetailList: { gap: 12 },
  mobileDetailRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  mobileDetailLabel: { flex: 1, fontSize: 14, color: COLORS.text },
  mobileDetailBase: { flex: 1, fontSize: 12, color: COLORS.textMuted, textAlign: 'right', paddingHorizontal: 8 },
  mobileDetailValue: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.text, textAlign: 'right' },

  netCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.purpleLight, borderRadius: 8, padding: 16, marginTop: 12 },
  netLabel: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  netValue: { fontSize: 20, fontWeight: '700', color: COLORS.purple },

  pdfBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, backgroundColor: COLORS.text, borderRadius: 8, padding: 14, marginTop: 16 },
  pdfBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },

  emptyText: { textAlign: 'center', color: COLORS.textMuted, padding: 40 },

  // Pagination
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
});