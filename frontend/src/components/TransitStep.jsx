import { useState } from 'react';
import { useTripPlanner } from '../context/TripPlannerContext';
import TransitInfoForm from './TransitInfoForm';
import api from '../axios';

export default function TransitStep() {
  const { state, dispatch } = useTripPlanner();
  const { selectedDestination, origin, startDate, endDate, totalPassengers, childrenCount, transitOptions } = state;

  const [isConfirmed, setIsConfirmed] = useState(Boolean(origin && startDate && endDate));

  const destinationLabel = selectedDestination ? `${selectedDestination.name}, ${selectedDestination.country}` : "[Destination]";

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

      // Get the transit options for each of the viable modes
      for (const mode of modes) {
        if (mode === "flight") {
          const { data } = await api.post('/transit/flight-options', {
            origin_lat: origin.coordinates.lat,
            origin_lng: origin.coordinates.lng,
            destination: selectedDestination.name,
            start_date: startDate,
            end_date: endDate,
            total_passengers: totalPassengers,
            children_count: childrenCount,
          });
          const flightOptions = data.offers;
          console.log(flightOptions);
        }
      }

    } catch (err) {
      console.error(err)
    }
  };

  return (
    <div className="flex flex-col items-center p-4 mt-2">
      {/* Transit Info Form to get origin and travel dates */}
      <TransitInfoForm
        destinationLabel={destinationLabel}
        isConfirmed={isConfirmed}
        setIsConfirmed={setIsConfirmed}
        loadTransitOptions={loadTransitOptions}
      />

      {/* Display transit options */}
      {isConfirmed && (
        <div>
          {/* Travel options API calls & results render here */}
        </div>
      )}
    </div>
  );
}