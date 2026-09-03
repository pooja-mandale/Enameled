import React, { useState } from 'react';
import { View, StyleSheet, Platform, StatusBar as RNStatusBar, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { getServerUrl } from '../utils/config';
import { IconButton, Text, Surface } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';

const StudyMaterialViewer = ({ route, navigation }) => {
    const { url, title } = route.params || {};
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);

    const serverUrl = getServerUrl();

    // Clean resolved URL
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

    const isPdf = resolvedUrl.toLowerCase().includes('.pdf') || resolvedUrl.toLowerCase().includes('/pdf');

    // Use Google Docs embedded viewer for PDF rendering inside APK, or direct URL for web/HTML/Images
    const viewerUrl = isPdf 
        ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(resolvedUrl)}`
        : resolvedUrl;

    const statusBarHeight = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 24) : 44;

    const handleShare = async () => {
        try {
            const isAvailable = await Sharing.isAvailableAsync();
            if (!isAvailable) return;
            const downloadUrl = encodeURI(resolvedUrl);
            const fileName = (title || 'document').replace(/[^a-zA-Z0-9]/g, '_') + (isPdf ? '.pdf' : '');
            const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
            const result = await FileSystem.downloadAsync(downloadUrl, fileUri);
            if (result.status === 200) {
                await Sharing.shareAsync(fileUri);
            }
        } catch (e) {
            console.error('Share error:', e);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" translucent backgroundColor="transparent" />

            {/* Custom Header */}
            <Surface style={[styles.header, { paddingTop: statusBarHeight + 6 }]} elevation={6}>
                <IconButton
                    icon="arrow-left"
                    iconColor="#fff"
                    size={24}
                    onPress={() => navigation.goBack()}
                    style={{ margin: 2 }}
                />
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle} numberOfLines={1}>{title || 'Notes & Study Material'}</Text>
                    <Text style={styles.subText}>Enamel In-App Reader</Text>
                </View>
                <IconButton
                    icon="share-variant-outline"
                    iconColor="#fff"
                    size={22}
                    onPress={handleShare}
                    style={{ margin: 2 }}
                />
            </Surface>

            {/* In-APK WebView Viewer */}
            <View style={{ flex: 1, backgroundColor: '#0F172A' }}>
                {Platform.OS === 'web' ? (
                    <iframe
                        src={viewerUrl}
                        style={{ flex: 1, width: '100%', height: '100%', border: 'none', backgroundColor: '#0F172A' }}
                        title={title || 'Document Viewer'}
                    />
                ) : (
                    <WebView
                        source={{ uri: viewerUrl }}
                        onLoadStart={() => setIsLoading(true)}
                        onLoadEnd={() => setIsLoading(false)}
                        onError={() => {
                            setIsLoading(false);
                            setHasError(true);
                        }}
                        style={styles.webview}
                        javaScriptEnabled={true}
                        domStorageEnabled={true}
                        scrollEnabled={true}
                        bounces={false}
                        overScrollMode="never"
                        allowsFullscreenVideo={true}
                        originWhitelist={['*']}
                        scalesPageToFit={true}
                        mixedContentMode="always"
                        allowFileAccess={true}
                        allowFileAccessFromFileURLs={true}
                        allowUniversalAccessFromFileURLs={true}
                        onShouldStartLoadWithRequest={() => true}
                    />
                )}

                {isLoading && (
                    <View style={styles.loadingOverlay}>
                        <ActivityIndicator size="large" color="#6366F1" />
                        <Text style={styles.loadingText}>Opening Notes in App...</Text>
                    </View>
                )}

                {hasError && (
                    <View style={styles.loadingOverlay}>
                        <Text style={styles.errorTitle}>Unable to display document</Text>
                        <Text style={styles.errorSub}>
                            Please check your internet connection or backend server status.
                        </Text>
                    </View>
                )}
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
    webview: {
        flex: 1,
        backgroundColor: '#0F172A',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        justify: 'center',
        alignItems: 'center',
        backgroundColor: '#0F172A',
        padding: 20,
    },
    loadingText: {
        color: '#E2E8F0',
        marginTop: 12,
        fontWeight: '600',
        fontSize: 14,
    },
    errorTitle: {
        color: '#EF4444',
        fontWeight: 'bold',
        fontSize: 16,
    },
    errorSub: {
        color: '#94A3B8',
        marginTop: 8,
        fontSize: 12,
        textAlign: 'center',
    },
});

export default StudyMaterialViewer;