from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from typing import Literal
from pydantic import BaseModel, Field
import os
from dotenv import load_dotenv

load_dotenv()

instructions = """
You are a transit mode selector for a trip planner.
Given a trip's origin, destination, start date, end date, passenger count, and children count, select the viable modes of transit for traveling between the origin and destination (outbound and return), NOT for local transportation between attractions or spots during the trip.

Rules:
- Select ONLY from the provided allowed transit mode options. Never invent new mode names, synonyms, or alternate spellings.
- Evaluate travel strictly for getting from the origin to the destination and back—do not factor in local getting-around options at the destination.
- Weigh travel duration against total trip length between the start and end dates—exclude modes whose round-trip transit time would consume an unreasonable portion of the trip (for example, do not recommend a long multi-hour drive or slow ground journey for a short 2-day weekend trip when flying is far more practical).
- Return at least one viable transit mode.
- Return multiple modes when more than one option is practical for the intercity route, distance, geography, and trip duration.
- Return only a single mode when one mode is clearly far superior to all others (for example, overseas travel, or routes where slow ground transit is impractical for a short trip).
- Order the selected modes from most practical to least practical for the trip.
- Output ONLY the structured list of selected mode strings and nothing else—no explanations, notes, or extra fields.
"""

HUMAN_PROMPT = """
Origin: {origin}
Destination: {destination}
Start Date: {start_date}
End Date: {end_date}
Total Passengers: {total_passengers}
Children Count: {children_count}
"""

TransitMode = Literal["flight", "drive", "train", "bus"]

# Output Schema for the transit mode llm call
class TransitModeList(BaseModel):
    modes: list[TransitMode] = Field(
        min_length=1,
        description="Ordered list of one or more viable transit modes from most to least practical"
    )

prompt = ChatPromptTemplate.from_messages(
    [
        ("system", instructions),
        ("human", HUMAN_PROMPT)
    ]
)

llm = ChatOpenAI(model=os.getenv("MODEL_NAME"))

chain = prompt | llm.with_structured_output(TransitModeList)

# invokes llm to get viable transit modes based on origin, destination, and trip dates
def select_viable_transit_modes(origin: str, destination: str, start_date: str, end_date: str, total_passengers: int, children_count: int) -> TransitModeList:
    response = chain.invoke(
        {
            "origin": origin,
            "destination": destination,
            "start_date": start_date,
            "end_date": end_date,
            "total_passengers": total_passengers,
            "children_count": children_count,
        }
    )
    return response