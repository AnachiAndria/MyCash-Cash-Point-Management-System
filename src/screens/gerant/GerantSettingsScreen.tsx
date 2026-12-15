// src/screens/gerant/GerantSettingsScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Modal, TextInput, Alert, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';
import ConfirmModal from '../../components/ConfirmModal';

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

const TABS = ['Produits et tarifs', 'Bonus mobile money', 'Taux de paie'];
const PRODUCTS_PAGE_SIZE = 10;

export default function GerantSettingsScreen({ navigation }: any) {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;
  const isMobile = !isDesktop;

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Produits et tarifs');
  const [products, setProducts] = useState<any[]>([]);
  const [bonusScales, setBonusScales] = useState<any[]>([]);
  const [payrollSettings, setPayrollSettings] = useState<any>(null);
  const [selectedOperator, setSelectedOperator] = useState<'MVOLA' | 'OM' | 'AM'>('MVOLA');
  const [selectedOperation, setSelectedOperation] = useState<'depot' | 'retrait' | 'cash'>('depot');

  // Pagination produits
  const [productsPage, setProductsPage] = useState(1);

  // Modales
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', purchase_price: '', selling_price: '', category: 'recharge' });
  const [showBonusModal, setShowBonusModal] = useState(false);
  const [newBonus, setNewBonus] = useState({ min_amount: '', max_amount: '', bonus_amount: '' });
  const [editingBonus, setEditingBonus] = useState<any>(null);
  const [showPayrollModal, setShowPayrollModal] = useState(false);
  const [payrollForm, setPayrollForm] = useState({ daily_salary: 0, daily_meal: 0, prime_per_unit: 0 });
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  // Déconnexion
  const [isLogoutModalVisible, setLogoutModalVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  async function fetchData() {
    setLoading(true);

    const { data: prodData } = await supabase.from('products').select('*').order('name');
    setProducts(prodData || []);

    const { data: bonusData } = await supabase.from('bonus_scales').select('*').order('min_amount');
    setBonusScales(bonusData || []);

    const { data: payrollData } = await supabase.from('payroll_settings').select('*').single();
    setPayrollSettings(payrollData);
    if (payrollData) {
      setPayrollForm({
        daily_salary: payrollData.daily_salary,
        daily_meal: payrollData.daily_meal,
        prime_per_unit: payrollData.prime_per_unit
      });
    }

    setLoading(false);
  }

  // Pagination des produits
  const totalProductPages = Math.max(1, Math.ceil(products.length / PRODUCTS_PAGE_SIZE));
  const startProductIndex = (productsPage - 1) * PRODUCTS_PAGE_SIZE;
  const paginatedProducts = products.slice(startProductIndex, startProductIndex + PRODUCTS_PAGE_SIZE);

  useEffect(() => {
    if (productsPage > totalProductPages) setProductsPage(totalProductPages);
  }, [totalProductPages]);

  useEffect(() => {
    setProductsPage(1);
  }, [activeTab]);

  async function handleAddProduct() {
    const missingFields = [];
    if (!newProduct.name) missingFields.push('Nom du produit');
    if (!newProduct.purchase_price) missingFields.push('Prix d\'achat');
    if (!newProduct.selling_price) missingFields.push('Prix de vente');

    if (missingFields.length > 0) {
      setFeedback({ type: 'error', message: `Veuillez remplir : ${missingFields.join(', ')}` });
      return;
    }

    const { error } = await supabase.from('products').insert({
      name: newProduct.name,
      code: newProduct.name,
      category: newProduct.category,
      purchase_price: Number(newProduct.purchase_price) || 0,
      selling_price: Number(newProduct.selling_price) || 0,
      unit: 'unité'
    });

    if (error) {
      setFeedback({ type: 'error', message: error.message });
    } else {
      setFeedback({ type: 'success', message: 'Produit ajouté !' });
      setShowAddProductModal(false);
      setNewProduct({ name: '', purchase_price: '', selling_price: '', category: 'recharge' });
      fetchData();
    }
  }

  async function handleAddBonus() {
    if (!newBonus.min_amount || !newBonus.max_amount || !newBonus.bonus_amount) {
      setFeedback({ type: 'error', message: 'Veuillez remplir tous les champs.' });
      return;
    }

    const { error } = await supabase.from('bonus_scales').insert({
      operator: selectedOperator,
      operation_type: selectedOperation,
      min_amount: Number(newBonus.min_amount),
      max_amount: Number(newBonus.max_amount),
      bonus_amount: Number(newBonus.bonus_amount)
    });

    if (error) {
      setFeedback({ type: 'error', message: error.message });
    } else {
      setNewBonus({ min_amount: '', max_amount: '', bonus_amount: '' });
      await fetchData();
      setFeedback({ type: 'success', message: 'Barème ajouté !' });
    }
  }

  async function handleUpdateBonus() {
    if (!editingBonus) return;

    const { error } = await supabase
      .from('bonus_scales')
      .update({
        min_amount: Number(newBonus.min_amount),
        max_amount: Number(newBonus.max_amount),
        bonus_amount: Number(newBonus.bonus_amount)
      })
      .eq('id', editingBonus.id);

    if (error) {
      setFeedback({ type: 'error', message: error.message });
    } else {
      setEditingBonus(null);
      setNewBonus({ min_amount: '', max_amount: '', bonus_amount: '' });
      await fetchData();
      setFeedback({ type: 'success', message: 'Barème modifié !' });
    }
  }

  async function handleDeleteBonus(id: number) {
    Alert.alert(
      "Supprimer le barème",
      "Voulez-vous vraiment supprimer ce barème ?",
      [
        { text: "Annuler", style: "cancel" },
        { 
          text: "Supprimer", 
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase.from('bonus_scales').delete().eq('id', id);
            if (error) {
              setFeedback({ type: 'error', message: error.message });
            } else {
              await fetchData();
              setFeedback({ type: 'success', message: 'Barème supprimé !' });
            }
          }
        }
      ]
    );
  }

  async function handleUpdatePayroll() {
    const { error } = await supabase
      .from('payroll_settings')
      .update(payrollForm)
      .eq('id', payrollSettings.id);

    if (error) {
      setFeedback({ type: 'error', message: error.message });
    } else {
      setShowPayrollModal(false);
      await fetchData();
      setFeedback({ type: 'success', message: 'Taux de paie mis à jour !' });
    }
  }

  const handleLogout = async () => {
    setLogoutModalVisible(false);
    await supabase.auth.signOut();
  };

  const filteredBonus = bonusScales.filter(b => b.operator === selectedOperator && b.operation_type === selectedOperation);

  const renderProductsPagination = () => {
    if (products.length <= PRODUCTS_PAGE_SIZE) return null;
    return (
      <View style={styles.pagination}>
        <TouchableOpacity
          style={[styles.pageBtn, productsPage === 1 && styles.pageBtnDisabled]}
          onPress={() => setProductsPage(p => Math.max(1, p - 1))}
          disabled={productsPage === 1}
        >
          <Ionicons name="chevron-back" size={16} color={productsPage === 1 ? COLORS.textMuted : COLORS.text} />
        </TouchableOpacity>

        <Text style={styles.pageInfo}>
          Page {productsPage} / {totalProductPages}
        </Text>

        <TouchableOpacity
          style={[styles.pageBtn, productsPage === totalProductPages && styles.pageBtnDisabled]}
          onPress={() => setProductsPage(p => Math.min(totalProductPages, p + 1))}
          disabled={productsPage === totalProductPages}
        >
          <Ionicons name="chevron-forward" size={16} color={productsPage === totalProductPages ? COLORS.textMuted : COLORS.text} />
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={COLORS.purple} /></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* MODALE DE DÉCONNEXION */}
      <ConfirmModal
        visible={isLogoutModalVisible}
        title="Déconnexion"
        message="Voulez-vous vraiment vous déconnecter ?"
        onConfirm={handleLogout}
        onCancel={() => setLogoutModalVisible(false)}
      />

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

      {/* MODALE AJOUT PRODUIT */}
      <Modal transparent visible={showAddProductModal} animationType="slide" onRequestClose={() => setShowAddProductModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: 500, padding: 24 }]}>
            <Text style={styles.modalTitle}>Ajouter un produit</Text>
            <Text style={styles.label}>Nom du produit</Text>
            <TextInput style={styles.input} placeholder="Ex: T1000" value={newProduct.name} onChangeText={v => setNewProduct({ ...newProduct, name: v })} />
            <Text style={styles.label}>Prix d'achat</Text>
            <TextInput style={styles.input} placeholder="Ex: 900" keyboardType="numeric" value={newProduct.purchase_price} onChangeText={v => setNewProduct({ ...newProduct, purchase_price: v })} />
            <Text style={styles.label}>Prix de vente</Text>
            <TextInput style={styles.input} placeholder="Ex: 1000" keyboardType="numeric" value={newProduct.selling_price} onChangeText={v => setNewProduct({ ...newProduct, selling_price: v })} />
            
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.border, flex: 1 }]} onPress={() => setShowAddProductModal(false)}>
                <Text style={[styles.modalBtnText, { color: COLORS.text }]}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.purple, flex: 1 }]} onPress={handleAddProduct}>
                <Text style={styles.modalBtnText}>Ajouter</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODALE GESTION DES BARÈMES */}
      <Modal transparent visible={showBonusModal} animationType="slide" onRequestClose={() => setShowBonusModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: 600, padding: 24, maxHeight: '80%' }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: 16 }}>
              <Text style={styles.modalTitle}>Gérer les barèmes</Text>
              <TouchableOpacity onPress={() => setShowBonusModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalMessage}>Opérateur : {selectedOperator} · {selectedOperation}</Text>

            <ScrollView style={{ width: '100%', maxHeight: 300 }}>
              {filteredBonus.map((b) => (
                <View key={b.id} style={styles.bonusRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bonusRange}>{b.min_amount.toLocaleString('fr-FR')} - {b.max_amount.toLocaleString('fr-FR')} Ar</Text>
                    <Text style={styles.bonusAmount}>Bonus : {b.bonus_amount.toLocaleString('fr-FR')} Ar</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity style={styles.bonusActionBtn} onPress={() => {
                      setEditingBonus(b);
                      setNewBonus({
                        min_amount: String(b.min_amount),
                        max_amount: String(b.max_amount),
                        bonus_amount: String(b.bonus_amount)
                      });
                    }}>
                      <Ionicons name="pencil" size={16} color={COLORS.purple} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.bonusActionBtn} onPress={() => handleDeleteBonus(b.id)}>
                      <Ionicons name="trash" size={16} color={COLORS.red} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>

            <View style={{ width: '100%', marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: COLORS.border }}>
              <Text style={styles.label}>{editingBonus ? 'Modifier le barème' : 'Ajouter un barème'}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput 
                  style={[styles.input, { flex: 1 }]} 
                  placeholder="Min" 
                  keyboardType="numeric" 
                  value={newBonus.min_amount} 
                  onChangeText={v => setNewBonus({ ...newBonus, min_amount: v })} 
                />
                <TextInput 
                  style={[styles.input, { flex: 1 }]} 
                  placeholder="Max" 
                  keyboardType="numeric" 
                  value={newBonus.max_amount} 
                  onChangeText={v => setNewBonus({ ...newBonus, max_amount: v })} 
                />
                <TextInput 
                  style={[styles.input, { flex: 1 }]} 
                  placeholder="Bonus" 
                  keyboardType="numeric" 
                  value={newBonus.bonus_amount} 
                  onChangeText={v => setNewBonus({ ...newBonus, bonus_amount: v })} 
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                {editingBonus && (
                  <TouchableOpacity 
                    style={[styles.modalBtn, { backgroundColor: COLORS.border, flex: 1 }]} 
                    onPress={() => { setEditingBonus(null); setNewBonus({ min_amount: '', max_amount: '', bonus_amount: '' }); }}
                  >
                    <Text style={[styles.modalBtnText, { color: COLORS.text }]}>Annuler</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity 
                  style={[styles.modalBtn, { backgroundColor: COLORS.purple, flex: 1 }]} 
                  onPress={editingBonus ? handleUpdateBonus : handleAddBonus}
                >
                  <Text style={styles.modalBtnText}>{editingBonus ? 'Enregistrer' : 'Ajouter'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODALE TAUX DE PAIE */}
      <Modal transparent visible={showPayrollModal} animationType="slide" onRequestClose={() => setShowPayrollModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: 500, padding: 24 }]}>
            <Text style={styles.modalTitle}>Modifier les taux de paie</Text>
            <Text style={styles.label}>Salaire journalier</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={String(payrollForm.daily_salary)} onChangeText={v => setPayrollForm({ ...payrollForm, daily_salary: Number(v) || 0 })} />
            <Text style={styles.label}>Indemnité repas</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={String(payrollForm.daily_meal)} onChangeText={v => setPayrollForm({ ...payrollForm, daily_meal: Number(v) || 0 })} />
            <Text style={styles.label}>Prime par unité</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={String(payrollForm.prime_per_unit)} onChangeText={v => setPayrollForm({ ...payrollForm, prime_per_unit: Number(v) || 0 })} />
            
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.border, flex: 1 }]} onPress={() => setShowPayrollModal(false)}>
                <Text style={[styles.modalBtnText, { color: COLORS.text }]}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: COLORS.purple, flex: 1 }]} onPress={handleUpdatePayroll}>
                <Text style={styles.modalBtnText}>Enregistrer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView contentContainerStyle={[styles.body, isMobile && styles.bodyMobile]}>
        
        {/* HEADER */}
        <View style={[styles.header, isMobile && styles.headerMobile]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, isMobile && styles.titleMobile]}>Référentiel et barèmes</Text>
            <Text style={styles.subtitle}>Gérez les tarifs, les bonus opérateurs et les taux de paie.</Text>
          </View>
          
          {/* BOUTON DE DÉCONNEXION (Mobile uniquement) - texte + icône */}
          {isMobile && (
            <TouchableOpacity style={styles.logoutBtn} onPress={() => setLogoutModalVisible(true)}>
              <Ionicons name="log-out-outline" size={16} color={COLORS.red} />
              <Text style={styles.logoutBtnText}>Se déconnecter</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* TABS */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
          {TABS.map(tab => (
            <TouchableOpacity 
              key={tab} 
              style={[styles.tab, activeTab === tab && styles.tabActive]} 
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* CONTENU PRINCIPAL */}
        {activeTab === 'Produits et tarifs' && (
          <View style={[styles.mainRow, isMobile && styles.mainRowMobile]}>
            <View style={[styles.card, { flex: 1 }, isMobile && styles.cardMobile]}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Catalogue produits</Text>
                <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddProductModal(true)}>
                  <Ionicons name="add" size={16} color={COLORS.text} />
                  <Text style={styles.addBtnText}>Ajouter</Text>
                </TouchableOpacity>
              </View>

              {isDesktop ? (
                <>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.th, { flex: 2, textAlign: 'left' }]}>PRODUIT</Text>
                    <Text style={styles.th}>PRIX ACHAT</Text>
                    <Text style={styles.th}>PRIX VENTE</Text>
                    <Text style={styles.th}>MARGE</Text>
                  </View>

                  {paginatedProducts.map((p) => (
                    <View key={p.id} style={styles.tr}>
                      <Text style={[styles.td, { flex: 2, textAlign: 'left', fontWeight: '600' }]}>{p.name}</Text>
                      <Text style={styles.td}>{p.purchase_price?.toLocaleString('fr-FR')} Ar</Text>
                      <Text style={styles.td}>{p.selling_price?.toLocaleString('fr-FR')} Ar</Text>
                      <Text style={[styles.td, { color: COLORS.green }]}>
                        {(p.selling_price - p.purchase_price)?.toLocaleString('fr-FR')} Ar
                      </Text>
                    </View>
                  ))}

                  {/* Pagination Desktop */}
                  {renderProductsPagination()}
                </>
              ) : (
                <>
                  <View style={styles.mobileList}>
                    {paginatedProducts.map((p) => (
                      <View key={p.id} style={styles.mobileProductCard}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.mobileProductName}>{p.name}</Text>
                          <Text style={styles.mobileProductDetail}>
                            Achat : {p.purchase_price?.toLocaleString('fr-FR')} Ar · Vente : {p.selling_price?.toLocaleString('fr-FR')} Ar
                          </Text>
                        </View>
                        <Text style={styles.mobileProductMargin}>
                          +{(p.selling_price - p.purchase_price)?.toLocaleString('fr-FR')} Ar
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Pagination Mobile */}
                  {renderProductsPagination()}
                </>
              )}
            </View>
          </View>
        )}

        {activeTab === 'Bonus mobile money' && (
          <View style={[styles.mainRow, isMobile && styles.mainRowMobile]}>
            <View style={[styles.card, { flex: 1 }, isMobile && styles.cardMobile]}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Bonus par opérateur</Text>
                <TouchableOpacity style={[styles.addBtn, { backgroundColor: COLORS.text }]} onPress={() => setShowBonusModal(true)}>
                  <Ionicons name="options-outline" size={16} color="#FFF" />
                  <Text style={[styles.addBtnText, { color: '#FFF' }]}>Modifier le barème</Text>
                </TouchableOpacity>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.operatorRow}>
                {['MVOLA', 'OM', 'AM'].map(op => (
                  <TouchableOpacity key={op} style={[styles.operatorBtn, selectedOperator === op && styles.operatorBtnActive]} onPress={() => setSelectedOperator(op as any)}>
                    <Text style={[styles.operatorText, selectedOperator === op && { color: COLORS.purple, fontWeight: '700' }]}>
                      {op === 'MVOLA' ? 'Mvola' : op === 'OM' ? 'Orange Money' : 'Airtel Money'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.operatorRow}>
                {['depot', 'retrait', 'cash'].map(op => (
                  <TouchableOpacity key={op} style={[styles.operationBtn, selectedOperation === op && styles.operationBtnActive]} onPress={() => setSelectedOperation(op as any)}>
                    <Text style={[styles.operationText, selectedOperation === op && { color: COLORS.purple, fontWeight: '700' }]}>
                      {op === 'depot' ? 'Dépôt' : op === 'retrait' ? 'Retrait' : 'Cash / transfert'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {isDesktop ? (
                <>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.th, { flex: 1, textAlign: 'left' }]}>MINIMUM</Text>
                    <Text style={styles.th}>MAXIMUM</Text>
                    <Text style={styles.th}>BONUS</Text>
                  </View>

                  {filteredBonus.map((b) => (
                    <View key={b.id} style={styles.tr}>
                      <Text style={[styles.td, { flex: 1, textAlign: 'left' }]}>{b.min_amount?.toLocaleString('fr-FR')} Ar</Text>
                      <Text style={styles.td}>{b.max_amount?.toLocaleString('fr-FR')} Ar</Text>
                      <Text style={styles.td}>{b.bonus_amount?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                  ))}
                </>
              ) : (
                <View style={styles.mobileList}>
                  {filteredBonus.map((b) => (
                    <View key={b.id} style={styles.mobileBonusCard}>
                      <Text style={styles.mobileBonusRange}>
                        {b.min_amount?.toLocaleString('fr-FR')} - {b.max_amount?.toLocaleString('fr-FR')} Ar
                      </Text>
                      <Text style={styles.mobileBonusValue}>Bonus : {b.bonus_amount?.toLocaleString('fr-FR')} Ar</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        )}

        {activeTab === 'Taux de paie' && (
          <View style={[styles.card, isMobile && styles.cardMobile]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Taux de paie</Text>
              <TouchableOpacity onPress={() => setShowPayrollModal(true)}>
                <Text style={styles.cardLink}>Modifier les taux</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', gap: 24, flexWrap: 'wrap' }}>
              <Text style={styles.payrollText}>Repas : {payrollSettings?.daily_meal?.toLocaleString('fr-FR')} Ar / jour</Text>
              <Text style={styles.payrollText}>Salaire : {payrollSettings?.daily_salary?.toLocaleString('fr-FR')} Ar / jour</Text>
              <Text style={styles.payrollText}>Prime : {payrollSettings?.prime_per_unit?.toLocaleString('fr-FR')} Ar / unité</Text>
            </View>
          </View>
        )}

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
  headerMobile: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text },
  titleMobile: { fontSize: 22 },
  subtitle: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: COLORS.redSoft,
    borderWidth: 1,
    borderColor: COLORS.red + '33',
  },
  logoutBtnText: {
    color: COLORS.red,
    fontSize: 12,
    fontWeight: '700',
  },

  tabsRow: { flexDirection: 'row', gap: 8, paddingRight: 16 },
  tab: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8 },
  tabActive: { backgroundColor: COLORS.purpleLight },
  tabText: { fontSize: 14, fontWeight: '600', color: COLORS.textMuted },
  tabTextActive: { color: COLORS.purple },

  mainRow: { flexDirection: 'row', gap: 16 },
  mainRowMobile: { flexDirection: 'column', gap: 16 },
  card: { backgroundColor: COLORS.card, borderRadius: 12, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  cardMobile: { padding: 16, borderRadius: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cardLink: { fontSize: 13, color: COLORS.purple, fontWeight: '600' },

  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F8F7F4', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  addBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.text },

  tableHeader: { flexDirection: 'row', backgroundColor: '#F8F7F4', padding: 8, borderRadius: 6, marginBottom: 4 },
  th: { flex: 1, fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textAlign: 'right', textTransform: 'uppercase' },
  tr: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8F7F4', alignItems: 'center' },
  td: { flex: 1, fontSize: 13, color: COLORS.text, textAlign: 'right' },

  operatorRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  operatorBtn: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, backgroundColor: '#F8F7F4' },
  operatorBtnActive: { backgroundColor: COLORS.purpleLight },
  operatorText: { fontSize: 13, color: COLORS.textMuted, fontWeight: '600' },

  operationBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6 },
  operationBtnActive: { backgroundColor: '#F8F7F4' },
  operationText: { fontSize: 12, color: COLORS.textMuted },

  payrollText: { fontSize: 14, color: COLORS.textMuted },

  // Mobile cartes empilées
  mobileList: { gap: 8 },
  mobileProductCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8F7F4' },
  mobileProductName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  mobileProductDetail: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  mobileProductMargin: { fontSize: 13, fontWeight: '700', color: COLORS.green },

  mobileBonusCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F8F7F4' },
  mobileBonusRange: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  mobileBonusValue: { fontSize: 13, fontWeight: '700', color: COLORS.purple },

  bonusRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: '#F8F7F4' },
  bonusRange: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  bonusAmount: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  bonusActionBtn: { width: 32, height: 32, borderRadius: 6, backgroundColor: '#F8F7F4', alignItems: 'center', justifyContent: 'center' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalContent: { backgroundColor: COLORS.card, borderRadius: 16, padding: 30, width: '100%', maxWidth: 400, alignItems: 'center' },
  modalIconBox: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 10 },
  modalMessage: { fontSize: 14, color: COLORS.textMuted, marginBottom: 20 },
  modalBtn: { width: '100%', padding: 15, borderRadius: 8, alignItems: 'center', backgroundColor: COLORS.purple },
  modalBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 4, width: '100%', marginTop: 10 },
  input: { backgroundColor: '#F8F7F4', borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 12, fontSize: 14, color: COLORS.text, width: '100%' },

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