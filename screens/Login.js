import React, { useRef, useState } from 'react';
import { SafeAreaView, Text, TextInput, TouchableOpacity, View, Image } from 'react-native';
import Toast from 'react-native-toast-message';
import LoginImage from '../assets/Login.jpg';
import Logo from '../assets/Logo.jpg';
import useStore from '../store'; // Import the store

function Login({ navigation }) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [pin, setPin] = useState(['', '', '', '']);
  const [showPin, setShowPin] = useState(false);
  const pinRefs = useRef([]);
  const users = useStore((state) => state.users ?? null); // Access users from the store

  const handlePinChange = (value, index) => {
    const newPin = [...pin];
    const sanitizedValue = value.replace(/[^0-9]/g, '');

    if (sanitizedValue) {
      newPin[index] = sanitizedValue;
      setPin(newPin);

      if (index < 3) {
        pinRefs.current[index + 1]?.focus();
      }
    } else {
      newPin[index] = '';
      setPin(newPin);

      if (index > 0) {
        pinRefs.current[index - 1]?.focus();
      }
    }
  };

  const handleLogin = () => {
    if (!/^\d{10}$/.test(phoneNumber)) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Phone Number',
        text2: 'Phone number must be exactly 10 digits.',
      });
      return;
    }
    if (pin.some((digit) => digit === '')) {
      Toast.show({
        type: 'error',
        text1: 'Enter a 4-digit PIN',
      });
      return;
    }

    const enteredPin = pin.join('');
    const user = users.find(
      (u) => u.mobileNumber === phoneNumber && u.pin === enteredPin
    );

    if (user) {
      Toast.show({
        type: 'success',
        text1: 'Login Successful',
        text2: `Welcome back, ${user.name}!`,
      });
      navigation.navigate('Home'); // Navigate to the Home screen or any other screen
    } else {
      Toast.show({
        type: 'error',
        text1: 'Login Failed',
        text2: 'Invalid mobile number or PIN.',
      });
    }
  };

  return (
    <SafeAreaView className="flex-1">
      <Image
        source={LoginImage}
        resizeMode="cover"
        className="absolute w-full h-full"
      />
      <View className="items-center justify-center flex-1 px-16 text-center bg-[rgba(0,0,0,0.6)]">
        <Image
          source={Logo}
          className="mb-6 rounded-full w-52 h-52"
        />
        <Text className="mb-8 text-4xl text-white">Welcome Back</Text>
        <TextInput
          className="w-full h-12 px-4 mb-5 text-center bg-white rounded-lg shadow-lg"
          placeholder="Enter Mobile Number"
          keyboardType="phone-pad"
          value={phoneNumber}
          onChangeText={(value) => setPhoneNumber(value.replace(/[^0-9]/g, '').slice(0, 10))}
        />
        <View className="w-full mb-8">
          <View className="flex-row justify-between mx-12">
            {pin.map((digit, index) => (
              <TextInput
                key={index}
                className="text-xl text-center bg-white rounded-lg shadow-lg w-14 h-14"
                keyboardType={showPin ? 'default' : 'number-pad'}
                secureTextEntry={!showPin}
                maxLength={1}
                value={digit}
                onChangeText={(value) => handlePinChange(value, index)}
                ref={(ref) => (pinRefs.current[index] = ref)}
              />
            ))}
          </View>
          <TouchableOpacity
            className="mt-2"
            onPress={() => setShowPin(!showPin)}
          >
            <Text className="text-center text-blue-500">{showPin ? 'Hide PIN' : 'Show PIN'}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          className="items-center justify-center w-full h-12 mb-4 bg-green-500 rounded-lg shadow-lg"
          onPress={handleLogin}
        >
          <Text className="text-lg font-bold text-white">Login</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text className="text-base text-white underline">
            Don't have an account? Register
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default Login;
