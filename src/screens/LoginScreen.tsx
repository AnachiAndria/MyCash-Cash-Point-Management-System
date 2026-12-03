// src/screens/LoginScreen.tsx
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../../lib/supabase';
import { colors, radius } from '../theme';

export default function LoginScreen({ onLoginSuccess }: { onLoginSuccess: () => void }) {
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.brandRow}>
        {/* CHEMIN CORRIGÉ ICI : ../../../ */}
        <Image 
          source={require('../../assets/logo-vola.png')} 
          style={{ width: 40, height: 40, borderRadius: 10 }} 
          resizeMode="contain"
        />
        <Text style={styles.brandText}>Vola+</Text>
      </View>

      <Text style={styles.title}>Bon retour</Text>
      <Text style={styles.subtitle}>Connectez-vous pour gérer vos cash points</Text>

      <View style={styles.form}>
        <Text style={styles.label}>Email</Text>
        <TextInput 
          style={styles.input} 
          placeholder="votre@email.com" 
          keyboardType="email-address" 
          autoCapitalize="none" 
          value={email} 
          onChangeText={setEmail} 
        />
        
        <Text style={styles.label}>Mot de passe</Text>
        <TextInput 
          style={styles.input} 
          placeholder="••••••••" 
          secureTextEntry 
          value={password} 
          onChangeText={setPassword} 
        />
        
        <TouchableOpacity>
          <Text style={styles.forgot}>Mot de passe oublié ?</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color={colors.textOnDark} /> : <Text style={styles.buttonText}>Se connecter</Text>}
        </TouchableOpacity>
      </View>

      <View style={styles.operators}>
        <Text style={styles.pill}>Orange Money</Text>
        <Text style={styles.pill}>Mvola</Text>
        <Text style={styles.pill}>Airtel</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream, padding: 24, justifyContent: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 40 },
  brandText: { fontWeight: '700', fontSize: 20, color: colors.ink },
  title: { fontSize: 26, fontWeight: '700', color: colors.ink, marginBottom: 4 },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 28 },
  form: { gap: 14 },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginBottom: 2 },
  input: { backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 14, fontSize: 15, color: colors.textDark },
  forgot: { alignSelf: 'flex-end', color: colors.jade, fontWeight: '600', fontSize: 13 },
  button: { backgroundColor: colors.ink, borderRadius: radius.md, padding: 15, alignItems: 'center', marginTop: 8 },
  buttonText: { color: colors.textOnDark, fontWeight: '700', fontSize: 15 },
  operators: { flexDirection: 'row', gap: 10, justifyContent: 'center', marginTop: 50 },
  pill: { fontSize: 11, fontWeight: '600', color: colors.textMuted, backgroundColor: '#EFEADC', paddingVertical: 6, paddingHorizontal: 10, borderRadius: radius.pill, overflow: 'hidden' },
});