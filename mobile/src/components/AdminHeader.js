import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const AdminHeader = ({ title, subtitle, navigation, showBack = true }) => {
    const insets = useSafeAreaInsets();

    const handleBackPress = () => {
        if (navigation && navigation.canGoBack()) {
            navigation.goBack();
        } else {
            navigation.navigate('AdminDashboard');
        }
    };

    return (
        <View style={[styles.customHeader, { paddingTop: insets.top + 10 }]}>
            <View style={styles.headerTopRow}>
                {showBack ? (
                    <TouchableOpacity onPress={handleBackPress} style={styles.backBtn}>
                        <IconButton icon="arrow-left" iconColor="#1A1C1E" size={24} />
                    </TouchableOpacity>
                ) : (
                    <View style={{ width: 45 }} />
                )}

                <View style={styles.headerTitleContainer}>
                    <Text style={styles.welcomeText}>{subtitle || 'ADMINISTRATION'}</Text>
                    <Text style={styles.adminName}>{title}</Text>
                </View>

                <View style={{ width: 45 }} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    customHeader: {
        paddingHorizontal: 15,
        paddingBottom: 12,
        backgroundColor: '#EBF1F8',
        borderBottomWidth: 1.5,
        borderBottomColor: '#DCE5EE',
    },
    headerTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    backBtn: {
        width: 42,
        height: 42,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitleContainer: {
        alignItems: 'center',
    },
    welcomeText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#888',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    adminName: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1A1C1E',
        marginTop: -2,
    },
});

export default AdminHeader;
