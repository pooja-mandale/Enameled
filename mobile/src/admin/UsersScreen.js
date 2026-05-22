import React from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { Text, Card, IconButton, Switch, ActivityIndicator, Searchbar, Avatar } from 'react-native-paper';
import { useGetAllUsersQuery, useUpdateUserMutation } from '../redux/apis/userApi';
import { LinearGradient } from 'expo-linear-gradient';

const UsersScreen = ({ navigation }) => {
    const { data, isLoading } = useGetAllUsersQuery();
    const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
    const [searchQuery, setSearchQuery] = React.useState('');

    const users = data?.data?.users || [];

    const handleTogglePayment = async (user) => {
        try {
            await updateUser({ id: user._id, isPaid: !user.isPaid }).unwrap();
        } catch (err) {
            console.error(err);
            Alert.alert("Error", "Failed to update payment status.");
        }
    };

    const filteredUsers = users.filter(u => u.name.toLowerCase().includes(searchQuery.toLowerCase()) || u.email.toLowerCase().includes(searchQuery.toLowerCase()));

    if (isLoading) return <ActivityIndicator style={{ flex: 1 }} size="large" color="#1A237E" />;

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#007BFF', '#FF3B30']} style={styles.header}>
                <IconButton icon="arrow-left" iconColor="#fff" onPress={() => navigation.goBack()} />
                <Text style={styles.headerTitle}>Manage Users</Text>
            </LinearGradient>

            <Searchbar
                placeholder="Search students..."
                onChangeText={setSearchQuery}
                value={searchQuery}
                style={styles.searchBar}
            />

            <FlatList
                data={filteredUsers}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <Card style={styles.card}>
                        <Card.Title
                            title={item.name}
                            subtitle={item.email}
                            left={(props) => <Avatar.Text {...props} label={item.name.substring(0, 2).toUpperCase()} size={40} style={{ backgroundColor: item.isPaid ? '#28A745' : '#757575' }} />}
                            right={(props) => (
                                <View style={styles.switchContainer}>
                                    <Text style={{ marginRight: 10, color: item.isPaid ? 'green' : 'gray' }}>{item.isPaid ? 'PAID' : 'UNPAID'}</Text>
                                    <Switch
                                        value={item.isPaid}
                                        onValueChange={() => handleTogglePayment(item)}
                                        color="#28A745"
                                    />
                                </View>
                            )}
                        />
                    </Card>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>No students found.</Text>}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f6fa' },
    header: { padding: 20, paddingTop: 50, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
    headerTitle: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginLeft: 10 },
    listContent: { padding: 20 },
    card: { marginBottom: 15, borderRadius: 12, elevation: 2, backgroundColor: '#fff' },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#999', fontSize: 16 },
    searchBar: { margin: 20, marginBottom: 0, borderRadius: 10 },
    switchContainer: { flexDirection: 'row', alignItems: 'center', marginRight: 10 }
});

export default UsersScreen;

