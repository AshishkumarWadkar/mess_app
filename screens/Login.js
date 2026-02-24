import React, { useRef, useState, useEffect } from 'react';
import { SafeAreaView, Text, TextInput, TouchableOpacity, View, Image, Alert, Platform } from 'react-native';
import Toast from 'react-native-toast-message';
import LoginImage from '../assets/Login.jpg';
import Logo from '../assets/Logo.jpg';
import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  loginUser, 
  registerBiometric, 
  checkBiometricStatus, 
  requestBiometricChallenge, 
  verifyBiometricSignature 
} from '../services/ApiService';

// Initialize biometrics instance
const rnBiometrics = new ReactNativeBiometrics({ allowDeviceCredentials: true });

// Generate a unique device ID for this installation
const getDeviceId = async () => {
  let deviceId = await AsyncStorage.getItem('deviceId');
  if (!deviceId) {
    // Generate a unique device identifier
    deviceId = `${Platform.OS}_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    await AsyncStorage.setItem('deviceId', deviceId);
  }
  return deviceId;
};

function Login({ navigation }) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [pin, setPin] = useState(['', '', '', '']);
  const [showPin, setShowPin] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState(null);
  const [biometricRegistered, setBiometricRegistered] = useState(false);
  const pinRefs = useRef([]);

  // Check biometric availability on component mount
  useEffect(() => {
    checkBiometricAvailability();
  }, []);

  // Check if biometric is available and if it's registered for this device
  const checkBiometricAvailability = async () => {
    try {
      const { available, biometryType } = await rnBiometrics.isSensorAvailable();
      setBiometricAvailable(available);
      setBiometricType(biometryType);

      if (available) {
        // Check if we have a stored phone number for biometric login
        const storedPhone = await AsyncStorage.getItem('biometricPhone');
        if (storedPhone) {
          setPhoneNumber(storedPhone);
          // Check if biometric keys exist on device
          const { keysExist } = await rnBiometrics.biometricKeysExist();
          setBiometricRegistered(keysExist);
        }
      }
    } catch (error) {
      console.log('Error checking biometric availability:', error);
    }
  };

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

  const handleLogin = async () => {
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

    try {
      console.log('Attempting login with:', {phone: phoneNumber, pin: enteredPin});
      const response = await loginUser({phone: phoneNumber, pin: enteredPin});
      console.log('Login response:', response);
      
      if (response.status && response.user) {
        const user = response.user;
        console.log('Login successful, user:', user);

        Toast.show({
          type: 'success',
          text1: 'Login Successful',
          text2: `Welcome back, ${user.first_name}!`,
        });

        // Store the auth token
        await AsyncStorage.setItem('authToken', response.token);
        await AsyncStorage.setItem('userData', JSON.stringify(user));
        
        // Offer biometric registration if available and not already registered
        if (biometricAvailable) {
          const { keysExist } = await rnBiometrics.biometricKeysExist();
          const storedPhone = await AsyncStorage.getItem('biometricPhone');
          
          // Only offer if not already registered for this phone number
          if (!keysExist || storedPhone !== phoneNumber) {
            offerBiometricRegistration(user, phoneNumber);
          } else {
            navigation.navigate('Home');
          }
        } else {
          navigation.navigate('Home');
        }
      } else {
        throw new Error(response.message || 'Login failed');
      }
    } catch (error) {
      console.log('Login error:', error);
      
      let errorMessage = error.message || 'Invalid mobile number or PIN.';
      
      if (error.isNetworkError) {
        errorMessage = 'Cannot connect to server. Please check:\n• API server is running\n• Network connection\n• Try restarting the app';
      }
      
      Toast.show({
        type: 'error',
        text1: 'Login Failed',
        text2: errorMessage,
      });
    }
  };

  /**
   * Offer to register biometric authentication after successful login.
   * This creates cryptographic keys in the device's secure enclave.
   */
  const offerBiometricRegistration = async (user, phone) => {
    const biometricName = biometricType === BiometryTypes.FaceID ? 'Face ID' : 
                         biometricType === BiometryTypes.TouchID ? 'Touch ID' : 
                         'Biometric';

    Alert.alert(
      `Enable ${biometricName} Login`,
      `Would you like to enable ${biometricName} for faster and more secure logins?`,
      [
        { 
          text: 'Not Now', 
          onPress: () => navigation.navigate('Home'),
          style: 'cancel'
        },
        { 
          text: 'Enable', 
          onPress: () => registerBiometricKeys(user, phone)
        },
      ]
    );
  };

  /**
   * Register biometric keys with the server.
   * This creates an RSA key pair where:
   * - Private key is stored in device's secure enclave (protected by biometrics)
   * - Public key is sent to server for signature verification
   */
  const registerBiometricKeys = async (user, phone) => {
    try {
      Toast.show({
        type: 'info',
        text1: 'Setting up biometric...',
        text2: 'Please wait while we configure secure authentication.',
      });

      // Delete existing keys if any
      const { keysExist } = await rnBiometrics.biometricKeysExist();
      if (keysExist) {
        await rnBiometrics.deleteKeys();
      }

      // Create new RSA key pair in secure enclave
      const { publicKey } = await rnBiometrics.createKeys();

      if (!publicKey) {
        throw new Error('Failed to generate biometric keys');
      }

      // Get device identifier
      const deviceId = await getDeviceId();

      // Register public key with server
      const response = await registerBiometric({
        public_key: publicKey,
        device_id: deviceId,
      });

      if (response.status) {
        // Store phone number for biometric login
        await AsyncStorage.setItem('biometricPhone', phone);
        setBiometricRegistered(true);

        Toast.show({
          type: 'success',
          text1: 'Biometric Enabled',
          text2: 'You can now use biometric authentication to login.',
        });
      } else {
        throw new Error(response.message || 'Server registration failed');
      }

      navigation.navigate('Home');
    } catch (error) {
      console.log('Biometric registration error:', error);
      
      Toast.show({
        type: 'error',
        text1: 'Biometric Setup Failed',
        text2: error.message || 'Could not enable biometric authentication.',
      });

      navigation.navigate('Home');
    }
  };

  /**
   * Perform secure biometric login using challenge-response protocol:
   * 1. Request a challenge from the server
   * 2. Sign the challenge using biometrics (which accesses the private key)
   * 3. Send signature to server for verification
   * 4. Server verifies signature using stored public key
   * 5. Receive auth token upon successful verification
   */
  const handleBiometricLogin = async () => {
    try {
      // Verify biometric sensor is available
      const { available, biometryType } = await rnBiometrics.isSensorAvailable();

      if (!available) {
        Toast.show({
          type: 'error',
          text1: 'Biometric Unavailable',
          text2: biometryType 
            ? `${biometryType} is not set up on this device.`
            : 'Biometric authentication is not available.',
        });
        return;
      }

      // Check if biometric keys exist on device
      const { keysExist } = await rnBiometrics.biometricKeysExist();
      if (!keysExist) {
        Toast.show({
          type: 'error',
          text1: 'Biometric Not Set Up',
          text2: 'Please login with PIN first to enable biometric authentication.',
        });
        return;
      }

      // Get stored phone number
      const storedPhone = await AsyncStorage.getItem('biometricPhone');
      if (!storedPhone) {
        Toast.show({
          type: 'error',
          text1: 'No Account Linked',
          text2: 'Please login with PIN first to enable biometric authentication.',
        });
        return;
      }

      const deviceId = await getDeviceId();

      // Step 1: Request challenge from server
      Toast.show({
        type: 'info',
        text1: 'Authenticating...',
        text2: 'Please wait while we verify your identity.',
      });

      const challengeResponse = await requestBiometricChallenge({
        phone: storedPhone,
        device_id: deviceId,
      });

      if (!challengeResponse.status || !challengeResponse.challenge) {
        throw new Error(challengeResponse.message || 'Failed to get authentication challenge');
      }

      const challenge = challengeResponse.challenge;

      // Step 2: Sign the challenge using biometrics
      // This will prompt for biometric authentication
      const biometricName = biometryType === BiometryTypes.FaceID ? 'Face ID' : 
                           biometryType === BiometryTypes.TouchID ? 'Touch ID' : 
                           'biometrics';

      const { success, signature } = await rnBiometrics.createSignature({
        promptMessage: `Verify ${biometricName} to login`,
        payload: challenge,
      });

      if (!success || !signature) {
        Toast.show({
          type: 'error',
          text1: 'Authentication Cancelled',
          text2: 'Biometric verification was not completed.',
        });
        return;
      }

      // Step 3: Send signature to server for verification
      const verifyResponse = await verifyBiometricSignature({
        phone: storedPhone,
        device_id: deviceId,
        signature: signature,
      });

      if (verifyResponse.status && verifyResponse.token) {
        // Step 4: Store token and navigate
        await AsyncStorage.setItem('authToken', verifyResponse.token);
        await AsyncStorage.setItem('userData', JSON.stringify(verifyResponse.user));

        Toast.show({
          type: 'success',
          text1: 'Login Successful',
          text2: `Welcome back, ${verifyResponse.user.first_name}!`,
        });

        navigation.navigate('Home');
      } else {
        throw new Error(verifyResponse.message || 'Biometric verification failed');
      }
    } catch (error) {
      console.log('Biometric login error:', error);

      let errorMessage = error.message || 'Biometric authentication failed.';
      
      // Handle specific error cases
      if (errorMessage.includes('not registered')) {
        errorMessage = 'Biometric not set up for this device. Please login with PIN first.';
        // Clear local biometric data since server doesn't have it
        await AsyncStorage.removeItem('biometricPhone');
        setBiometricRegistered(false);
      }

      Toast.show({
        type: 'error',
        text1: 'Login Failed',
        text2: errorMessage,
      });
    }
  };

  const getBiometricButtonText = () => {
    if (!biometricAvailable) return 'Biometric Unavailable';
    if (biometricType === BiometryTypes.FaceID) return 'Login with Face ID';
    if (biometricType === BiometryTypes.TouchID) return 'Login with Touch ID';
    return 'Login with Biometrics';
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
        
        {biometricAvailable && (
          <TouchableOpacity
            className={`items-center justify-center w-full h-12 mb-4 rounded-lg shadow-lg ${
              biometricRegistered ? 'bg-blue-500' : 'bg-gray-400'
            }`}
            onPress={handleBiometricLogin}
            disabled={!biometricRegistered}
          >
            <Text className="text-lg font-bold text-white">
              {getBiometricButtonText()}
            </Text>
          </TouchableOpacity>
        )}
        
        {biometricAvailable && !biometricRegistered && (
          <Text className="mb-4 text-xs text-gray-300 text-center">
            Login with PIN first to enable biometric authentication
          </Text>
        )}
        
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
