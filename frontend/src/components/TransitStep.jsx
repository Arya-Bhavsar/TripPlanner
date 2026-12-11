import { useState } from 'react';
import { useTripPlanner } from '../context/TripPlannerContext';
import TransitInfoForm from './TransitInfoForm';
import api from '../axios';

export default function TransitStep() {
  const { state, dispatch } = useTripPlanner();
  const { selectedDestination, origin, startDate, endDate, transitOptions } = state;

  const [isConfirmed, setIsConfirmed] = useState(Boolean(origin && startDate && endDate));

  const destinationLabel = selectedDestination ? `${selectedDestination.name}, ${selectedDestination.country}` : "[Destination]";

  return (
    <div className="flex flex-col items-center p-4 mt-2">
      <TransitInfoForm
        destinationLabel={destinationLabel}
        isConfirmed={isConfirmed}
        setIsConfirmed={setIsConfirmed}
      />

      {isConfirmed && (
        <div>
          {/* Travel options API calls & results render here */}
        </div>
      )}
    </div>
  );
}