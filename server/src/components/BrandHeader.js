import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { IconButton, useTheme, Surface } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';

const BrandHeader = ({ title, subtitle, showBack, rightIcon, onRightPress, onMenuPress, streak, examDays, hideBrand }) => {
    const theme = useTheme();
    const navigation = useNavigation();

    return (
        <View style={styles.topHeader}>
            <LinearGradient
                colors={['#007BFF', '#0056b3']}
                style={styles.headerGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
            >
                <View style={styles.headerContent}>
                    <View style={styles.leftSection}>
                        {showBack ? (
                            <TouchableOpacity onPress={() => navigation?.goBack()} style={styles.iconCircle}>
                                <IconButton
                                    icon="arrow-left"
                                    iconColor="#fff"
                                    size={24}
                                    style={{ margin: 0 }}
                                />
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity onPress={onMenuPress} style={styles.iconCircle}>
                                <IconButton
                                    icon="menu"
                                    iconColor="#fff"
                                    size={28}
                                    style={{ margin: 0 }}
                                />
                            </TouchableOpacity>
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
                            <TouchableOpacity style={styles.glassBadge} onPress={() => navigation?.navigate('Attendance')}>
                                <IconButton icon="fire" iconColor="#FF7A00" size={16} style={{ margin: 0 }} />
                                <Text style={styles.badgeText}>{streak}</Text>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity onPress={onRightPress} style={[styles.iconCircle, { marginLeft: 10 }]}>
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
        paddingTop: 50,
        paddingBottom: 15,
        paddingHorizontal: 15,
        borderBottomLeftRadius: 25,
        borderBottomRightRadius: 25,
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
    },
    iconCircle: {
        width: 38,
        height: 38,
        borderRadius: 19,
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
        width: 36,
        height: 36,
        borderRadius: 9,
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
        marginLeft: 8,
    },
    textContainerOnly: {
        marginLeft: 15,
    },
    brandName: {
        color: '#fff',
        fontSize: 17,
        fontWeight: 'bold',
        letterSpacing: 0.5,
    },
    largeTitle: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    pageTitle: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 11,
        fontWeight: '600',
        marginTop: -2,
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    glassBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingRight: 8,
        paddingLeft: 2,
        borderRadius: 15,
        marginLeft: 6,
        height: 30,
    },
    badgeText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
    }
});

export default BrandHeader;
