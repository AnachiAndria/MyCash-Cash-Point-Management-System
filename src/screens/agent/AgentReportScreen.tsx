// src/screens/agent/AgentReportScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, ActivityIndicator, Alert } from 'react-native';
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

// Les coupures de billets à Madagascar (du plus grand au plus petit)
const BILLETS = [20000, 10000, 5000, 2000, 1000, 500, 200, 100];

export default function AgentReportScreen({ profile }: { profile: any }) {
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

  // On stocke le nombre de billets pour chaque coupure
  const [billets, setBillets] = useState<Record<number, string>>({
    20000: '', 10000: '', 5000: '', 2000: '', 1000: '', 500: '', 200: '', 100: ''
  });
  
  const [transferCash, setTransferCash] = useState('');

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts() {
    setLoading(true);
    const { data, error } = await supabase.from('products').select('*');
    if (data) {
      setDbProducts(data);
      const initialForm: Record<number, ProductForm> = {};
      data.forEach((p) => {
        initialForm[p.id] = { product_id: p.id, initial_stock: '', added_quantity: '', returned_quantity: '' };
      });
      setProductsForm(initialForm);
    }
    setLoading(false);
  }

  // Calcul automatique du total des espèces comptées
  const totalEspeces = Object.entries(billets).reduce((total, [coupure, quantite]) => {
    return total + (Number(coupure) * (Number(quantite) || 0));
  }, 0);

  const handleSubmit = async () => {
    if (!profile?.id) return Alert.alert('Erreur', 'Profil agent introuvable.');
    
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

    const payload = {
      agent_id: profile.id,
      date: new Date().toISOString().split('T')[0],
      products: productsPayload,
      mobile_money: mobileMoneyPayload,
      counted_cash: totalEspeces, // On envoie le total calculé
      transfer_cash_1: Number(transferCash) || 0,
      transfer_cash_2: 0,
    };

    const { data, error } = await supabase.functions.invoke('calculate-report', {
      body: payload
    });

    setSubmitting(false);

    if (error) {
      Alert.alert('Erreur', error.message);
    } else if (data?.error) {
      Alert.alert('Erreur de calcul', data.error);
    } else {
      Alert.alert('Succès', `Rapport envoyé ! Écart de caisse: ${data.cash_variance} Ar`);
      setBillets({ 20000: '', 10000: '', 5000: '', 2000: '', 1000: '', 500: '', 200: '', 100: '' });
      setTransferCash('');
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.jade} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.headerTitle}>Rapport du jour</Text>
          <Text style={styles.headerSub}>{new Date().toLocaleDateString('fr-FR')} · {profile?.cash_point}</Text>
        </View>

        <View style={styles.tabs}>
          {TABS.map((t) => (
            <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabOn]} onPress={() => setTab(t)}>
              <Text style={[styles.tabText, tab === t && styles.tabTextOn]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        
        {tab === 'Produits' && (
          <>
            <Text style={styles.sectionTitle}>Saisie des produits</Text>
            {dbProducts.map((p) => (
              <View key={p.id} style={styles.productRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{p.name}</Text>
                  <Text style={styles.rowSub}>{p.category} · PV: {p.selling_price} Ar</Text>
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Stock</Text>
                  <TextInput style={styles.qtyInput} keyboardType="numeric" placeholder="0" value={productsForm[p.id]?.initial_stock} onChangeText={(v) => setProductsForm({ ...productsForm, [p.id]: { ...productsForm[p.id], initial_stock: v } })} />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Rajout</Text>
                  <TextInput style={styles.qtyInput} keyboardType="numeric" placeholder="0" value={productsForm[p.id]?.added_quantity} onChangeText={(v) => setProductsForm({ ...productsForm, [p.id]: { ...productsForm[p.id], added_quantity: v } })} />
                </View>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Retour</Text>
                  <TextInput style={styles.qtyInput} keyboardType="numeric" placeholder="0" value={productsForm[p.id]?.returned_quantity} onChangeText={(v) => setProductsForm({ ...productsForm, [p.id]: { ...productsForm[p.id], returned_quantity: v } })} />
                </View>
              </View>
            ))}
          </>
        )}

        {tab === 'Mobile money' && (
          <>
            <Text style={styles.sectionTitle}>Opérations Mobile Money</Text>
            {MOBILE_MONEY_OPERATORS.map((op) => (
              <View key={op.key} style={styles.mmCard}>
                <View style={[styles.badgeCircle, { backgroundColor: op.bg }]}>
                  <Text style={{ color: op.color, fontWeight: '700', fontSize: 10 }}>{op.key}</Text>
                </View>
                <Text style={[styles.rowTitle, { flex: 1 }]}>{op.label}</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View>
                    <Text style={styles.inputLabel}>Dépôt</Text>
                    <TextInput style={[styles.qtyInput, { width: 90 }]} keyboardType="numeric" placeholder="0" value={mmData[op.key]?.depot} onChangeText={(v) => setMmData({ ...mmData, [op.key]: { ...mmData[op.key], depot: v } })} />
                  </View>
                  <View>
                    <Text style={styles.inputLabel}>Retrait</Text>
                    <TextInput style={[styles.qtyInput, { width: 90 }]} keyboardType="numeric" placeholder="0" value={mmData[op.key]?.retrait} onChangeText={(v) => setMmData({ ...mmData, [op.key]: { ...mmData[op.key], retrait: v } })} />
                  </View>
                </View>
              </View>
            ))}
          </>
        )}

        {tab === 'Caisse' && (
          <>
            <Text style={styles.sectionTitle}>Détail des espèces comptées</Text>
            
            {/* GRILLE DES BILLETS */}
            {BILLETS.map((coupure) => (
              <View key={coupure} style={styles.billetRow}>
                <Text style={styles.billetLabel}>Billet de {coupure.toLocaleString('fr-FR')} Ar</Text>
                <View style={styles.billetInputContainer}>
                  <TextInput 
                    style={styles.billetInput} 
                    keyboardType="numeric" 
                    placeholder="0"
                    value={billets[coupure]}
                    onChangeText={(v) => setBillets({ ...billets, [coupure]: v })}
                  />
                  <Text style={styles.billetTotal}>
                    = {(Number(billets[coupure]) || 0) * coupure} Ar
                  </Text>
                </View>
              </View>
            ))}

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Espèces Comptées</Text>
              <Text style={styles.totalValue}>{totalEspeces.toLocaleString('fr-FR')} Ar</Text>
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Versement au gérant</Text>
            <View style={styles.caisseRow}>
              <Text style={styles.rowTitle}>Montant à verser</Text>
              <TextInput style={styles.caisseInput} keyboardType="numeric" placeholder="0" value={transferCash} onChangeText={setTransferCash} />
            </View>
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.btnPrimary} onPress={handleSubmit} disabled={submitting}>
          {submitting ? <ActivityIndicator color={colors.ink} /> : <Text style={styles.btnPrimaryText}>Envoyer le rapport</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream },
  header: { backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border, padding: 20, paddingBottom: 12 },
  headerTitle: { fontWeight: '700', fontSize: 17, color: colors.textDark },
  headerSub: { fontSize: 12, color: colors.textMuted },
  tabs: { flexDirection: 'row', backgroundColor: colors.borderLight, padding: 4, borderRadius: 11, gap: 6 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9 },
  tabOn: { backgroundColor: colors.ink },
  tabText: { fontSize: 12, fontWeight: '700', color: '#53615B' },
  tabTextOn: { color: colors.textOnDark },
  body: { padding: 20, gap: 8 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase', marginBottom: 8 },
  productRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 12, gap: 6 },
  rowTitle: { fontWeight: '600', fontSize: 13, color: colors.textDark },
  rowSub: { fontSize: 11, color: colors.textMuted },
  inputGroup: { alignItems: 'center' },
  inputLabel: { fontSize: 10, color: colors.textMuted, marginBottom: 2 },
  qtyInput: { width: 50, textAlign: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 6, padding: 6, fontSize: 13, backgroundColor: colors.cream },
  mmCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 12, gap: 12, marginBottom: 10 },
  badgeCircle: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  
  // Styles pour les billets
  billetRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, marginBottom: 8 },
  billetLabel: { fontSize: 14, fontWeight: '500', color: colors.textDark },
  billetInputContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  billetInput: { width: 60, textAlign: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 6, fontSize: 14, backgroundColor: colors.cream },
  billetTotal: { fontSize: 12, color: colors.textMuted, width: 80, textAlign: 'right' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.inkLight, borderRadius: radius.lg, padding: 16, marginTop: 10, marginBottom: 10 },
  totalLabel: { fontSize: 15, fontWeight: '700', color: colors.textOnDark },
  totalValue: { fontSize: 18, fontWeight: '700', color: colors.jade },

  caisseRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: 16, marginBottom: 10 },
  caisseInput: { width: 120, textAlign: 'right', borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 8, fontSize: 14, fontWeight: 'bold' },
  footer: { padding: 20, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border },
  btnPrimary: { backgroundColor: colors.jade, borderRadius: radius.md, padding: 16, alignItems: 'center' },
  btnPrimaryText: { color: colors.ink, fontWeight: '700', fontSize: 15 },
});