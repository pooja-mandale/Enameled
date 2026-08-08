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
    const [title, setTitle] = useState('');
    const [type, setType] = useState('image');
    const [selectedFile, setSelectedFile] = useState(null);

    const memes = data?.data?.memes || [];

    const pickFile = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images, // Both static and GIF are handled here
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
        
        const filename = selectedFile.uri.split('/').pop();
        const match = /\.(\w+)$/.exec(filename);
        const fileType = match ? `${type}/${match[1]}` : type;

        formData.append('file', {
            uri: selectedFile.uri,
            name: filename,
            type: fileType,
        });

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

    const renderMemeItem = ({ item }) => (
        <Surface style={[styles.memeCard, { backgroundColor: theme.colors.elevation.level1 }]} elevation={2}>
            <View style={[styles.memePreview, { backgroundColor: theme.dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }]}>
                <Image source={{ uri: item.imageUrl }} style={styles.previewMedia} />
                {item.type === 'gif' && (
                    <View style={styles.gifBadge}>
                        <Text style={styles.gifBadgeText}>GIF</Text>
                    </View>
                )}
            </View>
            <View style={styles.memeContent}>
                <View style={{ flex: 1 }}>
                    <Text style={[styles.memeTitle, { color: theme.colors.onSurface }]} numberOfLines={1}>{item.title}</Text>
                    <View style={styles.likesBadge}>
                        <IconButton icon="heart" size={16} iconColor="#ff4444" style={{ margin: 0, marginLeft: -4 }} />
                        <Text style={[styles.likesText, { color: theme.colors.onSurfaceVariant }]}>
                            {item.likes ? item.likes.length : (item.upvotes || 0)} Likes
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

            {isLoading && page === 1 ? (
                <ActivityIndicator style={{ marginTop: 50 }} color={theme.colors.primary} />
            ) : (
                <FlatList
                    data={memes}
                    renderItem={renderMemeItem}
                    keyExtractor={(item) => item.id || item._id}
                    contentContainerStyle={styles.list}
                    numColumns={2}
                    refreshControl={
                        <RefreshControl
                            refreshing={isFetching}
                            onRefresh={refetch}
                            colors={[theme.colors.primary]}
                            tintColor={theme.colors.primary}
                        />
                    }
                />
            )}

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
                        
                        <Text style={styles.label}>Select Type</Text>
                        <SegmentedButtons
                            value={type}
                            onValueChange={(val) => {
                                setType(val);
                                setSelectedFile(null);
                            }}
                            buttons={[
                                { value: 'image', label: 'Image', icon: 'image' },
                                { value: 'gif', label: 'GIF', icon: 'file-gif-box' },
                            ]}
                            style={styles.segment}
                        />

                        <TouchableOpacity style={styles.filePicker} onPress={pickFile}>
                            {selectedFile ? (
                                <Text style={{ color: theme.colors.primary }}>File Selected: {selectedFile.uri.split('/').pop()}</Text>
                            ) : (
                                <>
                                    <IconButton icon="cloud-upload" size={30} />
                                    <Text>Choose {type === 'image' ? 'Image' : 'GIF'}</Text>
                                </>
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
        height: 140,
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
