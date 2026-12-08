// src/components/Sidebar.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radius } from '../theme';

export default function Sidebar({ navigation, currentRoute }: { navigation: any, currentRoute: string }) {
  const menuItems = [
    { name: 'Tableau de bord', route: 'Accueil', icon: '📊' },
    { name: 'Cash points', route: 'CashPoints', icon: '📍' },
    { name: 'Rapports reçus', route: 'Rapports', icon: '📋' },
    { name: 'Fiches de paie', route: 'GerantPayroll', icon: '💰' },
    { name: 'Paramétrage', route: 'Profil', icon: '⚙️' },
  ];

  return (
    <View style={styles.sidebar}>
      <View style={styles.logoContainer}>
        <Text style={styles.logoText}>Vola+</Text>
      </View>
      
      <View style={styles.menu}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.route}
            style={[styles.menuItem, currentRoute === item.route && styles.menuItemActive]}
            onPress={() => {
              // Si l'écran n'existe pas encore, on ne fait rien (ou on affiche un message)
              try {
                navigation.navigate(item.route);
              } catch (e) {
                console.log(`Écran "${item.name}" pas encore disponible.`);
              }
            }}
          >
            <Text style={styles.menuIcon}>{item.icon}</Text>
            <Text style={[styles.menuText, currentRoute === item.route && styles.menuTextActive]}>
              {item.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    backgroundColor: colors.ink,
    height: '100%',
    paddingTop: 40,
    paddingHorizontal: 16,
  },
  logoContainer: {
    marginBottom: 40,
    paddingHorizontal: 10,
  },
  logoText: {
    color: colors.textOnDark,
    fontSize: 24,
    fontWeight: 'bold',
  },
  menu: {
    gap: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    gap: 12,
  },
  menuItemActive: {
    backgroundColor: colors.inkLight,
  },
  menuIcon: {
    fontSize: 18,
  },
  menuText: {
    color: colors.textOnDarkMuted,
    fontSize: 15,
    fontWeight: '500',
  },
  menuTextActive: {
    color: colors.textOnDark,
    fontWeight: '700',
  },
});