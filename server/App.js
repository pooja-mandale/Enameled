import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Provider as ReduxProvider, useSelector } from 'react-redux';
import {
    Provider as PaperProvider,
    IconButton
} from 'react-native-paper';
// import { usePreventScreenCapture } from 'expo-screen-capture';
import { EnamalTheme, EnamalDarkTheme } from './src/theme/theme';
import { store } from './src/redux/store';
import { NavigationContainer, DefaultTheme as NavDefaultTheme, DarkTheme as NavDarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// Auth Screens
import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import PdfViewerScreen from './src/screens/PdfViewerScreen';
import StudyMaterialViewer from './src/screens/StudyMaterialViewer';

// Navigation
import TabNavigator from './src/navigation/TabNavigator';

// Student Screens
import StudentChaptersScreen from './src/screens/StudentChaptersScreen';
import StudentVolumesScreen from './src/screens/StudentVolumesScreen';
import StudentMaterialsScreen from './src/screens/StudentMaterialsScreen';
import StudentTestsScreen from './src/screens/StudentTestsScreen';
import TestScreen from './src/screens/TestScreen';
import TestResultScreen from './src/screens/TestResultScreen';
import SubscriptionScreen from './src/screens/SubscriptionScreen';
import MemesScreen from './src/screens/MemesScreen';
import AttendanceScreen from './src/screens/AttendanceScreen';
import ChapterContentScreen from './src/screens/ChapterContentScreen';
import ContactUsScreen from './src/screens/ContactUsScreen';
import QuestionViewerScreen from './src/screens/QuestionViewerScreen';
import BlogScreen from './src/screens/BlogScreen';

// Admin Screens
import AdminDashboard from './src/admin/AdminDashboard';
import SubjectsScreen from './src/admin/SubjectsScreen';
import ChaptersScreen from './src/admin/ChaptersScreen';
import AdminVolumesScreen from './src/admin/VolumesScreen';
import MaterialsScreen from './src/admin/MaterialsScreen';
import TestsScreen from './src/admin/TestsScreen';
import QuestionsScreen from './src/admin/QuestionsScreen';
import UsersScreen from './src/admin/UsersScreen';
import ReportsScreen from './src/admin/ReportsScreen';
import DailyQuestionsScreen from './src/admin/DailyQuestionsScreen';
import AdminPlannerScreen from './src/admin/AdminPlannerScreen';
import AdminContactScreen from './src/admin/AdminContactScreen';
import AdminAttendanceScreen from './src/admin/AdminAttendanceScreen';

const Stack = createNativeStackNavigator();
// --- NAVIGATION STACK & THEME WRAPPER ---
const AppContent = () => {
    // Enable screenshot prevention globally
    // usePreventScreenCapture();

    // Accessing Dark Mode from Redux
    const darkMode = useSelector((state) => state.auth?.darkMode);
    const theme = darkMode ? EnamalDarkTheme : EnamalTheme;
    const navTheme = darkMode ? NavDarkTheme : NavDefaultTheme;

    return (
        <SafeAreaProvider>
            <PaperProvider theme={theme}>
                <View style={{ flex: 1 }}>
                    <NavigationContainer theme={navTheme}>
                        <Stack.Navigator initialRouteName="Splash">
                            {/* Auth Flow */}
                            <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false, animation: 'fade' }} />
                            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false, animation: 'fade' }} />

                            {/* Student Flow */}
                            <Stack.Screen name="MainTabs" component={TabNavigator} options={{ headerShown: false, animation: 'slide_from_right' }} />
                            <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="StudentVolumes" component={StudentVolumesScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="StudentChapters" component={StudentChaptersScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="StudentMaterials" component={StudentMaterialsScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="PdfViewer" component={PdfViewerScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="StudyMaterialViewer" component={StudyMaterialViewer} options={{ headerShown: false }} />
                            <Stack.Screen name="StudentTests" component={StudentTestsScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="ChapterContent" component={ChapterContentScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="ContactUs" component={ContactUsScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="QuestionViewer" component={QuestionViewerScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="Blogs" component={BlogScreen} options={{ headerShown: false }} />

                            {/* Admin Flow */}
                            <Stack.Screen name="AdminDashboard" component={AdminDashboard} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminSubjects" component={SubjectsScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminVolumes" component={AdminVolumesScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminChapters" component={ChaptersScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminMaterials" component={MaterialsScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminTests" component={TestsScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminQuestions" component={QuestionsScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminUsers" component={UsersScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminReports" component={ReportsScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminDailyQuestions" component={DailyQuestionsScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminPlanner" component={AdminPlannerScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminInquiries" component={AdminContactScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="AdminAttendance" component={AdminAttendanceScreen} options={{ headerShown: false }} />

                            {/* Exam Mode (Full Screen) */}
                            <Stack.Screen
                                name="TestMode"
                                component={TestScreen}
                                options={{
                                    headerShown: true,
                                    title: 'Live Exam',
                                    headerBackVisible: false,
                                    animation: 'slide_from_bottom'
                                }}
                            />
                            <Stack.Screen
                                name="TestResult"
                                component={TestResultScreen}
                                options={{
                                    headerShown: false,
                                    animation: 'fade_from_bottom'
                                }}
                            />
                            <Stack.Screen
                                name="Subscription"
                                component={SubscriptionScreen}
                                options={{
                                    headerShown: false,
                                    animation: 'slide_from_bottom'
                                }}
                            />
                            <Stack.Screen
                                name="Memes"
                                component={MemesScreen}
                                options={{
                                    headerShown: false,
                                    animation: 'slide_from_bottom'
                                }}
                            />
                            <Stack.Screen
                                name="Attendance"
                                component={AttendanceScreen}
                                options={{
                                    headerShown: false,
                                    animation: 'slide_from_bottom'
                                }}
                            />
                        </Stack.Navigator>
                    </NavigationContainer>
                </View>
                <StatusBar style={darkMode ? "light" : "dark"} />
            </PaperProvider>
        </SafeAreaProvider>
    );
};

// --- ROOT COMPONENT ---
export default function App() {
    return (
        <ReduxProvider store={store}>
            <AppContent />
        </ReduxProvider>
    );
}