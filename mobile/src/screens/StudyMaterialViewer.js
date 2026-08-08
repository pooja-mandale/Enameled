import React, { useState } from 'react';
import {
    View, StyleSheet, Dimensions,
    Platform
} from 'react-native';
import { WebView } from 'react-native-webview';
import { getServerUrl } from '../utils/config';
import { IconButton } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';

const StudyMaterialViewer = ({ route, navigation }) => {
    const { url, title } = route.params || {};
    const [isReady, setIsReady] = useState(false);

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

    const internalViewerUrl = `${serverUrl}/public/viewer.html?file=${encodeURIComponent(resolvedUrl)}`;

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />

            {/* Full-screen Viewer */}
            {Platform.OS === 'web' ? (
                <iframe
                    src={internalViewerUrl}
                    style={{ flex: 1, width: '100%', height: '100%', border: 'none' }}
                    title={title || 'Document Viewer'}
                />
            ) : (
                <WebView
                    source={{ uri: internalViewerUrl }}
                    onLoadEnd={() => setIsReady(true)}
                    style={styles.webview}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    scrollEnabled={true}
                    bounces={false}
                    overScrollMode="never"
                    allowsFullscreenVideo={true}
                    originWhitelist={['*']}
                    androidHardwareAccelerationDisabled={false}
                    scalesPageToFit={false}
                    mixedContentMode="always"
                    allowFileAccess={true}
                    allowFileAccessFromFileURLs={true}
                    allowUniversalAccessFromFileURLs={true}
                    setSupportMultipleWindows={false}
                />
            )}

            {/* Floating back button (top-left) */}
            <View style={[styles.fabBack, { top: Platform.OS === 'ios' ? 54 : 36 }]}>
                <IconButton
                    icon="arrow-left"
                    iconColor="#333"
                    size={22}
                    onPress={() => navigation.goBack()}
                    style={styles.fabBtn}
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
    webview: {
        flex: 1,
        backgroundColor: '#323639',
    },
    fabBack: {
        position: 'absolute',
        left: 12,
        zIndex: 999
    },
    fabBtn: {
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        borderRadius: 50,
        margin: 0,
        elevation: 4,
    },
});

export default StudyMaterialViewer;