import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { IconButton, useTheme, Surface } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useDispatch } from 'react-redux';
import { setSidebarOpen } from '../redux/slices/authSlice';

const BrandHeader = ({ title, subtitle, showBack, rightIcon, onRightPress, onMenuPress, streak, examDays, hideBrand, hideMenu, colors }) => {
    const theme = useTheme();
    const navigation = useNavigation();
    const dispatch = useDispatch();
    const insets = useSafeAreaInsets();

    const handleBackPress = () => {
        if (navigation && navigation.canGoBack()) {
            navigation.goBack();
        } else {
            navigation.navigate('MainTabs');
        }
    };

    const handleMenuPress = () => {
        if (onMenuPress) {
            onMenuPress();
        } else {
            dispatch(setSidebarOpen(true));
        }
    };

    const handleRightPress = () => {
        if (onRightPress) {
            onRightPress();
        } else {
            navigation.navigate('Profile');
        }
    };

    return (
        <View style={styles.topHeader}>
            <LinearGradient
                colors={colors || ['#4158D0', '#C850C0']}
                style={[styles.headerGradient, { paddingTop: Math.max(insets.top, 20) }]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
            >
                <View style={styles.headerContent}>
                    <View style={styles.leftSection}>
                        {showBack ? (
                            <TouchableOpacity onPress={handleBackPress} style={styles.iconCircle} activeOpacity={0.7}>
                                <IconButton
                                    icon="arrow-left"
                                    iconColor="#fff"
                                    size={24}
                                    style={{ margin: 0 }}
                                    onPress={handleBackPress}
                                />
                            </TouchableOpacity>
                        ) : (
                            !hideMenu && (
                                <TouchableOpacity onPress={handleMenuPress} style={styles.iconCircle}>
                                    <IconButton
                                        icon="menu"
                                        iconColor="#fff"
                                        size={28}
                                        style={{ margin: 0 }}
                                    />
                                </TouchableOpacity>
                            )
                        )}

                        {hideBrand ? (
                            <View style={styles.textContainerOnly}>
                                <Text style={styles.largeTitle}>{title}</Text>
                            </View>
                        ) : (
                            <View style={styles.brandRow}>
                                <View style={styles.logoContainer}>
                                    <Image
                                        source={require('../../assets/adaptive-icon.png')}
                                        style={styles.logo}
                                        resizeMode="contain"
                                    />
                                </View>
                                <View style={styles.textContainer}>
                                    <Text style={styles.brandName}>Enamel</Text>
                                    {title && <Text style={styles.pageTitle} numberOfLines={1}>{title}</Text>}
                                </View>
                            </View>
                        )}
                    </View>

                    <View style={styles.rightSection}>
                        {examDays !== undefined && (
                            <Surface style={styles.glassBadge} elevation={0}>
                                <IconButton icon="calendar-check" iconColor="#FFD700" size={16} style={{ margin: 0 }} />
                                <Text style={styles.badgeText}>{examDays}d</Text>
                            </Surface>
                        )}
                        {streak !== undefined && (
                            <View style={styles.glassBadge}>
                                <IconButton icon="fire" iconColor="#FF7A00" size={16} style={{ margin: 0 }} />
                                <Text style={styles.badgeText}>{streak}</Text>
                            </View>
                        )}
                        <TouchableOpacity onPress={handleRightPress} style={[styles.iconCircle, { marginLeft: 10 }]}>
                            <IconButton
                                icon={rightIcon || "account-circle"}
                                iconColor="#fff"
                                size={24}
                                style={{ margin: 0 }}
                            />
                        </TouchableOpacity>
                    </View>
                </View>
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    topHeader: {
        zIndex: 100,
    },
    headerGradient: {
        paddingBottom: 20,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 35,
        borderBottomRightRadius: 35,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        flexShrink: 1,
        marginRight: 10,
    },
    iconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    brandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 10,
    },
    logoContainer: {
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 3,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
    },
    logo: {
        width: '100%',
        height: '100%',
    },
    textContainer: {
        marginLeft: 12,
        flexShrink: 1,
    },
    textContainerOnly: {
        marginLeft: 15,
    },
    brandName: {
        color: '#fff',
        fontSize: 20,
        fontWeight: '900',
        letterSpacing: 0.8,
    },
    largeTitle: {
        color: '#fff',
        fontSize: 24,
        fontWeight: 'bold',
    },
    pageTitle: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 13,
        fontWeight: '700',
        marginTop: -1,
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    glassBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingRight: 12,
        paddingLeft: 6,
        borderRadius: 20,
        marginLeft: 10,
        height: 36,
    },
    badgeText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
    }
});

export default BrandHeader;
