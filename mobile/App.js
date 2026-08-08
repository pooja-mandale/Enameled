import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Provider as ReduxProvider, useSelector } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import {
    Provider as PaperProvider,
    IconButton
} from 'react-native-paper';
// import { usePreventScreenCapture } from 'expo-screen-capture';
import { EnamelTheme, EnamelDarkTheme } from './src/theme/theme';
import { store, persistor } from './src/redux/store';
import { NavigationContainer, DefaultTheme as NavDefaultTheme, DarkTheme as NavDarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, ActivityIndicator } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

// Auth Screens
import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import VerifyOTPScreen from './src/screens/VerifyOTPScreen';
import ResetPasswordScreen from './src/screens/ResetPasswordScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import StudyMaterialViewer from './src/screens/StudyMaterialViewer';

// Navigation
import TabNavigator from './src/navigation/TabNavigator';
import Sidebar from './src/components/Sidebar';

// Student Screens
import StudentChaptersScreen from './src/screens/StudentChaptersScreen';
import StudentMaterialsScreen from './src/screens/StudentMaterialsScreen';
import StudentTestsScreen from './src/screens/StudentTestsScreen';
import TestHierarchyScreen from './src/screens/TestHierarchyScreen';
import TestScreen from './src/screens/TestScreen';
import TestInstructionsScreen from './src/screens/TestInstructionsScreen';
import TestResultScreen from './src/screens/TestResultScreen';
import NewTestResultScreen from './src/screens/NewTestResultScreen';

import SubscriptionScreen from './src/screens/SubscriptionScreen';
import MemesScreen from './src/screens/MemesScreen';
import AttendanceScreen from './src/screens/AttendanceScreen';
import ChapterContentScreen from './src/screens/ChapterContentScreen';
import ContactUsScreen from './src/screens/ContactUsScreen';
import QuestionViewerScreen from './src/screens/QuestionViewerScreen';
import BlogScreen from './src/screens/BlogScreen';
import AboutUsScreen from './src/screens/AboutUsScreen';
import MyActivityScreen from './src/screens/MyActivityScreen';
import PrivacyPolicyScreen from './src/screens/PrivacyPolicyScreen';

// Admin Screens
import AdminDashboard from './src/admin/AdminDashboard';
import SubjectsScreen from './src/admin/SubjectsScreen';
import ChaptersScreen from './src/admin/ChaptersScreen';
import MaterialsScreen from './src/admin/MaterialsScreen';
import TestsScreen from './src/admin/TestsScreen';
import QuestionsScreen from './src/admin/QuestionsScreen';
import UsersScreen from './src/admin/UsersScreen';
import ReportsScreen from './src/admin/ReportsScreen';
import DailyQuestionsScreen from './src/admin/DailyQuestionsScreen';
import AdminPlannerScreen from './src/admin/AdminPlannerScreen';
import AdminContactScreen from './src/admin/AdminContactScreen';
import AdminAttendanceScreen from './src/admin/AdminAttendanceScreen';
import AdminCarouselScreen from './src/admin/AdminCarouselScreen';
import AdminMemesScreen from './src/admin/AdminMemesScreen';

const Stack = createNativeStackNavigator();
// --- NAVIGATION STACK & THEME WRAPPER ---
const AppContent = () => {
    // Enable screenshot prevention globally
    // usePreventScreenCapture();

    // Accessing Dark Mode from Redux
    const darkMode = useSelector((state) => state.auth?.darkMode);
    const theme = darkMode ? EnamelDarkTheme : EnamelTheme;
    const navTheme = darkMode ? NavDarkTheme : NavDefaultTheme;
    const token = useSelector((state) => state.auth?.token);
    const user = useSelector((state) => state.auth?.user);
    const hasShownSplash = useSelector((state) => state.auth?.hasShownSplash);
    const isAdmin = user?.role === 'admin' || user?.email === 'admin@gmail.com';

    return (
        <SafeAreaProvider>
            <PaperProvider theme={theme}>
                <StatusBar style={darkMode ? 'light' : 'dark'} backgroundColor={darkMode ? '#0F1117' : 'transparent'} />
                <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
                    <NavigationContainer theme={navTheme}>
                        {token && <Sidebar />}
                        <Stack.Navigator screenOptions={{ headerShown: false }}>
                            {!hasShownSplash ? (
                                <Stack.Screen name="Splash" component={SplashScreen} />
                            ) : !token ? (
                                <Stack.Group screenOptions={{ animation: 'fade' }}>
                                    <Stack.Screen name="Login" component={LoginScreen} />
                                    <Stack.Screen name="Register" component={RegisterScreen} />
                                    <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
                                    <Stack.Screen name="VerifyOTP" component={VerifyOTPScreen} />
                                    <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
                                </Stack.Group>
                            ) : (
                                <Stack.Group>
                                    {/* Landing Page based on Role */}
                                    {isAdmin ? (
                                        <>
                                            <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
                                            <Stack.Screen name="MainTabs" component={TabNavigator} options={{ animation: 'slide_from_right' }} />
                                        </>
                                    ) : (
                                        <>
                                            <Stack.Screen name="MainTabs" component={TabNavigator} options={{ animation: 'slide_from_right' }} />
                                            <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
                                        </>
                                    )}

                                    {/* Common App Screens */}
                                    <Stack.Screen name="Profile" component={ProfileScreen} />
                                    <Stack.Screen name="StudentChapters" component={StudentChaptersScreen} />
                                    <Stack.Screen name="StudentMaterials" component={StudentMaterialsScreen} />
                                    <Stack.Screen name="StudyMaterialViewer" component={StudyMaterialViewer} />
                                    <Stack.Screen name="StudentTests" component={StudentTestsScreen} />
                                    <Stack.Screen name="TestHierarchy" component={TestHierarchyScreen} />
                                    <Stack.Screen name="ChapterContent" component={ChapterContentScreen} />
                                    <Stack.Screen name="ContactUs" component={ContactUsScreen} />
                                    <Stack.Screen name="QuestionViewer" component={QuestionViewerScreen} />
                                    <Stack.Screen name="Blogs" component={BlogScreen} />
                                    <Stack.Screen name="AboutUs" component={AboutUsScreen} />
                                    <Stack.Screen name="MyActivity" component={MyActivityScreen} />

                                    <Stack.Screen name="AdminSubjects" component={SubjectsScreen} />
                                    <Stack.Screen name="AdminChapters" component={ChaptersScreen} />
                                    <Stack.Screen name="AdminMaterials" component={MaterialsScreen} />
                                    <Stack.Screen name="AdminTests" component={TestsScreen} />
                                    <Stack.Screen name="AdminQuestions" component={QuestionsScreen} />
                                    <Stack.Screen name="AdminUsers" component={UsersScreen} />
                                    <Stack.Screen name="AdminReports" component={ReportsScreen} />
                                    <Stack.Screen name="AdminDailyQuestions" component={DailyQuestionsScreen} />
                                    <Stack.Screen name="AdminPlanner" component={AdminPlannerScreen} />
                                    <Stack.Screen name="AdminInquiries" component={AdminContactScreen} />
                                    <Stack.Screen name="AdminAttendance" component={AdminAttendanceScreen} />
                                    <Stack.Screen name="AdminCarousel" component={AdminCarouselScreen} />
                                    <Stack.Screen name="AdminMemes" component={AdminMemesScreen} />
                                    <Stack.Screen name="TestInstructions" component={TestInstructionsScreen} />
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
                                    <Stack.Screen name="TestResult" component={TestResultScreen} options={{ animation: 'fade_from_bottom' }} />
                                    <Stack.Screen name="NewTestResult" component={NewTestResultScreen} options={{ animation: 'fade_from_bottom' }} />
                                    <Stack.Screen name="Subscription" component={SubscriptionScreen} options={{ animation: 'slide_from_bottom' }} />
                                    <Stack.Screen name="Memes" component={MemesScreen} options={{ animation: 'slide_from_bottom' }} />
                                    <Stack.Screen name="Attendance" component={AttendanceScreen} options={{ animation: 'slide_from_bottom' }} />
                                    <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
                                </Stack.Group>
                            )}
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
            {/* PersistGate delays rendering until the persisted state is rehydrated.
                The loading prop shows a blank screen (or spinner) while AsyncStorage loads. */}
            <PersistGate
                loading={
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8F9FA' }}>
                        <ActivityIndicator size="large" color="#007BFF" />
                    </View>
                }
                persistor={persistor}
            >
                <AppContent />
            </PersistGate>
        </ReduxProvider>
    );
}