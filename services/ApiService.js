import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage'; 

// Base URL for the API
const API_BASE_URL = 'http://10.10.20.29:8000/api'; 

// Create an Axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, 
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor to inject token into headers
apiClient.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('authToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Helper function to handle API requests
const apiRequest = async (method, url, data = null) => {
  try {
    console.log(`Making ${method.toUpperCase()} request to ${url}`, data);
    const response = await apiClient.request({ method, url, data });
    console.log('API response:', response.data);
    return response.data;
  } catch (error) {
    console.log('API error:', error);
    console.log('Error response:', error.response?.data);
    console.log('Error status:', error.response?.status);
    console.log('Error headers:', error.response?.headers);
    
    // Handle network errors specifically
    if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
      throw {
        message: 'Cannot connect to server. Please check if the API server is running and your network connection.',
        status: 0,
        data: null,
        isNetworkError: true
      };
    }
    
    // Return more detailed error information
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error || 
                        error.message || 
                        'An error occurred';
    
    throw { 
      message: errorMessage,
      status: error.response?.status,
      data: error.response?.data
    };
  }
};

// Function to handle user login
export const loginUser = (credentials) => apiRequest('post', '/login', credentials);

// Function to fetch user details
export const getUserDetails = (userId) => apiRequest('get', `/users/${userId}`);

// ============================================
// SECURE BIOMETRIC AUTHENTICATION APIs
// ============================================

// Register biometric public key with server (requires auth token)
export const registerBiometric = (payload) => apiRequest('post', '/biometric/register', payload);

// Remove biometric registration
export const removeBiometric = () => apiRequest('post', '/biometric/remove');

// Check if biometric is registered for user/device
export const checkBiometricStatus = (payload) => apiRequest('post', '/biometric/status', payload);

// Request a challenge for biometric verification
export const requestBiometricChallenge = (payload) => apiRequest('post', '/biometric/challenge', payload);

// Verify biometric signature and get auth token
export const verifyBiometricSignature = (payload) => apiRequest('post', '/biometric/verify', payload);

// Function to fetch weekly menus
export const getWeeklyMenus = () => apiRequest('get', '/weekly-menus');

// Function to pre-book meals
export const preBookMeal = (payload) => apiRequest('post', '/prebooking', payload);

// Function to cancel pre-booking
export const cancelPreBooking = (id) => apiRequest('delete', `/prebooking/${id}`);

// Function to get recharge plans
export const getRechargePlans = () => apiRequest('get', '/recharge-plans');

// Function to initiate payment
export const initiatePayment = (payload) => apiRequest('post', '/payment/initiate', payload);

// Function to confirm Razorpay payment
export const confirmRazorpayPayment = (payload) => apiRequest('post', '/payment/razorpay/confirm', payload);

// Function to get payment history
export const getPaymentHistory = () => apiRequest('get', '/payment/history');

// Export the axios client for global usage
export default apiClient;
