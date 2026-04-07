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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/authStore';
import { useProfileStore } from '../../src/store/profileStore';
import { useTranslation } from '../../src/hooks/useTranslation';
import { Card } from '../../src/components/Card';
import { CVTemplate } from '../../src/types';

export default function TemplatesScreen() {
  const { t, language } = useTranslation();
  const { user } = useAuthStore();
  const { profile, templates, fetchTemplates, updateTemplate, isLoading } = useProfileStore();
  const [selectedTemplate, setSelectedTemplate] = useState(profile?.selected_template || 'modern');

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    if (profile) {
      setSelectedTemplate(profile.selected_template);
    }
  }, [profile]);

  const handleSelectTemplate = async (template: CVTemplate) => {
    if (template.is_premium && !user?.is_premium) {
      Alert.alert(
        t('premium'),
        language === 'fr' 
          ? 'Ce modèle est réservé aux utilisateurs Premium.'
          : 'This template is reserved for Premium users.',
        [
          { text: t('cancel'), style: 'cancel' },
          { 
            text: t('upgradeToPremium'), 
            onPress: () => {
              // Navigate to premium or toggle for demo
              Alert.alert('Demo', 'Premium upgrade would happen here');
            }
          },
        ]
      );
      return;
    }

    setSelectedTemplate(template.template_id);
    const success = await updateTemplate(template.template_id);
    if (success) {
      Alert.alert(
        language === 'fr' ? 'Succès' : 'Success',
        language === 'fr' ? 'Modèle mis à jour' : 'Template updated'
      );
    }
  };

  const getTemplateColors = (templateId: string) => {
    switch (templateId) {
      case 'modern':
        return { primary: '#2563EB', secondary: '#3B82F6', bg: '#EFF6FF' };
      case 'classic':
        return { primary: '#1F2937', secondary: '#4B5563', bg: '#F3F4F6' };
      case 'creative':
        return { primary: '#7C3AED', secondary: '#8B5CF6', bg: '#F5F3FF' };
      case 'minimal':
        return { primary: '#000000', secondary: '#6B7280', bg: '#FAFAFA' };
      default:
        return { primary: '#2563EB', secondary: '#3B82F6', bg: '#EFF6FF' };
    }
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
        <Text style={styles.title}>{t('selectTemplate')}</Text>
        <Text style={styles.subtitle}>
          {language === 'fr'
            ? 'Choisissez un style pour votre CV'
            : 'Choose a style for your CV'}
        </Text>

        <View style={styles.templatesGrid}>
          {templates.map((template) => {
            const colors = getTemplateColors(template.template_id);
            const isSelected = selectedTemplate === template.template_id;
            const isLocked = template.is_premium && !user?.is_premium;

            return (
              <TouchableOpacity
                key={template.template_id}
                style={[
                  styles.templateCard,
                  isSelected && styles.templateCardSelected,
                ]}
                onPress={() => handleSelectTemplate(template)}
                activeOpacity={0.8}
              >
                {/* Template Preview */}
                <View style={[styles.templatePreview, { backgroundColor: colors.bg }]}>
                  {/* Mini CV Preview */}
                  <View style={styles.miniCV}>
                    <View style={[styles.miniHeader, { backgroundColor: colors.primary }]} />
                    <View style={styles.miniContent}>
                      <View style={[styles.miniLine, { backgroundColor: colors.secondary, width: '60%' }]} />
                      <View style={[styles.miniLine, { backgroundColor: '#E5E7EB', width: '80%' }]} />
                      <View style={[styles.miniLine, { backgroundColor: '#E5E7EB', width: '70%' }]} />
                      <View style={[styles.miniSection, { backgroundColor: colors.primary }]} />
                      <View style={[styles.miniLine, { backgroundColor: '#E5E7EB', width: '90%' }]} />
                      <View style={[styles.miniLine, { backgroundColor: '#E5E7EB', width: '75%' }]} />
                    </View>
                  </View>

                  {/* Badges */}
                  {template.is_premium && (
                    <View style={styles.premiumBadge}>
                      <Ionicons name="star" size={12} color="#F59E0B" />
                      <Text style={styles.premiumBadgeText}>{t('premiumTemplate')}</Text>
                    </View>
                  )}

                  {isLocked && (
                    <View style={styles.lockedOverlay}>
                      <Ionicons name="lock-closed" size={24} color="#FFFFFF" />
                    </View>
                  )}

                  {isSelected && (
                    <View style={styles.selectedBadge}>
                      <Ionicons name="checkmark-circle" size={24} color="#16A34A" />
                    </View>
                  )}
                </View>

                {/* Template Info */}
                <View style={styles.templateInfo}>
                  <Text style={styles.templateName}>
                    {language === 'fr' ? template.name_fr : template.name}
                  </Text>
                  <Text style={styles.templateDescription} numberOfLines={2}>
                    {language === 'fr' ? template.description_fr : template.description}
                  </Text>
                  <View style={styles.templateTags}>
                    <View style={[
                      styles.templateTag,
                      { backgroundColor: template.is_premium ? '#FEF3C7' : '#D1FAE5' }
                    ]}>
                      <Text style={[
                        styles.templateTagText,
                        { color: template.is_premium ? '#D97706' : '#059669' }
                      ]}>
                        {template.is_premium ? t('premiumTemplate') : t('freeTemplate')}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Premium Promo */}
        {!user?.is_premium && (
          <Card style={styles.promoCard} variant="elevated">
            <View style={styles.promoContent}>
              <View style={styles.promoIcon}>
                <Ionicons name="star" size={32} color="#F59E0B" />
              </View>
              <View style={styles.promoText}>
                <Text style={styles.promoTitle}>{t('upgradeToPremium')}</Text>
                <Text style={styles.promoDescription}>
                  {language === 'fr'
                    ? 'Débloquez tous les modèles et fonctionnalités avancées'
                    : 'Unlock all templates and advanced features'}
                </Text>
              </View>
            </View>
            <View style={styles.promoFeatures}>
              <View style={styles.promoFeature}>
                <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
                <Text style={styles.promoFeatureText}>{t('unlockAllTemplates')}</Text>
              </View>
              <View style={styles.promoFeature}>
                <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
                <Text style={styles.promoFeatureText}>{t('unlimitedPDFExports')}</Text>
              </View>
              <View style={styles.promoFeature}>
                <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
                <Text style={styles.promoFeatureText}>{t('prioritySupport')}</Text>
              </View>
            </View>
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
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 24,
  },
  templatesGrid: {
    gap: 16,
  },
  templateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  templateCardSelected: {
    borderColor: '#2563EB',
  },
  templatePreview: {
    height: 160,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  miniCV: {
    width: 100,
    height: 130,
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  miniHeader: {
    height: 20,
  },
  miniContent: {
    padding: 8,
    gap: 6,
  },
  miniLine: {
    height: 6,
    borderRadius: 3,
  },
  miniSection: {
    height: 4,
    width: '40%',
    borderRadius: 2,
    marginTop: 4,
  },
  premiumBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  premiumBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#D97706',
  },
  lockedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
  },
  templateInfo: {
    padding: 16,
  },
  templateName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  templateDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  templateTags: {
    flexDirection: 'row',
  },
  templateTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  templateTagText: {
    fontSize: 12,
    fontWeight: '500',
  },
  promoCard: {
    marginTop: 24,
    padding: 20,
  },
  promoContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  promoIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  promoText: {
    flex: 1,
  },
  promoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  promoDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  promoFeatures: {
    gap: 10,
  },
  promoFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  promoFeatureText: {
    fontSize: 14,
    color: '#374151',
  },
});
