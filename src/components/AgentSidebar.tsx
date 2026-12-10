// src/components/AgentSidebar.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radius } from '../theme';
import { supabase } from '../../lib/supabase';
import ConfirmModal from './ConfirmModal';

interface AgentSidebarProps {
  navigation: any;
  currentRoute: string;
  profile: any; // { full_name, cash_point, ... }
}

export default function AgentSidebar({ navigation, currentRoute, profile }: AgentSidebarProps) {
  const [isLogoutModalVisible, setLogoutModalVisible] = useState(false);

  const menuItems = [
    { name: 'Accueil', route: 'Accueil', icon: 'home' as const },
    { name: 'Rapport', route: 'Rapports', icon: 'file-text' as const },
    { name: 'Versements', route: 'Versements', icon: 'credit-card' as const },
    { name: 'Historique', route: 'Historique', icon: 'clock' as const },
    { name: 'Paie', route: 'Paie', icon: 'dollar-sign' as const },
  ];
  // Les routes ci-dessus suivent le même schéma navigation.navigate(route) que
  // votre version actuelle — à faire correspondre à vos noms de route réels si
  // "Versements" / "Historique" ne sont pas encore déclarés dans le navigator.

  async function handleLogout() {
    setLogoutModalVisible(false);
    await supabase.auth.signOut();
  }

  return (
    <View style={styles.sidebar}>
      <ConfirmModal
        visible={isLogoutModalVisible}
        title="Déconnexion"
        message="Voulez-vous vraiment vous déconnecter ?"
        onConfirm={handleLogout}
        onCancel={() => setLogoutModalVisible(false)}
      />

      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoBadge}><Text style={styles.logoBadgeText}>V+</Text></View>
          <Text style={styles.logoText}>Vola+</Text>
        </View>
        <Text style={styles.eyebrow}>ESPACE AGENT</Text>
        <Text style={styles.cashPointName}>{profile?.cash_point || '—'}</Text>
      </View>

      <View style={styles.menu}>
        {menuItems.map((item) => {
          const active = currentRoute === item.route;
          return (
            <TouchableOpacity
              key={item.route}
              style={[styles.menuItem, active && styles.menuItemActive]}
              onPress={() => navigation.navigate(item.route)}
            >
              <Feather
                name={item.icon}
                size={18}
                color={active ? colors.ink : colors.textOnDarkMuted}
              />
              <Text style={[styles.menuText, active && styles.menuTextActive]}>
                {item.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={styles.profileRow}
        onPress={() => setLogoutModalVisible(true)}
      >
        <View style={styles.avatar}>
          <Feather name="shield" size={16} color={colors.jade} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>{profile?.full_name || 'Agent'}</Text>
          <Text style={styles.profileRole}>Agent · {profile?.cash_point || '—'}</Text>
        </View>
        <Feather name="log-out" size={16} color={colors.textOnDarkMuted} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    backgroundColor: colors.ink,
    height: '100%',
    paddingTop: 28,
    paddingHorizontal: 16,
    paddingBottom: 20,
    justifyContent: 'space-between',
  },
  header: { marginBottom: 28, paddingHorizontal: 10 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 22 },
  logoBadge: {
    width: 30, height: 30, borderRadius: 9, backgroundColor: colors.jade,
    alignItems: 'center', justifyContent: 'center',
  },
  logoBadgeText: { fontWeight: '800', fontSize: 12, color: colors.ink },
  logoText: { color: colors.textOnDark, fontSize: 19, fontWeight: '700' },
  eyebrow: { color: colors.jade, fontSize: 11, fontWeight: '700', letterSpacing: 0.6, marginBottom: 4 },
  cashPointName: { color: colors.textOnDark, fontSize: 16, fontWeight: '700' },
  menu: { gap: 6, flex: 1 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.md, gap: 12 },
  menuItemActive: { backgroundColor: colors.jade },
  menuText: { color: colors.textOnDarkMuted, fontSize: 14, fontWeight: '600' },
  menuTextActive: { color: colors.ink, fontWeight: '700' },
  profileRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderTopWidth: 1, borderTopColor: colors.inkLight, paddingTop: 16, paddingHorizontal: 4,
  },
  avatar: {
    width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: colors.jade,
    alignItems: 'center', justifyContent: 'center',
  },
  profileName: { color: colors.textOnDark, fontSize: 13, fontWeight: '700' },
  profileRole: { color: colors.textOnDarkMuted, fontSize: 11, marginTop: 1 },
});