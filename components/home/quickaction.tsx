import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons'; // ✅ add this

const QuickActions = () => {
  const router = useRouter();

  return (
    <View>
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.quickActions}>
        
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push('/(tabs)/crops')}
        >
          <View style={styles.actionRow}>
            <Ionicons name="leaf-outline" size={22} color="#21CC36" />
            <Text style={styles.actionTitle}>Crop</Text>
          </View>
          <Text style={styles.actionSub}>3 alerts</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push('/(tabs)/scheme')}
        >
          <View style={styles.actionRow}>
            <Ionicons name="business-outline" size={22} color="#21CC36" />
            <Text style={styles.actionTitle}>Govt Schemes</Text>
          </View>
          <Text style={styles.actionSub}>1 new opportunity</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => router.push('/(tabs)/cart')}
        >
          <View style={styles.actionRow}>
            <Ionicons name="cart-outline" size={22} color="#21CC36" />
            <Text style={styles.actionTitle}>Cart</Text>
          </View>
          <Text style={styles.actionSub}>2 items pending</Text>
        </TouchableOpacity>
        
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 12,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
    justifyContent: 'space-between',
  },
  actionCard: {
    width: '47%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  actionTitle: {
    fontWeight: '700',
    fontSize: 16,
    marginLeft: 8, // spacing between icon and text
  },
  actionSub: {
    color: '#7E7E7E',
    fontSize: 13,
  },
});

export default QuickActions;
