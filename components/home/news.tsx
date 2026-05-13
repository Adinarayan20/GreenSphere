import React from 'react'
import { View, Text, StyleSheet } from 'react-native'

const News = () => (
  <View>
    <Text style={styles.sectionTitle}>Latest News</Text>
    <View style={styles.newsCard}>
      <Text style={styles.newsTitle}>Drone Applications in Agriculture</Text>
      <Text>Explore how drones are revolutionizing crop monitoring.</Text>
    </View>
  </View>
)

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 12,
  },
  newsCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginTop: 10,
    elevation: 1,
  },
  newsTitle: {
    fontWeight: '700',
    fontSize: 16,
    marginBottom: 6,
  }
})

export default News
