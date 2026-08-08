import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

// Standard notification handler config
// In SDK 53+, even this might trigger warnings/errors in Expo Go if not careful
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

if (!isExpoGo && Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export const setupNotifications = async () => {
  const isWeb = Platform.OS === 'web';

  if (isExpoGo || isWeb) {
    if (isExpoGo) {
      console.warn('Running in Expo Go: Remote push notifications are no longer supported in Expo Go as of SDK 53. Please use a Development Build for push notification functionality.');
    }
    return null; 
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      console.log('Failed to get push token for push notification!');
      return null;
    }

    // Get the native device token (FCM for Android)
    const token = (await Notifications.getDevicePushTokenAsync()).data;
    console.log('Native FCM Token:', token);

    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    return token;
  } catch (error) {
    console.error('Error in setupNotifications:', error);
    return null;
  }
};
