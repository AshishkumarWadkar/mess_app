import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import RazorpayCheckout from 'react-native-razorpay';
import Toast from 'react-native-toast-message';
import { getRechargePlans, initiatePayment, confirmRazorpayPayment } from '../services/ApiService';

const RechargePlansScreen = ({ navigation }) => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    fetchRechargePlans();
  }, []);

  const fetchRechargePlans = async () => {
    try {
      setLoading(true);
      const response = await getRechargePlans();
      if (response.success) {
        setPlans(response.data);
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'Failed to load recharge plans',
        });
      }
    } catch (error) {
      console.error('Fetch recharge plans failed:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to load recharge plans',
      });
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchRechargePlans();
    setRefreshing(false);
  };

  const openPaymentModal = (plan) => {
    setSelectedPlan(plan);
    setShowPaymentModal(true);
  };

  const handlePayment = async () => {
    if (!selectedPlan) return;
    
    try {
      setProcessingPayment(selectedPlan.plan_id);
      setShowPaymentModal(false);
      
      const paymentResponse = await initiatePayment({
        plan_id: selectedPlan.plan_id,
        amount: selectedPlan.amount,
      });

      if (!paymentResponse.success) {
        throw new Error(paymentResponse.message || 'Payment initiation failed');
      }

      const options = {
        description: `Recharge Plan - ${selectedPlan.plan_name}`,
        image: 'https://your-logo-url.com/logo.png',
        currency: 'INR',
        key: 'rzp_test_jT24UuHdJEdjkL',
        amount: selectedPlan.amount * 100,
        name: 'Mess Recharge',
        order_id: paymentResponse.data.order_id,
        prefill: {
          email: 'customer@example.com',
          contact: '9999999999',
        },
        theme: { color: '#696cff' },
      };

      const data = await RazorpayCheckout.open(options);
      
      const confirmResponse = await confirmRazorpayPayment({
        payment_id: data.razorpay_payment_id,
        order_id: data.razorpay_order_id,
        signature: data.razorpay_signature,
      });

      if (confirmResponse.status === 'success') {
        Toast.show({
          type: 'success',
          text1: 'Payment Successful',
          text2: `Recharge of ₹${selectedPlan.amount} completed successfully`,
        });
        fetchRechargePlans();
      } else {
        throw new Error('Payment confirmation failed');
      }
    } catch (error) {
      console.error('Payment failed:', error);
      Toast.show({
        type: 'error',
        text1: 'Payment Failed',
        text2: error.message || 'Payment could not be processed',
      });
    } finally {
      setProcessingPayment(null);
      setSelectedPlan(null);
    }
  };

  const renderPlanCard = ({ item }) => {
    const isSubscription = item.type === 'subscription';
    const gradientColors = isSubscription 
      ? ['#696cff', '#8592ff'] 
      : ['#28c76f', '#48da89'];
    
    return (
      <TouchableOpacity 
        style={[
          styles.voucherCard,
          { borderLeftColor: isSubscription ? '#696cff' : '#28c76f' }
        ]}
        onPress={() => openPaymentModal(item)}
        activeOpacity={0.9}
      >
        {/* Left notches */}
        <View style={styles.notchContainer}>
          <View style={styles.notch} />
          <View style={styles.notch} />
        </View>

        <View style={styles.voucherBody}>
          {/* Header */}
          <View style={styles.voucherHeader}>
            <View style={[styles.planIcon, { backgroundColor: isSubscription ? '#696cff' : '#28c76f' }]}>
              <Icon 
                name={isSubscription ? 'workspace-premium' : 'account-balance-wallet'} 
                size={24} 
                color="#fff" 
              />
            </View>
            <View style={[
              styles.planBadge,
              { backgroundColor: isSubscription ? 'rgba(105,108,255,0.15)' : 'rgba(40,199,111,0.15)' }
            ]}>
              <Text style={[
                styles.planBadgeText,
                { color: isSubscription ? '#696cff' : '#28c76f' }
              ]}>
                {isSubscription ? 'SUBSCRIPTION' : 'TOP-UP'}
              </Text>
            </View>
          </View>

          {/* Dashed separator */}
          <View style={styles.dashedLine} />

          {/* Plan details */}
          <View style={styles.planDetails}>
            <Text style={styles.planName}>{item.plan_name}</Text>
            <View style={styles.amountRow}>
              <Text style={styles.currencySymbol}>₹</Text>
              <Text style={styles.amountValue}>{item.amount}</Text>
            </View>
            <View style={styles.validityRow}>
              <Icon 
                name={isSubscription ? 'event-available' : 'all-inclusive'} 
                size={14} 
                color="#888" 
              />
              <Text style={styles.validityText}>
                {isSubscription ? 'Valid till May 15' : 'No Expiry'}
              </Text>
            </View>
          </View>

          {/* Select button */}
          <View style={styles.selectButton}>
            <Text style={styles.selectButtonText}>Select Plan</Text>
            <Icon name="chevron-right" size={18} color="#666" />
          </View>
        </View>

        {/* Right notches */}
        <View style={styles.notchContainer}>
          <View style={styles.notch} />
          <View style={styles.notch} />
        </View>

        {/* Processing overlay */}
        {processingPayment === item.plan_id && (
          <View style={styles.processingOverlay}>
            <ActivityIndicator size="large" color="#696cff" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const PaymentModal = () => (
    <Modal
      visible={showPaymentModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowPaymentModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {selectedPlan && (
            <>
              {/* Preview */}
              <View 
                style={[styles.previewCard, { backgroundColor: selectedPlan.type === 'subscription' ? '#696cff' : '#28c76f' }]}
              >
                <View style={styles.previewIcon}>
                  <Icon 
                    name={selectedPlan.type === 'subscription' ? 'workspace-premium' : 'account-balance-wallet'} 
                    size={28} 
                    color="#fff" 
                  />
                </View>
                <View style={styles.previewBadge}>
                  <Text style={styles.previewBadgeText}>
                    {selectedPlan.type === 'subscription' ? 'SUBSCRIPTION' : 'TOP-UP'}
                  </Text>
                </View>
                <Text style={styles.previewAmount}>₹{selectedPlan.amount}</Text>
                <Text style={styles.previewName}>{selectedPlan.plan_name}</Text>
              </View>

              {/* Info rows */}
              <View style={styles.infoSection}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Amount</Text>
                  <Text style={styles.infoValue}>₹{selectedPlan.amount}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Type</Text>
                  <Text style={styles.infoValue}>
                    {selectedPlan.type === 'subscription' ? 'Subscription' : 'Top-up'}
                  </Text>
                </View>
              </View>

              {/* Action buttons */}
              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={() => setShowPaymentModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.payButton}
                  onPress={handlePayment}
                >
                  <Icon name="lock" size={18} color="#fff" />
                  <Text style={styles.payButtonText}>Pay Securely</Text>
                </TouchableOpacity>
              </View>

              {/* Secure badge */}
              <View style={styles.secureBadge}>
                <Icon name="verified-user" size={14} color="#28c76f" />
                <Text style={styles.secureText}>Secured by Razorpay</Text>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Recharge</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#696cff" />
          <Text style={styles.loadingText}>Loading plans...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Recharge</Text>
        <TouchableOpacity onPress={() => navigation.navigate('PaymentHistory')} style={styles.historyButton}>
          <Icon name="history" size={24} color="#696cff" />
        </TouchableOpacity>
      </View>

      <View style={styles.subHeader}>
        <Text style={styles.subHeaderTitle}>Select a Plan</Text>
        <Text style={styles.subHeaderText}>Choose a plan to add balance</Text>
      </View>

      {plans.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrap}>
            <Icon name="account-balance-wallet" size={48} color="#bbb" />
          </View>
          <Text style={styles.emptyTitle}>No Plans Available</Text>
          <Text style={styles.emptySubtitle}>Check back later for recharge plans</Text>
        </View>
      ) : (
        <FlatList
          data={plans}
          renderItem={renderPlanCard}
          keyExtractor={(item) => item.plan_id.toString()}
          contentContainerStyle={styles.plansList}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#696cff']} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      <PaymentModal />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  historyButton: {
    padding: 8,
  },
  placeholder: {
    width: 40,
  },
  subHeader: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  subHeaderTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  subHeaderText: {
    fontSize: 14,
    color: '#888',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIconWrap: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
  },
  plansList: {
    padding: 16,
  },
  
  // Voucher Card Styles
  voucherCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    borderLeftWidth: 4,
    overflow: 'hidden',
  },
  notchContainer: {
    width: 20,
    justifyContent: 'space-around',
    paddingVertical: 30,
  },
  notch: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#f5f7fa',
    marginLeft: -10,
  },
  voucherBody: {
    flex: 1,
    padding: 20,
  },
  voucherHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  planIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  planBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  planBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  dashedLine: {
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#e8e8e8',
    marginBottom: 16,
  },
  planDetails: {
    alignItems: 'center',
    marginBottom: 16,
  },
  planName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
  },
  amountValue: {
    fontSize: 42,
    fontWeight: '700',
    color: '#333',
    marginLeft: 4,
  },
  validityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  validityText: {
    fontSize: 12,
    color: '#888',
    marginLeft: 4,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f5',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    alignSelf: 'center',
  },
  selectButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    marginRight: 4,
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  previewCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  previewIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  previewBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 12,
  },
  previewBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  previewAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  previewName: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  infoSection: {
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: {
    fontSize: 14,
    color: '#888',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  payButton: {
    flex: 2,
    flexDirection: 'row',
    padding: 14,
    backgroundColor: '#28c76f',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 6,
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secureText: {
    fontSize: 12,
    color: '#888',
    marginLeft: 4,
  },
});

export default RechargePlansScreen;
