import { createContext, useContext, useReducer } from 'react';

const TripPlannerContext = createContext(null);

export const initialTripState = {
  // Step 1: Destination Step
  destinationInput: '',
  destinations: [],
  images: {},
  selectedDestination: null,

  // Step 2: Transit Step
  origin: null,
  startDate: '',
  endDate: '',
  totalPassengers: 1,
  childrenCount: 0,
  transitOptions: null,
  selectedTransitOption: null,

  // Step 3: Accommodation Step

  // Step 4: Itinerary Step

  // Step 5: Final Plan Step
}

// Reducer function to manage the state of the trip
function tripReducer(state, action) {
  switch (action.type) {
    case 'SET_DESTINATION_INPUT':
      return { ...state, destinationInput: action.value };

    case 'SET_DESTINATIONS':
      return { ...state, destinations: action.destinations };

    case 'SET_IMAGES':
      return { ...state, images: action.images };

    // Changing or Deselecting the selected destination resets all downstream steps
    case 'SET_SELECTED_DESTINATION': {
      const nextDest = action.destination;
      const isSame = Boolean(state.selectedDestination?.name) && state.selectedDestination.name === nextDest?.name;

      if (isSame) return state;

      return {
        ...state,
        selectedDestination: nextDest,
        origin: null,
        startDate: '',
        endDate: '',
        transitOptions: null,
        selectedTransitOption: null,
      };
    }

    case 'SET_ORIGIN':
      return {
        ...state,
        origin: action.origin,
        transitOptions: null,
        selectedTransitOption: null,
      };

    // Changing the start date may require clearing the end date if it becomes invalid
    case 'SET_START_DATE': {
      const nextStartDate = action.value;
      const clearEnd = Boolean(state.endDate && nextStartDate && new Date(nextStartDate) > new Date(state.endDate));

      return {
        ...state,
        startDate: nextStartDate,
        endDate: clearEnd ? '' : state.endDate,
        transitOptions: null,
        selectedTransitOption: null,
      };
    }

    // Prevent setting an end date that is before the start date
    case 'SET_END_DATE': {
      if (state.startDate && action.value && action.value < state.startDate) {
        return state;
      }

      return {
        ...state,
        endDate: action.value,
        transitOptions: null,
        selectedTransitOption: null,
      };
    }

    case 'SET_TOTAL_PASSENGERS':
      return {
        ...state,
        totalPassengers: action.value,
        transitOptions: null,
        selectedTransitOption: null,
      }

    case 'SET_CHILDREN_COUNT': {
      return {
        ...state,
        childrenCount: action.value,
        transitOptions: null,
        selectedTransitOption: null,
      }
    }

    case "SET_TRANSIT_OPTIONS":
      return {
        ...state,
        transitOptions: action.options,
        selectedTransitOption: null,
      };

    case "SET_SELECTED_TRANSIT_OPTION":
      return {
        ...state,
        selectedTransitOption: action.option,
      };

    default:
      return state;
  }
}

// Provider component to wrap the application and provide the trip state
export function TripPlannerProvider({ children }) {
  const [state, dispatch] = useReducer(tripReducer, initialTripState);

  return (
    <TripPlannerContext.Provider value={{ state, dispatch }}>
      {children}
    </TripPlannerContext.Provider>
  );
}

// Custom hook to use the TripPlannerContext
export function useTripPlanner() {
  const context = useContext(TripPlannerContext);
  if (!context) {
    throw new Error('useTripPlanner must be used inside a TripPlannerProvider');
  }
  return context;
}