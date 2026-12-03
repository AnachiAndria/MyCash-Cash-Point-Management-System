// src/components/ResponsiveWrapper.tsx
import React from 'react';
import { View, useWindowDimensions, StyleSheet, Platform } from 'react-native';
import { colors } from '../theme';

export default function ResponsiveWrapper({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  
  // On considère qu'on est sur PC si la largeur est supérieure à 768px
  const isDesktop = width > 768 && Platform.OS === 'web';

  return (
    <View style={styles.outerContainer}>
      <View style={[styles.innerContainer, isDesktop && styles.desktopWidth]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#e5e7eb', // Un gris clair pour le fond du navigateur (différent de l'app)
    alignItems: 'center',        // Centre horizontalement
  },
  innerContainer: {
    flex: 1,
    width: '100%',               // Sur mobile, prend toute la largeur
    backgroundColor: colors.cream, // Le fond crème de l'app
  },
  desktopWidth: {
    maxWidth: 480,               // Sur PC, on limite la largeur pour faire comme un téléphone
    // On ajoute une ombre légère pour détacher l'application du fond gris
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
  },
});