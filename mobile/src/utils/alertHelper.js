import { Alert, Platform } from 'react-native';

/**
 * Cross-platform confirmation dialog that works on both React Native Mobile and React Native Web.
 */
export const confirmAction = (title, message, onConfirm, confirmText = 'Delete') => {
    if (Platform.OS === 'web') {
        const fullMessage = title ? `${title}\n\n${message}` : message;
        if (window.confirm(fullMessage)) {
            onConfirm();
        }
    } else {
        Alert.alert(title, message, [
            { text: 'Cancel', style: 'cancel' },
            { text: confirmText, style: 'destructive', onPress: onConfirm }
        ]);
    }
};

/**
 * Cross-platform alert message that works on both React Native Mobile and React Native Web.
 */
export const showAlert = (title, message) => {
    if (Platform.OS === 'web') {
        const fullMessage = message ? `${title}: ${message}` : title;
        window.alert(fullMessage);
    } else {
        Alert.alert(title, message);
    }
};
