import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import DashboardScreen from '../screens/DashboardScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';
import MemesScreen from '../screens/MemesScreen';
import StudentTestsScreen from '../screens/StudentTestsScreen';
import StudyPlannerScreen from '../screens/StudyPlannerScreen';

const Tab = createBottomTabNavigator();

const TabIcon = ({ name, color, focused, isDark }) => (
    <View style={[styles.iconWrapper, focused && { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.25)' : 'rgba(99, 102, 241, 0.12)' }]}>
        <MaterialCommunityIcons name={name} size={22} color={color} />
    </View>
);

const TabNavigator = () => {
    const theme = useTheme();
    const C = theme.colors;
    const darkMode = useSelector(state => state.auth?.darkMode);
    const isDark = darkMode || theme.dark;
    const insets = useSafeAreaInsets();

    const bottomInset = Platform.OS === 'web' ? 0 : Math.max(insets.bottom || 0, 0);
    const tabHeight = Platform.OS === 'ios'
        ? (bottomInset > 0 ? 58 + bottomInset : 62)
        : (Platform.OS === 'web' ? 60 : (bottomInset > 0 ? 60 + bottomInset : 64));

    const paddingBottomVal = Platform.OS === 'web' ? 6 : (bottomInset > 0 ? bottomInset + 2 : 8);

    return (
        <Tab.Navigator
            sceneContainerStyle={{ flex: 1 }}
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                    borderTopColor: isDark ? '#334155' : '#E2E8F0',
                    borderTopWidth: 1,
                    height: tabHeight,
                    paddingBottom: paddingBottomVal,
                    paddingTop: 6,
                    elevation: 12,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -4 },
                    shadowOpacity: isDark ? 0.3 : 0.08,
                    shadowRadius: 10,
                },
                tabBarItemStyle: {
                    paddingVertical: 2,
                    justifyContent: 'center',
                    alignItems: 'center',
                },
                tabBarActiveTintColor: '#6366F1',
                tabBarInactiveTintColor: isDark ? '#94A3B8' : '#64748B',
                tabBarLabelStyle: {
                    fontSize: 10.5,
                    fontWeight: '700',
                    marginTop: 2,
                    marginBottom: 2,
                },
            })}
        >
            <Tab.Screen
                name="Dashboard"
                component={DashboardScreen}
                options={{
                    tabBarLabel: 'Home',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'home' : 'home-outline'} color={color} focused={focused} isDark={isDark} />
                    ),
                }}
            />
            <Tab.Screen
                name="Tests"
                component={StudentTestsScreen}
                options={{
                    tabBarLabel: 'Tests',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'clipboard-text' : 'clipboard-text-outline'} color={color} focused={focused} isDark={isDark} />
                    ),
                }}
            />
            <Tab.Screen
                name="Premium"
                component={SubscriptionScreen}
                options={{
                    tabBarLabel: 'Premium',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'crown' : 'crown-outline'} color={color} focused={focused} isDark={isDark} />
                    ),
                }}
            />
            <Tab.Screen
                name="Planner"
                component={StudyPlannerScreen}
                options={{
                    tabBarLabel: 'Planner',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'calendar-check' : 'calendar-check-outline'} color={color} focused={focused} isDark={isDark} />
                    ),
                }}
            />
            <Tab.Screen
                name="ChillCorner"
                component={MemesScreen}
                options={{
                    tabBarLabel: 'Chill',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'coffee' : 'coffee-outline'} color={color} focused={focused} isDark={isDark} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

const styles = StyleSheet.create({
    iconWrapper: {
        width: 42,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default TabNavigator;