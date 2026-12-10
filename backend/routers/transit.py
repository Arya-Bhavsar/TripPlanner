import os
import requests
from fastapi import APIRouter, HTTPException, Query
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/transit", tags=["Transit"])

HERE_API_KEY = os.getenv("HERE_API_KEY")
HERE_AUTOSUGGEST_URL = "https://autosuggest.search.hereapi.com/v1/autosuggest"

# Endpoint to get autocomplete suggestions for origin locations
@router.get("/autocomplete")
async def autocomplete_origin(q: str = Query(..., min_length=2)):
    # Call the HERE Autosuggest API to get location suggestions based on the query
    res = requests.get(
        HERE_AUTOSUGGEST_URL,
        params={
            "q": q,
            "apiKey": HERE_API_KEY,
            "at": "0,0",
            "limit": 6,
        }
    )
    res.raise_for_status()
    items = res.json().get("items", [])

    # Filter and format the suggestions to include only those with valid coordinates
    suggestions = [
        {
            "id": item.get("id"),
            "label": item.get("address", {}).get("label") or item.get("title", ""),
            "subtitle": item.get("address", {}).get("countryName", ""),
            "coordinates": item.get("position"),
        }
        for item in items if item.get("position")
    ]

    return {"suggestions": suggestions}
