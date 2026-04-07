export interface User {
  user_id: string;
  email: string;
  name: string;
  picture?: string;
  is_premium: boolean;
  language: string;
  created_at: string;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field_of_study: string;
  start_date: string;
  end_date?: string;
  is_current: boolean;
  description?: string;
}

export interface Experience {
  id: string;
  company: string;
  position: string;
  location?: string;
  start_date: string;
  end_date?: string;
  is_current: boolean;
  description: string;
}

export interface Skill {
  id: string;
  name: string;
  level: number;
}

export interface Language {
  id: string;
  name: string;
  level: 'native' | 'fluent' | 'intermediate' | 'basic';
}

export interface CVProfile {
  profile_id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  address?: string;
  linkedin?: string;
  portfolio?: string;
  photo?: string;
  professional_summary?: string;
  education: Education[];
  experiences: Experience[];
  skills: Skill[];
  languages: Language[];
  selected_template: string;
  created_at: string;
  updated_at: string;
}

export interface CoverLetter {
  letter_id: string;
  user_id: string;
  profile_id: string;
  company_name: string;
  job_title: string;
  job_description?: string;
  content: string;
  created_at: string;
}

export interface CVTemplate {
  template_id: string;
  name: string;
  name_fr: string;
  description: string;
  description_fr: string;
  is_premium: boolean;
  available: boolean;
  preview_image?: string;
}
