from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Any
import uuid
from datetime import datetime, timezone
import hashlib
import secrets

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create uploads directory
UPLOADS_DIR = ROOT_DIR / 'uploads'
UPLOADS_DIR.mkdir(exist_ok=True)

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# =====================
# MODELS
# =====================

class AdminAuth(BaseModel):
    password: str

class AuthResponse(BaseModel):
    success: bool
    token: Optional[str] = None

class SiteSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default="settings")
    contact_email: str = "ted@comeconnect.site"
    admin_password_hash: str = ""
    updated_at: str = ""

class SiteSettingsUpdate(BaseModel):
    contact_email: Optional[str] = None
    new_password: Optional[str] = None

class HeroContent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default="hero")
    badge_image: str = "https://customer-assets.emergentagent.com/job_f28e0ce2-9b48-4b95-ad16-ff95baa56946/artifacts/cruwvevq_food%20summit%202026.png"
    badge_text: str = "Philly Food Summit 2026"
    main_title: str = "Be At The Table."
    subtitle: str = "Philly runs on food. But 15% are food insecure."
    description: str = "Join us as we listen, learn, and overcome food insecurity **TOGETHER**."
    event_date: str = "March 25, 2026"
    event_location: str = "PA Convention Center"
    event_badge: str = "Free Registration"
    cta_primary_text: str = "Register Now"
    cta_secondary_text: str = "Learn About CCC"

class AboutContent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default="about")
    section_badge: str = "About Us"
    title: str = "Community Connections Collaborative"
    subtitle: str = "An unincorporated nonprofit association of seasoned leaders and connectors within the Philadelphia Community."
    description: str = """In April 2019, a group of people deeply involved in the North Philadelphia community were brought together to identify ways to improve its overall health. Over the following months, a common theme emerged: there are many grassroots organizations in the community, but they are often unaware of each other's work.

In the spirit of collective work and responsibility, the Community Connections Collaborative seeks to promote the message: **Relationships Matter**, while helping build assets and bringing knowledge to facilitate more effective collaboration and community action."""
    features: List[str] = ["Grassroots Focus", "Community Health", "Collaboration", "Resource Sharing"]
    focus_title: str = "Our Current Focus"
    focus_items: List[str] = [
        "Building relationships with grassroots organizations serving Philadelphia",
        "Making strategic connections between community leaders",
        "Sharing tools like Wikidelphia.org to inform the community",
        "Promoting network development and coordination",
        "Convening summits for open communications and problem solving"
    ]

class MissionContent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default="mission")
    section_badge: str = "Our Purpose"
    title: str = "Mission & Vision"
    motto_title: str = "Our Motto"
    motto_text: str = "Relationships Matter"
    motto_description: str = "At the heart of everything we do is the belief that strong relationships are the foundation of community health."
    mission_title: str = "Our Mission"
    mission_text: str = "To facilitate connections and collaboration among individuals, groups, and service providers to improve community health and quality of life."
    vision_title: str = "Our Vision"
    vision_text: str = "A thriving community of information advocates and social service providers increasing access to knowledge, resources and tools that overcome barriers to collaboration."

class ResourceItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    partner: str
    title: str
    description: str
    view_link: str
    add_link: Optional[str] = None
    examples: Optional[List[dict]] = None

class ResourcesContent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default="resources")
    section_badge: str = "Key Resources"
    title: str = "Tools for Community Collaboration"
    subtitle: str = "Access our collaborative tools and resources designed to strengthen community connections."
    items: List[ResourceItem] = []

class TeamMember(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    role: str
    organization: str
    description: str
    image_url: str
    order: int = 0

class TeamContent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default="team")
    section_badge: str = "Our Team"
    title: str = "Community Leaders"
    subtitle: str = "Meet the dedicated individuals who guide and make this collaborative work possible."
    members: List[TeamMember] = []

class ScheduleItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    time: str
    title: str
    description: str
    order: int = 0

class EventContent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default="event")
    section_badge: str = "Upcoming Event"
    title: str = "Philly Food Summit '26"
    description: str = "Join us as we listen, learn, and overcome food insecurity **TOGETHER**."
    date: str = "Wednesday, March 25, 2026"
    time: str = "9:00 AM - 5:00 PM"
    venue: str = "PA Convention Center"
    address: str = "Philadelphia, PA"
    registration_text: str = "Complimentary Registration"
    registration_note: str = "Graciously provided by our sponsors"
    schedule_title: str = "Event Schedule"
    schedule_items: List[ScheduleItem] = []

class ContactContent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default="contact")
    section_badge: str = "Get In Touch"
    title: str = "Connect With Us"
    subtitle: str = "Have questions or want to get involved? We'd love to hear from you."
    meeting_title: str = "Monthly Meetings"
    meeting_description: str = """Community Connections Collaborative meets monthly (primarily through Zoom). We meet new people, get updates from others, and discuss topics of common interest to grassroots leaders.

The meetings are facilitated by Ted Hewson. Participants often invite others they know to join in the conversations."""
    website_url: str = "https://comeconnect.site/"
    involvement_title: str = "Ways to Get Involved"
    involvement_items: List[str] = [
        "Join Monthly Meetings",
        "Add Your Organization",
        "Support the Calendar Project",
        "Attend the Food Summit"
    ]

class ContentUpdate(BaseModel):
    content_type: str
    data: dict

# Registration Model
class Registration(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    first_name: str
    last_name: str
    email: str
    organization: Optional[str] = ""
    role: Optional[str] = ""
    dietary_restrictions: Optional[str] = ""
    sessions_interested: List[str] = []
    comments: Optional[str] = ""
    registered_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class RegistrationCreate(BaseModel):
    first_name: str
    last_name: str
    email: str
    organization: Optional[str] = ""
    role: Optional[str] = ""
    dietary_restrictions: Optional[str] = ""
    sessions_interested: List[str] = []
    comments: Optional[str] = ""

# =====================
# HELPER FUNCTIONS
# =====================

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed

# Admin token storage (in production, use proper JWT)
admin_tokens = set()

def generate_token() -> str:
    token = secrets.token_hex(32)
    admin_tokens.add(token)
    return token

def verify_token(token: str) -> bool:
    return token in admin_tokens

async def get_or_create_settings() -> dict:
    settings = await db.settings.find_one({"id": "settings"}, {"_id": 0})
    if not settings:
        default_settings = SiteSettings(
            admin_password_hash=hash_password("admin123"),
            updated_at=datetime.now(timezone.utc).isoformat()
        ).model_dump()
        await db.settings.insert_one(default_settings)
        settings = default_settings
    return settings

# =====================
# AUTH ENDPOINTS
# =====================

@api_router.post("/auth/login", response_model=AuthResponse)
async def admin_login(auth: AdminAuth):
    settings = await get_or_create_settings()
    if verify_password(auth.password, settings.get("admin_password_hash", "")):
        token = generate_token()
        return AuthResponse(success=True, token=token)
    raise HTTPException(status_code=401, detail="Invalid password")

@api_router.post("/auth/verify")
async def verify_auth(token: str):
    if verify_token(token):
        return {"valid": True}
    raise HTTPException(status_code=401, detail="Invalid token")

@api_router.post("/auth/logout")
async def admin_logout(token: str):
    admin_tokens.discard(token)
    return {"success": True}

# =====================
# SETTINGS ENDPOINTS
# =====================

@api_router.get("/settings")
async def get_settings():
    settings = await get_or_create_settings()
    return {
        "contact_email": settings.get("contact_email", "ted@comeconnect.site"),
        "updated_at": settings.get("updated_at", "")
    }

@api_router.put("/settings")
async def update_settings(update: SiteSettingsUpdate, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if update.contact_email:
        update_data["contact_email"] = update.contact_email
    if update.new_password:
        update_data["admin_password_hash"] = hash_password(update.new_password)
    
    await db.settings.update_one({"id": "settings"}, {"$set": update_data})
    return {"success": True}

# =====================
# CONTENT ENDPOINTS
# =====================

async def get_content(content_type: str, default_model):
    content = await db.content.find_one({"id": content_type}, {"_id": 0})
    if not content:
        default = default_model().model_dump()
        await db.content.insert_one(default)
        return default
    return content

@api_router.get("/content/hero")
async def get_hero():
    return await get_content("hero", HeroContent)

@api_router.get("/content/about")
async def get_about():
    return await get_content("about", AboutContent)

@api_router.get("/content/mission")
async def get_mission():
    return await get_content("mission", MissionContent)

@api_router.get("/content/resources")
async def get_resources():
    content = await get_content("resources", ResourcesContent)
    if not content.get("items") or len(content["items"]) == 0:
        default_items = [
            ResourceItem(
                partner="Global Citizen",
                title="Groups Wanting Tables at Events",
                description="A collaborative list of groups interested in having a table at community events to share their services.",
                view_link="https://docs.google.com/spreadsheets/d/1DfycxDYvkPaQj6GiF9sMBRffugLLT-X2vdu89fVP0EA/edit?usp=sharing",
                add_link="https://forms.gle/wChpJcb8uhFC92bW6"
            ).model_dump(),
            ResourceItem(
                partner="37th Ward CTC",
                title="Venues for Community Events",
                description="A list of venues interested in hosting community events in the Philadelphia area.",
                view_link="https://docs.google.com/spreadsheets/d/1KW-E3Ohd5T5wMQ1rBTjPf1geIcPMLEHRLTVSTMqSEM4/edit?usp=sharing",
                add_link="https://forms.gle/8Qx5tfGtMnBoePHS9"
            ).model_dump(),
            ResourceItem(
                partner="37th Ward CTC",
                title="Community Calendar Project",
                description="An online collaborative calendar for Philadelphia area groups. Seeking 50+ groups to invest in this shared resource.",
                view_link="https://docs.google.com/spreadsheets/d/1UX81R-frfTyO4q66D4w_o8zt5Fjh8tjjezzM4n0rCRI/edit?usp=sharing",
                add_link="https://forms.gle/PAmZKFUHaHpg27fM6",
                examples=[
                    {"label": "Demo", "url": "https://gatherboard.com/"},
                    {"label": "Boulder Example", "url": "https://www.bocoyouthevents.org/"},
                    {"label": "Missoula Example", "url": "http://www.missoulaevents.net/"}
                ]
            ).model_dump(),
            ResourceItem(
                partner="CommunityMagic.Org",
                title="Wikidelphia.org",
                description="A wonderful source of information about organizations serving within the Philadelphia area, all categorized by what they do.",
                view_link="https://wikidelphia.org/Main_Page"
            ).model_dump()
        ]
        await db.content.update_one({"id": "resources"}, {"$set": {"items": default_items}})
        content["items"] = default_items
    return content

@api_router.get("/content/team")
async def get_team():
    content = await get_content("team", TeamContent)
    if not content.get("members") or len(content["members"]) == 0:
        default_members = [
            TeamMember(
                name="Ted Hewson",
                role="CCC Facilitator",
                organization="MBA Health Administration",
                description="Previously Sr. IT Financial Specialist at Temple University Health System, now serving as Facilitator for Community Connections Collaborative.",
                image_url="https://i0.wp.com/comeconnect.site/wp-content/uploads/2022/04/IMG_1408.jpg?resize=295%2C351&ssl=1",
                order=0
            ).model_dump(),
            TeamMember(
                name="Pastor Clarence Hester",
                role="Community Leader",
                organization="37th Ward Community That Cares Coalition",
                description="Programs include Community Engagement, Youth in sports, Violence Prevention and Victim Services.",
                image_url="https://i0.wp.com/comeconnect.site/wp-content/uploads/2022/03/rev-hester-headshot-1-14.jpg?resize=600%2C676&ssl=1",
                order=1
            ).model_dump(),
            TeamMember(
                name="Stan Pokras",
                role="Information Advocate",
                organization="Publisher, Wikidelphia.org",
                description="A great source of information about various services and organizations serving the North Philadelphia community.",
                image_url="",
                order=2
            ).model_dump(),
            TeamMember(
                name="Dr. Jeff Gehris",
                role="Temple University",
                organization="PhD, Associate Professor",
                description="Temple University, Barnett College of Public Health. Educates students about trauma-informed practice and community partnerships.",
                image_url="https://i0.wp.com/comeconnect.site/wp-content/uploads/2022/04/Jeff-Gehris-CPH-Profile-Picture.jpg?w=644&ssl=1",
                order=3
            ).model_dump(),
            TeamMember(
                name="Gail Pryor",
                role="Family Support Specialist",
                organization="AD Human Services",
                description="Family Support Peer Specialist for Community Behavior Health (CBH) and Mentor for Temple Family and Friends.",
                image_url="https://i0.wp.com/comeconnect.site/wp-content/uploads/2022/03/IMG_20211009_1919078902-1.jpg?w=644&ssl=1",
                order=4
            ).model_dump(),
            TeamMember(
                name="Patty Hewson",
                role="Healthcare Leader",
                organization="PCD(DONA), CRNP",
                description="Pediatric Nurse Practitioner, Clinical Manager at Unity Clinic and Health Center Director at Camp Dreamcatcher.",
                image_url="https://i0.wp.com/comeconnect.site/wp-content/uploads/2022/03/IMG_1056.jpg?resize=480%2C640&ssl=1",
                order=5
            ).model_dump()
        ]
        await db.content.update_one({"id": "team"}, {"$set": {"members": default_members}})
        content["members"] = default_members
    return content

@api_router.get("/content/event")
async def get_event():
    content = await get_content("event", EventContent)
    if not content.get("schedule_items") or len(content["schedule_items"]) == 0:
        default_schedule = [
            ScheduleItem(time="9:00 - 11:00 AM", title="Round Table", description="Listening to those on the front lines", order=0).model_dump(),
            ScheduleItem(time="11:00 AM - 1:00 PM", title="Resource Fair & Networking Lunch", description="Connect with local organizations and enjoy lunch", order=1).model_dump(),
            ScheduleItem(time="1:00 - 2:45 PM", title="Welcome, Skit & Topic Leader Panels", description="Learn from community leaders", order=2).model_dump(),
            ScheduleItem(time="3:00 - 5:00 PM", title="'How To' Workshops", description="Practical skills and strategies", order=3).model_dump()
        ]
        await db.content.update_one({"id": "event"}, {"$set": {"schedule_items": default_schedule}})
        content["schedule_items"] = default_schedule
    return content

@api_router.get("/content/contact")
async def get_contact():
    return await get_content("contact", ContactContent)

@api_router.put("/content/{content_type}")
async def update_content(content_type: str, update: ContentUpdate, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    valid_types = ["hero", "about", "mission", "resources", "team", "event", "contact"]
    if content_type not in valid_types:
        raise HTTPException(status_code=400, detail="Invalid content type")
    
    update.data["id"] = content_type
    await db.content.update_one(
        {"id": content_type},
        {"$set": update.data},
        upsert=True
    )
    return {"success": True}

# =====================
# TEAM MEMBER ENDPOINTS
# =====================

@api_router.post("/team/member")
async def add_team_member(member: TeamMember, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    content = await db.content.find_one({"id": "team"}, {"_id": 0})
    members = content.get("members", []) if content else []
    member.order = len(members)
    members.append(member.model_dump())
    await db.content.update_one({"id": "team"}, {"$set": {"members": members}}, upsert=True)
    return member

@api_router.put("/team/member/{member_id}")
async def update_team_member(member_id: str, member: TeamMember, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    content = await db.content.find_one({"id": "team"}, {"_id": 0})
    members = content.get("members", []) if content else []
    for i, m in enumerate(members):
        if m.get("id") == member_id:
            member.id = member_id
            members[i] = member.model_dump()
            break
    await db.content.update_one({"id": "team"}, {"$set": {"members": members}})
    return {"success": True}

@api_router.delete("/team/member/{member_id}")
async def delete_team_member(member_id: str, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    content = await db.content.find_one({"id": "team"}, {"_id": 0})
    members = content.get("members", []) if content else []
    members = [m for m in members if m.get("id") != member_id]
    await db.content.update_one({"id": "team"}, {"$set": {"members": members}})
    return {"success": True}

# =====================
# RESOURCE ENDPOINTS
# =====================

@api_router.post("/resources/item")
async def add_resource(item: ResourceItem, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    content = await db.content.find_one({"id": "resources"}, {"_id": 0})
    items = content.get("items", []) if content else []
    items.append(item.model_dump())
    await db.content.update_one({"id": "resources"}, {"$set": {"items": items}}, upsert=True)
    return item

@api_router.put("/resources/item/{item_id}")
async def update_resource(item_id: str, item: ResourceItem, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    content = await db.content.find_one({"id": "resources"}, {"_id": 0})
    items = content.get("items", []) if content else []
    for i, r in enumerate(items):
        if r.get("id") == item_id:
            item.id = item_id
            items[i] = item.model_dump()
            break
    await db.content.update_one({"id": "resources"}, {"$set": {"items": items}})
    return {"success": True}

@api_router.delete("/resources/item/{item_id}")
async def delete_resource(item_id: str, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    content = await db.content.find_one({"id": "resources"}, {"_id": 0})
    items = content.get("items", []) if content else []
    items = [r for r in items if r.get("id") != item_id]
    await db.content.update_one({"id": "resources"}, {"$set": {"items": items}})
    return {"success": True}

# =====================
# SCHEDULE ENDPOINTS
# =====================

@api_router.post("/schedule/item")
async def add_schedule_item(item: ScheduleItem, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    content = await db.content.find_one({"id": "event"}, {"_id": 0})
    items = content.get("schedule_items", []) if content else []
    item.order = len(items)
    items.append(item.model_dump())
    await db.content.update_one({"id": "event"}, {"$set": {"schedule_items": items}}, upsert=True)
    return item

@api_router.delete("/schedule/item/{item_id}")
async def delete_schedule_item(item_id: str, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    content = await db.content.find_one({"id": "event"}, {"_id": 0})
    items = content.get("schedule_items", []) if content else []
    items = [s for s in items if s.get("id") != item_id]
    await db.content.update_one({"id": "event"}, {"$set": {"schedule_items": items}})
    return {"success": True}

# =====================
# REGISTRATION ENDPOINTS
# =====================

@api_router.post("/registrations")
async def create_registration(reg: RegistrationCreate):
    # Check if email already registered
    existing = await db.registrations.find_one({"email": reg.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="This email is already registered for the event")
    
    registration = Registration(**reg.model_dump())
    doc = registration.model_dump()
    await db.registrations.insert_one(doc)
    return {"success": True, "message": "Registration successful!", "id": registration.id}

@api_router.get("/registrations")
async def get_registrations(token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    registrations = await db.registrations.find({}, {"_id": 0}).sort("registered_at", -1).to_list(1000)
    return {"registrations": registrations, "total": len(registrations)}

@api_router.delete("/registrations/{reg_id}")
async def delete_registration(reg_id: str, token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    result = await db.registrations.delete_one({"id": reg_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Registration not found")
    return {"success": True}

@api_router.get("/registrations/export")
async def export_registrations(token: str):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    registrations = await db.registrations.find({}, {"_id": 0}).sort("registered_at", -1).to_list(1000)
    # Return CSV-friendly format
    return {"registrations": registrations}

# =====================
# IMAGE UPLOAD
# =====================

@api_router.post("/upload")
async def upload_image(file: UploadFile = File(...), token: str = ""):
    if not verify_token(token):
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    file_ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    file_id = str(uuid.uuid4())
    filename = f"{file_id}.{file_ext}"
    file_path = UPLOADS_DIR / filename
    
    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)
    
    return {"url": f"/api/uploads/{filename}"}

@api_router.get("/uploads/{filename}")
async def get_upload(filename: str):
    file_path = UPLOADS_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path)

# =====================
# ALL CONTENT (for initial load)
# =====================

@api_router.get("/content/all")
async def get_all_content():
    settings = await get_or_create_settings()
    hero = await get_hero()
    about = await get_about()
    mission = await get_mission()
    resources = await get_resources()
    team = await get_team()
    event = await get_event()
    contact = await get_contact()
    
    return {
        "settings": {
            "contact_email": settings.get("contact_email", "ted@comeconnect.site")
        },
        "hero": hero,
        "about": about,
        "mission": mission,
        "resources": resources,
        "team": team,
        "event": event,
        "contact": contact
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
