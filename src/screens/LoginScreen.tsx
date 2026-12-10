// src/screens/LoginScreen.tsx
// Interface : COMMUNE (Agent et Gérant) — version web desktop en split-screen,
// repliée sur un formulaire simple en dessous de 960px (mobile / tablette étroite)
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
  ActivityIndicator, Image, useWindowDimensions, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';

// Couleurs reprises de la maquette (à remplacer par vos tokens de theme.ts
// si vous avez déjà renommé ces valeurs : ink -> navy, jade -> violet, etc.)
const palette = {
  navy: '#1E1C3B',
  navyMuted: '#B6B3C9',
  lime: '#D7FB6D',
  limeText: '#1E1C3B',
  cream: '#F3F1EA',
  card: '#FFFFFF',
  input: '#F1EFE6',
  textDark: '#1E1C3B',
  textMuted: '#6B6F76',
  violet: '#4D3FE0',
  violetText: '#FFFFFF',
};

const DESKTOP_BREAKPOINT = 960;

export default function LoginScreen({ onLoginSuccess }: { onLoginSuccess: () => void }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email || !password) return Alert.alert('Erreur', 'Veuillez remplir tous les champs.');
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      Alert.alert('Erreur de connexion', error.message);
    } else {
      onLoginSuccess();
    }
    setLoading(false);
  }

  const form = (
    <View style={isDesktop ? styles.cardDesktop : styles.cardMobile}>
      <Text style={styles.cardTitle}>Connexion</Text>
      <Text style={styles.cardSubtitle}>Utilisez le compte créé par votre gérant.</Text>

      <Text style={styles.label}>Identifiant</Text>
      <TextInput
        style={styles.input}
        placeholder="Votre identifiant"
        placeholderTextColor={palette.textDark}
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <Text style={styles.label}>Mot de passe</Text>
      <TextInput
        style={styles.input}
        placeholder="Votre mot de passe"
        placeholderTextColor={palette.textDark}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading
          ? <ActivityIndicator color={palette.violetText} />
          : <Text style={styles.buttonText}>Se connecter</Text>}
      </TouchableOpacity>

      <Text style={styles.helpText}>Un problème d'accès ? Contactez votre gérant.</Text>
    </View>
  );

  if (!isDesktop) {
    // Mobile / tablette étroite : formulaire seul, centré, sans panneau marketing
    return (
      <SafeAreaView style={styles.mobileContainer}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
          <View style={styles.brandRowMobile}>
            <Image
              source={require('../../assets/logo-vola.png')}
              style={{ width: 36, height: 36, borderRadius: 9 }}
              resizeMode="contain"
            />
            <Text style={styles.brandTextDark}>Vola+</Text>
          </View>
          {form}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Desktop / web large : split-screen comme la maquette
  return (
    <View style={styles.desktopContainer}>
      <View style={styles.leftPanel}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}><Text style={styles.logoBadgeText}>V+</Text></View>
          <Text style={styles.brandText}>Vola+</Text>
        </View>

        <View style={{ marginTop: 'auto', marginBottom: 'auto' }}>
          <Text style={styles.eyebrow}>ESPACE GERANT/AGENT</Text>
          <Text style={styles.heroTitle}>Votre caisse,{'\n'}au quotidien.</Text>
          <Text style={styles.heroSubtitle}>
            Saisissez vos rapports et suivez votre activité en un seul endroit.
          </Text>
          <View style={styles.tagRow}>
            {['Rapports', 'Versements', 'Paie'].map((t) => (
              <View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>
            ))}
          </View>
        </View>

        <Text style={styles.footerText}>Vola+</Text>
      </View>

      <View style={styles.rightPanel}>
        {form}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // ---- Desktop split-screen ----
  desktopContainer: { flex: 1, flexDirection: 'row', minHeight: '100%' },
  leftPanel: {
    width: '45%', maxWidth: 580, backgroundColor: palette.navy,
    padding: 48, justifyContent: 'flex-start',
  },
  rightPanel: {
    flex: 1, backgroundColor: palette.cream,
    alignItems: 'center', justifyContent: 'center', padding: 40,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBadge: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: palette.lime,
    alignItems: 'center', justifyContent: 'center',
  },
  logoBadgeText: { fontWeight: '800', fontSize: 14, color: palette.limeText },
  brandText: { fontWeight: '700', fontSize: 20, color: '#FFFFFF' },
  eyebrow: {
    color: palette.lime, fontWeight: '700', fontSize: 12,
    letterSpacing: 1, marginBottom: 14,
  },
  heroTitle: {
    color: '#FFFFFF', fontWeight: '800', fontSize: 44, lineHeight: 50, marginBottom: 20,
  },
  heroSubtitle: { color: palette.navyMuted, fontSize: 16, lineHeight: 24, maxWidth: 420, marginBottom: 22 },
  tagRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  tag: { backgroundColor: palette.lime, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 14 },
  tagText: { color: palette.limeText, fontWeight: '700', fontSize: 12 },
  footerText: { color: palette.navyMuted, fontSize: 12 },

  // ---- Carte de connexion (partagée desktop / mobile) ----
  cardDesktop: {
    width: 390, backgroundColor: palette.card, borderRadius: 18, padding: 32,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 24, shadowOffset: { width: 0, height: 12 },
    elevation: 4,
  },
  cardMobile: {
    backgroundColor: palette.card, borderRadius: 18, padding: 24, marginTop: 24,
  },
  cardTitle: { fontSize: 26, fontWeight: '800', color: palette.textDark, marginBottom: 6 },
  cardSubtitle: { fontSize: 14, color: palette.textMuted, marginBottom: 22 },
  label: { fontSize: 13, fontWeight: '600', color: palette.textDark, marginBottom: 6, marginTop: 14 },
  input: {
    backgroundColor: palette.input, borderRadius: 10, padding: 14,
    fontSize: 14, fontWeight: '600', color: palette.textDark,
  },
  button: {
    backgroundColor: palette.violet, borderRadius: 10, padding: 15,
    alignItems: 'center', marginTop: 22,
  },
  buttonText: { color: palette.violetText, fontWeight: '700', fontSize: 15 },
  helpText: { fontSize: 12, color: palette.textMuted, marginTop: 16 },

  // ---- Mobile ----
  mobileContainer: { flex: 1, backgroundColor: palette.cream, padding: 20 },
  brandRowMobile: { flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'center', marginBottom: 8 },
  brandTextDark: { fontWeight: '700', fontSize: 20, color: palette.textDark },
});