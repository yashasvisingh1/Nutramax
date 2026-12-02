import React from 'react';
import { ActivityIndicator, View, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StoreProvider, useStore } from './src/store';
import { C } from './src/theme';
import Onboarding from './src/screens/Onboarding';
import Diary from './src/screens/Diary';
import AddFood from './src/screens/AddFood';
import FoodDetail from './src/screens/FoodDetail';
import Scanner from './src/screens/Scanner';
import CustomFood from './src/screens/CustomFood';
import Progress from './src/screens/Progress';
import Settings from './src/screens/Settings';
import Voice from './src/screens/Voice';
import Micros from './src/screens/Micros';
import Groups from './src/screens/Groups';
import GroupDetail from './src/screens/GroupDetail';
import QRScan from './src/screens/QRScan';
import { GroupsProvider } from './src/groups/sync';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: C.bg, primary: C.brand, card: C.card } };

const icon = (glyph) => ({ color }) => <Text style={{ color, fontSize: 18, fontWeight: '800' }}>{glyph}</Text>;

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.brand,
        tabBarInactiveTintColor: C.sub,
        tabBarStyle: { borderTopColor: C.line },
      }}
    >
      <Tab.Screen name="Diary" component={Diary} options={{ tabBarIcon: icon('◉') }} />
      <Tab.Screen name="Progress" component={Progress} options={{ tabBarIcon: icon('↗') }} />
      <Tab.Screen name="Groups" component={Groups} options={{ tabBarIcon: icon('◎') }} />
      <Tab.Screen name="Settings" component={Settings} options={{ tabBarIcon: icon('≡') }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready, state } = useStore();
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator color={C.brand} />
      </View>
    );
  }
  if (!state.profile) return <Onboarding />;
  return (
    <Stack.Navigator screenOptions={{ headerTintColor: C.brand, headerStyle: { backgroundColor: C.bg }, headerShadowVisible: false }}>
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen name="AddFood" component={AddFood} options={{ title: 'Add food' }} />
      <Stack.Screen name="FoodDetail" component={FoodDetail} options={{ title: '' }} />
      <Stack.Screen name="Scanner" component={Scanner} options={{ title: 'Scan barcode' }} />
      <Stack.Screen name="CustomFood" component={CustomFood} options={{ title: 'Create food' }} />
      <Stack.Screen name="Voice" component={Voice} options={{ title: 'Speak a meal' }} />
      <Stack.Screen name="Micros" component={Micros} options={{ title: 'Micronutrients' }} />
      <Stack.Screen name="GroupDetail" component={GroupDetail} options={{ title: 'Group' }} />
      <Stack.Screen name="QRScan" component={QRScan} options={{ title: 'Scan invite' }} />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <GroupsProvider>
          <NavigationContainer theme={theme}>
            <StatusBar style="dark" />
            <Root />
          </NavigationContainer>
        </GroupsProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
