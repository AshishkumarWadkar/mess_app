import React, { useState } from 'react';
import { SafeAreaView, Text, TextInput, TouchableOpacity, View, Image } from 'react-native';
import Toast from 'react-native-toast-message';
import useStore from '../store';
import BackArrow from '../assets/BackArrow.png'; // Add a back arrow image
import { registerUser } from '../services/ApiService';

function Register({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const addUser = useStore((state) => state.addUser);

  const handleRegister = async () => {
    if (!name || !email || !mobileNumber || !password || !pin || !confirmPin) {
      Toast.show({ type: 'error', text1: 'All fields are required' });
      return;
    }

    if (pin !== confirmPin) {
      Toast.show({ type: 'error', text1: 'Pins do not match' });
      return;
    }

    try {
      const response = await registerUser({ name, email, mobileNumber, password, pin });
      Toast.show({ type: 'success', text1: response.message });
      navigation.navigate('Login');
    } catch (error) {
      Toast.show({ type: 'error', text1: error.message });
    }
  };

  return (
    <SafeAreaView className="flex-1">
      <View className="absolute w-full h-full bg-gray-100" />
      <View className="flex-row items-center px-5 py-3 bg-blue-600">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Image source={BackArrow} className="w-6 h-6" />
        </TouchableOpacity>
        <Text className="ml-4 text-lg font-bold text-white">Register</Text>
      </View>
      <View className="items-center justify-center flex-1 px-5">
        <Text className="mb-5 text-3xl font-bold text-blue-600">Create Account</Text>
        <TextInput
          className="w-full h-12 px-3 mb-4 bg-white border border-gray-300 rounded-lg"
          placeholder="Name"
          value={name}
          onChangeText={setName}
        />
        <TextInput
          className="w-full h-12 px-3 mb-4 bg-white border border-gray-300 rounded-lg"
          placeholder="Email"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          className="w-full h-12 px-3 mb-4 bg-white border border-gray-300 rounded-lg"
          placeholder="Mobile Number"
          keyboardType="phone-pad"
          value={mobileNumber}
          onChangeText={setMobileNumber}
        />
        <TextInput
          className="w-full h-12 px-3 mb-4 bg-white border border-gray-300 rounded-lg"
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <TextInput
          className="w-full h-12 px-3 mb-4 bg-white border border-gray-300 rounded-lg"
          placeholder="PIN"
          secureTextEntry
          keyboardType="numeric"
          value={pin}
          onChangeText={setPin}
        />
        <TextInput
          className="w-full h-12 px-3 mb-6 bg-white border border-gray-300 rounded-lg"
          placeholder="Confirm PIN"
          secureTextEntry
          keyboardType="numeric"
          value={confirmPin}
          onChangeText={setConfirmPin}
        />
        <TouchableOpacity
          className="items-center justify-center w-full h-12 bg-blue-500 rounded-lg"
          onPress={handleRegister}
        >
          <Text className="text-lg font-semibold text-white">Register</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default Register;