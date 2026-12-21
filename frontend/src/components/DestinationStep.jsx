import { useState, useRef, useEffect } from 'react';
import { Search, CheckCircleFill, ChevronDown } from 'react-bootstrap-icons';
import api from '../axios';
import Modal from './Modal';
import DestinationModal from './DestinationModal';
import { useTripPlanner } from '../context/TripPlannerContext';

export default function DestinationStep() {
  const { state, dispatch } = useTripPlanner();
  const { destinationInput, destinations, images, selectedDestination } = state;

  const [loading, setLoading] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [error, setError] = useState(null);
  const [previewDest, setPreviewDest] = useState(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  const gridRef = useRef(null);

  // Function to check if there are more destinations below the visible area
  const checkScroll = () => {
    const el = gridRef.current;
    if (!el) return;
    setHasMoreBelow(el.scrollTop + el.clientHeight < el.scrollHeight - 8);
  };

  // Effect to check scroll position whenever destinations or images change
  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [destinations, images]);

  const handleScrollDown = () => {
    gridRef.current?.scrollBy({ top: 320, behavior: "smooth" });
  };

  // Function to handle the search for destinations based on user input
  const handleSearch = async () => {
    const query = destinationInput.trim();
    if (!query || loading) return;

    setLoading(true);
    setError(null);

    try {
      // Make an API call to fetch destinations based on the input
      const { data } = await api.post('/destinations', { prompt: query });
      const destList = data.destinations;
      dispatch({ type: 'SET_DESTINATIONS', destinations: destList });

      const names = destList.map(dest => dest.name).filter(Boolean);
      if (names.length) {
        const res = await api.post('/destinations/images', { destinations: names });
        dispatch({ type: 'SET_IMAGES', images: res.data.results });
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while fetching destinations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key == "Enter" && destinationInput.trim() !== "") {
      handleSearch();
    }
  };

  const handleSelectDestination = async () => {
    if (!previewDest || selecting) return;

    // If destination already selected, deselect it
    const alreadySelected = selectedDestination?.name === previewDest.name
    if (alreadySelected) {
      dispatch({ type: 'SET_SELECTED_DESTINATION', destination: null });
      setPreviewDest(null);
      return;
    }

    setSelecting(true);
    setError(null);

    // Select destination with its coordinates
    try {
      const { data } = await api.get('destinations/geocode', {
        params: {
          destination: `${previewDest.name}, ${previewDest.country}`
        },
      });

      dispatch({
        type: 'SET_SELECTED_DESTINATION',
        destination: {
          ...previewDest,
          coordinates: data.coordinates,
        },
      });
      setPreviewDest(null);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not locate coordinates for that destination.');
    } finally {
      setSelecting(false);
    }
  };

  const isEmpty = destinationInput.trim() === "";

  return (
    <div className="flex flex-col h-full min-h-0 items-center p-4 mt-2 overflow-hidden">
      {/* Destination Input */}
      <div className="relative w-full max-w-3xl">
        <input
          type="text"
          value={destinationInput}
          onChange={(e) => dispatch({ type: 'SET_DESTINATION_INPUT', value: e.target.value })}
          onKeyDown={handleKeyDown}
          placeholder="Describe your ideal destination, and we'll find the perfect match for you."
          className="w-full py-4 pl-4 pr-13 bg-surface rounded-full border border-line focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <button
          disabled={isEmpty}
          onClick={handleSearch}
          className={`absolute right-5 top-1/2 -translate-y-1/2 ${isEmpty ? "text-muted" : "text-accent"} font-extrabold text-xl hover:cursor-pointer disabled:hover:cursor-not-allowed transition-all duration-300`}
        >
          <Search />
        </button>
      </div>

      {/* Loading and Error Messages */}
      {loading && (
        <div className="flex items-center justify-center gap-3 mt-8 text-muted">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-line border-t-accent" />
          <span>Finding destinations...</span>
        </div>
      )}
      {error && (
        <p className="mt-4 text-sm text-red-500">{error}</p>
      )}

      {/* Scrollable Destination Cards */}
      <div className="relative mt-8 w-full min-h-0 flex-1">
        <div
          ref={gridRef}
          onScroll={checkScroll}
          className="grid h-full w-full grid-cols-3 gap-8 overflow-y-auto px-4 pb-4 pt-1"
        >
          {destinations.map((dest, index) => {
            const imageUrl = images[dest.name]?.[0] || '';
            const isChosen = selectedDestination?.name === dest.name

            // Renders each destination card with all the info
            return (
              <div
                key={index}
                onClick={() => setPreviewDest(dest)}
                className={`flex flex-col gap-2 p-4 bg-surface rounded-2xl border cursor-pointer transition-all duration-300 ${isChosen ? "border-accent ring-2 ring-accent" : "border-line hover:ring-2 hover:ring-accent"}`}
              >
                <div className="relative">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={dest.name}
                      className="h-60 w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="h-60 w-full rounded-xl bg-line" />
                  )}

                  {isChosen && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface/90 border border-accent text-xs font-medium text-accent">
                      <CheckCircleFill className="w-3.5 h-3.5" />
                      Selected
                    </span>
                  )}
                </div>
                <div className="text-lg font-medium text-ink">{`${dest.name}, ${dest.country}`}</div>
                <div className="text-sm text-muted">{dest.tagline}</div>
              </div>
            );
          })}
        </div>

        {/* Floating Down Indicator */}
        {hasMoreBelow && (
          <button
            onClick={handleScrollDown}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 cursor-pointer rounded-full border border-line bg-surface/90 p-2.5 text-ink shadow-md hover:border-accent transition-all duration-300"
          >
            <ChevronDown className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Destination Details Modal */}
      <Modal
        isOpen={Boolean(previewDest)}
        onClose={() => setPreviewDest(null)}
        title={previewDest ? `${previewDest.name}, ${previewDest.country}` : ""}
      >
        <DestinationModal
          key={previewDest?.name}
          destination={previewDest}
          images={previewDest ? images[previewDest.name] : []}
          isSelected={Boolean(
            previewDest && selectedDestination?.name === previewDest.name
          )}
          onSelect={handleSelectDestination}
        />
      </Modal>
    </div>
  );
}