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
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { getPaymentHistory } from '../services/ApiService';

const PaymentHistoryScreen = ({ navigation }) => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchPaymentHistory();
  }, []);

  const fetchPaymentHistory = async () => {
    try {
      setLoading(true);
      const response = await getPaymentHistory();
      if (response.success) {
        setPayments(response.data);
      } else {
        console.error('Failed to load payment history');
      }
    } catch (error) {
      console.error('Fetch payment history failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPaymentHistory();
    setRefreshing(false);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays < 7) return `${diffDays} days ago`;
    return formatDate(dateString);
  };

  const getStatusConfig = (status) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return {
          color: '#28c76f',
          bgColor: 'rgba(40,199,111,0.15)',
          icon: 'check-circle',
          gradient: ['#28c76f', '#48da89'],
        };
      case 'pending':
        return {
          color: '#ff9f43',
          bgColor: 'rgba(255,159,67,0.15)',
          icon: 'schedule',
          gradient: ['#ff9f43', '#ffb976'],
        };
      case 'failed':
        return {
          color: '#ea5455',
          bgColor: 'rgba(234,84,85,0.15)',
          icon: 'cancel',
          gradient: ['#ea5455', '#f08182'],
        };
      default:
        return {
          color: '#666',
          bgColor: '#f0f0f0',
          icon: 'help',
          gradient: ['#666', '#888'],
        };
    }
  };

  const renderPaymentItem = ({ item }) => {
    const statusConfig = getStatusConfig(item.payment_status);
    
    return (
      <View style={[styles.voucherCard, { borderLeftColor: statusConfig.color }]}>
        {/* Left notch */}
        <View style={styles.notchLeft}>
          <View style={styles.notch} />
        </View>

        <View style={styles.voucherContent}>
          {/* Header */}
          <View style={styles.voucherHeader}>
            <View style={[styles.statusIcon, { backgroundColor: statusConfig.color }]}>
              <Icon name={statusConfig.icon} size={22} color="#fff" />
            </View>
            <View style={styles.headerInfo}>
              <Text style={styles.voucherTitle}>Wallet Recharge</Text>
              <Text style={styles.voucherDate}>{formatDate(item.created_at)}</Text>
            </View>
            <View style={styles.amountContainer}>
              <Text style={[styles.amountSign, { color: statusConfig.color }]}>+</Text>
              <Text style={[styles.amountValue, { color: statusConfig.color }]}>
                ₹{item.amount_paid}
              </Text>
            </View>
          </View>

          {/* Dashed separator */}
          <View style={styles.dashedLine} />

          {/* Details */}
          <View style={styles.detailsSection}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status</Text>
              <View style={[styles.statusPill, { backgroundColor: statusConfig.bgColor }]}>
                <Text style={[styles.statusText, { color: statusConfig.color }]}>
                  {item.payment_status.toUpperCase()}
                </Text>
              </View>
            </View>
            
            {item.payment_gateway_ref && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Transaction ID</Text>
                <Text style={styles.txnId}>
                  {item.payment_gateway_ref.length > 20 
                    ? item.payment_gateway_ref.substring(0, 20) + '...' 
                    : item.payment_gateway_ref}
                </Text>
              </View>
            )}
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Time</Text>
              <Text style={styles.detailValue}>{getTimeAgo(item.created_at)}</Text>
            </View>
          </View>
        </View>

        {/* Right notch */}
        <View style={styles.notchRight}>
          <View style={styles.notch} />
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Transactions</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#696cff" />
          <Text style={styles.loadingText}>Loading transactions...</Text>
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
        <Text style={styles.headerTitle}>Transactions</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.subHeader}>
        <Text style={styles.subHeaderTitle}>Payment History</Text>
        <Text style={styles.subHeaderText}>Your recharge & payment records</Text>
      </View>

      {payments.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrap}>
            <Icon name="receipt-long" size={48} color="#bbb" />
          </View>
          <Text style={styles.emptyTitle}>No Transactions</Text>
          <Text style={styles.emptySubtitle}>
            You haven't made any transactions yet. Recharge your wallet to get started.
          </Text>
          <TouchableOpacity 
            style={styles.rechargeButton}
            onPress={() => navigation.navigate('RechargePlansScreen')}
          >
            <View style={styles.rechargeButtonGradient}>
              <Icon name="account-balance-wallet" size={20} color="#fff" />
              <Text style={styles.rechargeButtonText}>Recharge Now</Text>
            </View>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={payments}
          renderItem={renderPaymentItem}
          keyExtractor={(item) => item.recharge_id.toString()}
          contentContainerStyle={styles.paymentsList}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#696cff']} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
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
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  rechargeButton: {
    borderRadius: 50,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#28c76f',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  rechargeButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 32,
    backgroundColor: '#28c76f',
    borderRadius: 50,
  },
  rechargeButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
  paymentsList: {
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
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderLeftWidth: 4,
    overflow: 'hidden',
  },
  notchLeft: {
    width: 16,
    justifyContent: 'center',
  },
  notchRight: {
    width: 16,
    justifyContent: 'center',
  },
  notch: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#f5f7fa',
    marginLeft: -8,
  },
  voucherContent: {
    flex: 1,
    padding: 16,
  },
  voucherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  voucherTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  voucherDate: {
    fontSize: 12,
    color: '#888',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  amountSign: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  amountValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  dashedLine: {
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 12,
  },
  detailsSection: {},
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: '#888',
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '500',
    color: '#555',
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  txnId: {
    fontSize: 11,
    fontFamily: 'monospace',
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    color: '#666',
  },
});

export default PaymentHistoryScreen;
