import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

// ─── Brand Identity Colors (constant across modes) ────────────────────────────
export const BrandColors = {
    primary: '#007BFF',   // Brand Blue
    primaryDark: '#0062CC',   // Pressed Blue
    primaryBg: '#E8F2FF',   // Light Blue Tint
    secondary: '#FF7A00',   // Brand Orange
    accent: '#6F42C1',   // Logo Purple
    green: '#28A745',
    red: '#DC3545',
    gradient: ['#4158D0', '#C850C0'],
};

// ─── Semantic Design Tokens ───────────────────────────────────────────────────
export const LightTokens = {
    background: '#F4F7FB',   // Page background
    surface: '#FFFFFF',   // Cards, modals
    surfaceVariant: '#F0F5FF',   // Alternate card tint
    border: '#E2E8F0',
    divider: '#EEF2F7',
    text: '#1A202C',   // Primary text
    textSub: '#4A5568',   // Secondary text
    textMuted: '#9CA3AF',   // Disabled/hint text
    iconBg: '#EEF2FF',   // Icon containers
    overlay: 'rgba(0,0,0,0.05)',
    statusBar: 'dark-content',
};

export const DarkTokens = {
    background: '#0F1117',   // Deep dark page background
    surface: '#1A1D27',   // Cards, modals
    surfaceVariant: '#242837',   // Alternate card tint (slightly lighter)
    border: '#2D3148',
    divider: '#232639',
    text: '#F0F4FF',   // Primary text
    textSub: '#94A3B8',   // Secondary text
    textMuted: '#64748B',   // Disabled/hint text
    iconBg: '#1E2238',   // Icon containers
    overlay: 'rgba(255,255,255,0.04)',
    statusBar: 'light-content',
};

// ─── React Native Paper Themes ────────────────────────────────────────────────
export const EnamelTheme = {
    ...MD3LightTheme,
    colors: {
        ...MD3LightTheme.colors,
        primary: BrandColors.primary,
        primaryContainer: BrandColors.primaryBg,
        secondary: BrandColors.secondary,
        secondaryContainer: '#FFE8CC',
        tertiary: BrandColors.accent,
        background: LightTokens.background,
        surface: LightTokens.surface,
        surfaceVariant: LightTokens.surfaceVariant,
        onSurface: LightTokens.text,
        onSurfaceVariant: LightTokens.textSub,
        outline: LightTokens.border,
        onBackground: LightTokens.text,
        elevation: {
            level0: 'transparent',
            level1: LightTokens.surface,
            level2: LightTokens.surface,
            level3: LightTokens.surface,
            level4: LightTokens.surface,
            level5: LightTokens.surface,
        },
        // Custom extended tokens (accessed via theme.colors.*)
        card: LightTokens.surface,
        cardVariant: LightTokens.surfaceVariant,
        textPrimary: LightTokens.text,
        textSecondary: LightTokens.textSub,
        textMuted: LightTokens.textMuted,
        border: LightTokens.border,
        divider: LightTokens.divider,
        iconBg: LightTokens.iconBg,
        green: BrandColors.green,
        red: BrandColors.red,
        primaryDark: BrandColors.primaryDark,
        statusBar: LightTokens.statusBar,
    },
};

export const EnamelDarkTheme = {
    ...MD3DarkTheme,
    colors: {
        ...MD3DarkTheme.colors,
        primary: BrandColors.primary,
        primaryContainer: '#1A3A5C',
        secondary: BrandColors.secondary,
        secondaryContainer: '#3D2200',
        tertiary: '#9E78D0',
        background: DarkTokens.background,
        surface: DarkTokens.surface,
        surfaceVariant: DarkTokens.surfaceVariant,
        onSurface: DarkTokens.text,
        onSurfaceVariant: DarkTokens.textSub,
        outline: DarkTokens.border,
        onBackground: DarkTokens.text,
        elevation: {
            level0: 'transparent',
            level1: DarkTokens.surface,
            level2: DarkTokens.surfaceVariant,
            level3: DarkTokens.surfaceVariant,
            level4: DarkTokens.surfaceVariant,
            level5: DarkTokens.surfaceVariant,
        },
        // Custom extended tokens
        card: DarkTokens.surface,
        cardVariant: DarkTokens.surfaceVariant,
        textPrimary: DarkTokens.text,
        textSecondary: DarkTokens.textSub,
        textMuted: DarkTokens.textMuted,
        border: DarkTokens.border,
        divider: DarkTokens.divider,
        iconBg: DarkTokens.iconBg,
        green: BrandColors.green,
        red: BrandColors.red,
        primaryDark: BrandColors.primaryDark,
        statusBar: DarkTokens.statusBar,
    },
};
