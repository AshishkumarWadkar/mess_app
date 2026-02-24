import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { getWeeklyMenus, preBookMeal, cancelPreBooking } from '../services/ApiService';

const PrebookHistoryScreen = ({ navigation }) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingAction, setProcessingAction] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const menus = await getWeeklyMenus();
      
      // Transform menu data to include booking information
      const bookingsData = menus.map(menu => ({
        id: menu.id,
        date: menu.date,
        breakfast: {
          description: menu.breakfast_description,
          isBooked: menu.breakfast_booked || false,
          bookingId: menu.breakfast_booking_id || null,
        },
        lunch: {
          description: menu.lunch_description,
          isBooked: menu.lunch_booked || false,
          bookingId: menu.lunch_booking_id || null,
        },
      }));
      
      setBookings(bookingsData);
    } catch (error) {
      console.error('Fetch bookings failed:', error);
      Alert.alert('Error', 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBookings();
    setRefreshing(false);
  };

  const handleBooking = async (menuId, mealType) => {
    try {
      setProcessingAction(`${menuId}_${mealType}`);
      
      const payload = {
        daily_menu_id: menuId,
        date: bookings.find(b => b.id === menuId)?.date,
        meal_type: mealType,
      };
      
      await preBookMeal(payload);
      
      Alert.alert('Success', `${mealType} booked successfully!`);
      fetchBookings(); // Refresh data
    } catch (error) {
      console.error('Booking failed:', error);
      Alert.alert('Error', error.message || 'Failed to book meal');
    } finally {
      setProcessingAction(null);
    }
  };

  const handleCancel = async (bookingId) => {
    try {
      setProcessingAction(bookingId);
      
      await cancelPreBooking(bookingId);
      
      Alert.alert('Success', 'Booking cancelled successfully!');
      fetchBookings(); // Refresh data
    } catch (error) {
      console.error('Cancel failed:', error);
      Alert.alert('Error', error.message || 'Failed to cancel booking');
    } finally {
      setProcessingAction(null);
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

  const renderMealItem = (meal, mealType, menuId) => (
    <View style={styles.mealItem}>
      <View style={styles.mealInfo}>
        <Text style={styles.mealType}>{mealType.charAt(0).toUpperCase() + mealType.slice(1)}</Text>
        <Text style={styles.mealDescription}>{meal.description}</Text>
      </View>
      
      <TouchableOpacity
        style={[
          styles.actionButton,
          meal.isBooked ? styles.cancelButton : styles.bookButton,
          processingAction === `${menuId}_${mealType}` && styles.buttonDisabled
        ]}
        onPress={() => 
          meal.isBooked 
            ? handleCancel(meal.bookingId)
            : handleBooking(menuId, mealType)
        }
        disabled={processingAction === `${menuId}_${mealType}`}
      >
        {processingAction === `${menuId}_${mealType}` ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <>
            <Icon 
              name={meal.isBooked ? "cancel" : "book"} 
              size={16} 
              color="#fff" 
            />
            <Text style={styles.actionButtonText}>
              {meal.isBooked ? 'Cancel' : 'Book'}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderBookingCard = ({ item }) => (
    <View style={styles.bookingCard}>
      <View style={styles.dateHeader}>
        <Text style={styles.dateText}>{formatDate(item.date)}</Text>
      </View>
      
      {renderMealItem(item.breakfast, 'breakfast', item.id)}
      {renderMealItem(item.lunch, 'lunch', item.id)}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Icon name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Meal Bookings</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Loading bookings...</Text>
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
        <Text style={styles.headerTitle}>Meal Bookings</Text>
        <TouchableOpacity onPress={() => navigation.navigate('WeeklyMenu')} style={styles.menuButton}>
          <Icon name="restaurant-menu" size={24} color="#4CAF50" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={bookings}
        renderItem={renderBookingCard}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.bookingsList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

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
  menuButton: {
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
  bookingsList: {
    padding: 16,
  },
  bookingCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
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
  mealItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f8f8f8',
  },
  mealInfo: {
    flex: 1,
    marginRight: 12,
  },
  mealType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  mealDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    minWidth: 80,
    justifyContent: 'center',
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
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
});

export default PrebookHistoryScreen;
