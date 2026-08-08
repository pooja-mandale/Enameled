import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DashboardScreen from '../screens/DashboardScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';
import MemesScreen from '../screens/MemesScreen';
import StudentTestsScreen from '../screens/StudentTestsScreen';
import StudyPlannerScreen from '../screens/StudyPlannerScreen';

const Tab = createBottomTabNavigator();

const TabIcon = ({ name, color, focused }) => (
    <View style={[styles.iconWrapper, focused && styles.iconWrapperActive]}>
        <MaterialCommunityIcons name={name} size={24} color={color} />
    </View>
);

const TabNavigator = () => {
    const theme = useTheme();
    const C = theme.colors;
    const isDark = theme.dark;
    const insets = useSafeAreaInsets();

    return (
        <Tab.Navigator
            sceneContainerStyle={{ flex: 1 }}
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: C.card,
                    borderTopColor: C.border,
                    borderTopWidth: 1,
                    height: 65 + (insets.bottom > 0 ? insets.bottom - 10 : 15),
                    paddingBottom: insets.bottom > 0 ? insets.bottom : 20,
                    paddingTop: 12,
                    elevation: 10,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -4 },
                    shadowOpacity: isDark ? 0.4 : 0.08,
                    shadowRadius: 12,
                },
                tabBarActiveTintColor: C.primary,
                tabBarInactiveTintColor: C.textMuted,
                tabBarLabelStyle: {
                    fontSize: 10,
                    fontWeight: '700',
                    marginTop: 0,
                    marginBottom: insets.bottom > 0 ? 0 : 5,
                },
            })}
        >
            <Tab.Screen
                name="Dashboard"
                component={DashboardScreen}
                options={{
                    tabBarLabel: 'Home',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'home' : 'home-outline'} color={color} focused={focused} />
                    ),
                }}
            />
            <Tab.Screen
                name="Tests"
                component={StudentTestsScreen}
                options={{
                    tabBarLabel: 'Tests',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'clipboard-text' : 'clipboard-text-outline'} color={color} focused={focused} />
                    ),
                }}
            />
            <Tab.Screen
                name="Premium"
                component={SubscriptionScreen}
                options={{
                    tabBarLabel: 'Premium',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'crown' : 'crown-outline'} color={color} focused={focused} />
                    ),
                }}
            />
            <Tab.Screen
                name="Planner"
                component={StudyPlannerScreen}
                options={{
                    tabBarLabel: 'Planner',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'calendar-check' : 'calendar-check-outline'} color={color} focused={focused} />
                    ),
                }}
            />
            <Tab.Screen
                name="ChillCorner"
                component={MemesScreen}
                options={{
                    tabBarLabel: 'Chill',
                    tabBarIcon: ({ color, focused }) => (
                        <TabIcon name={focused ? 'coffee' : 'coffee-outline'} color={color} focused={focused} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

const styles = StyleSheet.create({
    iconWrapper: {
        width: 44, height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconWrapperActive: {
        backgroundColor: 'rgba(99, 102, 241, 0.12)', // Subtle indigo/primary wash
    },
});

export default TabNavigator;