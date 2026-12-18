import os
from dotenv import load_dotenv
from pydantic import BaseModel
import requests

load_dotenv()

DUFFEL_OFFER_REQUESTS_URL = "https://api.duffel.com/air/offer_requests"
DUFFEL_PLACES_URL = "https://api.duffel.com/places/suggestions"
DUFFEL_VERSION = "v2"
DUFFEL_ACCESS_TOKEN = os.getenv("DUFFEL_TEST_TOKEN")

# Pydantic for a one-way flight (including stops)
class FlightLeg(BaseModel):
    origin_code: str
    destination_code: str
    departure_at: str
    arrival_at: str
    duration: str | None = None
    stop_count: int
    stops: list[tuple[str, str]] = [] # [(iata_code, city_or_airport_name)]
    route_path: str

# Pydantic Model for a Flight option for users
class FlightOption(BaseModel):
    id: str
    airline: str
    outbound: FlightLeg
    return_leg: FlightLeg
    total_amount: float
    currency: str

# Function to build header for the duffel flight api call
def build_duffel_headers() -> dict[str, str]:
    return {
        "Authorization": f"Bearer {DUFFEL_ACCESS_TOKEN or ''}",
        "Duffel-Version": DUFFEL_VERSION,
        "Accept": "application/json",
        "Accept-Encoding": "gzip",
        "Content-Type": "application/json",
    }

# Function to get the IATA code for the origin using it's coordinates
def resolve_iata_by_coordinates(lat: float, lng: float) -> str:
    for radius_meters in (100000, 250000):
        res = requests.get(
            DUFFEL_PLACES_URL,
            params={
                "lat": lat,
                "lng": lng,
                "rad": radius_meters,
            },
            headers=build_duffel_headers(),
            timeout=15.0,
        )
        res.raise_for_status()

        places = res.json().get("data") or []
        for place in places:
            if place.get("iata_code"):
                return place["iata_code"]

    raise ValueError(f"Could not resolve IATA code for coordinates ({lat}, {lng})")

# Function get IATA code for the destination
def resolve_destination_iata(location: str) -> str:
    res = requests.get(
        DUFFEL_PLACES_URL,
        params={"query": location.strip()},
        headers=build_duffel_headers(),
        timeout=15.0,
    )
    res.raise_for_status()

    places = res.json().get("data", [])
    for place in places:
        if place.get("iata_code"):
            return place["iata_code"]

    raise ValueError(f"Could not resolve IATA code for '{location}'")

# Function to build Passenger object for the api call
def build_passengers(total_passengers: int, children_count: int) -> list[dict]:
    adult_count = total_passengers - children_count
    adults = [{"type": "adult"} for _ in range(adult_count)]
    children = [{"type": "child"} for _ in range(children_count)]
    return adults + children

# Function to build slices one for outbound flight and one for return flight
def build_request_slices(origin_iata: str, destination_iata: str, start_date: str, end_date: str) -> list[dict]:
    origin_code = origin_iata.strip().upper()
    destination_code = destination_iata.strip().upper()

    return [
        {
            "origin": origin_code,
            "destination": destination_code,
            "departure_date": start_date,
        },
        {
            "origin": destination_code,
            "destination": origin_code,
            "departure_date": end_date,
        }
    ]

# Function to extract ordered (iata_code, city_or_airport_name) tuples for stops in a slice.
def extract_slice_stops(segments: list[dict]) -> list[tuple[str, str]]:
    stops: list[tuple[str, str]] = []

    for index, segment in enumerate(segments):
        # Inline technical/intermediate stops within a single segment
        for inline_stop in segment.get("stops") or []:
            airport = inline_stop.get("airport") or {}
            code = airport.get("iata_code") or ""
            name = airport.get("city_name") or airport.get("name") or code
            if code:
                stops.append((code, name))

        # Connection stops between consecutive segments
        if index < len(segments) - 1:
            dest = segment.get("destination") or {}
            code = dest.get("iata_code") or ""
            name = dest.get("city_name") or dest.get("name") or code
            if code:
                stops.append((code, name))

    return stops



# Function to parse a Duffel response slice into a FlightLeg
def parse_response_slice(slice_data: dict) -> FlightLeg:
    # Each slice represent one-way flight which can multiple segments representing a single flight from one stop to next

    segments = slice_data.get("segments")
    first_segment = segments[0]
    last_segment = segments[-1]

    # Origin of first segment is the initial origin and the final destination is the destination of the last segment
    origin_info = first_segment.get("origin") or slice_data.get("origin") or {}
    destination_info = last_segment.get("destination") or slice_data.get("destination") or {}

    origin_code = origin_info.get("iata_code", "")
    destination_code = destination_info.get("iata_code", "")

    stops = extract_slice_stops(segments)

    # Constructs flat list: [origin, stop_1, ..., stop_n, destination]
    waypoints = [code for code in [origin_code, *(code for code, _ in stops), destination_code] if code]

    return FlightLeg(
        origin_code=origin_code,
        destination_code=destination_code,
        departure_at=first_segment.get("departing_at", ""),
        arrival_at=last_segment.get("arriving_at", ""),
        duration=slice_data.get("duration"),
        stop_count=len(stops),
        stops = stops,
        route_path=" -> ".join(waypoints),
    )

# Function to map a raw Duffel offer into a round-trip FlightOption
def normalize_duffel_offer(offer: dict) -> FlightOption:
    slices = offer.get("slices", [])
    outbound_leg = parse_response_slice(slices[0])
    return_leg = parse_response_slice(slices[1])
    owner = offer.get("owner", {})

    return FlightOption(
        id=offer["id"],
        airline=owner.get("name", "Airline"),
        outbound=outbound_leg,
        return_leg=return_leg,
        total_amount=float(offer["total_amount"]),
        currency=offer["total_currency"],
    )

# Function to get the flight options
def search_flight_options(
    origin_lat: float,
    origin_lng: float,
    destination: str,
    start_date: str,
    end_date: str,
    total_passengers: int,
    children_count: int,
) -> list[FlightOption]:
    origin_iata = resolve_iata_by_coordinates(origin_lat, origin_lng)
    destination_iata = resolve_destination_iata(destination)

    payload = {
        "data": {
            "slices": build_request_slices(origin_iata, destination_iata, start_date, end_date),
            "passengers": build_passengers(total_passengers, children_count),
        }
    }

    response = requests.post(
        DUFFEL_OFFER_REQUESTS_URL,
        headers=build_duffel_headers(),
        json=payload,
        timeout=30.0,
    )
    if not response.ok:
        raise RuntimeError(f"Duffel {response.status_code}: {response.text}")
    response.raise_for_status()

    raw_offers = response.json().get("data", {}).get("offers", [])

    return [normalize_duffel_offer(offer) for offer in raw_offers]
