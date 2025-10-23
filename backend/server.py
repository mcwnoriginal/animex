from fastapi import FastAPI, APIRouter, HTTPException, Cookie, Response, Header
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import httpx
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Emergent LLM Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Jikan API Base URL
JIKAN_API_BASE = "https://api.jikan.moe/v4"

# Define Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Favorite(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    anime_id: int
    anime_title: str
    anime_image: str
    added_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class WatchHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    anime_id: int
    anime_title: str
    anime_image: str
    episode: int
    last_watched: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatMessage(BaseModel):
    role: str  # 'user' or 'assistant'
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_id: str
    messages: List[Dict[str, Any]] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None

class FavoriteRequest(BaseModel):
    anime_id: int
    anime_title: str
    anime_image: str

class WatchHistoryRequest(BaseModel):
    anime_id: int
    anime_title: str
    anime_image: str
    episode: int

# Helper function to get current user from session
async def get_current_user(session_token: Optional[str] = None, authorization: Optional[str] = None) -> Optional[User]:
    token = session_token
    if not token and authorization:
        if authorization.startswith("Bearer "):
            token = authorization.replace("Bearer ", "")
    
    if not token:
        return None
    
    # Find session
    session_doc = await db.user_sessions.find_one({
        "session_token": token,
        "expires_at": {"$gt": datetime.now(timezone.utc).isoformat()}
    })
    
    if not session_doc:
        return None
    
    # Find user
    user_doc = await db.users.find_one({"id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        return None
    
    # Convert ISO string timestamps back to datetime
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    return User(**user_doc)

# Auth Endpoints
@api_router.post("/auth/callback")
async def auth_callback(response: Response, session_id: str = Header(..., alias="X-Session-ID")):
    """Process Emergent Auth callback"""
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            resp.raise_for_status()
            user_data = resp.json()
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": user_data["email"]}, {"_id": 0})
        
        if not existing_user:
            # Create new user
            new_user = User(
                id=user_data["id"],
                email=user_data["email"],
                name=user_data["name"],
                picture=user_data.get("picture")
            )
            user_doc = new_user.model_dump()
            user_doc['created_at'] = user_doc['created_at'].isoformat()
            await db.users.insert_one(user_doc)
            user_id = new_user.id
        else:
            user_id = existing_user["id"]
        
        # Create session
        session_token = user_data["session_token"]
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
        
        session = UserSession(
            user_id=user_id,
            session_token=session_token,
            expires_at=expires_at
        )
        
        session_doc = session.model_dump()
        session_doc['expires_at'] = session_doc['expires_at'].isoformat()
        session_doc['created_at'] = session_doc['created_at'].isoformat()
        await db.user_sessions.insert_one(session_doc)
        
        # Set cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            max_age=7*24*60*60,
            path="/"
        )
        
        return {"success": True, "user": {"id": user_id, "email": user_data["email"], "name": user_data["name"]}}
    
    except Exception as e:
        logging.error(f"Auth callback error: {e}")
        raise HTTPException(status_code=401, detail="Authentication failed")

@api_router.get("/auth/me")
async def get_current_user_info(
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None)
):
    """Get current user info"""
    user = await get_current_user(session_token, authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

@api_router.post("/auth/logout")
async def logout(
    response: Response,
    session_token: Optional[str] = Cookie(None)
):
    """Logout user"""
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"success": True}

# Anime Endpoints
@api_router.get("/anime/trending")
async def get_trending_anime():
    """Get trending anime from Jikan API"""
    try:
        async with httpx.AsyncClient() as client:
            # Get top anime
            resp = await client.get(f"{JIKAN_API_BASE}/top/anime", params={"limit": 20})
            resp.raise_for_status()
            data = resp.json()
            return data.get("data", [])
    except Exception as e:
        logging.error(f"Error fetching trending anime: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch trending anime")

@api_router.get("/anime/search")
async def search_anime(q: str, limit: int = 10):
    """Search anime by query"""
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(f"{JIKAN_API_BASE}/anime", params={"q": q, "limit": limit})
            resp.raise_for_status()
            data = resp.json()
            return data.get("data", [])
    except Exception as e:
        logging.error(f"Error searching anime: {e}")
        raise HTTPException(status_code=500, detail="Failed to search anime")

@api_router.get("/anime/details/{anime_id}")
async def get_anime_details(anime_id: int):
    """Get anime details by ID"""
    try:
        async with httpx.AsyncClient() as client:
            # Get anime details
            anime_resp = await client.get(f"{JIKAN_API_BASE}/anime/{anime_id}/full")
            anime_resp.raise_for_status()
            anime_data = anime_resp.json()
            
            # Add delay to respect rate limit
            await asyncio.sleep(0.4)
            
            # Get episodes
            episodes_resp = await client.get(f"{JIKAN_API_BASE}/anime/{anime_id}/episodes")
            episodes_data = episodes_resp.json() if episodes_resp.status_code == 200 else {"data": []}
            
            return {
                "anime": anime_data.get("data", {}),
                "episodes": episodes_data.get("data", [])
            }
    except Exception as e:
        logging.error(f"Error fetching anime details: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch anime details")

# Favorites Endpoints
@api_router.post("/favorites")
async def add_favorite(
    favorite: FavoriteRequest,
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None)
):
    """Add anime to favorites"""
    user = await get_current_user(session_token, authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Check if already favorited
    existing = await db.favorites.find_one({"user_id": user.id, "anime_id": favorite.anime_id})
    if existing:
        return {"success": True, "message": "Already in favorites"}
    
    new_favorite = Favorite(
        user_id=user.id,
        anime_id=favorite.anime_id,
        anime_title=favorite.anime_title,
        anime_image=favorite.anime_image
    )
    
    fav_doc = new_favorite.model_dump()
    fav_doc['added_at'] = fav_doc['added_at'].isoformat()
    await db.favorites.insert_one(fav_doc)
    
    return {"success": True}

@api_router.get("/favorites")
async def get_favorites(
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None)
):
    """Get user favorites"""
    user = await get_current_user(session_token, authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    favorites = await db.favorites.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    return favorites

@api_router.delete("/favorites/{anime_id}")
async def remove_favorite(
    anime_id: int,
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None)
):
    """Remove anime from favorites"""
    user = await get_current_user(session_token, authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    await db.favorites.delete_one({"user_id": user.id, "anime_id": anime_id})
    return {"success": True}

# Watch History Endpoints
@api_router.post("/watch-history")
async def add_watch_history(
    watch: WatchHistoryRequest,
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None)
):
    """Add or update watch history"""
    user = await get_current_user(session_token, authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Update or insert
    existing = await db.watch_history.find_one({"user_id": user.id, "anime_id": watch.anime_id})
    
    if existing:
        await db.watch_history.update_one(
            {"user_id": user.id, "anime_id": watch.anime_id},
            {"$set": {
                "episode": watch.episode,
                "last_watched": datetime.now(timezone.utc).isoformat()
            }}
        )
    else:
        new_watch = WatchHistory(
            user_id=user.id,
            anime_id=watch.anime_id,
            anime_title=watch.anime_title,
            anime_image=watch.anime_image,
            episode=watch.episode
        )
        
        watch_doc = new_watch.model_dump()
        watch_doc['last_watched'] = watch_doc['last_watched'].isoformat()
        await db.watch_history.insert_one(watch_doc)
    
    return {"success": True}

@api_router.get("/watch-history")
async def get_watch_history(
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None)
):
    """Get user watch history"""
    user = await get_current_user(session_token, authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    history = await db.watch_history.find({"user_id": user.id}, {"_id": 0}).sort("last_watched", -1).to_list(100)
    return history

# AI Assistant Endpoints
@api_router.post("/assistant/chat")
async def assistant_chat(
    chat_request: ChatRequest,
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None)
):
    """Chat with AI assistant"""
    user = await get_current_user(session_token, authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session_id = chat_request.session_id or str(uuid.uuid4())
    
    # Get chat history
    chat_history = await db.chat_history.find_one({"user_id": user.id, "session_id": session_id}, {"_id": 0})
    
    if not chat_history:
        chat_history = ChatHistory(
            user_id=user.id,
            session_id=session_id,
            messages=[]
        )
    
    # Get user favorites and history for context
    favorites = await db.favorites.find({"user_id": user.id}, {"_id": 0}).to_list(100)
    watch_history = await db.watch_history.find({"user_id": user.id}, {"_id": 0}).to_list(100)
    
    context = f"""Você é um assistente virtual especializado em anime chamado AnimeHub Assistant.
    
Usuário: {user.name}
Animes Favoritos: {', '.join([f['anime_title'] for f in favorites[:5]]) if favorites else 'Nenhum ainda'}
Últimos Assistidos: {', '.join([h['anime_title'] for h in watch_history[:5]]) if watch_history else 'Nenhum ainda'}

Você pode ajudar o usuário a:
- Buscar e recomendar animes
- Responder perguntas sobre animes
- Navegar pelo site
- Gerenciar favoritos e histórico

Seja amigável, útil e entusiasta sobre anime!"""
    
    try:
        # Initialize LLM chat
        llm_chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=context
        ).with_model("openai", "gpt-4o-mini")
        
        # Create user message
        user_message = UserMessage(text=chat_request.message)
        
        # Get response
        response = await llm_chat.send_message(user_message)
        
        # Save to history
        new_messages = [
            {"role": "user", "content": chat_request.message, "timestamp": datetime.now(timezone.utc).isoformat()},
            {"role": "assistant", "content": response, "timestamp": datetime.now(timezone.utc).isoformat()}
        ]
        
        if isinstance(chat_history, dict):
            messages = chat_history.get("messages", [])
            messages.extend(new_messages)
            await db.chat_history.update_one(
                {"user_id": user.id, "session_id": session_id},
                {"$set": {"messages": messages}}
            )
        else:
            chat_history.messages.extend(new_messages)
            history_doc = chat_history.model_dump()
            history_doc['created_at'] = history_doc['created_at'].isoformat()
            await db.chat_history.insert_one(history_doc)
        
        return {
            "response": response,
            "session_id": session_id
        }
    
    except Exception as e:
        logging.error(f"Assistant chat error: {e}")
        raise HTTPException(status_code=500, detail="Failed to process chat")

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