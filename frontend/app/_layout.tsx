import React, { useEffect, useRef } from 'react';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { useAuthStore } from '../src/store/authStore';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

export default function RootLayout() {
  const { isAuthenticated, isLoading, checkAuth, processSession } = useAuthStore();
  const router = useRouter();
  const hasProcessedSession = useRef(false);

  useEffect(() => {
    // Check if we have a session_id in the URL hash (OAuth callback)
    if (typeof window !== 'undefined' && window.location?.hash) {
      const hash = window.location.hash;
      const sessionIdMatch = hash.match(/session_id=([^&]+)/);
      
      if (sessionIdMatch && !hasProcessedSession.current) {
        hasProcessedSession.current = true;
        const sessionId = sessionIdMatch[1];
        
        // Clear the hash
        window.history.replaceState(null, '', window.location.pathname);
        
        // Process the session
        processSession(sessionId).then((user) => {
          if (user) {
            router.replace('/(tabs)');
          }
        });
        return;
      }
    }
    
    // Normal auth check
    checkAuth();
  }, []);

  useEffect(() => {
    if (!isLoading && !hasProcessedSession.current) {
      if (isAuthenticated) {
        router.replace('/(tabs)');
      }
    }
  }, [isLoading, isAuthenticated]);

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});
