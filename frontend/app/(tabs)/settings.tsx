import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/authStore';
import { useTranslation } from '../../src/hooks/useTranslation';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';

export default function SettingsScreen() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const { user, logout, updateLanguage, togglePremium } = useAuthStore();

  const handleLanguageChange = async (newLanguage: string) => {
    await updateLanguage(newLanguage);
  };

  const handleLogout = () => {
    Alert.alert(
      t('logout'),
      language === 'fr'
        ? 'Êtes-vous sûr de vouloir vous déconnecter ?'
        : 'Are you sure you want to sign out?',
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('logout'),
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/');
          },
        },
      ]
    );
  };

  const handleTogglePremium = async () => {
    await togglePremium();
    Alert.alert(
      'Demo',
      language === 'fr'
        ? `Statut Premium: ${!user?.is_premium ? 'Activé' : 'Désactivé'}`
        : `Premium Status: ${!user?.is_premium ? 'Activated' : 'Deactivated'}`
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Profile Section */}
        <Card style={styles.profileCard} variant="elevated">
          <View style={styles.profileHeader}>
            {user?.picture ? (
              <Image source={{ uri: user.picture }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </View>
            )}
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
            </View>
          </View>
          {user?.is_premium && (
            <View style={styles.premiumBanner}>
              <Ionicons name="star" size={16} color="#F59E0B" />
              <Text style={styles.premiumText}>
                {language === 'fr' ? 'Utilisateur Premium' : 'Premium User'}
              </Text>
            </View>
          )}
        </Card>

        {/* Language Section */}
        <Text style={styles.sectionTitle}>{t('language')}</Text>
        <Card style={styles.settingsCard}>
          <TouchableOpacity
            style={styles.settingsRow}
            onPress={() => handleLanguageChange('fr')}
          >
            <View style={styles.settingsLeft}>
              <Text style={styles.flagEmoji}>🇫🇷</Text>
              <Text style={styles.settingsLabel}>{t('french')}</Text>
            </View>
            {language === 'fr' && (
              <Ionicons name="checkmark-circle" size={24} color="#2563EB" />
            )}
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity
            style={styles.settingsRow}
            onPress={() => handleLanguageChange('en')}
          >
            <View style={styles.settingsLeft}>
              <Text style={styles.flagEmoji}>🇬🇧</Text>
              <Text style={styles.settingsLabel}>{t('english')}</Text>
            </View>
            {language === 'en' && (
              <Ionicons name="checkmark-circle" size={24} color="#2563EB" />
            )}
          </TouchableOpacity>
        </Card>

        {/* Premium Section */}
        <Text style={styles.sectionTitle}>{t('premium')}</Text>
        <Card style={styles.settingsCard}>
          <View style={styles.premiumContent}>
            <View style={styles.premiumIcon}>
              <Ionicons name="star" size={32} color="#F59E0B" />
            </View>
            <View style={styles.premiumInfo}>
              <Text style={styles.premiumTitle}>
                {user?.is_premium
                  ? (language === 'fr' ? 'Vous êtes Premium' : 'You are Premium')
                  : t('upgradeToPremium')
                }
              </Text>
              <Text style={styles.premiumDescription}>
                {user?.is_premium
                  ? (language === 'fr' ? 'Profitez de tous les avantages' : 'Enjoy all benefits')
                  : (language === 'fr' ? 'Débloquez toutes les fonctionnalités' : 'Unlock all features')
                }
              </Text>
            </View>
          </View>
          <Button
            title={user?.is_premium
              ? (language === 'fr' ? 'Désactiver (Demo)' : 'Deactivate (Demo)')
              : t('upgradeToPremium')
            }
            onPress={handleTogglePremium}
            variant={user?.is_premium ? 'outline' : 'primary'}
            style={{ marginTop: 16 }}
          />
        </Card>

        {/* About Section */}
        <Text style={styles.sectionTitle}>
          {language === 'fr' ? 'À propos' : 'About'}
        </Text>
        <Card style={styles.settingsCard}>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Version</Text>
            <Text style={styles.aboutValue}>1.0.0</Text>
          </View>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.settingsRow}>
            <View style={styles.settingsLeft}>
              <Ionicons name="document-text-outline" size={24} color="#6B7280" />
              <Text style={styles.settingsLabel}>
                {language === 'fr' ? 'Conditions d\'utilisation' : 'Terms of Service'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.settingsRow}>
            <View style={styles.settingsLeft}>
              <Ionicons name="shield-outline" size={24} color="#6B7280" />
              <Text style={styles.settingsLabel}>
                {language === 'fr' ? 'Politique de confidentialité' : 'Privacy Policy'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </Card>

        {/* Logout */}
        <Button
          title={t('logout')}
          onPress={handleLogout}
          variant="danger"
          icon="log-out-outline"
          style={{ marginTop: 24 }}
        />

        <Text style={styles.footerText}>
          {language === 'fr'
            ? 'Générateur de CV & Lettres de Motivation'
            : 'CV & Cover Letter Generator'}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  profileCard: {
    marginBottom: 24,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  avatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  profileInfo: {
    marginLeft: 16,
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
  },
  profileEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  premiumBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    marginTop: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  premiumText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#D97706',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
    marginTop: 8,
  },
  settingsCard: {
    marginBottom: 16,
    padding: 0,
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  settingsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingsLabel: {
    fontSize: 16,
    color: '#1F2937',
  },
  flagEmoji: {
    fontSize: 24,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 16,
  },
  premiumContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  premiumIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  premiumInfo: {
    marginLeft: 16,
    flex: 1,
  },
  premiumTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  premiumDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  aboutLabel: {
    fontSize: 16,
    color: '#1F2937',
  },
  aboutValue: {
    fontSize: 16,
    color: '#6B7280',
  },
  footerText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 24,
  },
});
