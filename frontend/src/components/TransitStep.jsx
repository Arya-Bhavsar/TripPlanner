import { useState } from 'react';
import { useTripPlanner } from '../context/TripPlannerContext';
import TransitInfoForm from './TransitInfoForm';
import api from '../axios';

export default function TransitStep() {
  const { state, dispatch } = useTripPlanner();
  const { selectedDestination, origin, startDate, endDate, totalPassengers, childrenCount, transitOptions } = state;

  const [isConfirmed, setIsConfirmed] = useState(Boolean(origin && startDate && endDate));

  const destinationLabel = selectedDestination ? `${selectedDestination.name}, ${selectedDestination.country}` : "[Destination]";

  const GROUND_MODES = new Set(['drive', 'bus', 'train']);

  // Function to get viable transit modes and then transit options
  const loadTransitOptions = async () => {
    if (!origin || !selectedDestination || !startDate || !endDate) return;

    try {
      // Get the viable modes based on information provided by users
      const { data } = await api.post('/transit/viable-modes', {
        origin: origin.label,
        destination: selectedDestination.name,
        start_date: startDate,
        end_date: endDate,
        total_passengers: totalPassengers,
        children_count: childrenCount,
      });
      const modes = data.modes;
      console.log(modes);

      const groundModes = modes.filter(m => GROUND_MODES.has(m))

      // Get the transit options for each of the viable modes
      let flightOptions;
      if (modes.includes("flight")) {
        const { data } = await api.post('/transit/flight-options', {
          origin_lat: origin.coordinates.lat,
          origin_lng: origin.coordinates.lng,
          destination: selectedDestination.name,
          start_date: startDate,
          end_date: endDate,
          total_passengers: totalPassengers,
          children_count: childrenCount,
        });
        flightOptions = data.offers;
      }

      let groundOptions;
      if (groundModes.length) {
        const { data } = await api.post('transit/ground-options', {
          origin_lat: origin.coordinates.lat,
          origin_lng: origin.coordinates.lng,
          dest_lat: selectedDestination.coordinates.lat,
          dest_lng: selectedDestination.coordinates.lng,
          start_date: startDate,
          modes: groundModes
        });
        groundOptions = data.options;
      }
      console.log({ flightOptions, groundOptions })
      dispatch({
        type: 'SET_TRANSIT_OPTIONS',
        options: {
          flights: flightOptions,
          ground: groundOptions,
        }
      })
    } catch (err) {
      console.error(err)
    }
  };

  return (
    <div className="flex flex-col items-center p-4 mt-2 h-full">
      {/* Transit Info Form to get origin and travel dates */}
      <TransitInfoForm
        destinationLabel={destinationLabel}
        isConfirmed={isConfirmed}
        setIsConfirmed={setIsConfirmed}
        loadTransitOptions={loadTransitOptions}
      />

      {/* Display transit options */}
      {isConfirmed && (
        <div className="flex-1 min-h-0 w-full overflow-y-auto mt-6">
          {/* Flight Options */}
          <div className="w-full">
            {/* Section Header */}
            <div className="flex items-center justify-between border-b border-line pb-2 mb-4">
              <span className="text-2xl font-display font-medium text-ink pr-12">Flight Options</span>
              <span className="text-xs font-medium text-muted">{transitOptions ? transitOptions.flights.length + " option(s) found" : ""}</span>
            </div>

            {/* Flight Compact Summary */}
            <div className="flex flex-col gap-4">
              {transitOptions?.flights?.map((flight, index) => (
                <div
                  key={flight.id}
                  className="flexgap-4 rounded-full border border-line bg-surface px-6 py-3 shadow-sm"
                >
                  <div className="flex items-center justify-between text-sm text-ink">
                    <span className="font-semibold">{flight.airline}</span>{" "}
                    <span className="font-semibold">{flight.outbound.origin_code} &rarr; {flight.outbound.destination_code}</span>{" "}
                    <span className="text-muted">from</span>
                    <span className="font-semibold">{flight.outbound.departure_at.split("T")[0]}</span>
                    <span className="text-muted">to</span>
                    <span className="font-semibold">{flight.return_leg.arrival_at.split("T")[0]}</span>{" "}
                    <span className="font-semibold">Price: {flight.total_amount} {flight.currency}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ground Options */}

        </div>
      )}
    </div>
  );
}