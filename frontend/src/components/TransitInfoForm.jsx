import { useEffect, useState } from 'react';
import { GeoAlt, Calendar3, Pencil } from 'react-bootstrap-icons';
import { useTripPlanner } from '../context/TripPlannerContext';
import api from '../axios';

export default function TransitInfoForm({
  destinationLabel,
  isConfirmed,
  setIsConfirmed,
  loadTransitOptions,
}) {
  const { state, dispatch } = useTripPlanner();
  const { origin, startDate, endDate } = state;

  const [originInput, setOriginInput] = useState(origin?.label || "");
  const [suggestions, setSuggestions] = useState([]);

  const canConfirm = origin && startDate && endDate && endDate >= startDate;

  // Keep input in sync if origin is cleared/reset
  useEffect(() => {
    setOriginInput(origin?.label || "");
  }, [origin]);

  // Debounced autocomplete lookup
  useEffect(() => {
    const query = originInput.trim();
    if (isConfirmed || query.length < 2 || origin?.label === query) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get("/transit/autocomplete", {
          params: { q: query }
        });
        setSuggestions(data.suggestions || []);
      } catch (err) {
        console.error("Autocomplete error:", err);
        setSuggestions([]);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [originInput, isConfirmed, origin]);

  const handleOriginChange = (e) => {
    const val = e.target.value;
    setOriginInput(val);
    setIsConfirmed(false);
    if (origin && val !== origin.label) {
      dispatch({ type: 'SET_ORIGIN', origin: null });
    }
  };

  const handleSelectSuggestion = (item) => {
    setOriginInput(item.label);
    setSuggestions([]);
    dispatch({ type: "SET_ORIGIN", origin: item });
  };

  const handleBlur = () => {
    setSuggestions([]);
    if (!origin) setOriginInput("");
  };

  const handleStartDateChange = (e) => {
    setIsConfirmed(false);
    dispatch({ type: "SET_START_DATE", value: e.target.value });
  };

  const handleEndDateChange = (e) => {
    setIsConfirmed(false);
    dispatch({ type: "SET_END_DATE", value: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (canConfirm) setIsConfirmed(true);
    loadTransitOptions()
  };

  // If the form is confirmed and an origin is selected, display a summary of the trip information
  if (isConfirmed && origin) {
    return (
      <div className="flex w-full max-w-4xl items-center justify-between gap-4 rounded-full border border-line bg-surface px-6 py-3 shadow-sm">
        <p className="text-sm text-ink">
          <span className="font-semibold">{origin.label}</span>{" "}
          <span className="text-muted">&rarr;</span>{" "}
          <span className="font-semibold">{destinationLabel}</span>{" "}
          <span className="text-muted">from</span>{" "}
          <span className="font-semibold">{startDate}</span>{" "}
          <span className="text-muted">to</span>{" "}
          <span className="font-semibold">{endDate}</span>
        </p>

        <button
          type="button"
          onClick={() => setIsConfirmed(false)}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-accent underline underline-offset-4 hover:opacity-80 cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Edit</span>
        </button>
      </div>
    );
  }

  // If the form is not confirmed, display the input fields for origin and dates
  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-[1.7fr_1fr_1fr_auto] w-full max-w-4xl items-center gap-4 pb-4 transition-all duration-300"
    >
      {/* Origin Input */}
      <div className="relative">
        <GeoAlt className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
        <input
          type="text"
          value={originInput}
          onChange={handleOriginChange}
          onBlur={handleBlur}
          placeholder="Origin city (select from list)"
          autoComplete="off"
          className="w-full rounded-full border border-line bg-surface py-2.5 pl-9 pr-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
        />

        {/* Suggestions Dropdown */}
        {suggestions.length > 0 && (
          <ul className="absolute left-0 right-0 z-20 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-line bg-surface py-1 shadow-lg">
            {suggestions.map((item, idx) => (
              <li key={item.id || idx}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectSuggestion(item);
                  }}
                  className="flex w-full flex-col items-start px-3.5 py-2 text-left text-sm hover:bg-page cursor-pointer"
                >
                  <span className="font-medium text-ink">{item.label}</span>
                  {item.subtitle && (
                    <span className="text-xs text-muted">{item.subtitle}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Start Date Selection */}
      <div className="relative">
        <Calendar3 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
        <input
          type="date"
          value={startDate}
          onChange={handleStartDateChange}
          className="w-full rounded-full border border-line bg-surface py-2.5 pl-9 pr-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {/* End Date Selection */}
      <div className="relative">
        <Calendar3 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
        <input
          type="date"
          value={endDate}
          min={startDate || undefined}
          onChange={handleEndDateChange}
          className="w-full rounded-full border border-line bg-surface py-2.5 pl-9 pr-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {/* Confirm Button */}
      <button
        type="submit"
        disabled={!canConfirm}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-2.5 text-sm font-semibold shadow-md transition-all duration-300 ${canConfirm
          ? "border-accent bg-accent text-white hover:opacity-90 cursor-pointer"
          : "border-line bg-surface/90 text-muted cursor-not-allowed"
          }`}
      >
        Confirm
      </button>
    </form>
  );
}