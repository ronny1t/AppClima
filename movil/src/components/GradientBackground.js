import { LinearGradient } from 'expo-linear-gradient';
import { getGradientColors } from '../utils/constants';

export default function GradientBackground({ temp, condition, children }) {
  const colors = getGradientColors(temp, condition);
  return (
    <LinearGradient colors={colors} style={{ flex: 1 }} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
      {children}
    </LinearGradient>
  );
}
