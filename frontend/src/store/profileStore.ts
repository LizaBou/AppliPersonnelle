import { create } from 'zustand';
import { CVProfile, Education, Experience, Skill, Language, CVTemplate, CoverLetter } from '../types';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

interface ProfileState {
  profile: CVProfile | null;
  templates: CVTemplate[];
  coverLetters: CoverLetter[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  
  // Profile actions
  fetchProfile: () => Promise<void>;
  saveProfile: (profileData: Partial<CVProfile>) => Promise<boolean>;
  updateTemplate: (templateId: string) => Promise<boolean>;
  
  // Templates
  fetchTemplates: () => Promise<void>;
  
  // Cover letters
  fetchCoverLetters: () => Promise<void>;
  generateCoverLetter: (data: { profile_id: string; company_name: string; job_title: string; job_description?: string }) => Promise<CoverLetter | null>;
  deleteCoverLetter: (letterId: string) => Promise<boolean>;
  
  // AI features
  improveText: (text: string, context: string, language: string) => Promise<string | null>;
  generateSummary: (profileId: string, language: string) => Promise<string | null>;
  
  // PDF export
  exportCVPDF: () => Promise<Blob | null>;
  exportCoverLetterPDF: (letterId: string) => Promise<Blob | null>;
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  profile: null,
  templates: [],
  coverLetters: [],
  isLoading: false,
  isSaving: false,
  error: null,
  
  fetchProfile: async () => {
    try {
      set({ isLoading: true, error: null });
      
      const response = await fetch(`${BACKEND_URL}/api/cv/profile`, {
        credentials: 'include',
      });
      
      if (response.ok) {
        const data = await response.json();
        set({ profile: data.profile, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Fetch profile error:', error);
      set({ error: 'Failed to fetch profile', isLoading: false });
    }
  },
  
  saveProfile: async (profileData) => {
    try {
      set({ isSaving: true, error: null });
      
      const response = await fetch(`${BACKEND_URL}/api/cv/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(profileData),
      });
      
      if (response.ok) {
        await get().fetchProfile();
        set({ isSaving: false });
        return true;
      } else {
        const error = await response.json();
        set({ error: error.detail || 'Failed to save profile', isSaving: false });
        return false;
      }
    } catch (error) {
      console.error('Save profile error:', error);
      set({ error: 'Failed to save profile', isSaving: false });
      return false;
    }
  },
  
  updateTemplate: async (templateId) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/cv/profile/template?template_id=${templateId}`, {
        method: 'PUT',
        credentials: 'include',
      });
      
      if (response.ok) {
        const { profile } = get();
        if (profile) {
          set({ profile: { ...profile, selected_template: templateId } });
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('Update template error:', error);
      return false;
    }
  },
  
  fetchTemplates: async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/cv/templates`, {
        credentials: 'include',
      });
      
      if (response.ok) {
        const data = await response.json();
        set({ templates: data.templates });
      }
    } catch (error) {
      console.error('Fetch templates error:', error);
    }
  },
  
  fetchCoverLetters: async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/cover-letters`, {
        credentials: 'include',
      });
      
      if (response.ok) {
        const data = await response.json();
        set({ coverLetters: data.letters });
      }
    } catch (error) {
      console.error('Fetch cover letters error:', error);
    }
  },
  
  generateCoverLetter: async (data) => {
    try {
      set({ isSaving: true, error: null });
      
      const response = await fetch(`${BACKEND_URL}/api/cover-letter/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data),
      });
      
      if (response.ok) {
        const result = await response.json();
        await get().fetchCoverLetters();
        set({ isSaving: false });
        return result.letter;
      } else {
        const error = await response.json();
        set({ error: error.detail || 'Failed to generate cover letter', isSaving: false });
        return null;
      }
    } catch (error) {
      console.error('Generate cover letter error:', error);
      set({ error: 'Failed to generate cover letter', isSaving: false });
      return null;
    }
  },
  
  deleteCoverLetter: async (letterId) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/cover-letter/${letterId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (response.ok) {
        set({ coverLetters: get().coverLetters.filter(l => l.letter_id !== letterId) });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Delete cover letter error:', error);
      return false;
    }
  },
  
  improveText: async (text, context, language) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/ai/improve-description`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ text, context, language }),
      });
      
      if (response.ok) {
        const data = await response.json();
        return data.improved_text;
      }
      return null;
    } catch (error) {
      console.error('Improve text error:', error);
      return null;
    }
  },
  
  generateSummary: async (profileId, language) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/ai/generate-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ profile_id: profileId, language }),
      });
      
      if (response.ok) {
        const data = await response.json();
        return data.summary;
      }
      return null;
    } catch (error) {
      console.error('Generate summary error:', error);
      return null;
    }
  },
  
  exportCVPDF: async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/cv/export-pdf`, {
        method: 'POST',
        credentials: 'include',
      });
      
      if (response.ok) {
        return await response.blob();
      }
      return null;
    } catch (error) {
      console.error('Export CV PDF error:', error);
      return null;
    }
  },
  
  exportCoverLetterPDF: async (letterId) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/cover-letter/${letterId}/export-pdf`, {
        method: 'POST',
        credentials: 'include',
      });
      
      if (response.ok) {
        return await response.blob();
      }
      return null;
    } catch (error) {
      console.error('Export cover letter PDF error:', error);
      return null;
    }
  },
}));
