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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/authStore';
import { useProfileStore } from '../../src/store/profileStore';
import { useTranslation } from '../../src/hooks/useTranslation';
import { Input } from '../../src/components/Input';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { Education, Experience, Skill, Language } from '../../src/types';

type Step = 'personal' | 'education' | 'experience' | 'skills' | 'languages' | 'summary';

export default function ProfileScreen() {
  const { t, language } = useTranslation();
  const { user } = useAuthStore();
  const { profile, fetchProfile, saveProfile, improveText, generateSummary, isLoading, isSaving } = useProfileStore();

  const [currentStep, setCurrentStep] = useState<Step>('personal');
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // Form data
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [professionalSummary, setProfessionalSummary] = useState('');
  const [education, setEducation] = useState<Education[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name || '');
      setLastName(profile.last_name || '');
      setEmail(profile.email || user?.email || '');
      setPhone(profile.phone || '');
      setAddress(profile.address || '');
      setLinkedin(profile.linkedin || '');
      setPortfolio(profile.portfolio || '');
      setProfessionalSummary(profile.professional_summary || '');
      setEducation(profile.education || []);
      setExperiences(profile.experiences || []);
      setSkills(profile.skills || []);
      setLanguages(profile.languages || []);
    } else if (user) {
      setEmail(user.email);
      const nameParts = user.name?.split(' ') || [];
      setFirstName(nameParts[0] || '');
      setLastName(nameParts.slice(1).join(' ') || '');
    }
  }, [profile, user]);

  const steps: { key: Step; label: string }[] = [
    { key: 'personal', label: language === 'fr' ? 'Personnel' : 'Personal' },
    { key: 'education', label: t('education') },
    { key: 'experience', label: language === 'fr' ? 'Expérience' : 'Experience' },
    { key: 'skills', label: t('skills') },
    { key: 'languages', label: t('languages') },
    { key: 'summary', label: language === 'fr' ? 'Résumé' : 'Summary' },
  ];

  const currentStepIndex = steps.findIndex(s => s.key === currentStep);

  const handleSave = async () => {
    const success = await saveProfile({
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      address,
      linkedin,
      portfolio,
      professional_summary: professionalSummary,
      education,
      experiences,
      skills,
      languages,
      selected_template: profile?.selected_template || 'modern',
    });

    if (success) {
      Alert.alert('Succès', t('profileSaved'));
    }
  };

  const handleGenerateSummary = async () => {
    if (!profile?.profile_id) {
      await handleSave();
    }
    
    setIsGeneratingAI(true);
    const summary = await generateSummary(profile?.profile_id || '', language);
    if (summary) {
      setProfessionalSummary(summary);
    }
    setIsGeneratingAI(false);
  };

  const handleImproveExperience = async (index: number) => {
    const exp = experiences[index];
    if (!exp.description) return;

    setIsGeneratingAI(true);
    const improved = await improveText(exp.description, 'experience', language);
    if (improved) {
      const updated = [...experiences];
      updated[index] = { ...exp, description: improved };
      setExperiences(updated);
    }
    setIsGeneratingAI(false);
  };

  // Education handlers
  const addEducation = () => {
    setEducation([...education, {
      id: Date.now().toString(),
      institution: '',
      degree: '',
      field_of_study: '',
      start_date: '',
      end_date: '',
      is_current: false,
    }]);
  };

  const updateEducation = (index: number, field: keyof Education, value: any) => {
    const updated = [...education];
    updated[index] = { ...updated[index], [field]: value };
    setEducation(updated);
  };

  const removeEducation = (index: number) => {
    setEducation(education.filter((_, i) => i !== index));
  };

  // Experience handlers
  const addExperience = () => {
    setExperiences([...experiences, {
      id: Date.now().toString(),
      company: '',
      position: '',
      location: '',
      start_date: '',
      end_date: '',
      is_current: false,
      description: '',
    }]);
  };

  const updateExperience = (index: number, field: keyof Experience, value: any) => {
    const updated = [...experiences];
    updated[index] = { ...updated[index], [field]: value };
    setExperiences(updated);
  };

  const removeExperience = (index: number) => {
    setExperiences(experiences.filter((_, i) => i !== index));
  };

  // Skills handlers
  const addSkill = () => {
    setSkills([...skills, {
      id: Date.now().toString(),
      name: '',
      level: 3,
    }]);
  };

  const updateSkill = (index: number, field: keyof Skill, value: any) => {
    const updated = [...skills];
    updated[index] = { ...updated[index], [field]: value };
    setSkills(updated);
  };

  const removeSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  // Language handlers
  const addLanguage = () => {
    setLanguages([...languages, {
      id: Date.now().toString(),
      name: '',
      level: 'intermediate',
    }]);
  };

  const updateLanguage = (index: number, field: keyof Language, value: any) => {
    const updated = [...languages];
    updated[index] = { ...updated[index], [field]: value };
    setLanguages(updated);
  };

  const removeLanguage = (index: number) => {
    setLanguages(languages.filter((_, i) => i !== index));
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 'personal':
        return (
          <View>
            <Input
              label={t('firstName')}
              value={firstName}
              onChangeText={setFirstName}
              placeholder={language === 'fr' ? 'Votre prénom' : 'Your first name'}
              leftIcon="person-outline"
            />
            <Input
              label={t('lastName')}
              value={lastName}
              onChangeText={setLastName}
              placeholder={language === 'fr' ? 'Votre nom' : 'Your last name'}
              leftIcon="person-outline"
            />
            <Input
              label={t('email')}
              value={email}
              onChangeText={setEmail}
              placeholder="email@example.com"
              keyboardType="email-address"
              leftIcon="mail-outline"
            />
            <Input
              label={t('phone')}
              value={phone}
              onChangeText={setPhone}
              placeholder="+33 6 12 34 56 78"
              keyboardType="phone-pad"
              leftIcon="call-outline"
            />
            <Input
              label={t('address')}
              value={address}
              onChangeText={setAddress}
              placeholder={language === 'fr' ? 'Ville, Pays' : 'City, Country'}
              leftIcon="location-outline"
            />
            <Input
              label={t('linkedin')}
              value={linkedin}
              onChangeText={setLinkedin}
              placeholder="linkedin.com/in/..."
              leftIcon="logo-linkedin"
            />
            <Input
              label={t('portfolio')}
              value={portfolio}
              onChangeText={setPortfolio}
              placeholder="votresite.com"
              leftIcon="globe-outline"
            />
          </View>
        );

      case 'education':
        return (
          <View>
            {education.map((edu, index) => (
              <Card key={edu.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemNumber}>#{index + 1}</Text>
                  <TouchableOpacity onPress={() => removeEducation(index)}>
                    <Ionicons name="trash-outline" size={20} color="#DC2626" />
                  </TouchableOpacity>
                </View>
                <Input
                  label={t('institution')}
                  value={edu.institution}
                  onChangeText={(v) => updateEducation(index, 'institution', v)}
                  placeholder={language === 'fr' ? 'Université, École...' : 'University, School...'}
                />
                <Input
                  label={t('degree')}
                  value={edu.degree}
                  onChangeText={(v) => updateEducation(index, 'degree', v)}
                  placeholder={language === 'fr' ? 'Master, Licence...' : 'Master, Bachelor...'}
                />
                <Input
                  label={t('fieldOfStudy')}
                  value={edu.field_of_study}
                  onChangeText={(v) => updateEducation(index, 'field_of_study', v)}
                  placeholder={language === 'fr' ? 'Informatique, Marketing...' : 'Computer Science, Marketing...'}
                />
                <View style={styles.dateRow}>
                  <View style={styles.dateInput}>
                    <Input
                      label={t('startDate')}
                      value={edu.start_date}
                      onChangeText={(v) => updateEducation(index, 'start_date', v)}
                      placeholder="2020"
                    />
                  </View>
                  <View style={styles.dateInput}>
                    <Input
                      label={t('endDate')}
                      value={edu.end_date || ''}
                      onChangeText={(v) => updateEducation(index, 'end_date', v)}
                      placeholder="2024"
                      editable={!edu.is_current}
                    />
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => updateEducation(index, 'is_current', !edu.is_current)}
                >
                  <Ionicons
                    name={edu.is_current ? 'checkbox' : 'square-outline'}
                    size={24}
                    color="#2563EB"
                  />
                  <Text style={styles.checkboxLabel}>{t('currentlyStudying')}</Text>
                </TouchableOpacity>
              </Card>
            ))}
            <Button
              title={t('addEducation')}
              onPress={addEducation}
              variant="outline"
              icon="add"
            />
          </View>
        );

      case 'experience':
        return (
          <View>
            {experiences.map((exp, index) => (
              <Card key={exp.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemNumber}>#{index + 1}</Text>
                  <TouchableOpacity onPress={() => removeExperience(index)}>
                    <Ionicons name="trash-outline" size={20} color="#DC2626" />
                  </TouchableOpacity>
                </View>
                <Input
                  label={t('company')}
                  value={exp.company}
                  onChangeText={(v) => updateExperience(index, 'company', v)}
                  placeholder={language === 'fr' ? 'Nom de l\'entreprise' : 'Company name'}
                />
                <Input
                  label={t('position')}
                  value={exp.position}
                  onChangeText={(v) => updateExperience(index, 'position', v)}
                  placeholder={language === 'fr' ? 'Titre du poste' : 'Job title'}
                />
                <Input
                  label={t('location')}
                  value={exp.location || ''}
                  onChangeText={(v) => updateExperience(index, 'location', v)}
                  placeholder="Paris, France"
                />
                <View style={styles.dateRow}>
                  <View style={styles.dateInput}>
                    <Input
                      label={t('startDate')}
                      value={exp.start_date}
                      onChangeText={(v) => updateExperience(index, 'start_date', v)}
                      placeholder="Jan 2022"
                    />
                  </View>
                  <View style={styles.dateInput}>
                    <Input
                      label={t('endDate')}
                      value={exp.end_date || ''}
                      onChangeText={(v) => updateExperience(index, 'end_date', v)}
                      placeholder="Dec 2023"
                      editable={!exp.is_current}
                    />
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => updateExperience(index, 'is_current', !exp.is_current)}
                >
                  <Ionicons
                    name={exp.is_current ? 'checkbox' : 'square-outline'}
                    size={24}
                    color="#2563EB"
                  />
                  <Text style={styles.checkboxLabel}>{t('currentlyWorking')}</Text>
                </TouchableOpacity>
                <Input
                  label={t('description')}
                  value={exp.description}
                  onChangeText={(v) => updateExperience(index, 'description', v)}
                  placeholder={language === 'fr' ? 'Décrivez vos responsabilités...' : 'Describe your responsibilities...'}
                  multiline
                  rightIcon="sparkles"
                  onRightIconPress={() => handleImproveExperience(index)}
                />
                <TouchableOpacity
                  style={styles.aiButton}
                  onPress={() => handleImproveExperience(index)}
                  disabled={isGeneratingAI}
                >
                  <Ionicons name="sparkles" size={16} color="#2563EB" />
                  <Text style={styles.aiButtonText}>{t('improveWithAI')}</Text>
                </TouchableOpacity>
              </Card>
            ))}
            <Button
              title={t('addExperience')}
              onPress={addExperience}
              variant="outline"
              icon="add"
            />
          </View>
        );

      case 'skills':
        return (
          <View>
            {skills.map((skill, index) => (
              <Card key={skill.id} style={styles.skillCard}>
                <View style={styles.skillRow}>
                  <View style={styles.skillInput}>
                    <Input
                      value={skill.name}
                      onChangeText={(v) => updateSkill(index, 'name', v)}
                      placeholder={language === 'fr' ? 'Compétence' : 'Skill name'}
                    />
                  </View>
                  <View style={styles.skillLevel}>
                    {[1, 2, 3, 4, 5].map((level) => (
                      <TouchableOpacity
                        key={level}
                        onPress={() => updateSkill(index, 'level', level)}
                      >
                        <Ionicons
                          name={level <= skill.level ? 'star' : 'star-outline'}
                          size={20}
                          color={level <= skill.level ? '#F59E0B' : '#D1D5DB'}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TouchableOpacity onPress={() => removeSkill(index)}>
                    <Ionicons name="close-circle" size={24} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
            <Button
              title={t('addSkill')}
              onPress={addSkill}
              variant="outline"
              icon="add"
            />
          </View>
        );

      case 'languages':
        return (
          <View>
            {languages.map((lang, index) => (
              <Card key={lang.id} style={styles.skillCard}>
                <View style={styles.languageRow}>
                  <View style={styles.languageInput}>
                    <Input
                      value={lang.name}
                      onChangeText={(v) => updateLanguage(index, 'name', v)}
                      placeholder={language === 'fr' ? 'Langue' : 'Language'}
                    />
                  </View>
                  <View style={styles.levelSelector}>
                    {(['basic', 'intermediate', 'fluent', 'native'] as const).map((level) => (
                      <TouchableOpacity
                        key={level}
                        style={[
                          styles.levelOption,
                          lang.level === level && styles.levelOptionActive,
                        ]}
                        onPress={() => updateLanguage(index, 'level', level)}
                      >
                        <Text
                          style={[
                            styles.levelOptionText,
                            lang.level === level && styles.levelOptionTextActive,
                          ]}
                        >
                          {t(level)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <TouchableOpacity onPress={() => removeLanguage(index)}>
                    <Ionicons name="close-circle" size={24} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
            <Button
              title={t('addLanguage')}
              onPress={addLanguage}
              variant="outline"
              icon="add"
            />
          </View>
        );

      case 'summary':
        return (
          <View>
            <Input
              label={t('professionalSummary')}
              value={professionalSummary}
              onChangeText={setProfessionalSummary}
              placeholder={language === 'fr' 
                ? 'Résumé de votre parcours professionnel...'
                : 'Summary of your professional background...'
              }
              multiline
            />
            <Button
              title={t('generateSummary')}
              onPress={handleGenerateSummary}
              variant="outline"
              icon="sparkles"
              loading={isGeneratingAI}
              style={{ marginTop: 8 }}
            />
          </View>
        );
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
        {/* Step Indicator */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.stepsContainer}
          contentContainerStyle={styles.stepsContent}
        >
          {steps.map((step, index) => (
            <TouchableOpacity
              key={step.key}
              style={[
                styles.stepItem,
                currentStep === step.key && styles.stepItemActive,
              ]}
              onPress={() => setCurrentStep(step.key)}
            >
              <View
                style={[
                  styles.stepNumber,
                  currentStep === step.key && styles.stepNumberActive,
                  index < currentStepIndex && styles.stepNumberCompleted,
                ]}
              >
                {index < currentStepIndex ? (
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                ) : (
                  <Text
                    style={[
                      styles.stepNumberText,
                      currentStep === step.key && styles.stepNumberTextActive,
                    ]}
                  >
                    {index + 1}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  currentStep === step.key && styles.stepLabelActive,
                ]}
              >
                {step.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Content */}
        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          {isGeneratingAI && (
            <View style={styles.aiLoading}>
              <ActivityIndicator size="small" color="#2563EB" />
              <Text style={styles.aiLoadingText}>{t('generatingAI')}</Text>
            </View>
          )}
          {renderStepContent()}
        </ScrollView>

        {/* Navigation */}
        <View style={styles.navigation}>
          <Button
            title={t('previous')}
            onPress={() => {
              const prevIndex = Math.max(0, currentStepIndex - 1);
              setCurrentStep(steps[prevIndex].key);
            }}
            variant="outline"
            disabled={currentStepIndex === 0}
            style={{ flex: 1, marginRight: 8 }}
          />
          {currentStepIndex === steps.length - 1 ? (
            <Button
              title={t('save')}
              onPress={handleSave}
              loading={isSaving}
              style={{ flex: 1, marginLeft: 8 }}
            />
          ) : (
            <Button
              title={t('next')}
              onPress={() => {
                const nextIndex = Math.min(steps.length - 1, currentStepIndex + 1);
                setCurrentStep(steps[nextIndex].key);
              }}
              style={{ flex: 1, marginLeft: 8 }}
            />
          )}
        </View>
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
  stepsContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    maxHeight: 80,
  },
  stepsContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  stepItemActive: {
    backgroundColor: '#EFF6FF',
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  stepNumberActive: {
    backgroundColor: '#2563EB',
  },
  stepNumberCompleted: {
    backgroundColor: '#16A34A',
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  stepNumberTextActive: {
    color: '#FFFFFF',
  },
  stepLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  stepLabelActive: {
    color: '#2563EB',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  aiLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  aiLoadingText: {
    marginLeft: 8,
    color: '#2563EB',
    fontWeight: '500',
  },
  itemCard: {
    marginBottom: 16,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  itemNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dateInput: {
    flex: 1,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#374151',
  },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    gap: 6,
  },
  aiButtonText: {
    fontSize: 14,
    color: '#2563EB',
    fontWeight: '500',
  },
  skillCard: {
    marginBottom: 12,
    padding: 12,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skillInput: {
    flex: 1,
  },
  skillLevel: {
    flexDirection: 'row',
    gap: 4,
  },
  languageRow: {
    gap: 12,
  },
  languageInput: {
    marginBottom: 8,
  },
  levelSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  levelOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  levelOptionActive: {
    backgroundColor: '#2563EB',
  },
  levelOptionText: {
    fontSize: 12,
    color: '#6B7280',
  },
  levelOptionTextActive: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  navigation: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
});
