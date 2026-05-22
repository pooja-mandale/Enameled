import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert, Dimensions } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { getServerUrl } from '../utils/config';
import { IconButton, Text, Surface } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';

const { width, height } = Dimensions.get('window');

const StudyMaterialViewer = ({ route, navigation }) => {
    const { url, title } = route.params;
    const [isLoading, setIsLoading] = useState(true);
    const [isSharing, setIsSharing] = useState(false);

    // Fix URL: Avoid double-encoding. 
    // If the server has %20 on disk, and the URL already has %20, we should not encode it again.
    // If the URL has spaces, we encode once.
    const downloadUrl = url.includes('%') ? url : encodeURI(url);

    // Use internal viewer hosted on the server for best display and zoom support
    const serverUrl = getServerUrl();
    const internalViewerUrl = `${serverUrl}/public/viewer.html?file=${encodeURIComponent(downloadUrl)}`;

    const handleShare = async () => {
        if (isSharing) return;

        try {
            setIsSharing(true);
            const isAvailable = await Sharing.isAvailableAsync();

            if (!isAvailable) {
                Alert.alert("Info", "Sharing is not available on this device.");
                return;
            }

            // Download file locally first
            const fileName = (title || 'document').replace(/[^a-zA-Z0-9]/g, '_') + '.pdf';
            const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

            console.log(`[StudyMaterialViewer] Downloading for share: ${downloadUrl}`);
            const downloadResult = await FileSystem.downloadAsync(downloadUrl, fileUri);

            if (downloadResult.status === 200) {
                await Sharing.shareAsync(fileUri, {
                    mimeType: 'application/pdf',
                    dialogTitle: 'Open PDF with...',
                });
            } else {
                throw new Error(`Failed to download (Status: ${downloadResult.status})`);
            }
        } catch (error) {
            console.error("Sharing error:", error);
            Alert.alert("Download Error", "Could not download the file for sharing.");
        } finally {
            setIsSharing(false);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />

            {/* Header */}
            <Surface style={styles.header} elevation={4}>
                <IconButton
                    icon="arrow-left"
                    iconColor="#fff"
                    size={24}
                    onPress={() => navigation.goBack()}
                />
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle} numberOfLines={1}>{title || 'Study Material'}</Text>
                </View>
                <IconButton
                    icon="share-variant"
                    iconColor="#fff"
                    size={24}
                    onPress={handleShare}
                    disabled={isSharing}
                />
            </Surface>

            <View style={styles.content}>
                <WebView
                    source={{ uri: internalViewerUrl }}
                    onLoadStart={() => setIsLoading(true)}
                    onLoadEnd={() => setIsLoading(false)}
                    style={styles.webview}
                    startInLoadingState={true}
                    scalesPageToFit={true}
                    allowsBackForwardNavigationGestures={true}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    originWhitelist={['*']}
                    scrollEnabled={true}
                    bounces={false}
                    renderLoading={() => (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color="#fff" />
                            <Text style={{ color: '#fff', marginTop: 10 }}>Opening PDF...</Text>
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
        backgroundColor: '#323639',
    },
    header: {
        height: 90,
        paddingTop: 40,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#007BFF',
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
    content: {
        flex: 1,
    },
    webview: {
        flex: 1,
        width: width,
        height: height - 90,
    },
    loadingContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#323639',
    },
});

export default StudyMaterialViewer;
