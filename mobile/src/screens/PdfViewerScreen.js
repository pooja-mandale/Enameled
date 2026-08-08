import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Linking, Platform, Alert } from 'react-native';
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
    // const [hasError, setHasError] = useState(false); // No longer used for UI, internal viewer is fallback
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

    const internalViewerUrl = `${serverUrl}/public/viewer.html?file=${encodeURIComponent(resolvedUrl)}`;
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
                // If sharing is not available, we just let them use the internal viewer
                // Alert.alert("Error", "Sharing is not available on this device."); // Removed as per instruction
                return;
            }

            // Encode URL to handle spaces and special characters
            const downloadUrl = encodeURI(url);

            // Download file locally first
            const fileName = (title || 'document').replace(/[^a-zA-Z0-9]/g, '_') + '.pdf';
            const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

            console.log(`[PdfViewer] Downloading from: ${downloadUrl}`);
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

    // Internal viewer loads by default; external app download can be triggered via button
    useEffect(() => {
        setIsLoading(false);
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar style="light" />

            {/* Custom Header */}
            <Surface style={styles.header} elevation={4}>
                <IconButton
                    icon="arrow-left"
                    iconColor="#fff"
                    size={24}
                    onPress={() => navigation.goBack()}
                />
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle} numberOfLines={1}>{title || 'Document Viewer'}</Text>
                </View>
                <View style={{ flexDirection: 'row' }}>
                    <IconButton
                        icon="share-variant"
                        iconColor="#fff"
                        size={24}
                        onPress={handleOpenWithExternalApp}
                        disabled={isSharing}
                    />
                    <IconButton
                        icon="open-in-new"
                        iconColor="#fff"
                        size={24}
                        onPress={handleOpenBrowser}
                    />
                </View>
            </Surface>

            {/* Internal Viewer as Fallback */}
            <View style={{ flex: 1, backgroundColor: '#323639' }}>
                <WebView
                    source={source}
                    onLoadStart={() => setIsLoading(true)}
                    onLoadEnd={() => setIsLoading(false)}
                    // onError={() => setHasError(true)} // No longer used for UI
                    style={{ flex: 1 }}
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
                            <ActivityIndicator size="large" color={theme.colors.primary} />
                            <Text style={{ color: '#fff', marginTop: 10 }}>Opening PDF...</Text>
                        </View>
                    )}
                />
            </View>

            {/* Floating Action for Re-opening external if closed */}
            {!isLoading && !isSharing && (
                <View style={styles.bottomBar}>
                    <Button
                        mode="contained"
                        icon="open-in-app"
                        onPress={handleOpenWithExternalApp}
                        style={styles.actionButton}
                    >
                        Open in Full App
                    </Button>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#323639',
    },
    header: {
        height: 90,
        paddingTop: 40,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#323639', // Changed to match viewer.html background
        paddingHorizontal: 10,
    },
    headerTitleContainer: {
        flex: 1,
        alignItems: 'center',
    },
    headerTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    subText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 10,
    },
    loadingContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#323639', // Changed to match viewer.html background
    },
    // centerContainer and errorText styles removed as error state UI is no longer used
    devWarning: {
        backgroundColor: '#FFF3CD',
        padding: 10,
    },
    devWarningText: {
        color: '#856404',
        fontSize: 12,
        textAlign: 'center',
    },
    bottomBar: {
        position: 'absolute',
        bottom: 30,
        left: 0,
        right: 0,
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    actionButton: {
        backgroundColor: '#FF3B30',
        borderRadius: 25,
        paddingHorizontal: 10,
        elevation: 5,
    }
});

export default PdfViewerScreen;
