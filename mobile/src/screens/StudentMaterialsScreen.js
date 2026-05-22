import React from 'react';
import { View, StyleSheet, FlatList, Linking, ActivityIndicator, Platform } from 'react-native';
import { Text, Card, IconButton, useTheme } from 'react-native-paper';
import { useGetMaterialsByChapterQuery } from '../redux/apis/contentApi';
import { LinearGradient } from 'expo-linear-gradient';
import { getServerUrl } from '../utils/config';
import BrandHeader from '../components/BrandHeader';

const StudentMaterialsScreen = ({ route, navigation }) => {
    const theme = useTheme();
    const { chapterId, chapterTitle } = route.params;
    const { data, isLoading } = useGetMaterialsByChapterQuery(chapterId, {
        refetchOnFocus: true,
        refetchOnMountOrArgChange: true,
    });

    if (isLoading) return <ActivityIndicator style={{ flex: 1 }} size="large" color={theme.colors.primary} />;

    const materials = data?.data?.materials || [];

    const handleOpenLink = (item) => {
        let url = item.url;
        if (!url) return;

        // 1. Resolve relative path (new uploads)
        if (url.startsWith('/')) {
            url = `${getServerUrl()}${url}`;
        }
        // 2. Fix legacy localhost URLs on Android (old uploads)
        else if (url.includes('localhost') && Platform.OS === 'android') {
            url = url.replace('localhost', '10.0.2.2');
        }

        // Check format
        const isPdf = item.type?.toLowerCase() === 'pdf' || url.toLowerCase().endsWith('.pdf');

        if (isPdf) {
            navigation.navigate('StudyMaterialViewer', { url, title: item.title });
        } else {
            Linking.openURL(url).catch(err => console.error("Couldn't load page", err));
        }
    };

    const FileIcon = ({ type }) => {
        let colors, icon;
        switch (type?.toLowerCase()) {
            case 'pdf':
                colors = ['#FF3B30', '#D32F2F'];
                icon = 'file-pdf-box';
                break;
            case 'video':
                colors = ['#448AFF', '#2979FF'];
                icon = 'play-circle';
                break;
            default:
                colors = ['#00BFA5', '#00796B'];
                icon = 'link-variant';
        }

        return (
            <LinearGradient colors={colors} style={styles.iconBox} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                <IconButton icon={icon} iconColor="#fff" size={24} />
            </LinearGradient>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader
                title={chapterTitle}
                subtitle="Study Materials"
                showBack
            />

            <FlatList
                data={materials}
                keyExtractor={(item) => item._id}
                contentContainerStyle={{ padding: 20 }}
                renderItem={({ item }) => (
                    <Card style={[styles.card, { backgroundColor: theme.colors.surface }]} onPress={() => handleOpenLink(item)}>
                        <Card.Title
                            title={item.title}
                            titleStyle={{ fontSize: 16, fontWeight: 'bold', color: theme.colors.onSurface }}
                            subtitle={item.type.toUpperCase()}
                            subtitleStyle={{ fontSize: 11, color: theme.colors.onSurfaceVariant }}
                            left={(props) => <FileIcon type={item.type} />}
                            right={(props) => <IconButton {...props} icon="open-in-new" iconColor={theme.colors.onSurfaceVariant} />}
                        />
                    </Card>
                )}
                ListEmptyComponent={<Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>No materials uploaded yet.</Text>}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    headerSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    card: { marginBottom: 15, borderRadius: 16, elevation: 3, backgroundColor: '#fff', overflow: 'hidden' },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999', fontSize: 16 },
});

export default StudentMaterialsScreen;

