import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import LoginScreen from './screens/Login';
import RegisterScreen from './screens/Register';
import Toast from 'react-native-toast-message';
import './global.css';
import { Text, View } from 'react-native';

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
      </Stack.Navigator>
      <Toast />
    </NavigationContainer>
    // <View className="items-center justify-center flex-1 bg-blue-500">
    //   <Text className="text-lg text-white">Login Screen</Text>
    // </View>
  );
}