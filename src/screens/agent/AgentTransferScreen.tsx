// src/screens/agent/AgentTransferScreen.tsx
import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity,
  Alert, ActivityIndicator, Platform, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '../../theme';
import { supabase } from '../../../lib/supabase';

export default function AgentTransferScreen({ profile, navigation }: any) {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;
  const isMobile = !isDesktop;

  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  
  // Nouvel état pour afficher le succès de manière élégante
  const [showSuccess, setShowSuccess] = useState(false);

  const today = new Date().toLocaleDateString('fr-FR',
    { day: 'numeric', month: 'long', year: 'numeric' });

  const cashpointName = profile?.cash_point || 'Non assigné';

  async function submit() {
    const value = Number(amount.replace(/\s/g, '').replace(',', '.'));
    if (!value || value <= 0) {
      const msg = 'Veuillez saisir un montant valide.';
      Platform.OS === 'web' ? alert(msg) : Alert.alert('Erreur', msg);
      return;
    }
    if (!profile?.id) {
      const msg = 'Profil introuvable.';
      Platform.OS === 'web' ? alert(msg) : Alert.alert('Erreur', msg);
      return;
    }

    setSaving(true);
    setShowSuccess(false); // On cache l'ancien succès s'il y en a un

    const { error } = await supabase.from('transfers').insert({
      agent_id: profile.id,
      cashpoint_name: cashpointName,
      amount: value,
      notes: notes || null,
    });
    
    setSaving(false);

    if (error) {
      console.error("Erreur d'insertion Supabase:", error);
      Platform.OS === 'web' ? alert(error.message) : Alert.alert('Erreur', error.message);
      return;
    }
    
    // En cas de succès, on vide le formulaire et on affiche le bandeau
    setAmount(''); 
    setNotes('');
    setShowSuccess(true);

    // Optionnel : on cache le message de succès après 3 secondes
    setTimeout(() => {
      setShowSuccess(false);
      // navigation?.goBack?.(); // Décommente si tu veux retourner à l'accueil après 3s
    }, 3000);
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={[styles.body, isMobile && styles.bodyMobile]}>
        <Text style={styles.kicker}>CAISSE / VERSEMENT</Text>
        <Text style={[styles.title, isMobile && styles.titleMobile]}>Nouveau versement</Text>
        <Text style={styles.subtitle}>
          {today} · Cash point {cashpointName}
        </Text>

        {/* BANDEAU DE SUCCÈS (Design sur-mesure) */}
        {showSuccess && (
          <View style={styles.successBanner}>
            <Text style={styles.successIcon}>✓</Text>
            <Text style={styles.successText}>Versement enregistré avec succès !</Text>
          </View>
        )}

        <View style={[styles.grid, isMobile && styles.gridMobile]}>
          <View style={[styles.formCard, isMobile && styles.formCardMobile]}>
            <Text style={styles.cardTitle}>Détails du versement</Text>
            <Text style={styles.cardHint}>
              Les espèces remises au gérant sont enregistrées à part des ventes et des rapports.
            </Text>

            <Text style={styles.label}>Montant remis</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="Ex: 50 000"
              placeholderTextColor={colors.textMuted}
              value={amount}
              onChangeText={setAmount}
            />

            <Text style={styles.label}>Note (optionnel)</Text>
            <TextInput
              style={[styles.input, { height: 72, textAlignVertical: 'top' }]}
              multiline
              placeholder="Remarque, référence..."
              placeholderTextColor={colors.textMuted}
              value={notes}
              onChangeText={setNotes}
            />

            <TouchableOpacity
              style={[styles.btn, saving && { opacity: 0.6 }]}
              onPress={submit}
              disabled={saving}
            >
              {saving ? <ActivityIndicator color="#fff" /> : (
                <Text style={styles.btnText}>Enregistrer le versement →</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={[styles.summaryCard, isMobile && styles.summaryCardMobile]}>
            <Text style={styles.summaryLabel}>Espèces remises au gérant</Text>
            <Text style={[styles.summaryAmount, isMobile && { fontSize: 28 }]}>
              {(Number(amount.replace(/\s/g, '')) || 0).toLocaleString('fr-FR')} Ar
            </Text>
            <Text style={styles.summaryHint}>
              Le versement contribue au suivi de l'objectif mensuel du gérant.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  body: { padding: 28, gap: 8 },
  bodyMobile: { padding: 16, gap: 8 },
  kicker: { fontSize: 11, letterSpacing: 1.5, fontWeight: '700', color: colors.violet },
  title: { fontSize: 34, fontWeight: '800', color: colors.ink },
  titleMobile: { fontSize: 26 },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 16 },

  // Styles du bandeau de succès
  successBanner: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: colors.jadeSoft || '#E8F5E9', 
    padding: 16, 
    borderRadius: radius.md, 
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.jade || '#4CAF50'
  },
  successIcon: { 
    color: colors.jade || '#4CAF50', 
    fontSize: 18, 
    fontWeight: 'bold', 
    marginRight: 12 
  },
  successText: { 
    color: colors.jade || '#4CAF50', 
    fontSize: 14, 
    fontWeight: '600' 
  },

  grid: { flexDirection: 'row', gap: 20, flexWrap: 'wrap' },
  gridMobile: { flexDirection: 'column', gap: 16 },

  formCard: { flex: 2, minWidth: 320, backgroundColor: colors.card,
    borderRadius: radius.lg, padding: 24, borderWidth: 1, borderColor: colors.border },
  formCardMobile: { minWidth: 0, padding: 16 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.ink, marginBottom: 6 },
  cardHint: { fontSize: 13, color: colors.textMuted, marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '600', color: colors.textDark, marginBottom: 8, marginTop: 12 },
  input: { backgroundColor: colors.cream, borderRadius: radius.md, paddingHorizontal: 14,
    paddingVertical: 12, fontSize: 15, color: colors.textDark, borderWidth: 1, borderColor: colors.border },
  btn: { marginTop: 20, backgroundColor: colors.violet, paddingVertical: 14,
    borderRadius: radius.md, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  summaryCard: { flex: 1, minWidth: 260, backgroundColor: colors.ink,
    borderRadius: radius.lg, padding: 24, justifyContent: 'center' },
  summaryCardMobile: { minWidth: 0, padding: 20 },
  summaryLabel: { color: colors.textOnDarkMuted, fontSize: 13, marginBottom: 10 },
  summaryAmount: { color: colors.textOnDark, fontSize: 34, fontWeight: '800', marginBottom: 12 },
  summaryHint: { color: colors.textOnDarkMuted, fontSize: 12, lineHeight: 18 },
});