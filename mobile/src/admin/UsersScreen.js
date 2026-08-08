import React from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { Text, Card, IconButton, Switch, ActivityIndicator, Searchbar, Avatar, Button, useTheme } from 'react-native-paper';
import { useGetAllUsersQuery, useUpdateUserMutation } from '../redux/apis/userApi';
import BrandHeader from '../components/BrandHeader';

const UsersScreen = ({ navigation }) => {
    const theme = useTheme();
    const C = theme.colors;
    const { data, isLoading } = useGetAllUsersQuery();
    const [updateUser] = useUpdateUserMutation();
    const [searchQuery, setSearchQuery] = React.useState('');

    const users = data?.data?.users || [];

    const handleTogglePayment = async (user) => {
        try { await updateUser({ id: user._id, isPaid: !user.isPaid }).unwrap(); }
        catch { Alert.alert('Error', 'Failed to update payment status.'); }
    };

    const filteredUsers = users.filter(u =>
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (isLoading) return <ActivityIndicator style={{ flex: 1 }} size="large" color={C.primary} />;

    return (
        <View style={[styles.container, { backgroundColor: C.background }]}>
            <BrandHeader title="Manage Users" subtitle="System Access Control" showBack navigation={navigation} />

            <Searchbar
                placeholder="Search students..."
                onChangeText={setSearchQuery}
                value={searchQuery}
                style={[styles.searchBar, { backgroundColor: C.card, borderColor: C.border }]}
                inputStyle={{ color: C.textPrimary }}
                iconColor={C.textMuted}
                placeholderTextColor={C.textMuted}
            />

            <FlatList
                data={filteredUsers}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <Card style={[styles.card, { backgroundColor: C.card, borderColor: C.border }]}>
                        <Card.Title
                            title={item.name}
                            titleStyle={{ color: C.textPrimary }}
                            subtitle={item.email}
                            subtitleStyle={{ color: C.textSecondary }}
                            left={(props) => (
                                <Avatar.Text
                                    {...props}
                                    label={item.name.substring(0, 2).toUpperCase()}
                                    size={40}
                                    style={{ backgroundColor: item.isPaid ? '#28A745' : C.iconBg }}
                                />
                            )}
                            right={() => (
                                <View style={styles.switchContainer}>
                                    <Text style={{ marginRight: 10, color: item.isPaid ? '#28A745' : C.textMuted, fontWeight: '700', fontSize: 11 }}>
                                        {item.isPaid ? 'PAID' : 'FREE'}
                                    </Text>
                                    <Switch
                                        value={item.isPaid}
                                        onValueChange={() => handleTogglePayment(item)}
                                        trackColor={{ false: C.border, true: '#28A74540' }}
                                        thumbColor={item.isPaid ? '#28A745' : C.textMuted}
                                    />
                                </View>
                            )}
                        />
                        <Card.Actions style={{ borderTopWidth: 1, borderTopColor: C.divider }}>
                            <Button mode="text" textColor={C.primary} onPress={() => navigation.navigate('MyActivity', { userId: item._id })}>
                                View Activity
                            </Button>
                        </Card.Actions>
                    </Card>
                )}
                ListEmptyComponent={<Text style={[styles.emptyText, { color: C.textMuted }]}>No students found.</Text>}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    listContent: { padding: 15 },
    card: { marginBottom: 15, borderRadius: 20, elevation: 1, borderWidth: 1 },
    emptyText: { textAlign: 'center', marginTop: 50, fontSize: 14, fontWeight: '500' },
    searchBar: { marginHorizontal: 15, marginTop: 10, marginBottom: 15, borderRadius: 15, elevation: 0, borderWidth: 1 },
    switchContainer: { flexDirection: 'row', alignItems: 'center', marginRight: 10 }
});

export default UsersScreen;
