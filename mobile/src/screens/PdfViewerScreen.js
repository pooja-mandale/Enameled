import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Linking, Platform, Alert, StatusBar as RNStatusBar } from 'react-native';
import { getServerUrl } from '../utils/config';
import { WebView } from 'react-native-webview';
import { IconButton, Text, Button, Surface, useTheme } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';

const PdfViewerScreen = ({ route, navigation }) => {
    const { url, title } = route.params;
    const theme = useTheme();
    const [isLoading, setIsLoading] = useState(true);
    const [isSharing, setIsSharing] = useState(false);

    const serverUrl = getServerUrl();
    let resolvedUrl = url || '';
    if (resolvedUrl && !resolvedUrl.startsWith('http') && !resolvedUrl.startsWith('data') && !resolvedUrl.startsWith('blob')) {
        let cleanPath = resolvedUrl.replace(/\\/g, '/');
        if (cleanPath.includes('uploads/')) {
            cleanPath = 'uploads/' + cleanPath.split('uploads/').pop();
        } else {
            cleanPath = cleanPath.replace(/^\//, '');
        }
        resolvedUrl = serverUrl.endsWith('/') ? `${serverUrl}${cleanPath}` : `${serverUrl}/${cleanPath}`;
    }

    const internalViewerUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(resolvedUrl)}`;
    const source = { uri: internalViewerUrl };

    const handleOpenBrowser = () => {
        Linking.openURL(url).catch(err => console.error("Couldn't load page", err));
    };

    const handleOpenWithExternalApp = async () => {
        if (isSharing) return;

        try {
            setIsSharing(true);
            const isAvailable = await Sharing.isAvailableAsync();

            if (!isAvailable) {
                return;
            }

            const downloadUrl = encodeURI(url);
            const fileName = (title || 'document').replace(/[^a-zA-Z0-9]/g, '_') + '.pdf';
            const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

            const downloadResult = await FileSystem.downloadAsync(downloadUrl, fileUri);

            if (downloadResult.status === 200) {
                await Sharing.shareAsync(fileUri, {
                    mimeType: 'application/pdf',
                    dialogTitle: 'Open PDF with...',
                    UTI: 'com.adobe.pdf'
                });
            } else {
                throw new Error(`Failed to download (Status: ${downloadResult.status})`);
            }
        } catch (error) {
            console.error("Sharing error:", error);
            Alert.alert("Download Error", error.message);
        } finally {
            setIsSharing(false);
            setIsLoading(false);
        }
    };

    useEffect(() => {
        setIsLoading(false);
    }, []);

    const statusBarHeight = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) : 44;

    return (
        <View style={styles.container}>
            <StatusBar style="light" translucent backgroundColor="transparent" />

            {/* Custom Header with Safe Area Inset Padding */}
            <Surface style={[styles.header, { paddingTop: statusBarHeight + 6 }]} elevation={6}>
                <IconButton
                    icon="arrow-left"
                    iconColor="#fff"
                    size={24}
                    onPress={() => navigation.goBack()}
                    style={styles.iconBtn}
                />
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle} numberOfLines={1}>{title || 'Document Viewer'}</Text>
                    <Text style={styles.subText}>Enamel PDF Engine</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <IconButton
                        icon="share-variant-outline"
                        iconColor="#fff"
                        size={22}
                        onPress={handleOpenWithExternalApp}
                        disabled={isSharing}
                        style={styles.iconBtn}
                    />
                    <IconButton
                        icon="open-in-new"
                        iconColor="#fff"
                        size={22}
                        onPress={handleOpenBrowser}
                        style={styles.iconBtn}
                    />
                </View>
            </Surface>

            {/* PDF Viewer WebView Container */}
            <View style={{ flex: 1, backgroundColor: '#0F172A' }}>
                <WebView
                    source={source}
                    onLoadStart={() => setIsLoading(true)}
                    onLoadEnd={() => setIsLoading(false)}
                    style={{ flex: 1, backgroundColor: '#0F172A' }}
                    startInLoadingState={true}
                    scalesPageToFit={false}
                    allowsBackForwardNavigationGestures={true}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    originWhitelist={['*']}
                    scrollEnabled={true}
                    bounces={false}
                    renderLoading={() => (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color="#6366F1" />
                            <Text style={{ color: '#E2E8F0', marginTop: 12, fontWeight: '600', fontSize: 13 }}>
                                Opening PDF Document...
                            </Text>
                        </View>
                    )}
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0F172A',
    },
    header: {
        height: Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) + 56 : 94,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#1E293B',
        paddingHorizontal: 8,
        paddingBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#334155',
    },
    iconBtn: {
        margin: 2,
    },
    headerTitleContainer: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 8,
    },
    headerTitle: {
        color: '#F8FAFC',
        fontSize: 16,
        fontWeight: '700',
    },
    subText: {
        color: '#94A3B8',
        fontSize: 10,
        fontWeight: '500',
        marginTop: 1,
    },
    loadingContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#0F172A',
    },
});

export default PdfViewerScreen;
