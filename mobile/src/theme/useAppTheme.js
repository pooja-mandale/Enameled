/**
 * useAppTheme — a single hook that returns all theme tokens + a `themed()` helper.
 * Import this instead of useTheme() in any screen to get full dark/light support.
 *
 * Usage:
 *   const { C, themed } = useAppTheme();
 *   <View style={{ backgroundColor: C.background }}>
 *   <Text style={{ color: C.textPrimary }}>Hello</Text>
 */
import { useTheme } from 'react-native-paper';

export const useAppTheme = () => {
    const theme = useTheme();
    const C = theme.colors;
    const isDark = theme.dark;
    return { theme, C, isDark };
};

export default useAppTheme;
