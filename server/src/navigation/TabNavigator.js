
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme, IconButton } from 'react-native-paper';
import DashboardScreen from '../screens/DashboardScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ResourcesScreen from '../screens/ResourcesScreen';
import MemesScreen from '../screens/MemesScreen';

import StudentTestsScreen from '../screens/StudentTestsScreen';
import StudyPlannerScreen from '../screens/StudyPlannerScreen';

const Tab = createBottomTabNavigator();

const TabNavigator = () => {
    const theme = useTheme();

    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: theme.colors.surface,
                    borderTopColor: theme.colors.outline,
                },
                tabBarActiveTintColor: '#007BFF',
                tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
            })}
        >
            <Tab.Screen
                name="Dashboard"
                component={DashboardScreen}
                options={{
                    tabBarLabel: 'Home',
                    tabBarIcon: ({ color, size }) => (
                        <IconButton icon="home" iconColor={color} size={size} />
                    ),
                }}
            />
            <Tab.Screen
                name="Tests"
                component={StudentTestsScreen}
                options={{
                    tabBarLabel: 'Tests',
                    tabBarIcon: ({ color, size }) => (
                        <IconButton icon="clipboard-text" iconColor={color} size={size} />
                    ),
                }}
            />
            <Tab.Screen
                name="Resources"
                component={ResourcesScreen}
                options={{
                    tabBarLabel: 'Resources',
                    tabBarIcon: ({ color, size }) => (
                        <IconButton icon="book-open-variant" iconColor={color} size={size} />
                    ),
                }}
            />
            <Tab.Screen
                name="Planner"
                component={StudyPlannerScreen}
                options={{
                    tabBarLabel: 'Planner',
                    tabBarIcon: ({ color, size }) => (
                        <IconButton icon="calendar-check" iconColor={color} size={size} />
                    ),
                }}
            />

            <Tab.Screen
                name="ChillCorner"
                component={MemesScreen}
                options={{
                    tabBarLabel: 'Chill Corner',
                    tabBarIcon: ({ color, size }) => (
                        <IconButton icon="coffee" iconColor={color} size={size} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

export default TabNavigator;