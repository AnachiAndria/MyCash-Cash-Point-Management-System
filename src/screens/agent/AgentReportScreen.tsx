// src/screens/agent/AgentReportScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, ActivityIndicator, Modal, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

interface DBProduct {
  id: number;
  name: string;
  selling_price: number;
  category: string;
}

interface ProductForm {
  product_id: number;
  initial_stock: string;
  added_quantity: string;
  returned_quantity: string;
}

const MOBILE_MONEY_OPERATORS = [
  { key: 'OM', label: 'Orange Money', color: colors.amber, bg: colors.amberSoft },
  { key: 'MVOLA', label: 'Mvola', color: colors.jade, bg: colors.jadeSoft },
  { key: 'AM', label: 'Airtel Money', color: colors.red, bg: colors.redSoft },
];

const TABS = ['Produits', 'Mobile money', 'Caisse'];
const BILLETS = [20000, 10000, 5000, 2000, 1000, 500, 200, 100];

export default function AgentReportScreen({ profile, navigation }: { profile: any, navigation: any }) {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;
  const isMobile = !isDesktop;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState('Produits');

  const [dbProducts, setDbProducts] = useState<DBProduct[]>([]);
  const [productsForm, setProductsForm] = useState<Record<number, ProductForm>>({});

  const [mmData, setMmData] = useState<Record<string, { depot: string, retrait: string }>>({
    OM: { depot: '', retrait: '' },
    MVOLA: { depot: '', retrait: '' },
    AM: { depot: '', retrait: '' },
  });

  const [billets, setBillets] = useState<Record<number, string>>({
    20000: '', 10000: '', 5000: '', 2000: '', 1000: '', 500: '', 200: '', 100: ''
  });

  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState<'success' | 'error'>('success');
  const [modalMessage, setModalMessage] = useState('');

  // Vérification rapport déjà envoyé aujourd'hui
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [todayReport, setTodayReport] = useState<any>(null);

  // Recharge à chaque focus de l'écran (après navigation, actualisation, reconnexion)
  useFocusEffect(
    useCallback(() => {
      loadScreen();
    }, [profile?.id])
  );

  async function loadScreen() {
    setLoading(true);
    try {
      await Promise.all([fetchProducts(), checkTodayReport()]);
    } finally {
      setLoading(false);
    }
  }

  async function fetchProducts() {
    const { data } = await supabase.from('products').select('*');
    if (data) {
      setDbProducts(data);
      const initialForm: Record<number, ProductForm> = {};
      data.forEach((p) => {
        initialForm[p.id] = { product_id: p.id, initial_stock: '', added_quantity: '', returned_quantity: '' };
      });
      setProductsForm(initialForm);
    }
  }

  async function checkTodayReport() {
    if (!profile?.id) return;
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('reports')
      .select('id, date, status, cash_variance')
      .eq('agent_id', profile.id)
      .eq('date', today)
      .maybeSingle();

    if (data) {
      setAlreadySubmitted(true);
      setTodayReport(data);
    } else {
      setAlreadySubmitted(false);
      setTodayReport(null);
    }
  }

  const totalEspeces = Object.entries(billets).reduce((total, [coupure, quantite]) => {
    return total + (Number(coupure) * (Number(quantite) || 0));
  }, 0);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setModalType(type);
    setModalMessage(message);
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!profile?.id) return showFeedback('error', 'Profil agent introuvable.');

    setSubmitting(true);

    const productsPayload = Object.values(productsForm)
      .filter(p => p.initial_stock !== '' || p.added_quantity !== '' || p.returned_quantity !== '')
      .map(p => ({
        product_id: p.product_id,
        initial_stock: Number(p.initial_stock) || 0,
        added_quantity: Number(p.added_quantity) || 0,
        returned_quantity: Number(p.returned_quantity) || 0,
      }));

    const mobileMoneyPayload: any[] = [];
    Object.keys(mmData).forEach((operator) => {
      const { depot, retrait } = mmData[operator];
      if (depot) mobileMoneyPayload.push({ operator, operation_type: 'depot', amount: Number(depot) });
      if (retrait) mobileMoneyPayload.push({ operator, operation_type: 'retrait', amount: Number(retrait) });
    });

    const cashBreakdown: Record<string, number> = {};
    Object.entries(billets).forEach(([coupure, qty]) => {
      const n = Number(qty) || 0;
      if (n > 0) cashBreakdown[coupure] = n;
    });

    const payload = {
      agent_id: profile.id,
      date: new Date().toISOString().split('T')[0],
      products: productsPayload,
      mobile_money: mobileMoneyPayload,
      counted_cash: totalEspeces,
      transfer_cash_1: totalEspeces,
      transfer_cash_2: 0,
      cash_breakdown: cashBreakdown,
    };

    const { data, error } = await supabase.functions.invoke('calculate-report', { body: payload });

    setSubmitting(false);

    if (error) {
      const errorBody = error.name === 'FunctionsHttpError' ? await error.context?.json?.() : null;
      const message = errorBody?.error || error.message;
      if (message.includes('déjà été envoyé') || message.includes('duplicate')) {
        setAlreadySubmitted(true);
        showFeedback('error', 'Un rapport a déjà été envoyé aujourd\'hui.');
      } else {
        showFeedback('error', message);
      }
    } else if (data?.error) {
      showFeedback('error', data.error);
    } else {
      showFeedback('success', `Rapport envoyé ! Écart de caisse: ${data.cash_variance} Ar`);
      setBillets({ 20000: '', 10000: '', 5000: '', 2000: '', 1000: '', 500: '', 200: '', 100: '' });
      setProductsForm(Object.fromEntries(Object.keys(productsForm).map(k => [k, { product_id: Number(k), initial_stock: '', added_quantity: '', returned_quantity: '' }])));
      setMmData({ OM: { depot: '', retrait: '' }, MVOLA: { depot: '', retrait: '' }, AM: { depot: '', retrait: '' } });
      setAlreadySubmitted(true);
    }
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    if (modalType === 'success' && navigation) {
      navigation.navigate('Accueil');
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;
  }

  // 🔒 ÉCRAN BLOQUANT : rapport déjà envoyé aujourd'hui
  if (alreadySubmitted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={[styles.center, { padding: 24 }]}>
          <Feather name="check-circle" size={56} color={colors.jade} />
          <Text style={[styles.pageTitle, { marginTop: 16, textAlign: 'center' }]}>
            Rapport déjà envoyé aujourd'hui
          </Text>
          <Text style={[styles.pageSub, { textAlign: 'center', marginBottom: 24, fontSize: 14 }]}>
            Vous avez déjà transmis votre rapport pour le {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.
            {'\n'}Vous pourrez en envoyer un nouveau demain.
          </Text>
          {todayReport && (
            <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, marginBottom: 24, width: '100%', maxWidth: 400, borderWidth: 1, borderColor: colors.border }}>
              <Text style={{ fontSize: 12, color: colors.textMuted, marginBottom: 4 }}>Statut du rapport</Text>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textDark, textTransform: 'capitalize' }}>
                {todayReport.status === 'valide' ? 'Validé' : todayReport.status === 'ecart' ? 'Écart signalé' : 'En attente de validation'}
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={[styles.submitBtn, { paddingHorizontal: 24 }]}
            onPress={() => navigation?.navigate('Accueil')}
          >
            <Feather name="home" size={16} color={colors.textOnDark} />
            <Text style={styles.submitBtnText}>Retour à l'accueil</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Modal transparent visible={modalVisible} animationType="fade" onRequestClose={handleCloseModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Feather
              name={modalType === 'success' ? 'check-circle' : 'x-circle'}
              size={44}
              color={modalType === 'success' ? colors.jade : colors.red}
              style={{ marginBottom: 14 }}
            />
            <Text style={styles.modalTitle}>{modalType === 'success' ? 'Succès' : 'Erreur'}</Text>
            <Text style={styles.modalMessage}>{modalMessage}</Text>
            <TouchableOpacity style={[styles.modalBtn, modalType === 'success' ? styles.modalBtnSuccess : styles.modalBtnError]} onPress={handleCloseModal}>
              <Text style={[styles.modalBtnText, modalType === 'error' && { color: colors.textOnDark }]}>
                {modalType === 'success' ? 'Retour à l\'accueil' : 'Fermer'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={[styles.topBar, isMobile && styles.topBarMobile]}>
        <Text style={styles.breadcrumb}>Espace agent  /  Rapport</Text>
        <View style={styles.topBarRight}>
          <Feather name="map-pin" size={14} color={colors.violet} />
          <Text style={styles.topBarCashPoint} numberOfLines={1}>Cash point {profile?.cash_point || '—'}</Text>
        </View>
      </View>

      <View style={[styles.pageHeader, isMobile && styles.pageHeaderMobile]}>
        <Text style={styles.eyebrow}>RAPPORT JOURNALIER  /  SAISIE</Text>
        <Text style={[styles.pageTitle, isMobile && { fontSize: 24 }]}>Saisie du rapport</Text>
        <Text style={styles.pageSub}>
          {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} · Cash point {profile?.cash_point}
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {TABS.map((t) => (
            <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabOn]} onPress={() => setTab(t)}>
              <Text style={[styles.tabText, tab === t && styles.tabTextOn]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={[styles.contentRow, isMobile && styles.contentRowMobile]}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.body}>
          {tab === 'Produits' && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Produits et recharges</Text>
              </View>
              {dbProducts.map((p) => (
                <View key={p.id} style={[styles.fieldRow, isMobile && styles.fieldRowMobile]}>
                  <View style={[styles.fieldCol, isMobile && { flex: undefined }]}>
                    <Text style={styles.fieldLabel}>Produit</Text>
                    <View style={styles.readonlyBox}><Text style={styles.readonlyText}>{p.name}</Text></View>
                  </View>

                  {isMobile ? (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.fieldLabel}>Quantité</Text>
                        <TextInput
                          style={styles.box}
                          keyboardType="numeric"
                          placeholder="0"
                          value={productsForm[p.id]?.initial_stock}
                          onChangeText={(v) => setProductsForm({ ...productsForm, [p.id]: { ...productsForm[p.id], initial_stock: v } })}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.fieldLabel}>Rajout</Text>
                        <TextInput
                          style={styles.box}
                          keyboardType="numeric"
                          placeholder="0"
                          value={productsForm[p.id]?.added_quantity}
                          onChangeText={(v) => setProductsForm({ ...productsForm, [p.id]: { ...productsForm[p.id], added_quantity: v } })}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.fieldLabel}>Retour</Text>
                        <TextInput
                          style={styles.box}
                          keyboardType="numeric"
                          placeholder="0"
                          value={productsForm[p.id]?.returned_quantity}
                          onChangeText={(v) => setProductsForm({ ...productsForm, [p.id]: { ...productsForm[p.id], returned_quantity: v } })}
                        />
                      </View>
                    </View>
                  ) : (
                    <>
                      <View style={styles.fieldCol}>
                        <Text style={styles.fieldLabel}>Quantité</Text>
                        <TextInput
                          style={styles.box}
                          keyboardType="numeric"
                          placeholder="0"
                          value={productsForm[p.id]?.initial_stock}
                          onChangeText={(v) => setProductsForm({ ...productsForm, [p.id]: { ...productsForm[p.id], initial_stock: v } })}
                        />
                      </View>
                      <View style={styles.fieldCol}>
                        <Text style={styles.fieldLabel}>Rajout</Text>
                        <TextInput
                          style={styles.box}
                          keyboardType="numeric"
                          placeholder="0"
                          value={productsForm[p.id]?.added_quantity}
                          onChangeText={(v) => setProductsForm({ ...productsForm, [p.id]: { ...productsForm[p.id], added_quantity: v } })}
                        />
                      </View>
                      <View style={styles.fieldCol}>
                        <Text style={styles.fieldLabel}>Retour</Text>
                        <TextInput
                          style={styles.box}
                          keyboardType="numeric"
                          placeholder="0"
                          value={productsForm[p.id]?.returned_quantity}
                          onChangeText={(v) => setProductsForm({ ...productsForm, [p.id]: { ...productsForm[p.id], returned_quantity: v } })}
                        />
                      </View>
                    </>
                  )}
                </View>
              ))}
            </View>
          )}

          {tab === 'Mobile money' && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Mobile money</Text>
              </View>
              {MOBILE_MONEY_OPERATORS.map((op) => (
                <View key={op.key} style={[styles.fieldRow, isMobile && styles.fieldRowMobile]}>
                  <View style={[styles.fieldCol, isMobile && { flex: undefined }]}>
                    <Text style={styles.fieldLabel}>Opérateur</Text>
                    <View style={styles.readonlyBox}><Text style={styles.readonlyText}>{op.label}</Text></View>
                  </View>

                  {isMobile ? (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.fieldLabel}>Dépôt</Text>
                        <TextInput
                          style={styles.box}
                          keyboardType="numeric"
                          placeholder="0"
                          value={mmData[op.key]?.depot}
                          onChangeText={(v) => setMmData({ ...mmData, [op.key]: { ...mmData[op.key], depot: v } })}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.fieldLabel}>Retrait</Text>
                        <TextInput
                          style={styles.box}
                          keyboardType="numeric"
                          placeholder="0"
                          value={mmData[op.key]?.retrait}
                          onChangeText={(v) => setMmData({ ...mmData, [op.key]: { ...mmData[op.key], retrait: v } })}
                        />
                      </View>
                    </View>
                  ) : (
                    <>
                      <View style={styles.fieldCol}>
                        <Text style={styles.fieldLabel}>Dépôt</Text>
                        <TextInput
                          style={styles.box}
                          keyboardType="numeric"
                          placeholder="0"
                          value={mmData[op.key]?.depot}
                          onChangeText={(v) => setMmData({ ...mmData, [op.key]: { ...mmData[op.key], depot: v } })}
                        />
                      </View>
                      <View style={styles.fieldCol}>
                        <Text style={styles.fieldLabel}>Retrait</Text>
                        <TextInput
                          style={styles.box}
                          keyboardType="numeric"
                          placeholder="0"
                          value={mmData[op.key]?.retrait}
                          onChangeText={(v) => setMmData({ ...mmData, [op.key]: { ...mmData[op.key], retrait: v } })}
                        />
                      </View>
                    </>
                  )}
                </View>
              ))}
            </View>
          )}

          {tab === 'Caisse' && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Mouvements de caisse</Text>
              </View>
              {BILLETS.map((coupure) => (
                <View key={coupure} style={styles.billetRow}>
                  <Text style={[styles.billetLabel, isMobile && { fontSize: 13 }]}>Billet de {coupure.toLocaleString('fr-FR')} Ar</Text>
                  <View style={styles.billetInputContainer}>
                    <TextInput
                      style={styles.billetInput}
                      keyboardType="numeric"
                      placeholder="0"
                      value={billets[coupure]}
                      onChangeText={(v) => setBillets({ ...billets, [coupure]: v })}
                    />
                    <Text style={styles.billetTotal}>= {((Number(billets[coupure]) || 0) * coupure).toLocaleString('fr-FR')} Ar</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={[styles.sidePanel, isMobile && styles.sidePanelMobile]}>
          <Text style={styles.sideTitle}>Clôture du rapport</Text>
          <Text style={styles.sideLabel}>Espèces comptées</Text>
          <View style={styles.sideAmountBox}>
            <Text style={styles.sideAmountText}>{totalEspeces.toLocaleString('fr-FR')} Ar</Text>
          </View>
          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={submitting}>
            {submitting
              ? <ActivityIndicator color={colors.textOnDark} />
              : (<>
                  <Text style={styles.submitBtnText}>Envoyer le rapport</Text>
                  <Feather name="arrow-right" size={15} color={colors.textOnDark} />
                </>)}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream },

  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingVertical: 16, backgroundColor: colors.card,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  topBarMobile: { flexDirection: 'column', alignItems: 'flex-start', gap: 6, paddingHorizontal: 16, paddingVertical: 12 },
  breadcrumb: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  topBarCashPoint: { fontSize: 13, fontWeight: '700', color: colors.textDark },

  pageHeader: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 4 },
  pageHeaderMobile: { paddingHorizontal: 16, paddingTop: 16 },
  eyebrow: { fontSize: 11, fontWeight: '700', color: colors.violet, letterSpacing: 0.4 },
  pageTitle: { fontSize: 30, fontWeight: '800', color: colors.textDark, marginTop: 2 },
  pageSub: { fontSize: 13, color: colors.textMuted, marginTop: 4, marginBottom: 16 },

  tabs: { flexDirection: 'row', gap: 8, paddingRight: 16 },
  tab: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  tabOn: { backgroundColor: colors.violet, borderColor: colors.violet },
  tabText: { fontSize: 13, fontWeight: '700', color: colors.textDark },
  tabTextOn: { color: colors.textOnDark },

  contentRow: { flex: 1, flexDirection: 'row', gap: 16, paddingHorizontal: 24, paddingBottom: 24 },
  contentRowMobile: { flexDirection: 'column', paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  body: { gap: 16, paddingVertical: 16 },

  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 20, borderWidth: 1, borderColor: colors.border, gap: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.textDark },

  fieldRow: { flexDirection: 'row', gap: 14 },
  fieldRowMobile: { flexDirection: 'column', gap: 8 },
  fieldCol: { flex: 1 },
  fieldLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  readonlyBox: { backgroundColor: colors.border, borderRadius: radius.sm, padding: 12 },
  readonlyText: { fontSize: 14, fontWeight: '700', color: colors.textDark },
  box: { backgroundColor: colors.cream, borderRadius: radius.sm, padding: 12, fontSize: 14, fontWeight: '700', color: colors.textDark },

  billetRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billetLabel: { fontSize: 14, fontWeight: '500', color: colors.textDark },
  billetInputContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  billetInput: { width: 70, textAlign: 'center', backgroundColor: colors.cream, borderRadius: radius.sm, padding: 8, fontSize: 14, fontWeight: '700', color: colors.textDark },
  billetTotal: { fontSize: 12, color: colors.textMuted, width: 90, textAlign: 'right' },

  sidePanel: { width: 280, backgroundColor: colors.card, borderRadius: radius.xl, padding: 20, borderWidth: 1, borderColor: colors.border, height: 'fit-content' as any, marginTop: 16 },
  sidePanelMobile: { width: '100%', marginTop: 0 },
  sideTitle: { fontSize: 16, fontWeight: '700', color: colors.textDark, marginBottom: 16 },
  sideLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  sideAmountBox: { backgroundColor: colors.cream, borderRadius: radius.sm, padding: 14, marginBottom: 18 },
  sideAmountText: { fontSize: 18, fontWeight: '800', color: colors.textDark },
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: colors.violet, borderRadius: radius.md, paddingVertical: 14,
  },
  submitBtnText: { color: colors.textOnDark, fontWeight: '700', fontSize: 14 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 30, width: '100%', maxWidth: 400, alignItems: 'center' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: colors.textDark, marginBottom: 10 },
  modalMessage: { fontSize: 14, color: colors.textMuted, textAlign: 'center', marginBottom: 20 },
  modalBtn: { width: '100%', padding: 15, borderRadius: radius.md, alignItems: 'center' },
  modalBtnSuccess: { backgroundColor: colors.jade },
  modalBtnError: { backgroundColor: colors.red },
  modalBtnText: { color: colors.ink, fontWeight: '700', fontSize: 15 },
});