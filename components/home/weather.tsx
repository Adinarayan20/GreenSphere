import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';

const API_KEY = 'a51f0c231dac27d60e44813a473c6523'; // Replace with your real key

export default function WeatherCard() {
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return setError('Permission denied');

        const { coords } = await Location.getCurrentPositionAsync({});
        const res = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=${coords.latitude}&lon=${coords.longitude}&units=metric&appid=${API_KEY}`
        );
        const data = await res.json();

        if (data.cod !== 200) throw new Error(data.message);
        setWeather(data);
      } catch (e) {
        console.log(e);
        setError('Failed to load weather');
      }
    })();
  }, []);

  if (error) return <Text style={styles.text}>{error}</Text>;
  if (!weather?.main) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <View style={styles.card}>
      <Text style={styles.text}>
        {weather.name}: {Math.round(weather.main.temp)}°C, {weather.weather?.[0]?.main}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#56AB2F',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    margin: 20,
  },
  text: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
