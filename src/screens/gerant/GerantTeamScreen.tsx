// src/screens/gerant/GerantTeamScreen.tsx
import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Modal, TextInput } from 'react-native';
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
  greenSoft: '#E7F5EC',
  red: '#E74C3C',
  redSoft: '#FBE9E9',
  border: '#E5E5EA',
};

interface Agent {
  id: string;
  full_name: string;
  cash_point: string;
  is_active: boolean;
}

export default function GerantTeamScreen({ navigation }: any) {
  const [loading, setLoading] = useState(true);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [filterCashPoint, setFilterCashPoint] = useState('tous');
  const [filterStatus, setFilterStatus] = useState('tous');

  // Modales
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAgent, setNewAgent] = useState({ fullName: '', email: '', password: '', phone: '', cashPoint: '' });
  const [isCreating, setIsCreating] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  // Dropdowns
  const [showCashPointDropdown, setShowCashPointDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchAgents();
    }, [])
  );

  async function fetchAgents() {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, cash_point, is_active')
      .eq('role', 'agent')
      .order('full_name');

    if (data) {
      setAgents(data);
      if (data.length > 0 && !selectedAgent) {
        setSelectedAgent(data[0]);
      }
    }
    setLoading(false);
  }

  async function toggleAgentStatus(agent: Agent) {
    const { error } = await supabase
      .from('profiles')
      .update({ is_active: !agent.is_active })
      .eq('id', agent.id);

    if (!error) {
      fetchAgents();
      setSelectedAgent({ ...agent, is_active: !agent.is_active });
    }
  }

  async function updateAgentCashPoint(agent: Agent, newCashPoint: string) {
    const { error } = await supabase
      .from('profiles')
      .update({ cash_point: newCashPoint })
      .eq('id', agent.id);

    if (!error) {
      fetchAgents();
      setSelectedAgent({ ...agent, cash_point: newCashPoint });
    }
  }

  async function handleCreateAgent() {
    if (!newAgent.fullName || !newAgent.email || !newAgent.password || !newAgent.cashPoint) {
      setFeedback({ type: 'error', message: 'Veuillez remplir les champs obligatoires.' });
      return;
    }

    setIsCreating(true);
    const { data, error } = await supabase.functions.invoke('create-user', {
      body: {
        email: newAgent.email,
        password: newAgent.password,
        full_name: newAgent.fullName,
        phone: newAgent.phone,
        cash_point: newAgent.cashPoint
      }
    });

    if (error || (data && data.error)) {
      setFeedback({ type: 'error', message: error?.message || data.error });
    } else {
      setFeedback({ type: 'success', message: 'Agent créé avec succès !' });
      setNewAgent({ fullName: '', email: '', password: '', phone: '', cashPoint: '' });
      setShowAddModal(false);
      fetchAgents();
    }
    setIsCreating(false);
  }

  // Filtres
  const uniqueCashPoints = Array.from(new Set(agents.map(a => a.cash_point).filter(Boolean)));
  const filteredAgents = agents.filter(a => {
    if (filterCashPoint !== 'tous' && a.cash_point !== filterCashPoint) return false;
    if (filterStatus === 'actif' && !a.is_active) return false;
    if (filterStatus === 'desactive' && a.is_active) return false;
    return true;
  });

  // Cash points du réseau
  const cashPointStats = uniqueCashPoints.map(cp => {
    const agentsOfCp = agents.filter(a => a.cash_point === cp);
    return {
      name: cp,
      active: agentsOfCp.filter(a => a.is_active).length,
      inactive: agentsOfCp.filter(a => !a.is_active).length
    };
  });

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={COLORS.purple} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* MODALE FEEDBACK */}
      <Modal transparent visible={!!feedback} animationType="fade" onRequestClose={() => setFeedback(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={[styles.modalIconBox, { backgroundColor: feedback?.type === 'success' ? COLORS.greenSoft : COLORS.redSoft }]}>
              <Ionicons name={feedback?.type === 'success' ? 'checkmark-circle' : 'close-circle'} size={32} color={feedback?.type === 'success' ? COLORS.green : COLORS.red} />
            </View>
            <Text style={styles.modalTitle}>{feedback?.type === 'success' ? 'Succès' : 'Erreur'}</Text>
            <Text style={styles.modalMessage}>{feedback?.message}</Text>
            <TouchableOpacity style={styles.modalBtn} onPress={() => setFeedback(null)}>
              <Text style={styles.modalBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODALE CRÉATION AGENT */}
      <Modal transparent visible={showAddModal} animationType="slide" onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: 500, padding: 24 }]}>
            <View style={{ width: '100%', marginBottom: 16 }}>
              <Text style={styles.modalTitle}>Créer un compte agent</Text>
              <Text style={styles.modalMessage}>Remplissez les informations pour créer un nouvel agent.</Text>
            </View>

            <Text style={styles.label}>Nom complet *</Text>
            <TextInput style={styles.input} placeholder="Ex: Bako Andriantsoa" value={newAgent.fullName} onChangeText={v => setNewAgent({ ...newAgent, fullName: v })} />

            <Text style={styles.label}>Email *</Text>
            <TextInput style={styles.input} placeholder="agent@vola.com" keyboardType="email-address" autoCapitalize="none" value={newAgent.email} onChangeText={v => setNewAgent({ ...newAgent, email: v })} />

            <Text style={styles.label}>Mot de passe *</Text>
            <TextInput style={styles.input} placeholder="••••••••" secureTextEntry value={newAgent.password} onChangeText={v => setNewAgent({ ...newAgent, password: v })} />

            <Text style={styles.label}>Téléphone</Text>
            <TextInput style={styles.input} placeholder="034 00 000 00" keyboardType="phone-pad" value={newAgent.phone} onChangeText={v => setNewAgent({ ...newAgent, phone: v })} />

            <Text style={styles.label}>Cash Point *</Text>
            <TextInput style={styles.input} placeholder="Ex: Analakely" value={newAgent.cashPoint} onChangeText={v => setNewAgent({ ...newAgent, cashPoint: v })} />

            <View style={{ flexDirection: 'row', gap: 10, width: '100%', marginTop: 20 }}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.border, flex: 1 }]} onPress={() => setShowAddModal(false)}>
                <Text style={[styles.modalBtnText, { color: COLORS.text }]}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.purple, flex: 1 }]} onPress={handleCreateAgent} disabled={isCreating}>
                {isCreating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.modalBtnText}>Créer</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView contentContainerStyle={styles.body}>
        
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Équipe et cash points</Text>
            <Text style={styles.subtitle}>Créez les comptes agents et gérez leurs affectations.</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)}>
            <Ionicons name="add" size={18} color="#FFF" />
            <Text style={styles.addBtnText}>Créer un compte</Text>
          </TouchableOpacity>
        </View>

        {/* FILTRES */}
        <View style={styles.filtersRow}>
          {/* Filtre Cash Point */}
          <View>
            <TouchableOpacity style={styles.filterBtn} onPress={() => setShowCashPointDropdown(!showCashPointDropdown)}>
              <Ionicons name="wallet-outline" size={14} color={COLORS.text} />
              <Text style={styles.filterText}>{filterCashPoint === 'tous' ? 'Tous les cash points' : filterCashPoint}</Text>
              <Ionicons name="chevron-down" size={14} color={COLORS.textMuted} />
            </TouchableOpacity>
            {showCashPointDropdown && (
              <View style={styles.dropdown}>
                <TouchableOpacity style={styles.dropdownItem} onPress={() => { setFilterCashPoint('tous'); setShowCashPointDropdown(false); }}>
                  <Text style={styles.dropdownText}>Tous les cash points</Text>
                </TouchableOpacity>
                {uniqueCashPoints.map((cp) => (
                  <TouchableOpacity key={cp} style={styles.dropdownItem} onPress={() => { setFilterCashPoint(cp as string); setShowCashPointDropdown(false); }}>
                    <Text style={styles.dropdownText}>{cp}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Filtre Statut */}
          <View>
            <TouchableOpacity style={styles.filterBtn} onPress={() => setShowStatusDropdown(!showStatusDropdown)}>
              <Ionicons name="chevron-down" size={14} color={COLORS.text} />
              <Text style={styles.filterText}>{filterStatus === 'tous' ? 'Tous les statuts' : filterStatus === 'actif' ? 'Actif' : 'Désactivé'}</Text>
            </TouchableOpacity>
            {showStatusDropdown && (
              <View style={styles.dropdown}>
                {['tous', 'actif', 'desactive'].map((s) => (
                  <TouchableOpacity key={s} style={styles.dropdownItem} onPress={() => { setFilterStatus(s); setShowStatusDropdown(false); }}>
                    <Text style={styles.dropdownText}>{s === 'tous' ? 'Tous les statuts' : s === 'actif' ? 'Actif' : 'Désactivé'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* CONTENU PRINCIPAL */}
        <View style={styles.mainRow}>
          {/* LISTE DES AGENTS */}
          <View style={[styles.card, { flex: 2 }]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Comptes agents</Text>
              <Text style={styles.cardLink}>{filteredAgents.length} comptes</Text>
            </View>
            
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { flex: 2, textAlign: 'left' }]}>AGENT</Text>
              <Text style={styles.th}>CASH POINT</Text>
              <Text style={styles.th}>STATUT</Text>
            </View>

            {filteredAgents.map((agent) => (
              <TouchableOpacity key={agent.id} style={[styles.tr, selectedAgent?.id === agent.id && styles.trSelected]} onPress={() => setSelectedAgent(agent)}>
                <Text style={[styles.td, { flex: 2, textAlign: 'left', fontWeight: '600' }]}>{agent.full_name}</Text>
                <Text style={styles.td}>{agent.cash_point || '-'}</Text>
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <View style={[styles.statusBadge, agent.is_active ? styles.statusActive : styles.statusInactive]}>
                    <Text style={[styles.statusText, { color: agent.is_active ? COLORS.green : COLORS.red }]}>
                      {agent.is_active ? 'Actif' : 'Désactivé'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* DÉTAIL AGENT */}
          <View style={[styles.card, { flex: 1 }]}>
            {selectedAgent ? (
              <>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.cardTitle}>{selectedAgent.full_name}</Text>
                    <Text style={styles.cardSubtitle}>Compte agent</Text>
                  </View>
                </View>

                <Text style={styles.sectionTitle}>Cash point affecté</Text>
                <View style={styles.cashPointDisplay}>
                  <Text style={styles.cashPointText}>{selectedAgent.cash_point || 'Non défini'}</Text>
                </View>

                <Text style={styles.helperText}>Accès limité à son cash point, ses rapports et sa paie.</Text>

                <View style={styles.actions}>
                  <TouchableOpacity 
                    style={[styles.actionBtn, styles.actionBtnValidate]} 
                    onPress={() => toggleAgentStatus(selectedAgent)}
                  >
                    <Text style={styles.actionBtnValidateText}>
                      {selectedAgent.is_active ? 'Désactiver' : 'Activer'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <Text style={styles.emptyText}>Sélectionnez un agent.</Text>
            )}
          </View>
        </View>

        {/* CASH POINTS DU RÉSEAU */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Cash points du réseau</Text>
            <Text style={styles.cardLink}>{cashPointStats.length} cash points</Text>
          </View>
          
          <View style={styles.cpGrid}>
            {cashPointStats.map((cp) => (
              <View key={cp.name} style={styles.cpCard}>
                <Text style={styles.cpCardTitle}>{cp.name}</Text>
                <Text style={styles.cpCardSub}>
                  {cp.active} agent(s) actif(s)
                  {cp.inactive > 0 ? ` · ${cp.inactive} désactivé(s)` : ''}
                </Text>
              </View>
            ))}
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
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.text, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },

  filtersRow: { flexDirection: 'row', gap: 12, zIndex: 10 },
  filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.card, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, paddingVertical: 10, paddingHorizontal: 16 },
  filterText: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  dropdown: { position: 'absolute', top: 45, left: 0, backgroundColor: COLORS.card, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, minWidth: 220, zIndex: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8 },
  dropdownItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  dropdownText: { fontSize: 13, color: COLORS.text },

  mainRow: { flexDirection: 'row', gap: 16 },
  card: { backgroundColor: COLORS.card, borderRadius: 12, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cardSubtitle: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  cardLink: { fontSize: 13, color: COLORS.purple, fontWeight: '600' },

  tableHeader: { flexDirection: 'row', backgroundColor: '#F8F7F4', padding: 8, borderRadius: 6, marginBottom: 4 },
  th: { flex: 1, fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textAlign: 'right', textTransform: 'uppercase' },
  tr: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8F7F4', alignItems: 'center' },
  trSelected: { backgroundColor: '#F8F7F4' },
  td: { flex: 1, fontSize: 13, color: COLORS.text, textAlign: 'right' },

  statusBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  statusActive: { backgroundColor: COLORS.greenSoft },
  statusInactive: { backgroundColor: COLORS.redSoft },
  statusText: { fontSize: 10, fontWeight: '700' },

  sectionTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase', marginBottom: 8 },
  cashPointDisplay: { backgroundColor: '#F8F7F4', padding: 12, borderRadius: 8, marginBottom: 8 },
  cashPointText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  helperText: { fontSize: 12, color: COLORS.textMuted, marginBottom: 16 },

  actions: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, padding: 12, borderRadius: 8, alignItems: 'center' },
  actionBtnValidate: { backgroundColor: COLORS.purple },
  actionBtnValidateText: { color: '#FFF', fontWeight: '700', fontSize: 13 },

  emptyText: { textAlign: 'center', color: COLORS.textMuted, padding: 20 },

  cpGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cpCard: { flex: 1, minWidth: 200, backgroundColor: '#F8F7F4', borderRadius: 8, padding: 16 },
  cpCardTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  cpCardSub: { fontSize: 12, color: COLORS.textMuted },

  // Modale
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: COLORS.card, borderRadius: 16, padding: 30, width: '100%', maxWidth: 400, alignItems: 'center' },
  modalIconBox: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 10 },
  modalMessage: { fontSize: 14, color: COLORS.textMuted, marginBottom: 20 },
  modalBtn: { width: '100%', padding: 15, borderRadius: 8, alignItems: 'center', backgroundColor: COLORS.purple },
  modalBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4, width: '100%', marginTop: 10 },
  input: { backgroundColor: '#F8F7F4', borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 12, fontSize: 14, color: COLORS.text, width: '100%' },
});