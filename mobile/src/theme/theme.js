import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

export const BrandColors = {
    primary: '#007BFF',   // Brand Blue
    secondary: '#FF7A00', // Brand Orange
    accent1: '#FF7A00',   // Brand Orange
    accent2: '#6F42C1',   // Logo Purple (optional, keeping for now or replacing if asked)
    accent3: '#28A745',   // Brand Green
    white: '#FFFFFF',
    background: '#F8F9FA',
};

export const EnamalTheme = {
    ...MD3LightTheme,
    colors: {
        ...MD3LightTheme.colors,
        primary: BrandColors.primary,
        secondary: BrandColors.secondary,
        tertiary: BrandColors.accent1,
        background: BrandColors.background,
        surface: BrandColors.white,
    },
};

export const EnamalDarkTheme = {
    ...MD3DarkTheme,
    colors: {
        ...MD3DarkTheme.colors,
        primary: BrandColors.primary,
        secondary: BrandColors.secondary,
        tertiary: BrandColors.accent1,
    },
};
