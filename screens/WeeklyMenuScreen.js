import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { cancelPreBooking, getWeeklyMenus, preBookMeal } from '../services/ApiService';

function WeeklyMenuScreen({ navigation }) {
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingAction, setProcessingAction] = useState({});

  useEffect(() => {
    fetchWeeklyMenus();
  }, []);

  const fetchWeeklyMenus = async () => {
    try {
      setLoading(true);
      const data = await getWeeklyMenus();
      setMenus(data);
    } catch (error) {
      console.error('Fetch menus failed:', error);
      Alert.alert('Error', error.message || 'Failed to load menus.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchWeeklyMenus();
    setRefreshing(false);
  };

  const handleBooking = async (menuId, date, mealType) => {
    const actionKey = `${menuId}_${mealType}`;
    try {
      setProcessingAction(prev => ({ ...prev, [actionKey]: true }));
      
      const payload = { daily_menu_id: menuId, date, meal_type: mealType };
      await preBookMeal(payload);
      
      Alert.alert('Success', `${mealType} booked successfully!`);
      fetchWeeklyMenus(); // Refresh data
    } catch (error) {
      console.error('Booking failed:', error);
      Alert.alert('Error', error.message || 'Failed to book meal');
    } finally {
      setProcessingAction(prev => ({ ...prev, [actionKey]: false }));
    }
  };

  const handleCancel = async (prebookingId, mealType) => {
    try {
      setProcessingAction(prev => ({ ...prev, [prebookingId]: true }));
      
      await cancelPreBooking(prebookingId);
      
      Alert.alert('Success', `${mealType} booking cancelled!`);
      fetchWeeklyMenus(); // Refresh data
    } catch (error) {
      console.error('Cancel failed:', error);
      Alert.alert('Error', error.message || 'Failed to cancel booking');
    } finally {
      setProcessingAction(prev => ({ ...prev, [prebookingId]: false }));
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Weekly Menu</Text>
          <TouchableOpacity onPress={() => navigation.navigate('PrebookHistoryScreen')} style={styles.historyButton}>
            <Icon name="history" size={24} color="#4CAF50" />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Loading weekly menu...</Text>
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
        <Text style={styles.headerTitle}>Weekly Menu</Text>
        <TouchableOpacity onPress={() => navigation.navigate('PrebookHistoryScreen')} style={styles.historyButton}>
          <Icon name="history" size={24} color="#4CAF50" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {menus.map((menu) => (
          <View key={menu.id} style={styles.menuCard}>
            <View style={styles.dateHeader}>
              <Text style={styles.dateText}>{formatDate(menu.date)}</Text>
            </View>
            
            <View style={styles.mealSection}>
              <View style={styles.mealHeader}>
                <Icon name="free-breakfast" size={20} color="#4CAF50" />
                <Text style={styles.mealTitle}>Breakfast</Text>
              </View>
              <Text style={styles.mealDescription}>{menu.breakfast_description}</Text>
              <BookingButton
                menuId={menu.id}
                date={menu.date}
                mealType="breakfast"
                isBooked={menu.breakfast_booked || false}
                bookingId={menu.breakfast_booking_id}
                isLoading={processingAction[`${menu.id}_breakfast`]}
                onBook={handleBooking}
                onCancel={handleCancel}
              />
            </View>

            <View style={styles.mealSection}>
              <View style={styles.mealHeader}>
                <Icon name="restaurant" size={20} color="#4CAF50" />
                <Text style={styles.mealTitle}>Lunch</Text>
              </View>
              <Text style={styles.mealDescription}>{menu.lunch_description}</Text>
              <BookingButton
                menuId={menu.id}
                date={menu.date}
                mealType="lunch"
                isBooked={menu.lunch_booked || false}
                bookingId={menu.lunch_booking_id}
                isLoading={processingAction[`${menu.id}_lunch`]}
                onBook={handleBooking}
                onCancel={handleCancel}
              />
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function BookingButton({ menuId, date, mealType, isBooked, bookingId, isLoading, onBook, onCancel }) {
  return (
    <TouchableOpacity
      style={[
        styles.bookingButton,
        isBooked ? styles.cancelButton : styles.bookButton,
        isLoading && styles.buttonDisabled
      ]}
      onPress={() =>
        isBooked ? onCancel(bookingId, mealType) : onBook(menuId, date, mealType)
      }
      disabled={isLoading}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color="#fff" />
      ) : (
        <>
          <Icon 
            name={isBooked ? "cancel" : "book"} 
            size={16} 
            color="#fff" 
          />
          <Text style={styles.bookingButtonText}>
            {isBooked ? 'Cancel Booking' : `Book ${mealType}`}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
  scrollView: {
    flex: 1,
  },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    margin: 16,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  dateHeader: {
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    paddingBottom: 12,
    marginBottom: 16,
  },
  dateText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  mealSection: {
    marginBottom: 20,
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  mealTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
  },
  mealDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  bookingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  bookButton: {
    backgroundColor: '#4CAF50',
  },
  cancelButton: {
    backgroundColor: '#F44336',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  bookingButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
});

export default WeeklyMenuScreen;
