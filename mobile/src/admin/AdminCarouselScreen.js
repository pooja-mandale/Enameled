import React, { useState } from 'react';
import { View, StyleSheet, FlatList, Alert, TouchableOpacity, Image, ScrollView, Platform } from 'react-native';
import { Text, FAB, Card, IconButton, Modal, Portal, TextInput, Button, ActivityIndicator, useTheme } from 'react-native-paper';
import { useGetCarouselsQuery, useCreateCarouselMutation, useUpdateCarouselMutation, useDeleteCarouselMutation } from '../redux/apis/contentApi';
import * as DocumentPicker from 'expo-document-picker';
import BrandHeader from '../components/BrandHeader';
import { confirmAction, showAlert } from '../utils/alertHelper';
import { getServerUrl } from '../utils/config';
import { LinearGradient } from 'expo-linear-gradient';

const GRADIENT_PRESETS = [
    { name: 'Sunset', colors: '#FF5F6D,#FFC371' },
    { name: 'Ocean', colors: '#2193B0,#6DD5ED' },
    { name: 'Forest', colors: '#11998E,#38EF7D' },
    { name: 'Purple', colors: '#8E2DE2,#4A00E0' },
    { name: 'Gold', colors: '#FACC15,#EAB308' },
    { name: 'Crimson', colors: '#ED213A,#93291E' },
    { name: 'Sky', colors: '#00D2FF,#3A7BD5' },
    { name: 'Midnight', colors: '#232526,#414345' }
];

const AdminCarouselScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;

    const { data: carouselData, isLoading, refetch } = useGetCarouselsQuery();
    const [createCarousel, { isLoading: isCreating }] = useCreateCarouselMutation();
    const [updateCarousel, { isLoading: isUpdating }] = useUpdateCarouselMutation();
    const [deleteCarousel] = useDeleteCarouselMutation();

    const [visible, setVisible] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editId, setEditId] = useState(null);
    const [title, setTitle] = useState('');
    const [subtitle, setSubtitle] = useState('');
    const [target, setTarget] = useState('');
    const [buttonText, setButtonText] = useState('View More');
    const [colors, setColors] = useState('#FF5F6D,#FFC371');
    const [order, setOrder] = useState('0');
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [customId, setCustomId] = useState(''); // The unique String ID (e.g. BANNER_1)

    const carousels = carouselData?.data?.carousels || [];

    const showModal = (item = null) => {
        if (item) {
            setIsEditMode(true);
            setEditId(item._id);
            setTitle(item.title || '');
            setSubtitle(item.subtitle || '');
            setTarget(item.target || '');
            setButtonText(item.buttonText || 'View More');
            setColors(item.colors && item.colors.length ? item.colors.join(',') : '#FF5F6D,#FFC371');
            setOrder(String(item.order || '0'));
            setCustomId(item.id || '');
            setImagePreview(resolveImageUrl(item.image));
        } else {
            setIsEditMode(false);
            setEditId(null);
            setTitle('');
            setSubtitle('');
            setTarget('');
            setButtonText('View More');
            setColors('#FF5F6D,#FFC371');
            setOrder('0');
            setCustomId('');
            setImagePreview(null);
        }
        setSelectedImage(null);
        setVisible(true);
    };

    const hideModal = () => setVisible(false);

    const pickImage = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'image/*',
                copyToCacheDirectory: true
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const asset = result.assets[0];
                setSelectedImage(asset);
                setImagePreview(asset.uri);
            }
        } catch (err) {
        }
    };

    const handleSubmit = async () => {
        if (!title) return Alert.alert('Error', 'Title is required');
        
        const formData = new FormData();
        formData.append('title', title);
        formData.append('subtitle', subtitle);
        formData.append('target', target);
        formData.append('buttonText', buttonText);
        formData.append('colors', colors);
        formData.append('order', Number(order));
        formData.append('id', customId); // Unique String ID as per plan

        if (selectedImage) {
            if (Platform.OS === 'web') {
                try {
                    const response = await fetch(selectedImage.uri);
                    const blob = await response.blob();
                    formData.append('image', blob, selectedImage.name);
                } catch (e) { }
            } else {
                formData.append('image', {
                    uri: selectedImage.uri,
                    name: selectedImage.name,
                    type: selectedImage.mimeType || 'image/jpeg'
                });
            }
        }

        try {
            if (isEditMode) {
                await updateCarousel({ id: editId, formData }).unwrap();
                Alert.alert('Success', 'Carousel updated');
            } else {
                await createCarousel(formData).unwrap();
                Alert.alert('Success', 'Carousel added');
            }
            hideModal();
            refetch();
        } catch (err) {
            Alert.alert('Error', `Failed to ${isEditMode ? 'update' : 'add'} carousel`);
        }
    };

    const handleDelete = (id) => {
        confirmAction(
            'Delete Carousel',
            'Are you sure?',
            async () => {
                try {
                    await deleteCarousel(id).unwrap();
                    refetch();
                } catch (e) {
                    showAlert('Error', 'Delete failed');
                }
            }
        );
    };

    const resolveImageUrl = (path) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        const cleanPath = path.replace(/\\/g, '/').replace(/^\//, '');
        const baseUrl = getServerUrl();
        return baseUrl.endsWith('/') ? `${baseUrl}${cleanPath}` : `${baseUrl}/${cleanPath}`;
    };

    const renderItem = ({ item }) => {
        const itemColors = item.colors && item.colors.length ? item.colors : ['#6200ee', '#3700b3'];
        
        return (
            <Card style={styles.card}>
                <LinearGradient colors={itemColors} style={styles.cardGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <View style={styles.cardContent}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.cardTitle}>{item.title}</Text>
                            <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
                            <Text style={styles.cardMeta}>ID: {item.id} • Target: {item.target || 'None'}</Text>
                        </View>
                        {item.image && (
                            <Image source={{ uri: resolveImageUrl(item.image) }} style={styles.cardImage} />
                        )}
                    </View>
                    <View style={styles.cardActions}>
                        <IconButton icon="pencil" iconColor="#fff" size={20} onPress={() => showModal(item)} />
                        <IconButton icon="delete" iconColor="#fff" size={20} onPress={() => handleDelete(item._id)} />
                    </View>
                </LinearGradient>
            </Card>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader title="Carousel Manager" subtitle="App Banner Control" showBack navigation={navigation} />
            
            {isLoading ? (
                <ActivityIndicator style={{ flex: 1 }} size="large" color={C.primary} />
            ) : (
                <FlatList
                    data={carousels}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.listContent}
                    renderItem={renderItem}
                    ListEmptyComponent={<Text style={styles.emptyText}>No carousel items found.</Text>}
                />
            )}

            <Portal>
                <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={[styles.modal, { backgroundColor: C.card }]}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        <Text style={styles.modalTitle}>{isEditMode ? 'Edit Carousel Item' : 'New Carousel Item'}</Text>
                        
                        {/* Live Preview */}
                        <Text style={styles.label}>Live Preview:</Text>
                        <Card style={[styles.card, { marginBottom: 20 }]}>
                            <LinearGradient colors={colors.split(',')} style={styles.cardGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                                {imagePreview && (
                                    <Image source={{ uri: imagePreview }} style={StyleSheet.absoluteFillObject} />
                                )}
                                {imagePreview && (
                                    <View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0,0,0,0.35)' }]} />
                                )}
                                <View style={styles.cardContent}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.cardTitle}>{title || "Title Here"}</Text>
                                        <Text style={styles.cardSubtitle}>{subtitle || "Subtitle line goes here..."}</Text>
                                        <Text style={styles.cardMeta}>Button: {buttonText || "View More"}</Text>
                                    </View>
                                </View>
                            </LinearGradient>
                        </Card>

                        <TextInput label="Title" value={title} onChangeText={setTitle} style={styles.input} mode="outlined" />
                        <TextInput label="Custom String ID (e.g. BANNER_1)" value={customId} onChangeText={setCustomId} style={styles.input} mode="outlined" autoCapitalize="characters" />
                        <TextInput label="Subtitle" value={subtitle} onChangeText={setSubtitle} style={styles.input} mode="outlined" multiline />
                        
                        <Text style={styles.label}>Choose Gradient Preset:</Text>
                        <View style={styles.presetContainer}>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {GRADIENT_PRESETS.map((p, idx) => (
                                    <TouchableOpacity 
                                        key={idx} 
                                        onPress={() => setColors(p.colors)}
                                        style={[styles.presetItem, colors === p.colors && styles.presetItemActive]}
                                    >
                                        <LinearGradient colors={p.colors.split(',')} style={styles.presetColor} />
                                        <Text style={styles.presetName}>{p.name}</Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        <TextInput label="Colors (Hex, separated by comma)" value={colors} onChangeText={setColors} style={styles.input} mode="outlined" placeholder="#FF5F6D,#FFC371" />
                        
                        <TextInput label="Target Route (e.g. MyActivity)" value={target} onChangeText={setTarget} style={styles.input} mode="outlined" autoCapitalize="none" />
                        <TextInput label="Button Text" value={buttonText} onChangeText={setButtonText} style={styles.input} mode="outlined" />
                        <TextInput label="Order" value={order} onChangeText={setOrder} keyboardType="numeric" style={styles.input} mode="outlined" />

                        <Button mode="outlined" onPress={pickImage} style={styles.imageBtn} icon="image">
                            {selectedImage ? 'Image Selected' : 'Pick Optional Image'}
                        </Button>

                        {imagePreview && (
                            <View style={styles.previewContainer}>
                                <Image source={{ uri: imagePreview }} style={styles.previewImage} />
                                <IconButton icon="close-circle" size={24} iconColor="red" style={styles.removeImg} onPress={() => { setSelectedImage(null); setImagePreview(null); }} />
                            </View>
                        )}

                        <Button mode="contained" onPress={handleSubmit} loading={isCreating || isUpdating} disabled={isCreating || isUpdating} style={styles.saveBtn}>
                            {isEditMode ? 'Update Carousel' : 'Save Carousel'}
                        </Button>
                    </ScrollView>
                </Modal>
            </Portal>

            <FAB style={styles.fab} icon="plus" color="#FFF" onPress={showModal} label="Add Slide" />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    listContent: { padding: 15, paddingBottom: 100 },
    card: { marginBottom: 15, borderRadius: 20, overflow: 'hidden', elevation: 4 },
    cardGradient: { padding: 20 },
    cardContent: { flexDirection: 'row', alignItems: 'center' },
    cardTitle: { color: '#fff', fontSize: 20, fontWeight: '900' },
    cardSubtitle: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 4 },
    cardMeta: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 10, fontWeight: 'bold' },
    cardImage: { width: 80, height: 80, borderRadius: 10, marginLeft: 15, backgroundColor: 'rgba(255,255,255,0.2)' },
    cardActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
    fab: { position: 'absolute', margin: 20, right: 0, bottom: 80, backgroundColor: '#1A1C1E', borderRadius: 20 },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999' },
    modal: { padding: 25, margin: 20, borderRadius: 25, maxHeight: '80%' },
    modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
    input: { marginBottom: 15 },
    imageBtn: { marginBottom: 15, borderRadius: 12 },
    previewContainer: { position: 'relative', marginBottom: 15 },
    previewImage: { width: '100%', height: 120, borderRadius: 12, resizeMode: 'cover' },
    removeImg: { position: 'absolute', top: -10, right: -10 },
    saveBtn: { marginTop: 10, borderRadius: 12, paddingVertical: 8, backgroundColor: '#007BFF' },
    label: { fontSize: 13, fontWeight: '700', marginBottom: 8, color: '#444' },
    presetContainer: { marginBottom: 15 },
    presetItem: { marginRight: 12, alignItems: 'center', opacity: 0.7 },
    presetItemActive: { opacity: 1 },
    presetColor: { width: 45, height: 45, borderRadius: 10 },
    presetName: { fontSize: 10, marginTop: 4, fontWeight: '700' }
});

export default AdminCarouselScreen;
