import { LinearGradient } from 'expo-linear-gradient';
import { getGradientColors } from '../utils/constants';
import { useSettings } from '../context/SettingsContext';

const lightTint = (hex, amount) => {
  if (!hex) return hex;
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0x00FF) + amount);
  const b = Math.min(255, (num & 0x0000FF) + amount);
  return `rgb(${r},${g},${b})`;
};

export default function GradientBackground({ temp, condition, children }) {
  const { theme } = useSettings();
  const base = getGradientColors(temp, condition);
  const colors = theme === 'light'
    ? base.map(c => lightTint(c, 140))
    : base;
  return (
    <LinearGradient colors={colors} style={{ flex: 1 }} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
      {children}
    </LinearGradient>
  );
}
