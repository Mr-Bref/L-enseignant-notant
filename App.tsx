import React, { Suspense } from 'react';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Text, View } from 'react-native';
import { initializeDatabase } from './src/database/database';
import { AppNavigation } from './src/navigation/AppNavigation';

class DatabaseErrorBoundary extends React.Component<React.PropsWithChildren, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  render() {
    if (this.state.error) return <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}><Text>Impossible d’ouvrir la base locale. Redémarrez l’application.</Text></View>;
    return this.props.children;
  }
}
export default function App() {
  return (
    <DatabaseErrorBoundary>
      <Suspense fallback={<View style={{ flex: 1, justifyContent: 'center', padding: 24 }}><Text>Ouverture de la base locale…</Text></View>}>
        <SQLiteProvider databaseName="enseignant-notant.db" onInit={initializeDatabase} useSuspense>
          <StatusBar style="dark" />
          <AppNavigation />
        </SQLiteProvider>
      </Suspense>
    </DatabaseErrorBoundary>
  );
}
