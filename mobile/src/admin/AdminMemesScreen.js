import React, { useState } from 'react';
import {
    View, StyleSheet, ScrollView, TouchableOpacity,
    FlatList, Image, Alert, ActivityIndicator, Platform, Dimensions, RefreshControl
} from 'react-native';

const { width } = Dimensions.get('window');
import {
    Text, Surface, IconButton, useTheme, Button,
    TextInput, Dialog, Portal, SegmentedButtons
} from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { 
    useGetMemesQuery, 
    useCreateMemeMutation, 
    useDeleteMemeMutation 
} from '../redux/apis/memeApi';
import BrandHeader from '../components/BrandHeader';
import { confirmAction, showAlert } from '../utils/alertHelper';



const AdminMemesScreen = ({ navigation }) => {
    const theme = useTheme();
    const [page, setPage] = useState(1);
    const { data, isLoading, isFetching, refetch } = useGetMemesQuery({ page });
    const [createMeme, { isLoading: isCreating }] = useCreateMemeMutation();
    const [deleteMeme] = useDeleteMemeMutation();

    const [visible, setVisible] = useState(false);
    const [previewMeme, setPreviewMeme] = useState(null);
    const [title, setTitle] = useState('');
    const [type, setType] = useState('image');
    const [selectedFile, setSelectedFile] = useState(null);

    const memes = data?.data?.memes || [];

    const pickFile = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled) {
            setSelectedFile(result.assets[0]);
        }
    };

    const handleUpload = async () => {
        if (!title || !selectedFile) {
            Alert.alert('Error', 'Please provide a title and select a file');
            return;
        }

        const formData = new FormData();
        formData.append('title', title);
        formData.append('type', type);

        if (Platform.OS === 'web' && selectedFile.file) {
            formData.append('file', selectedFile.file);
            formData.append('image', selectedFile.file);
        } else {
            const filename = selectedFile.uri.split('/').pop() || 'meme.jpg';
            const match = /\.(\w+)$/.exec(filename);
            const fileType = match ? `${type}/${match[1]}` : (selectedFile.mimeType || 'image/jpeg');

            const fileObj = {
                uri: selectedFile.uri,
                name: filename,
                type: fileType,
            };
            formData.append('file', fileObj);
            formData.append('image', fileObj);
            formData.append('url', selectedFile.uri);
        }

        try {
            await createMeme(formData).unwrap();
            Alert.alert('Success', 'Meme uploaded successfully');
            setVisible(false);
            setTitle('');
            setSelectedFile(null);
            refetch();
        } catch (err) {
            Alert.alert('Upload Failed', err?.data?.message || 'Something went wrong');
        }
    };

    const handleDelete = (id) => {
        confirmAction(
            'Delete Meme',
            'Are you sure you want to delete this meme?',
            async () => {
                try {
                    await deleteMeme(id).unwrap();
                    refetch();
                } catch (err) {
                    showAlert('Error', 'Failed to delete meme');
                }
            }
        );
    };

    const renderMemeItem = ({ item }) => {
        const displayLikes = typeof item.likes === 'number'
            ? item.likes
            : (Array.isArray(item.likedBy) ? item.likedBy.length : (item.upvotes !== undefined ? item.upvotes : 0));

        return (
            <Surface style={[styles.memeCard, { backgroundColor: theme.colors.elevation.level1 }]} elevation={2}>
                <TouchableOpacity 
                    activeOpacity={0.8}
                    onPress={() => setPreviewMeme(item)}
                    style={[styles.memePreview, { backgroundColor: '#0F172A' }]}
                >
                    <Image 
                        source={{ uri: item.imageUrl }} 
                        style={styles.previewMedia} 
                        resizeMode="contain"
                    />
                    {item.type === 'gif' && (
                        <View style={styles.gifBadge}>
                            <Text style={styles.gifBadgeText}>GIF</Text>
                        </View>
                    )}
                </TouchableOpacity>
                <View style={styles.memeContent}>
                    <View style={{ flex: 1 }}>
                        <Text style={[styles.memeTitle, { color: theme.colors.onSurface }]} numberOfLines={1}>{item.title}</Text>
                        <View style={styles.likesBadge}>
                            <IconButton icon="heart" size={16} iconColor="#ff4444" style={{ margin: 0, marginLeft: -4 }} />
                            <Text style={[styles.likesText, { color: theme.colors.onSurfaceVariant }]}>
                                {displayLikes} Likes
                            </Text>
                        </View>
                    </View>
                    <IconButton 
                        icon="trash-can-outline" 
                        iconColor={theme.colors.error} 
                        onPress={() => handleDelete(item.id || item._id)} 
                        style={{ margin: 0 }}
                    />
                </View>
            </Surface>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <BrandHeader title="Meme Manager" subtitle="Manage Chill Corner Content" showBack navigation={navigation} />

            <View style={styles.headerAction}>
                <Button 
                    mode="contained" 
                    icon="plus" 
                    onPress={() => setVisible(true)}
                    style={styles.addBtn}
                >
                    Add New Meme
                </Button>
            </View>

            <FlatList
                data={memes}
                keyExtractor={(item, index) => (item.id || item._id) ? `${item.id || item._id}-${index}` : `meme-${index}`}
                renderItem={renderMemeItem}
                numColumns={2}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl refreshing={isLoading || isFetching} onRefresh={refetch} />
                }
            />

            <Portal>
                <Dialog visible={visible} onDismiss={() => setVisible(false)} style={styles.dialog}>
                    <Dialog.Title>Upload New Meme</Dialog.Title>
                    <Dialog.Content>
                        <TextInput
                            label="Meme Title"
                            value={title}
                            onChangeText={setTitle}
                            mode="outlined"
                            style={styles.input}
                        />
                        
                        <Text style={styles.label}>Type</Text>
                        <SegmentedButtons
                            value={type}
                            onValueChange={(val) => {
                                setType(val);
                                setSelectedFile(null);
                            }}
                            buttons={[
                                { value: 'image', label: 'Image' },
                                { value: 'gif', label: 'GIF' },
                            ]}
                            style={styles.segment}
                        />

                        <TouchableOpacity style={styles.filePicker} onPress={pickFile}>
                            {selectedFile ? (
                                <Text style={{ color: theme.colors.primary }}>File Selected: {selectedFile.uri.split('/').pop()}</Text>
                            ) : (
                                <Text style={{ color: theme.colors.onSurfaceVariant }}>Select Image / GIF</Text>
                            )}
                        </TouchableOpacity>
                    </Dialog.Content>
                    <Dialog.Actions>
                        <Button onPress={() => setVisible(false)}>Cancel</Button>
                        <Button 
                            mode="contained" 
                            onPress={handleUpload} 
                            loading={isCreating}
                            disabled={isCreating}
                        >
                            Upload
                        </Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>

            {/* Full Screen Image Preview Modal */}
            <Portal>
                <Dialog visible={!!previewMeme} onDismiss={() => setPreviewMeme(null)} style={{ backgroundColor: '#0F172A', borderRadius: 16, padding: 0 }}>
                    <View style={{ width: '100%', height: 380, backgroundColor: '#000', borderRadius: 16, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
                        {previewMeme && (
                            <Image 
                                source={{ uri: previewMeme.imageUrl }} 
                                style={{ width: '100%', height: '100%' }} 
                                resizeMode="contain"
                            />
                        )}
                    </View>
                    <Dialog.Title style={{ color: '#F8FAFC', fontSize: 16, marginTop: 12, textAlign: 'center' }}>{previewMeme?.title}</Dialog.Title>
                    <Dialog.Actions>
                        <Button mode="contained" onPress={() => setPreviewMeme(null)}>Close Preview</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerAction: { padding: 15 },
    addBtn: { borderRadius: 12 },
    list: { padding: 10 },
    memeCard: {
        width: (width - 40) / 2,
        margin: 5,
        borderRadius: 20,
        overflow: 'hidden',
    },
    memePreview: {
        height: 170,
        backgroundColor: '#0F172A',
        justifyContent: 'center',
        alignItems: 'center',
    },
    previewMedia: {
        width: '100%',
        height: '100%'
    },
    memeContent: {
        padding: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    memeTitle: {
        fontSize: 13,
        fontWeight: 'bold',
    },
    likesBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: -2
    },
    likesText: {
        fontSize: 12,
        fontWeight: '600'
    },
    dialog: { borderRadius: 20 },
    input: { marginBottom: 15 },
    label: { marginBottom: 8, fontWeight: '700', fontSize: 14 },
    segment: { marginBottom: 15 },
    filePicker: {
        height: 100,
        borderWidth: 2,
        borderColor: '#ddd',
        borderStyle: 'dashed',
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center'
    },
    gifBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    gifBadgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
});

export default AdminMemesScreen;
