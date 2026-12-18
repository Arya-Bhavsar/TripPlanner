import os
import requests
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from services.transit_modes_llm import select_viable_transit_modes, TransitModeList
from services.flight_service import search_flight_options, FlightOption

router = APIRouter(prefix="/transit", tags=["Transit"])

HERE_API_KEY = os.getenv("HERE_API_KEY")
HERE_AUTOSUGGEST_URL = "https://autosuggest.search.hereapi.com/v1/autosuggest"

# Endpoint to get autocomplete suggestions for origin locations
@router.get("/autocomplete")
def autocomplete_origin(q: str = Query(..., min_length=2)):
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

# Pydantic model for the transit modes request
class TransitModesRequest(BaseModel):
    origin: str = Field(description="Departure city, region, or location")
    destination: str = Field(description="Arrival city, region, or location")
    start_date: str = Field(description="Trip start date")
    end_date: str = Field(description="Trip end date")
    total_passengers: int = Field(description="Total passengers for the trip")
    children_count: int = Field(description="Number of children among the passengers")

# Endpoint to get viable transit modes based on origin, destination, and travel dates
@router.post("/viable-modes")
def get_viable_transit_modes(payload: TransitModesRequest) -> TransitModeList:
    try:
        return select_viable_transit_modes(
            origin=payload.origin,
            destination=payload.destination,
            start_date=payload.start_date,
            end_date=payload.end_date,
            total_passengers=payload.total_passengers,
            children_count=payload.children_count,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing request: {str(e)}")

# Pydantic model for flight options request
class FlightOptionsRequest(BaseModel):
    origin_lat: float = Field(description="Origin latitude")
    origin_lng: float = Field(description="Origin longitude")
    destination: str = Field(description="Arrival city, airport, or IATA code")
    start_date: str = Field(description="Trip start date")
    end_date: str = Field(description="Trip end date")
    total_passengers: int = Field(description="Total passengers for the trip")
    children_count: int = Field(description="Number of children among the passengers")

# Pydantic model for flight options response
class FlightOptionsResponse(BaseModel):
    offers: list[FlightOption]

# Endpoint to get flight options
@router.post("/flight-options")
def get_flight_options(payload: FlightOptionsRequest) -> FlightOptionsResponse:
    try:
        offers = search_flight_options(
            origin_lat=payload.origin_lat,
            origin_lng=payload.origin_lng,
            destination=payload.destination,
            start_date=payload.start_date,
            end_date=payload.end_date,
            total_passengers=payload.total_passengers,
            children_count=payload.children_count,
        )
    except requests.HTTPError as e:
        body = e.response.text if e.response is not None else str(e)
        status = e.response.status_code if e.response is not None else 502
        raise HTTPException(status_code=status, detail=f"Duffel error: {body}") from e
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e

    return FlightOptionsResponse(offers=offers)
