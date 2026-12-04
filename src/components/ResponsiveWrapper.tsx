// src/components/ResponsiveWrapper.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';

export default function ResponsiveWrapper({ children }: { children: React.ReactNode }) {
  // On laisse l'application prendre tout l'espace disponible (plein écran)
  return (
    <View style={styles.container}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});