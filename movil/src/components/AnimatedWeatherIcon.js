import { useRef, useEffect } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getWeatherIcon } from '../utils/constants';

export default function AnimatedWeatherIcon({ condition, size = 100 }) {
  const spinAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (condition === 'Clear') {
      Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 6000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, {
            toValue: 1,
            duration: 2500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(floatAnim, {
            toValue: 0,
            duration: 2500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [condition]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const float = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  const iconName = getWeatherIcon(condition);

  if (condition === 'Clear') {
    return (
      <Animated.View style={{ transform: [{ rotate: spin }] }}>
        <MaterialCommunityIcons name={iconName} size={size} color="#FFD700" />
      </Animated.View>
    );
  }

  return (
    <Animated.View style={{ transform: [{ translateY: float }] }}>
      <MaterialCommunityIcons name={iconName} size={size} color="#fff" />
    </Animated.View>
  );
}
