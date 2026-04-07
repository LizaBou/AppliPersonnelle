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
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/authStore';
import { useProfileStore } from '../../src/store/profileStore';
import { useTranslation } from '../../src/hooks/useTranslation';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { CoverLetter } from '../../src/types';

export default function CoverLetterScreen() {
  const { t, language } = useTranslation();
  const { user } = useAuthStore();
  const {
    profile,
    coverLetters,
    fetchProfile,
    fetchCoverLetters,
    generateCoverLetter,
    deleteCoverLetter,
    exportCoverLetterPDF,
    isSaving,
    isLoading,
  } = useProfileStore();

  const [showForm, setShowForm] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<CoverLetter | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    fetchProfile();
    fetchCoverLetters();
  }, []);

  const handleGenerate = async () => {
    if (!profile) {
      Alert.alert(
        language === 'fr' ? 'Profil requis' : 'Profile required',
        language === 'fr'
          ? 'Veuillez d\'abord créer votre profil CV'
          : 'Please create your CV profile first'
      );
      return;
    }

    if (!companyName.trim() || !jobTitle.trim()) {
      Alert.alert(
        language === 'fr' ? 'Champs requis' : 'Required fields',
        language === 'fr'
          ? 'Veuillez remplir le nom de l\'entreprise et le poste'
          : 'Please fill in company name and job title'
      );
      return;
    }

    const letter = await generateCoverLetter({
      profile_id: profile.profile_id,
      company_name: companyName,
      job_title: jobTitle,
      job_description: jobDescription || undefined,
    });

    if (letter) {
      Alert.alert(
        language === 'fr' ? 'Succès' : 'Success',
        t('coverLetterGenerated')
      );
      setShowForm(false);
      setCompanyName('');
      setJobTitle('');
      setJobDescription('');
      setSelectedLetter(letter);
    }
  };

  const handleDelete = (letterId: string) => {
    Alert.alert(
      language === 'fr' ? 'Confirmer la suppression' : 'Confirm deletion',
      language === 'fr'
        ? 'Êtes-vous sûr de vouloir supprimer cette lettre ?'
        : 'Are you sure you want to delete this letter?',
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            const success = await deleteCoverLetter(letterId);
            if (success && selectedLetter?.letter_id === letterId) {
              setSelectedLetter(null);
            }
          },
        },
      ]
    );
  };

  const handleExport = async (letterId: string) => {
    setExporting(letterId);
    try {
      const blob = await exportCoverLetterPDF(letterId);
      if (blob && Platform.OS === 'web') {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CoverLetter.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        Alert.alert('Succès', t('pdfDownloaded'));
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de générer le PDF');
    } finally {
      setExporting(null);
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{t('coverLetter')}</Text>
              <Text style={styles.subtitle}>
                {language === 'fr'
                  ? 'Générez des lettres personnalisées avec l\'IA'
                  : 'Generate personalized letters with AI'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setShowForm(true)}
            >
              <Ionicons name="add" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* New Letter Form */}
          {showForm && (
            <Card style={styles.formCard} variant="elevated">
              <View style={styles.formHeader}>
                <Text style={styles.formTitle}>{t('newCoverLetter')}</Text>
                <TouchableOpacity onPress={() => setShowForm(false)}>
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <Input
                label={t('companyName')}
                value={companyName}
                onChangeText={setCompanyName}
                placeholder={language === 'fr' ? 'Ex: Google France' : 'Ex: Google Inc'}
                leftIcon="business-outline"
              />

              <Input
                label={t('jobTitle')}
                value={jobTitle}
                onChangeText={setJobTitle}
                placeholder={language === 'fr' ? 'Ex: Développeur Full Stack' : 'Ex: Full Stack Developer'}
                leftIcon="briefcase-outline"
              />

              <Input
                label={t('jobDescription')}
                value={jobDescription}
                onChangeText={setJobDescription}
                placeholder={language === 'fr'
                  ? 'Collez ici la description du poste pour une lettre plus personnalisée...'
                  : 'Paste the job description here for a more personalized letter...'
                }
                multiline
              />

              <Button
                title={t('generateCoverLetter')}
                onPress={handleGenerate}
                loading={isSaving}
                icon="sparkles"
              />
            </Card>
          )}

          {/* Cover Letters List */}
          <Text style={styles.sectionTitle}>{t('myCoverLetters')}</Text>

          {coverLetters.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Ionicons name="mail-outline" size={48} color="#9CA3AF" />
              <Text style={styles.emptyText}>{t('noCoverLetters')}</Text>
              <Button
                title={t('newCoverLetter')}
                onPress={() => setShowForm(true)}
                variant="outline"
                style={{ marginTop: 16 }}
              />
            </Card>
          ) : (
            coverLetters.map((letter) => (
              <Card key={letter.letter_id} style={styles.letterCard}>
                <TouchableOpacity
                  style={styles.letterContent}
                  onPress={() => setSelectedLetter(letter)}
                >
                  <View style={styles.letterIcon}>
                    <Ionicons name="mail" size={24} color="#2563EB" />
                  </View>
                  <View style={styles.letterInfo}>
                    <Text style={styles.letterCompany}>{letter.company_name}</Text>
                    <Text style={styles.letterJob}>{letter.job_title}</Text>
                    <Text style={styles.letterDate}>
                      {new Date(letter.created_at).toLocaleDateString(
                        language === 'fr' ? 'fr-FR' : 'en-US',
                        { day: 'numeric', month: 'short', year: 'numeric' }
                      )}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </TouchableOpacity>
                <View style={styles.letterActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleExport(letter.letter_id)}
                    disabled={exporting === letter.letter_id}
                  >
                    {exporting === letter.letter_id ? (
                      <ActivityIndicator size="small" color="#2563EB" />
                    ) : (
                      <Ionicons name="download-outline" size={20} color="#2563EB" />
                    )}
                    <Text style={styles.actionButtonText}>{t('exportPDF')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={() => handleDelete(letter.letter_id)}
                  >
                    <Ionicons name="trash-outline" size={20} color="#DC2626" />
                    <Text style={[styles.actionButtonText, styles.deleteText]}>{t('delete')}</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))
          )}
        </ScrollView>

        {/* Letter Preview Modal */}
        <Modal
          visible={!!selectedLetter}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setSelectedLetter(null)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setSelectedLetter(null)}>
                <Ionicons name="close" size={28} color="#1F2937" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>{selectedLetter?.company_name}</Text>
              <TouchableOpacity
                onPress={() => selectedLetter && handleExport(selectedLetter.letter_id)}
              >
                <Ionicons name="download-outline" size={28} color="#2563EB" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              <Text style={styles.previewJob}>{selectedLetter?.job_title}</Text>
              <Text style={styles.previewDate}>
                {selectedLetter && new Date(selectedLetter.created_at).toLocaleDateString(
                  language === 'fr' ? 'fr-FR' : 'en-US',
                  { day: 'numeric', month: 'long', year: 'numeric' }
                )}
              </Text>
              <View style={styles.divider} />
              <Text style={styles.previewContent}>{selectedLetter?.content}</Text>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      </KeyboardAvoidingView>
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
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  formCard: {
    marginBottom: 24,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
  letterCard: {
    marginBottom: 12,
    padding: 0,
    overflow: 'hidden',
  },
  letterContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  letterIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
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
    marginTop: 4,
  },
  letterActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2563EB',
  },
  deleteButton: {
    borderLeftWidth: 1,
    borderLeftColor: '#E5E7EB',
  },
  deleteText: {
    color: '#DC2626',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  previewJob: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2563EB',
    marginBottom: 8,
  },
  previewDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 20,
  },
  previewContent: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 26,
  },
});
