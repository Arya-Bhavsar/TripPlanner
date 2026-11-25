import { useState } from 'react';
import DestinationStep from './DestinationStep';
import TransitStep from './TransitStep';
import AccommodationStep from './AccommodationStep';
import ItineraryStep from './ItineraryStep';
import CostStep from './CostStep';
import FinalPlan from './FinalPlan';
import { ArrowLeft, ArrowRight } from 'react-bootstrap-icons';

export default function TripPlannerWizard({
  activeStep,
  setActiveStep,
  destinationInput,
  setDestinationInput,
  destinations,
  setDestinations,
  images,
  setImages,
  selectedDestination,
  setSelectedDestination,
}) {
  const steps = [
    { number: "01", title: "Find the Destination", content: DestinationStep },
    { number: "02", title: "Plan the Transit", content: TransitStep },
    { number: "03", title: "Book Accommodations", content: AccommodationStep },
    { number: "04", title: "Create the Itinerary", content: ItineraryStep },
    { number: "05", title: "Optimize the Cost", content: CostStep },
    { number: "06", title: "The Final Plan", content: FinalPlan }
  ];

  const ActiveStepContent = steps[activeStep].content;

  const canCompleteStep = (index) => {
    switch (index) {
      case 0:
        return Boolean(selectedDestination);
      case 1:
        return false;
      case 2:
        return false;
      case 3:
        return false;
      case 4:
        return false;
      default:
        return false;
    }
  };

  const isFirstStep = activeStep === 0;
  const isLastStep = activeStep === steps.length - 1;
  const canGoNext = !isLastStep && canCompleteStep(activeStep);

  const isStepAccessible = (index) => {
    if (index <= activeStep) return true;
    for (let i = 0; i < index; i++) {
      if (!canCompleteStep(i)) return false;
    }
    return true;
  };

  const handlePrev = () => {
    if (!isFirstStep) {
      setActiveStep((prev) => prev - 1);
    }
  };

  const handleNext = () => {
    if (canGoNext) {
      setActiveStep((prev) => prev + 1);
    }
  };

  const stepProps = {
    destinationInput,
    setDestinationInput,
    destinations,
    setDestinations,
    images,
    setImages,
    selectedDestination,
    setSelectedDestination,
  };

  return (
    <div className="w-full h-full max-w-7xl mx-auto">
      <div className="flex flex-row gap-12 items-start h-full">
        {/* Vertical Stepper */}
        <div className="shrink-0 flex flex-col justify-between h-full py-4 min-h-100">
          {steps.map((step, index) => {
            const isPast = index < activeStep;
            const isReached = index <= activeStep
            const canAccess = isStepAccessible(index);

            return (
              <div key={index} className="flex flex-col items-center flex-1 last:flex-none">
                {/* Step */}
                <button
                  onClick={() => setActiveStep(index)}
                  className="flex items-center gap-2 group focus:outline-none cursor-pointer disabled:cursor-not-allowed"
                  disabled={!canAccess}
                >
                  <span className={`text-2xl font-display transition-colors duration-300 ${isReached ? "text-accent" : "text-muted"}`}>
                    {step.number}
                  </span>
                </button>

                {/* Line */}
                {index !== steps.length - 1 && (
                  <div className={`w-0.5 flex-1 my-2 transition-colors duration-500 ${isPast ? "bg-accent" : "bg-line"}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 w-full h-full flex flex-col overflow-hidden">
          {/* Title */}
          <div className="text-center flex-none font-display font-medium text-5xl text-ink">
            {steps[activeStep].title}
          </div>

          {/* Content */}
          <div className="flex-1 min-h-0">
            <ActiveStepContent {...stepProps} />
          </div>

          {/* Floating Navigation Buttons */}
          <div className="flex-none flex items-center justify-between py-3 px-4">
            <button
              onClick={handlePrev}
              disabled={isFirstStep}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-sm font-semibold shadow-md transition-all duration-300 ${!isFirstStep
                ? "border-accent bg-accent text-white hover:opacity-90 cursor-pointer"
                : "border-line bg-surface/90 text-muted cursor-not-allowed"
                }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={!canGoNext}
              aria-label="Next step"
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-sm font-semibold shadow-md transition-all duration-300 ${canGoNext
                ? "border-accent bg-accent text-white hover:opacity-90 cursor-pointer"
                : "border-line bg-surface/90 text-muted cursor-not-allowed"
                }`}
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}