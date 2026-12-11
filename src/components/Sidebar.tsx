// src/components/Sidebar.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import ConfirmModal from './ConfirmModal';

const COLORS = {
  bg: '#F8F7F4',
  text: '#1A1D29',
  textMuted: '#8B8FA3',
  activeBg: '#EFE9FE',
  activeText: '#6C5CE7',
  border: '#E5E5EA',
  red: '#E74C3C',
};

export default function Sidebar({ navigation, currentRoute }: { navigation: any, currentRoute: string }) {
  const [isLogoutModalVisible, setLogoutModalVisible] = useState(false);

  const menuItems = [
    { name: 'Pilotage', route: 'Accueil', icon: 'grid-outline' },
    { name: 'Rapports', route: 'Rapports', icon: 'document-text-outline' },
    { name: 'Versements', route: 'Versements', icon: 'cash-outline' }, // <-- NOUVEL ONGLET
    { name: 'Équipe', route: 'CashPoints', icon: 'people-outline' },
    { name: 'Paie', route: 'GerantPayroll', icon: 'wallet-outline' },
    { name: 'Paramétrage', route: 'Profil', icon: 'settings-outline' },
  ];

  const handleLogout = async () => {
    setLogoutModalVisible(false);
    await supabase.auth.signOut();
  };

  return (
    <View style={styles.sidebar}>
      {/* MODALE DE DÉCONNEXION */}
      <ConfirmModal
        visible={isLogoutModalVisible}
        title="Déconnexion"
        message="Voulez-vous vraiment vous déconnecter ?"
        onConfirm={handleLogout}
        onCancel={() => setLogoutModalVisible(false)}
      />

      {/* LOGO */}
      <View style={styles.logoContainer}>
        <View style={styles.logoIcon}>
          <Text style={styles.logoIconText}>V+</Text>
        </View>
        <View>
          <Text style={styles.logoText}>Vola+</Text>
        </View>
      </View>

      {/* SUBTITLE */}
      <Text style={styles.subtitle}>ESPACE GÉRANT</Text>
      <Text style={styles.subtitleSmall}>Réseau de cash points</Text>

      {/* MENU */}
      <View style={styles.menu}>
        {menuItems.map((item) => {
          const isActive = currentRoute === item.route;
          return (
            <TouchableOpacity
              key={item.route}
              style={[styles.menuItem, isActive && styles.menuItemActive]}
              onPress={() => {
                try {
                  navigation.navigate(item.route);
                } catch (e) {
                  console.log(`Écran "${item.name}" pas encore disponible.`);
                }
              }}
            >
              <Ionicons name={item.icon as any} size={20} color={isActive ? COLORS.activeText : COLORS.textMuted} />
              <Text style={[styles.menuText, isActive && styles.menuTextActive]}>
                {item.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* FOOTER avec bouton déconnexion */}
      <View style={styles.footer}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
          <View style={styles.footerIcon}>
            <Ionicons name="shield-checkmark" size={18} color={COLORS.activeText} />
          </View>
          <View>
            <Text style={styles.footerTitle}>Compte gérant</Text>
            <Text style={styles.footerSub}>Accès au réseau</Text>
          </View>
        </View>
        <TouchableOpacity onPress={() => setLogoutModalVisible(true)} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.red} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    backgroundColor: COLORS.bg,
    height: '100%',
    paddingTop: 24,
    paddingHorizontal: 16,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  logoIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#A8E063',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoIconText: { fontWeight: '700', fontSize: 16, color: '#1A1D29' },
  logoText: { fontWeight: '700', fontSize: 20, color: COLORS.text },
  subtitle: { fontSize: 11, fontWeight: '700', color: COLORS.text, letterSpacing: 0.5, marginBottom: 2, paddingHorizontal: 8 },
  subtitleSmall: { fontSize: 11, color: COLORS.textMuted, marginBottom: 24, paddingHorizontal: 8 },
  menu: { gap: 4 },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 12,
  },
  menuItemActive: { backgroundColor: COLORS.activeBg },
  menuText: { color: COLORS.text, fontSize: 14, fontWeight: '500' },
  menuTextActive: { color: COLORS.activeText, fontWeight: '600' },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  footerIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#EFE9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  footerSub: { fontSize: 11, color: COLORS.textMuted },
  logoutBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#FBE9E9',
  },
});