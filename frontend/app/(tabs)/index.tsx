import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/authStore';
import { useProfileStore } from '../../src/store/profileStore';
import { useTranslation } from '../../src/hooks/useTranslation';
import { Card } from '../../src/components/Card';
import { Button } from '../../src/components/Button';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export default function HomeScreen() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const { user } = useAuthStore();
  const { profile, coverLetters, fetchProfile, fetchCoverLetters, exportCVPDF, isLoading } = useProfileStore();
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchCoverLetters();
  }, []);

  const handleExportCV = async () => {
    if (!profile) {
      Alert.alert('Erreur', 'Veuillez d\'abord créer votre profil');
      return;
    }

    setExporting(true);
    try {
      const blob = await exportCVPDF();
      if (blob) {
        // For web, create download link
        if (Platform.OS === 'web') {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `CV_${profile.first_name}_${profile.last_name}.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          Alert.alert('Succès', t('pdfDownloaded'));
        }
      } else {
        Alert.alert('Erreur', 'Impossible de générer le PDF');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Erreur lors de l\'export');
    } finally {
      setExporting(false);
    }
  };

  const completionPercentage = () => {
    if (!profile) return 0;
    let score = 0;
    if (profile.first_name && profile.last_name) score += 15;
    if (profile.email) score += 10;
    if (profile.phone) score += 10;
    if (profile.professional_summary) score += 15;
    if (profile.education?.length > 0) score += 15;
    if (profile.experiences?.length > 0) score += 20;
    if (profile.skills?.length > 0) score += 10;
    if (profile.languages?.length > 0) score += 5;
    return Math.min(score, 100);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{t('welcome')},</Text>
            <Text style={styles.userName}>{user?.name || 'Utilisateur'}</Text>
          </View>
          {user?.is_premium && (
            <View style={styles.premiumBadge}>
              <Ionicons name="star" size={14} color="#F59E0B" />
              <Text style={styles.premiumText}>{t('premium')}</Text>
            </View>
          )}
        </View>

        {/* Profile Completion */}
        <Card style={styles.completionCard} variant="elevated">
          <View style={styles.completionHeader}>
            <Text style={styles.completionTitle}>
              {language === 'fr' ? 'Complétion du profil' : 'Profile Completion'}
            </Text>
            <Text style={styles.completionPercentage}>{completionPercentage()}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${completionPercentage()}%` }]} />
          </View>
          {completionPercentage() < 100 && (
            <TouchableOpacity 
              style={styles.completeButton}
              onPress={() => router.push('/(tabs)/profile')}
            >
              <Text style={styles.completeButtonText}>
                {language === 'fr' ? 'Compléter mon profil' : 'Complete my profile'}
              </Text>
              <Ionicons name="arrow-forward" size={16} color="#2563EB" />
            </TouchableOpacity>
          )}
        </Card>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>
          {language === 'fr' ? 'Actions rapides' : 'Quick Actions'}
        </Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="person" size={24} color="#2563EB" />
            </View>
            <Text style={styles.actionTitle}>{t('profile')}</Text>
            <Text style={styles.actionDesc}>
              {language === 'fr' ? 'Modifier mes infos' : 'Edit my info'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => router.push('/(tabs)/templates')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#F0FDF4' }]}>
              <Ionicons name="grid" size={24} color="#16A34A" />
            </View>
            <Text style={styles.actionTitle}>{t('templates')}</Text>
            <Text style={styles.actionDesc}>
              {language === 'fr' ? 'Choisir un style' : 'Choose a style'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => router.push('/(tabs)/cover-letter')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="mail" size={24} color="#D97706" />
            </View>
            <Text style={styles.actionTitle}>{t('coverLetter')}</Text>
            <Text style={styles.actionDesc}>
              {language === 'fr' ? 'Générer avec IA' : 'Generate with AI'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={handleExportCV}
            disabled={exporting || !profile}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#FDF2F8' }]}>
              {exporting ? (
                <ActivityIndicator size="small" color="#DB2777" />
              ) : (
                <Ionicons name="download" size={24} color="#DB2777" />
              )}
            </View>
            <Text style={styles.actionTitle}>{t('exportPDF')}</Text>
            <Text style={styles.actionDesc}>
              {language === 'fr' ? 'Télécharger CV' : 'Download CV'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Cover Letters */}
        {coverLetters.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>{t('myCoverLetters')}</Text>
            {coverLetters.slice(0, 3).map((letter) => (
              <Card key={letter.letter_id} style={styles.letterCard}>
                <View style={styles.letterHeader}>
                  <View style={styles.letterInfo}>
                    <Text style={styles.letterCompany}>{letter.company_name}</Text>
                    <Text style={styles.letterJob}>{letter.job_title}</Text>
                  </View>
                  <Text style={styles.letterDate}>
                    {new Date(letter.created_at).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')}
                  </Text>
                </View>
              </Card>
            ))}
          </>
        )}

        {/* No Profile State */}
        {!profile && (
          <Card style={styles.emptyCard} variant="elevated">
            <Ionicons name="document-text-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyTitle}>{t('noProfile')}</Text>
            <Text style={styles.emptyDesc}>{t('createProfile')}</Text>
            <Button
              title={t('startBuilding')}
              onPress={() => router.push('/(tabs)/profile')}
              style={{ marginTop: 16 }}
            />
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  greeting: {
    fontSize: 14,
    color: '#6B7280',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  premiumText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#D97706',
  },
  completionCard: {
    marginBottom: 24,
  },
  completionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  completionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  completionPercentage: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2563EB',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 4,
  },
  completeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    gap: 4,
  },
  completeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563EB',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  actionCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  actionDesc: {
    fontSize: 12,
    color: '#6B7280',
  },
  letterCard: {
    marginBottom: 12,
  },
  letterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  letterInfo: {
    flex: 1,
  },
  letterCompany: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  letterJob: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  letterDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  emptyCard: {
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
});
