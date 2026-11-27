
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import {
  createTrip,
  setActiveTrip,
} from "../features/expenses/expenseSlice";

function Trips() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const trips = useAppSelector((state) => state.expenses.trips);
  const activeTripId = useAppSelector(
    (state) => state.expenses.activeTripId,
  );

  const [tripName, setTripName] = useState("");
  const [destination, setDestination] = useState("");
  const [error, setError] = useState("");

  function handleCreateTrip(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!tripName.trim() || !destination.trim()) {
      setError("Please enter both trip name and destination.");
      return;
    }

    const newTrip = {
      id: crypto.randomUUID(),
      name: tripName.trim(),
      destination: destination.trim(),
    };

    dispatch(createTrip(newTrip));

    setTripName("");
    setDestination("");
    setError("");
  }

  function handleOpenTrip(tripId: string) {
    dispatch(setActiveTrip(tripId));
    navigate("/");
  }

  return (
    <div className="expenses-page">
      <section className="dashboard-header">
        <div>
          <h1>My Trips</h1>
          <p>Create and manage all your trips in one place.</p>
        </div>
      </section>

      <section className="expense-list-section">
        <h2>Create New Trip</h2>

        <form onSubmit={handleCreateTrip} noValidate>
          <div className="form-group">
            <label htmlFor="tripName">Trip Name</label>
            <input
              id="tripName"
              type="text"
              value={tripName}
              onChange={(event) => setTripName(event.target.value)}
              placeholder="e.g. Summer Vacation"
              maxLength={50}
            />
          </div>

          <div className="form-group">
            <label htmlFor="destination">Destination</label>
            <input
              id="destination"
              type="text"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              placeholder="e.g. Bali"
              maxLength={50}
            />
          </div>

          {error && <p className="error">{error}</p>}

          <button type="submit" className="save-button">
            Create Trip
          </button>
        </form>
      </section>

      <section className="expense-list-section">
        <div className="section-heading">
          <div>
            <h2>Your Trips</h2>
            <p>{trips.length} trips created</p>
          </div>
        </div>

        {trips.length === 0 ? (
          <p className="empty-state">
            No trips created yet. Create your first trip!
          </p>
        ) : (
          <div className="balance-grid">
            {trips.map((trip) => (
              <article className="balance-card" key={trip.id}>
                <h3>{trip.name}</h3>

                <p>{trip.destination}</p>

                <p>{trip.members.length} members</p>

                <p>{trip.expenses.length} expenses</p>

                {activeTripId === trip.id && (
                  <p className="balance-positive">
                    Currently Selected
                  </p>
                )}

                <button
                  type="button"
                  className="save-button"
                  onClick={() => handleOpenTrip(trip.id)}
                >
                  Open Trip
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Trips;
