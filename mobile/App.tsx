import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';

// Screens
import HomeScreen from './screens/HomeScreen';
import LobbyScreen from './screens/LobbyScreen';
import ArenaScreen from './screens/ArenaScreen';
import ResultsScreen from './screens/ResultsScreen';

const Stack = createStackNavigator();

export default function App() {
    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <NavigationContainer>
                <Stack.Navigator
                    initialRouteName="Home"
                    screenOptions={{
                        headerStyle: {
                            backgroundColor: '#000',
                        },
                        headerTintColor: '#fff',
                        headerTitleStyle: {
                            fontWeight: 'bold',
                        },
                        cardStyle: { backgroundColor: '#000' },
                    }}
                >
                    <Stack.Screen
                        name="Home"
                        component={HomeScreen}
                        options={{ title: 'Micro-Arena' }}
                    />
                    <Stack.Screen
                        name="Lobby"
                        component={LobbyScreen}
                        options={{ title: 'Finding Opponent...' }}
                    />
                    <Stack.Screen
                        name="Arena"
                        component={ArenaScreen}
                        options={{
                            title: 'Battle Arena',
                            headerLeft: () => null, // Prevent going back during game
                        }}
                    />
                    <Stack.Screen
                        name="Results"
                        component={ResultsScreen}
                        options={{
                            title: 'Match Results',
                            headerLeft: () => null,
                        }}
                    />
                </Stack.Navigator>
            </NavigationContainer>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
});
