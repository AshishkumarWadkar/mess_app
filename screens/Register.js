import React, { useState } from 'react';
import { SafeAreaView, Text, TextInput, TouchableOpacity } from 'react-native';
import Toast from 'react-native-toast-message';
import useStore from '../store';

function Register({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const addUser = useStore((state) => state.addUser);

  const handleRegister = () => {
    if (!name || !email || !mobileNumber || !password || !pin || !confirmPin) {
      Toast.show({ type: 'error', text1: 'All fields are required' });
      return;
    }

    if (pin !== confirmPin) {
      Toast.show({ type: 'error', text1: 'Pins do not match' });
      return;
    }

    addUser({ name, email, mobileNumber, password, pin });
    Toast.show({ type: 'success', text1: 'Registration Successful' });
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView className="items-center justify-center flex-1 px-5 bg-gray-100">
      <Text className="mb-5 text-3xl font-bold text-blue-600">Register</Text>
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
    </SafeAreaView>
  );
}

export default Register;