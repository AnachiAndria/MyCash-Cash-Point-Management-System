// App.tsx
import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { View, Text, ActivityIndicator, useWindowDimensions } from 'react-native'; 
import { Ionicons } from '@expo/vector-icons';
import { colors } from './src/theme';

import ResponsiveWrapper from './src/components/ResponsiveWrapper';
import Sidebar from './src/components/Sidebar';
import AgentSidebar from './src/components/AgentSidebar';

// Screens Communs
import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/LoginScreen';

// Screens Agent
import AgentHomeScreen from './src/screens/agent/AgentHomeScreen';
import AgentReportScreen from './src/screens/agent/AgentReportScreen';
import AgentPayScreen from './src/screens/agent/AgentPayScreen';
import AgentHistoryScreen from './src/screens/agent/AgentHistoryScreen';
import AgentTransferScreen from './src/screens/agent/AgentTransferScreen';

// Screens Gérant
import GerantHomeScreen from './src/screens/gerant/GerantHomeScreen';
import GerantReportDetailScreen from './src/screens/gerant/GerantReportDetailScreen';
import GerantCashPointDetailScreen from './src/screens/gerant/GerantCashPointDetailScreen';
import GerantSettingsScreen from './src/screens/gerant/GerantSettingsScreen';
import GerantAddAgentScreen from './src/screens/gerant/GerantAddAgentScreen';
import GerantReportsScreen from './src/screens/gerant/GerantReportsScreen';
import GerantPayrollScreen from './src/screens/gerant/GerantPayrollScreen';
import GerantPayrollDetailScreen from './src/screens/gerant/GerantPayrollDetailScreen';
import GerantTeamScreen from './src/screens/gerant/GerantTeamScreen';
import GerantTransfersScreen from './src/screens/gerant/GerantTransfersScreen'; // <-- NOUVEL IMPORT

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const ReportsStack = createNativeStackNavigator();

// --- STACK INTERNE POUR LES RAPPORTS DU GERANT ---
function GerantReportsStack() {
  return (
    <ReportsStack.Navigator screenOptions={{ headerShown: false }}>
      <ReportsStack.Screen name="GerantReportsList" component={GerantReportsScreen} />
      <ReportsStack.Screen name="GerantReportDetail" component={GerantReportDetailScreen} />
    </ReportsStack.Navigator>
  );
}

// --- STACK INTERNE POUR LES PAIES DU GERANT ---
const PayrollStack = createNativeStackNavigator();
function GerantPayrollStack() {
  return (
    <PayrollStack.Navigator screenOptions={{ headerShown: false }}>
      <PayrollStack.Screen name="GerantPayrollList" component={GerantPayrollScreen} />
    </PayrollStack.Navigator>
  );
}

// --- STACK INTERNE POUR L'ÉQUIPE DU GERANT ---
const TeamStack = createNativeStackNavigator();
function GerantTeamStack() {
  return (
    <TeamStack.Navigator screenOptions={{ headerShown: false }}>
      <TeamStack.Screen name="GerantTeamList" component={GerantTeamScreen} />
    </TeamStack.Navigator>
  );
}

// --- NAVIGATION AGENT ---
function AgentTabs({ setSession, profile }: { setSession: any, profile: any }) {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;

  if (isDesktop) {
    return (
      <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }}>
        <Tab.Screen name="Accueil">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <AgentSidebar navigation={props.navigation} currentRoute="Accueil" profile={undefined} />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <AgentHomeScreen 
                  {...props} 
                  profile={profile} 
                  onNewReport={() => props.navigation.navigate('Rapports')} 
                  onNewVersement={() => props.navigation.navigate('Versements')}
                />
              </View>
            </View>
          )}
        </Tab.Screen>
        <Tab.Screen name="Rapports">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <AgentSidebar navigation={props.navigation} currentRoute="Rapports" profile={undefined} />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <AgentReportScreen {...props} profile={profile} />
              </View>
            </View>
          )}
        </Tab.Screen>
        <Tab.Screen name="Versements">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <AgentSidebar navigation={props.navigation} currentRoute="Versements" profile={undefined} />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <AgentTransferScreen {...props} profile={profile} />
              </View>
            </View>
          )}
        </Tab.Screen>
        <Tab.Screen name="Historique">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <AgentSidebar navigation={props.navigation} currentRoute="Historique" profile={undefined} />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <AgentHistoryScreen {...props} profile={profile} />
              </View>
            </View>
          )}
        </Tab.Screen>
        <Tab.Screen name="Paie">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <AgentSidebar navigation={props.navigation} currentRoute="Paie" profile={undefined} />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <AgentPayScreen {...props} profile={profile} />
              </View>
            </View>
          )}
        </Tab.Screen>
      </Tab.Navigator>
    );
  }

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 65, paddingBottom: 10, paddingTop: 10 },
        tabBarActiveTintColor: colors.jade,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ focused, color }) => {
          let iconName: any;
          if (route.name === 'Accueil') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Rapports') iconName = focused ? 'document-text' : 'document-text-outline';
          else if (route.name === 'Versements') iconName = focused ? 'cash' : 'cash-outline';
          else if (route.name === 'Historique') iconName = focused ? 'time' : 'time-outline';
          else if (route.name === 'Paie') iconName = focused ? 'wallet' : 'wallet-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Accueil">
        {(props: any) => (
          <AgentHomeScreen 
            {...props} 
            profile={profile} 
            onNewReport={() => props.navigation.navigate('Rapports')} 
            onNewVersement={() => props.navigation.navigate('Versements')}
          />
        )}
      </Tab.Screen>
      <Tab.Screen name="Rapports">
        {(props: any) => <AgentReportScreen {...props} profile={profile} />}
      </Tab.Screen>
      <Tab.Screen name="Versements">
        {(props: any) => <AgentTransferScreen {...props} profile={profile} />}
      </Tab.Screen>
      <Tab.Screen name="Historique">
        {(props: any) => <AgentHistoryScreen {...props} profile={profile} />}
      </Tab.Screen>
      <Tab.Screen name="Paie">
        {(props: any) => <AgentPayScreen {...props} profile={profile} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

// --- NAVIGATION GERANT ---
function GerantTabs({ profile }: { profile: any }) {
  const { width } = useWindowDimensions();
  const isDesktop = width > 768;

  if (isDesktop) {
    return (
      <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }}>
        <Tab.Screen name="Accueil">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <Sidebar navigation={props.navigation} currentRoute="Accueil" />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <GerantHomeScreen {...props} profile={profile} />
              </View>
            </View>
          )}
        </Tab.Screen>
        
        <Tab.Screen name="CashPoints">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <Sidebar navigation={props.navigation} currentRoute="CashPoints" />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <GerantTeamStack />
              </View>
            </View>
          )}
        </Tab.Screen>

        <Tab.Screen name="Rapports">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <Sidebar navigation={props.navigation} currentRoute="Rapports" />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <GerantReportsStack />
              </View>
            </View>
          )}
        </Tab.Screen>

        {/* NOUVEL ONGLET VERSEMENTS (Desktop) */}
        <Tab.Screen name="Versements">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <Sidebar navigation={props.navigation} currentRoute="Versements" />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <GerantTransfersScreen />
              </View>
            </View>
          )}
        </Tab.Screen>

        <Tab.Screen name="GerantPayroll">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <Sidebar navigation={props.navigation} currentRoute="GerantPayroll" />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <GerantPayrollStack />
              </View>
            </View>
          )}
        </Tab.Screen>

        <Tab.Screen name="Profil">
          {(props: any) => (
            <View style={{ flex: 1, flexDirection: 'row' }}>
              <Sidebar navigation={props.navigation} currentRoute="Profil" />
              <View style={{ flex: 1, backgroundColor: colors.cream }}>
                <GerantSettingsScreen {...props} />
              </View>
            </View>
          )}
        </Tab.Screen>
      </Tab.Navigator>
    );
  }

  return (
    <Tab.Navigator 
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 65, paddingBottom: 10, paddingTop: 10 },
        tabBarActiveTintColor: colors.jade,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ focused, color }) => {
          let iconName: any;
          if (route.name === 'Accueil') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'CashPoints') iconName = focused ? 'people' : 'people-outline';
          else if (route.name === 'Rapports') iconName = focused ? 'stats-chart' : 'stats-chart-outline';
          else if (route.name === 'Versements') iconName = focused ? 'cash' : 'cash-outline'; // <-- NOUVELLE ICÔNE
          else if (route.name === 'GerantPayroll') iconName = focused ? 'wallet' : 'wallet-outline';
          else if (route.name === 'Profil') iconName = focused ? 'settings' : 'settings-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Accueil">
        {(props: any) => <GerantHomeScreen {...props} profile={profile} />}
      </Tab.Screen>
      <Tab.Screen name="CashPoints" component={GerantTeamStack} />
      <Tab.Screen name="Rapports" component={GerantReportsStack} />
      {/* NOUVEL ONGLET VERSEMENTS (Mobile) */}
      <Tab.Screen name="Versements" component={GerantTransfersScreen} />
      <Tab.Screen name="GerantPayroll" component={GerantPayrollStack} />
      <Tab.Screen name="Profil" component={GerantSettingsScreen} />
    </Tab.Navigator>
  );
}

// --- APP PRINCIPALE ---
export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<any>(null); 
  const [isSplashVisible, setIsSplashVisible] = useState(true);
  const [isLoadingRole, setIsLoadingRole] = useState(false);

  useEffect(() => {
    setTimeout(() => setIsSplashVisible(false), 2000);
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id, session.user.email);
    });
    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProfile(session.user.id, session.user.email);
      else { setProfile(null); setIsLoadingRole(false); }
    });
  }, []);

  async function fetchProfile(userId: string, userEmail: string | undefined) {
    setIsLoadingRole(true);
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) {
      setProfile(data);
    } else {
      console.log("Erreur de récupération du profil:", error);
      await supabase.auth.signOut();
      setProfile(null);
    }
    setIsLoadingRole(false);
  }

  if (isSplashVisible) return <SplashScreen />;

  if (session && isLoadingRole) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.cream }}>
        <ActivityIndicator size="large" color={colors.jade} />
        <Text style={{ marginTop: 10, color: colors.textMuted }}>Chargement...</Text>
      </View>
    );
  }

  return (
    <ResponsiveWrapper>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!session ? (
            <Stack.Screen name="Login">
              {(props) => <LoginScreen {...props} onLoginSuccess={() => {}} />}
            </Stack.Screen>
          ) : profile?.role === 'agent' ? (
            <Stack.Screen name="AgentApp">
              {() => <AgentTabs setSession={setSession} profile={profile} />}
            </Stack.Screen>
          ) : (
            <>
              <Stack.Screen name="GerantApp">
                {() => <GerantTabs profile={profile} />}
              </Stack.Screen>
              <Stack.Screen name="GerantCashPointDetail" component={GerantCashPointDetailScreen} />
              <Stack.Screen name="GerantAddAgent" component={GerantAddAgentScreen} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </ResponsiveWrapper>
  );
}