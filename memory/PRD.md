# CV Generator - Générateur de CV et Lettres de Motivation

## Description
Application full-stack pour générer des CV professionnels et des lettres de motivation personnalisées avec l'aide de l'IA.

## Fonctionnalités

### Authentification
- Connexion via Google OAuth (Emergent Auth)
- Gestion de session sécurisée

### Gestion de Profil CV
- Informations personnelles (nom, email, téléphone, adresse)
- Formation (diplômes, établissements)
- Expériences professionnelles
- Compétences avec niveau
- Langues parlées

### Génération IA (Google Gemini)
- Génération automatique de résumé professionnel
- Amélioration des descriptions d'expériences
- Lettres de motivation personnalisées

### Templates
- 4 modèles de CV (Modern, Classic, Creative, Minimal)
- Templates gratuits et premium

### Export PDF
- Export CV en PDF
- Export lettres de motivation en PDF

### Multilingue
- Interface en Français et Anglais

## Architecture Technique

### Frontend (Expo/React Native)
- Framework: Expo Router
- State Management: Zustand
- UI Components: Custom avec Ionicons
- Forms: React Hook Form ready

### Backend (FastAPI/Python)
- Framework: FastAPI
- Base de données: MongoDB
- IA: Google Gemini via Emergent Integrations
- PDF: ReportLab

## API Endpoints

### Auth
- POST /api/auth/session - Process OAuth session
- GET /api/auth/me - Get current user
- POST /api/auth/logout - Logout

### CV Profile
- POST /api/cv/profile - Create/Update profile
- GET /api/cv/profile - Get profile
- GET /api/cv/templates - Get templates
- PUT /api/cv/profile/template - Update template
- POST /api/cv/export-pdf - Export CV to PDF

### Cover Letters
- POST /api/cover-letter/generate - Generate with AI
- GET /api/cover-letters - List letters
- DELETE /api/cover-letter/{id} - Delete letter
- POST /api/cover-letter/{id}/export-pdf - Export to PDF

### AI
- POST /api/ai/improve-description - Improve text
- POST /api/ai/generate-summary - Generate summary

### User Settings
- PUT /api/user/language - Update language
- PUT /api/user/premium - Toggle premium (demo)
