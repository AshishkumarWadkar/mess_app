import React from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Home = ({navigation}) => {
  const tiles = [
    { id: '1', title: 'Recharge Plans', icon: 'account-balance-wallet', screen: 'RechargePlansScreen' },
    { id: '2', title: 'Payment History', icon: 'history', screen: 'PaymentHistory' },
    { id: '3', title: 'Weekly Menus', icon: 'calendar-today', screen: 'WeeklyMenu' },
    { id: '4', title: 'Mark Your Leaves', icon: 'event-note', screen: 'MarkLeavesScreen' },
    { id: '5', title: 'Meals Consumed Today', icon: 'restaurant', screen: 'TodayMealsScreen' },
    { id: '6', title: 'Pre-Book History', icon: 'book-online', screen: 'PrebookHistoryScreen' },
    { id: '7', title: 'Meals Consumed History', icon: 'fastfood', screen: 'ConsumedHistoryScreen' },
    { id: '8', title: 'Open Item History', icon: 'receipt', screen: 'OpenItemHistoryScreen' },
  ];

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        onPress: async () => {
          await AsyncStorage.clear();
          navigation.replace('Login'); // or navigation.navigate if not resetting stack
        },
        style: 'destructive',
      },
    ]);
  };

  const renderTile = ({ item }) => (
    <TouchableOpacity
      style={styles.tile}
      onPress={() => navigation.navigate(item.screen)}>
      <Icon name={item.icon} size={40} color="#4CAF50" />
      <Text style={styles.tileText}>{item.title}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Logout Button */}
      <View style={styles.logoutContainer}>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Icon name="logout" size={20} color="#fff" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Grid */}
      <FlatList
        data={tiles}
        renderItem={renderTile}
        keyExtractor={item => item.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  logoutContainer: {
    alignItems: 'flex-end',
    padding: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d32f2f',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  logoutText: {
    color: '#fff',
    marginLeft: 6,
    fontWeight: 'bold',
  },
  grid: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  tile: {
    flex: 1,
    margin: 8,
    padding: 16,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  tileText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#333',
  },
});

export default Home;
