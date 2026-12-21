import os
from turtle import mode
from typing import Literal

import requests
from pydantic import BaseModel

HERE_API_KEY = os.getenv("HERE_API_KEY")
HERE_ROUTING_URL = "https://router.hereapi.com/v8/routes"
HERE_TRANSIT_URL = "https://transit.router.hereapi.com/v8/routes"

RAIL_MODES = {
    "highSpeedTrain",
    "intercityTrain",
    "interRegionalTrain",
    "regionalTrain",
    "cityTrain",
    "subway",
    "lightRail",
    "monorail",
    "inclined",
    "rail",
}
BUS_MODES = {"bus", "busRapid"}

# Pydantic model for ground transit option
class GroundOption(BaseModel):
    mode: Literal["drive", "bus", "train"]
    duration_seconds: int
    distance_meters: int | None = None
    transfers: int | None = None
    departure_at: str | None = None
    arrival_at: str | None = None

# Function to get driving routes
def get_drive_options(
    origin_lat: float, 
    origin_lng: float, 
    dest_lat: float, 
    dest_lng: float
) -> list[GroundOption]:
    res = requests.get(
        HERE_ROUTING_URL,
        params={
            "origin": f"{origin_lat},{origin_lng}",
            "destination": f"{dest_lat},{dest_lng}",
            "transportMode": "car",
            "return": "summary",
            "apiKey": HERE_API_KEY,
        },
        timeout=15,
    )
    res.raise_for_status()

    routes = res.json().get("routes", [])
    sections = routes[0].get("sections", [])
    summary = routes[0]["sections"][0].get("summary", {}) if sections else {}

    return [
        GroundOption(
            mode="drive",
            duration_seconds=int(summary.get("duration", 0)),
            distance_meters=summary.get("length"),
        )
    ]

# Function to get public transit options (bus and/or train)
def get_public_transit_options(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
    departure_date: str,
    modes: set[Literal["bus", "train"]] = {"bus", "train"}
) -> list[GroundOption]:
    res = requests.get(
        HERE_TRANSIT_URL,
        params={
            "origin": f"{origin_lat},{origin_lng}",
            "destination": f"{dest_lat},{dest_lng}",
            "departureTime": f"{departure_date}T09:00:00",
            "return": "travelSummary,intermediate",
            "apiKey": HERE_API_KEY,
        },
        timeout=15,
    )
    res.raise_for_status()

    best: dict[Literal["bus", "train"], GroundOption] = {}
    for route in res.json().get("routes", []):
        sections = route["sections"]
        legs = [
            s["transport"]["mode"]
            for s in sections
            if s.get("transport", {}).get("mode") not in (None, "pedestrian")
        ]
        if set(legs) & RAIL_MODES:
            mode: Literal["bus", "train"] = "train"
        elif set(legs) & BUS_MODES:
            mode = "bus"
        else:
            continue

        if mode not in modes:
            continue

        option = GroundOption(
            mode=mode,
            duration_seconds=sum(s["travelSummary"]["duration"] for s in sections),
            distance_meters=sum(s["travelSummary"].get("length", 0) for s in sections) or None,
            transfers=max(0, len(legs) - 1),
            departure_at=sections[0].get("departure", {}).get("time"),
            arrival_at=sections[-1].get("arrival", {}).get("time"),
        )
        if mode not in best or option.duration_seconds < best[mode].duration_seconds:
            best[mode] = option

    return list(best.values())
        

# Function to get options for all ground transit modes
def search_ground_options(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
    departure_date: str,
    modes: list[Literal["drive", "bus", "train"]],
) -> list[GroundOption]:
    requested = set(modes)
    options: list[GroundOption] = []

    if "drive" in requested:
        options.extend(get_drive_options(origin_lat, origin_lng, dest_lat, dest_lng))

    transit_modes = requested & {"bus", "train"}
    if transit_modes:
        options.extend(
            get_public_transit_options(origin_lat, origin_lng, dest_lat, dest_lng, departure_date, transit_modes)
        )

    return options