import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from './screens/Login';
import RegisterScreen from './screens/Register';
import Home from './screens/Home';
import RechargePlansScreen from './screens/RechargePlansScreen';

import PaymentHistoryScreen from './screens/PaymentHistoryScreen';
import PrebookHistoryScreen from './screens/PrebookHistoryScreen';
import Toast from 'react-native-toast-message';
import './global.css';
import WeeklyMenuScreen from './screens/WeeklyMenuScreen';

const Stack = createStackNavigator();

export default function App() {
  const [initialRoute, setInitialRoute] = useState(null); // null = loading

  useEffect(() => {
    const checkLogin = async () => {
      const biometricUser = await AsyncStorage.getItem('biometricUser');
      if (biometricUser) {
        setInitialRoute('Home');
      } else {
        setInitialRoute('Login');
      }
    };

    checkLogin();
  }, []);

  if (initialRoute === null) return null; // Or splash screen

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={initialRoute}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="RechargePlansScreen" component={RechargePlansScreen} />
        <Stack.Screen name="PaymentHistory" component={PaymentHistoryScreen} />
        <Stack.Screen name="PrebookHistoryScreen" component={PrebookHistoryScreen} />
        <Stack.Screen name="Home" component={Home} />
        <Stack.Screen name="WeeklyMenu" component={WeeklyMenuScreen} />

      </Stack.Navigator>
      <Toast />
    </NavigationContainer>
  );
}
