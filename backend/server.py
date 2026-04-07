from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import httpx
from io import BytesIO
from fastapi.responses import StreamingResponse
import base64

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Import Emergent LLM
from emergentintegrations.llm.chat import LlmChat, UserMessage

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(title="CV Generator API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============== MODELS ==============

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    is_premium: bool = False
    language: str = "fr"  # fr or en
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSession(BaseModel):
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Education(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    institution: str
    degree: str
    field_of_study: str
    start_date: str
    end_date: Optional[str] = None
    is_current: bool = False
    description: Optional[str] = None

class Experience(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company: str
    position: str
    location: Optional[str] = None
    start_date: str
    end_date: Optional[str] = None
    is_current: bool = False
    description: str

class Skill(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    level: int = 3  # 1-5

class Language(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    level: str  # native, fluent, intermediate, basic

class CVProfile(BaseModel):
    profile_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    # Personal info
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    linkedin: Optional[str] = None
    portfolio: Optional[str] = None
    photo: Optional[str] = None  # Base64 encoded
    # Professional summary
    professional_summary: Optional[str] = None
    # Sections
    education: List[Education] = []
    experiences: List[Experience] = []
    skills: List[Skill] = []
    languages: List[Language] = []
    # Metadata
    selected_template: str = "modern"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CoverLetter(BaseModel):
    letter_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    profile_id: str
    company_name: str
    job_title: str
    job_description: Optional[str] = None
    content: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CVTemplate(BaseModel):
    template_id: str
    name: str
    name_fr: str
    description: str
    description_fr: str
    is_premium: bool = False
    preview_image: Optional[str] = None

# Request/Response Models
class SessionRequest(BaseModel):
    session_id: str

class ProfileCreateRequest(BaseModel):
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    address: Optional[str] = None
    linkedin: Optional[str] = None
    portfolio: Optional[str] = None
    photo: Optional[str] = None
    professional_summary: Optional[str] = None
    education: List[Education] = []
    experiences: List[Experience] = []
    skills: List[Skill] = []
    languages: List[Language] = []
    selected_template: str = "modern"

class CoverLetterRequest(BaseModel):
    profile_id: str
    company_name: str
    job_title: str
    job_description: Optional[str] = None

class ImproveTextRequest(BaseModel):
    text: str
    context: str = "experience"  # experience, summary, skill
    language: str = "fr"

class GenerateSummaryRequest(BaseModel):
    profile_id: str
    language: str = "fr"

# ============== TEMPLATES ==============

CV_TEMPLATES = [
    CVTemplate(
        template_id="modern",
        name="Modern",
        name_fr="Moderne",
        description="Clean and contemporary design with accent colors",
        description_fr="Design épuré et contemporain avec couleurs d'accent",
        is_premium=False
    ),
    CVTemplate(
        template_id="classic",
        name="Classic",
        name_fr="Classique",
        description="Traditional professional layout",
        description_fr="Mise en page professionnelle traditionnelle",
        is_premium=False
    ),
    CVTemplate(
        template_id="creative",
        name="Creative",
        name_fr="Créatif",
        description="Bold design for creative professionals",
        description_fr="Design audacieux pour les professionnels créatifs",
        is_premium=True
    ),
    CVTemplate(
        template_id="minimal",
        name="Minimal",
        name_fr="Minimal",
        description="Simple and elegant minimalist design",
        description_fr="Design minimaliste simple et élégant",
        is_premium=True
    ),
]

# ============== HELPERS ==============

async def get_current_user(request: Request) -> User:
    """Get current user from session token in cookie or Authorization header"""
    session_token = request.cookies.get("session_token")
    
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header[7:]
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Find session
    session_doc = await db.user_sessions.find_one(
        {"session_token": session_token},
        {"_id": 0}
    )
    
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    # Check expiry with timezone awareness
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    # Get user
    user_doc = await db.users.find_one(
        {"user_id": session_doc["user_id"]},
        {"_id": 0}
    )
    
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user_doc)

async def get_llm_chat(session_id: str, system_message: str) -> LlmChat:
    """Initialize LLM chat with Gemini"""
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="LLM API key not configured")
    
    chat = LlmChat(
        api_key=api_key,
        session_id=session_id,
        system_message=system_message
    ).with_model("gemini", "gemini-2.5-flash")
    
    return chat

# ============== AUTH ENDPOINTS ==============

@api_router.post("/auth/session")
async def process_auth_session(request: SessionRequest, response: Response):
    """Process OAuth session and create user session"""
    try:
        # Get session data from Emergent Auth
        async with httpx.AsyncClient() as client_http:
            auth_response = await client_http.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": request.session_id}
            )
            
            if auth_response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session ID")
            
            session_data = auth_response.json()
        
        # Check if user exists
        existing_user = await db.users.find_one(
            {"email": session_data["email"]},
            {"_id": 0}
        )
        
        if existing_user:
            user_id = existing_user["user_id"]
            # Update user info
            await db.users.update_one(
                {"user_id": user_id},
                {"$set": {
                    "name": session_data["name"],
                    "picture": session_data.get("picture")
                }}
            )
        else:
            # Create new user
            user_id = f"user_{uuid.uuid4().hex[:12]}"
            new_user = User(
                user_id=user_id,
                email=session_data["email"],
                name=session_data["name"],
                picture=session_data.get("picture")
            )
            await db.users.insert_one(new_user.model_dump())
        
        # Create session
        session_token = session_data.get("session_token", str(uuid.uuid4()))
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
        
        session = UserSession(
            user_id=user_id,
            session_token=session_token,
            expires_at=expires_at
        )
        
        # Remove old sessions for this user
        await db.user_sessions.delete_many({"user_id": user_id})
        
        # Insert new session
        await db.user_sessions.insert_one(session.model_dump())
        
        # Set cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            path="/",
            max_age=7 * 24 * 60 * 60
        )
        
        # Get user data
        user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        
        return {
            "success": True,
            "user": user_doc
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Auth session error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/auth/me")
async def get_current_user_info(user: User = Depends(get_current_user)):
    """Get current authenticated user"""
    return user.model_dump()

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    """Logout and clear session"""
    session_token = request.cookies.get("session_token")
    
    if session_token:
        await db.user_sessions.delete_many({"session_token": session_token})
    
    response.delete_cookie(
        key="session_token",
        path="/",
        secure=True,
        samesite="none"
    )
    
    return {"success": True}

# ============== CV PROFILE ENDPOINTS ==============

@api_router.post("/cv/profile")
async def create_or_update_profile(
    profile_data: ProfileCreateRequest,
    user: User = Depends(get_current_user)
):
    """Create or update CV profile"""
    # Check if profile exists
    existing = await db.cv_profiles.find_one(
        {"user_id": user.user_id},
        {"_id": 0}
    )
    
    profile_dict = profile_data.model_dump()
    profile_dict["user_id"] = user.user_id
    profile_dict["updated_at"] = datetime.now(timezone.utc)
    
    if existing:
        profile_dict["profile_id"] = existing["profile_id"]
        profile_dict["created_at"] = existing["created_at"]
        await db.cv_profiles.update_one(
            {"user_id": user.user_id},
            {"$set": profile_dict}
        )
    else:
        profile_dict["profile_id"] = str(uuid.uuid4())
        profile_dict["created_at"] = datetime.now(timezone.utc)
        await db.cv_profiles.insert_one(profile_dict)
    
    return {"success": True, "profile_id": profile_dict["profile_id"]}

@api_router.get("/cv/profile")
async def get_profile(user: User = Depends(get_current_user)):
    """Get user's CV profile"""
    profile = await db.cv_profiles.find_one(
        {"user_id": user.user_id},
        {"_id": 0}
    )
    
    if not profile:
        return {"profile": None}
    
    return {"profile": profile}

@api_router.get("/cv/templates")
async def get_templates(user: User = Depends(get_current_user)):
    """Get available CV templates"""
    templates = []
    for t in CV_TEMPLATES:
        template_dict = t.model_dump()
        template_dict["available"] = not t.is_premium or user.is_premium
        templates.append(template_dict)
    return {"templates": templates}

@api_router.put("/cv/profile/template")
async def update_template(
    template_id: str,
    user: User = Depends(get_current_user)
):
    """Update selected template"""
    # Check if template exists and is available
    template = next((t for t in CV_TEMPLATES if t.template_id == template_id), None)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    if template.is_premium and not user.is_premium:
        raise HTTPException(status_code=403, detail="Premium template requires subscription")
    
    await db.cv_profiles.update_one(
        {"user_id": user.user_id},
        {"$set": {"selected_template": template_id, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"success": True}

# ============== COVER LETTER ENDPOINTS ==============

@api_router.post("/cover-letter/generate")
async def generate_cover_letter(
    request: CoverLetterRequest,
    user: User = Depends(get_current_user)
):
    """Generate a cover letter using AI"""
    # Get profile
    profile = await db.cv_profiles.find_one(
        {"profile_id": request.profile_id, "user_id": user.user_id},
        {"_id": 0}
    )
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Build context from profile
    experiences_text = "\n".join([
        f"- {exp['position']} at {exp['company']}: {exp['description']}"
        for exp in profile.get("experiences", [])
    ])
    
    skills_text = ", ".join([s["name"] for s in profile.get("skills", [])])
    
    education_text = "\n".join([
        f"- {edu['degree']} in {edu['field_of_study']} at {edu['institution']}"
        for edu in profile.get("education", [])
    ])
    
    language = user.language
    
    if language == "fr":
        system_message = """Tu es un expert en rédaction de lettres de motivation professionnelles en français.
Tu dois créer des lettres personnalisées, convaincantes et adaptées au poste visé.
Utilise un ton professionnel mais engageant. La lettre doit être structurée avec:
- Une accroche percutante
- Un paragraphe sur les compétences pertinentes
- Un paragraphe sur la motivation pour l'entreprise
- Une conclusion avec appel à l'action"""
        
        prompt = f"""Rédige une lettre de motivation professionnelle pour le poste de {request.job_title} chez {request.company_name}.

Informations du candidat:
- Nom: {profile['first_name']} {profile['last_name']}
- Résumé: {profile.get('professional_summary', 'Non spécifié')}

Expériences:
{experiences_text or 'Aucune expérience listée'}

Formation:
{education_text or 'Aucune formation listée'}

Compétences: {skills_text or 'Non spécifiées'}

Description du poste: {request.job_description or 'Non fournie'}

Rédige une lettre de motivation complète et personnalisée."""
    else:
        system_message = """You are an expert in writing professional cover letters in English.
You must create personalized, compelling letters tailored to the target position.
Use a professional yet engaging tone. The letter should be structured with:
- A compelling opening
- A paragraph about relevant skills
- A paragraph about motivation for the company
- A conclusion with call to action"""
        
        prompt = f"""Write a professional cover letter for the position of {request.job_title} at {request.company_name}.

Candidate information:
- Name: {profile['first_name']} {profile['last_name']}
- Summary: {profile.get('professional_summary', 'Not specified')}

Experience:
{experiences_text or 'No experience listed'}

Education:
{education_text or 'No education listed'}

Skills: {skills_text or 'Not specified'}

Job description: {request.job_description or 'Not provided'}

Write a complete and personalized cover letter."""
    
    try:
        chat = await get_llm_chat(f"cover_{user.user_id}_{uuid.uuid4().hex[:8]}", system_message)
        response = await chat.send_message(UserMessage(text=prompt))
        
        # Save cover letter
        cover_letter = CoverLetter(
            user_id=user.user_id,
            profile_id=request.profile_id,
            company_name=request.company_name,
            job_title=request.job_title,
            job_description=request.job_description,
            content=response
        )
        
        await db.cover_letters.insert_one(cover_letter.model_dump())
        
        return {
            "success": True,
            "letter": cover_letter.model_dump()
        }
        
    except Exception as e:
        logger.error(f"Cover letter generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate cover letter: {str(e)}")

@api_router.get("/cover-letters")
async def get_cover_letters(user: User = Depends(get_current_user)):
    """Get all cover letters for the user"""
    letters = await db.cover_letters.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"letters": letters}

@api_router.delete("/cover-letter/{letter_id}")
async def delete_cover_letter(
    letter_id: str,
    user: User = Depends(get_current_user)
):
    """Delete a cover letter"""
    result = await db.cover_letters.delete_one({
        "letter_id": letter_id,
        "user_id": user.user_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cover letter not found")
    
    return {"success": True}

# ============== AI ENDPOINTS ==============

@api_router.post("/ai/improve-description")
async def improve_description(
    request: ImproveTextRequest,
    user: User = Depends(get_current_user)
):
    """Improve a text description using AI"""
    if request.language == "fr":
        if request.context == "experience":
            system_message = """Tu es un expert en rédaction de CV. Améliore les descriptions d'expériences professionnelles.
Utilise des verbes d'action, quantifie les résultats quand possible, et met en valeur les accomplissements.
Garde un style professionnel et concis. Réponds uniquement avec le texte amélioré."""
        else:
            system_message = """Tu es un expert en rédaction de CV. Améliore ce texte pour le rendre plus professionnel et impactant.
Réponds uniquement avec le texte amélioré."""
        
        prompt = f"Améliore ce texte pour un CV professionnel:\n\n{request.text}"
    else:
        if request.context == "experience":
            system_message = """You are a CV writing expert. Improve professional experience descriptions.
Use action verbs, quantify results when possible, and highlight accomplishments.
Keep a professional and concise style. Reply only with the improved text."""
        else:
            system_message = """You are a CV writing expert. Improve this text to make it more professional and impactful.
Reply only with the improved text."""
        
        prompt = f"Improve this text for a professional CV:\n\n{request.text}"
    
    try:
        chat = await get_llm_chat(f"improve_{user.user_id}_{uuid.uuid4().hex[:8]}", system_message)
        response = await chat.send_message(UserMessage(text=prompt))
        
        return {
            "success": True,
            "improved_text": response
        }
        
    except Exception as e:
        logger.error(f"Text improvement error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to improve text: {str(e)}")

@api_router.post("/ai/generate-summary")
async def generate_professional_summary(
    request: GenerateSummaryRequest,
    user: User = Depends(get_current_user)
):
    """Generate a professional summary based on profile"""
    # Get profile
    profile = await db.cv_profiles.find_one(
        {"profile_id": request.profile_id, "user_id": user.user_id},
        {"_id": 0}
    )
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    experiences_text = "\n".join([
        f"- {exp['position']} at {exp['company']}: {exp['description']}"
        for exp in profile.get("experiences", [])
    ])
    
    skills_text = ", ".join([s["name"] for s in profile.get("skills", [])])
    
    education_text = "\n".join([
        f"- {edu['degree']} in {edu['field_of_study']}"
        for edu in profile.get("education", [])
    ])
    
    if request.language == "fr":
        system_message = """Tu es un expert en rédaction de CV. Génère un résumé professionnel percutant.
Le résumé doit être en 3-4 phrases, mettant en valeur les points forts du candidat.
Réponds uniquement avec le résumé."""
        
        prompt = f"""Génère un résumé professionnel pour ce candidat:

Expériences:
{experiences_text or 'Débutant sans expérience'}

Formation:
{education_text or 'Non spécifiée'}

Compétences: {skills_text or 'Non spécifiées'}"""
    else:
        system_message = """You are a CV writing expert. Generate an impactful professional summary.
The summary should be 3-4 sentences, highlighting the candidate's strengths.
Reply only with the summary."""
        
        prompt = f"""Generate a professional summary for this candidate:

Experience:
{experiences_text or 'Entry-level with no experience'}

Education:
{education_text or 'Not specified'}

Skills: {skills_text or 'Not specified'}"""
    
    try:
        chat = await get_llm_chat(f"summary_{user.user_id}_{uuid.uuid4().hex[:8]}", system_message)
        response = await chat.send_message(UserMessage(text=prompt))
        
        return {
            "success": True,
            "summary": response
        }
        
    except Exception as e:
        logger.error(f"Summary generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate summary: {str(e)}")

# ============== PDF EXPORT ==============

@api_router.post("/cv/export-pdf")
async def export_cv_pdf(user: User = Depends(get_current_user)):
    """Export CV to PDF"""
    # Get profile
    profile = await db.cv_profiles.find_one(
        {"user_id": user.user_id},
        {"_id": 0}
    )
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Check premium for premium templates
    template_id = profile.get("selected_template", "modern")
    template = next((t for t in CV_TEMPLATES if t.template_id == template_id), None)
    
    if template and template.is_premium and not user.is_premium:
        raise HTTPException(status_code=403, detail="Premium subscription required for this template")
    
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.units import cm
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.colors import HexColor
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
        from reportlab.lib import colors
        from reportlab.pdfbase import pdfmetrics
        from reportlab.pdfbase.ttfonts import TTFont
        
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=2*cm, rightMargin=2*cm, topMargin=2*cm, bottomMargin=2*cm)
        
        styles = getSampleStyleSheet()
        
        # Custom styles based on template
        if template_id == "modern":
            primary_color = HexColor("#2563EB")
            accent_color = HexColor("#3B82F6")
        elif template_id == "classic":
            primary_color = HexColor("#1F2937")
            accent_color = HexColor("#4B5563")
        elif template_id == "creative":
            primary_color = HexColor("#7C3AED")
            accent_color = HexColor("#8B5CF6")
        else:  # minimal
            primary_color = HexColor("#000000")
            accent_color = HexColor("#6B7280")
        
        title_style = ParagraphStyle(
            'Title',
            parent=styles['Heading1'],
            fontSize=24,
            textColor=primary_color,
            spaceAfter=10
        )
        
        section_style = ParagraphStyle(
            'Section',
            parent=styles['Heading2'],
            fontSize=14,
            textColor=primary_color,
            spaceBefore=15,
            spaceAfter=8,
            borderWidth=0,
            borderColor=primary_color,
            borderPadding=0
        )
        
        normal_style = ParagraphStyle(
            'Normal',
            parent=styles['Normal'],
            fontSize=10,
            textColor=HexColor("#374151"),
            spaceAfter=4
        )
        
        subtitle_style = ParagraphStyle(
            'Subtitle',
            parent=styles['Normal'],
            fontSize=11,
            textColor=accent_color,
            spaceAfter=2
        )
        
        story = []
        
        # Header
        name = f"{profile.get('first_name', '')} {profile.get('last_name', '')}"
        story.append(Paragraph(name, title_style))
        
        # Contact info
        contact_parts = []
        if profile.get('email'):
            contact_parts.append(profile['email'])
        if profile.get('phone'):
            contact_parts.append(profile['phone'])
        if profile.get('address'):
            contact_parts.append(profile['address'])
        
        if contact_parts:
            story.append(Paragraph(" | ".join(contact_parts), normal_style))
        
        links_parts = []
        if profile.get('linkedin'):
            links_parts.append(f"LinkedIn: {profile['linkedin']}")
        if profile.get('portfolio'):
            links_parts.append(f"Portfolio: {profile['portfolio']}")
        
        if links_parts:
            story.append(Paragraph(" | ".join(links_parts), normal_style))
        
        story.append(Spacer(1, 10))
        
        # Professional Summary
        if profile.get('professional_summary'):
            lang = user.language
            section_title = "Résumé Professionnel" if lang == "fr" else "Professional Summary"
            story.append(Paragraph(section_title, section_style))
            story.append(Paragraph(profile['professional_summary'], normal_style))
        
        # Experience
        if profile.get('experiences'):
            lang = user.language
            section_title = "Expériences Professionnelles" if lang == "fr" else "Work Experience"
            story.append(Paragraph(section_title, section_style))
            
            for exp in profile['experiences']:
                dates = f"{exp.get('start_date', '')} - {exp.get('end_date', 'Present') if not exp.get('is_current') else ('Présent' if lang == 'fr' else 'Present')}"
                story.append(Paragraph(f"<b>{exp.get('position', '')}</b> - {exp.get('company', '')}", subtitle_style))
                story.append(Paragraph(dates, normal_style))
                if exp.get('description'):
                    story.append(Paragraph(exp['description'], normal_style))
                story.append(Spacer(1, 5))
        
        # Education
        if profile.get('education'):
            lang = user.language
            section_title = "Formation" if lang == "fr" else "Education"
            story.append(Paragraph(section_title, section_style))
            
            for edu in profile['education']:
                dates = f"{edu.get('start_date', '')} - {edu.get('end_date', 'Present') if not edu.get('is_current') else ('Présent' if lang == 'fr' else 'Present')}"
                story.append(Paragraph(f"<b>{edu.get('degree', '')}</b> - {edu.get('field_of_study', '')}", subtitle_style))
                story.append(Paragraph(f"{edu.get('institution', '')} | {dates}", normal_style))
                if edu.get('description'):
                    story.append(Paragraph(edu['description'], normal_style))
                story.append(Spacer(1, 5))
        
        # Skills
        if profile.get('skills'):
            lang = user.language
            section_title = "Compétences" if lang == "fr" else "Skills"
            story.append(Paragraph(section_title, section_style))
            
            skills_text = " • ".join([s.get('name', '') for s in profile['skills']])
            story.append(Paragraph(skills_text, normal_style))
        
        # Languages
        if profile.get('languages'):
            lang = user.language
            section_title = "Langues" if lang == "fr" else "Languages"
            story.append(Paragraph(section_title, section_style))
            
            for language_item in profile['languages']:
                level_map_fr = {"native": "Natif", "fluent": "Courant", "intermediate": "Intermédiaire", "basic": "Basique"}
                level_map_en = {"native": "Native", "fluent": "Fluent", "intermediate": "Intermediate", "basic": "Basic"}
                level = level_map_fr.get(language_item.get('level', ''), language_item.get('level', '')) if lang == 'fr' else level_map_en.get(language_item.get('level', ''), language_item.get('level', ''))
                story.append(Paragraph(f"• {language_item.get('name', '')} - {level}", normal_style))
        
        doc.build(story)
        
        buffer.seek(0)
        pdf_content = buffer.getvalue()
        
        return StreamingResponse(
            BytesIO(pdf_content),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=CV_{profile.get('first_name', '')}_{profile.get('last_name', '')}.pdf"
            }
        )
        
    except Exception as e:
        logger.error(f"PDF generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")

@api_router.post("/cover-letter/{letter_id}/export-pdf")
async def export_cover_letter_pdf(
    letter_id: str,
    user: User = Depends(get_current_user)
):
    """Export cover letter to PDF"""
    letter = await db.cover_letters.find_one(
        {"letter_id": letter_id, "user_id": user.user_id},
        {"_id": 0}
    )
    
    if not letter:
        raise HTTPException(status_code=404, detail="Cover letter not found")
    
    # Get profile for name
    profile = await db.cv_profiles.find_one(
        {"profile_id": letter.get("profile_id"), "user_id": user.user_id},
        {"_id": 0}
    )
    
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.units import cm
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.colors import HexColor
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
        
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=2.5*cm, rightMargin=2.5*cm, topMargin=3*cm, bottomMargin=2.5*cm)
        
        styles = getSampleStyleSheet()
        
        title_style = ParagraphStyle(
            'Title',
            parent=styles['Heading1'],
            fontSize=16,
            textColor=HexColor("#1F2937"),
            spaceAfter=20
        )
        
        normal_style = ParagraphStyle(
            'Normal',
            parent=styles['Normal'],
            fontSize=11,
            textColor=HexColor("#374151"),
            spaceAfter=12,
            leading=16
        )
        
        story = []
        
        # Header with name and contact
        if profile:
            name = f"{profile.get('first_name', '')} {profile.get('last_name', '')}"
            story.append(Paragraph(f"<b>{name}</b>", title_style))
            
            contact_parts = []
            if profile.get('email'):
                contact_parts.append(profile['email'])
            if profile.get('phone'):
                contact_parts.append(profile['phone'])
            if contact_parts:
                story.append(Paragraph(" | ".join(contact_parts), normal_style))
        
        story.append(Spacer(1, 20))
        
        # Date
        date_str = letter.get('created_at', datetime.now(timezone.utc))
        if isinstance(date_str, str):
            date_str = datetime.fromisoformat(date_str)
        formatted_date = date_str.strftime("%d/%m/%Y") if user.language == "fr" else date_str.strftime("%B %d, %Y")
        story.append(Paragraph(formatted_date, normal_style))
        
        story.append(Spacer(1, 10))
        
        # Company info
        story.append(Paragraph(f"<b>{letter.get('company_name', '')}</b>", normal_style))
        story.append(Paragraph(f"Object: {letter.get('job_title', '')}" if user.language == "fr" else f"Re: {letter.get('job_title', '')}", normal_style))
        
        story.append(Spacer(1, 20))
        
        # Letter content - split by paragraphs
        content = letter.get('content', '')
        paragraphs = content.split('\n\n')
        for para in paragraphs:
            if para.strip():
                story.append(Paragraph(para.strip().replace('\n', '<br/>'), normal_style))
        
        doc.build(story)
        
        buffer.seek(0)
        
        return StreamingResponse(
            BytesIO(buffer.getvalue()),
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=CoverLetter_{letter.get('company_name', 'Company')}.pdf"
            }
        )
        
    except Exception as e:
        logger.error(f"Cover letter PDF generation error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")

# ============== USER SETTINGS ==============

@api_router.put("/user/language")
async def update_language(
    language: str,
    user: User = Depends(get_current_user)
):
    """Update user language preference"""
    if language not in ["fr", "en"]:
        raise HTTPException(status_code=400, detail="Invalid language. Use 'fr' or 'en'")
    
    await db.users.update_one(
        {"user_id": user.user_id},
        {"$set": {"language": language}}
    )
    
    return {"success": True, "language": language}

@api_router.put("/user/premium")
async def toggle_premium(
    user: User = Depends(get_current_user)
):
    """Toggle premium status (for demo purposes)"""
    new_status = not user.is_premium
    
    await db.users.update_one(
        {"user_id": user.user_id},
        {"$set": {"is_premium": new_status}}
    )
    
    return {"success": True, "is_premium": new_status}

# ============== BASIC ENDPOINTS ==============

@api_router.get("/")
async def root():
    return {"message": "CV Generator API", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
