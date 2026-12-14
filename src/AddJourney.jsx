
import { useState } from "react";
import { createJourney } from "./api";
import { X, Save } from "lucide-react";

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function AddJourney({ onClose, onSaved }) {
  const today = getToday();

  const [formData, setFormData] = useState({
    journey_date: today,
    start_location: "",
    destination: "",
    transport_mode: "bus",
    cost: "",
    duration: "",
    distance: "",
    notes: ""
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));

    if (error) {
      setError("");
    }
  }

  function validateForm() {
    const start = formData.start_location.trim();
    const destination = formData.destination.trim();

    if (!start) {
      return "Please enter the starting location.";
    }

    if (!destination) {
      return "Please enter the destination.";
    }

    if (start.length > 100) {
      return "Starting location cannot exceed 100 characters.";
    }

    if (destination.length > 100) {
      return "Destination cannot exceed 100 characters.";
    }

    if (!formData.journey_date) {
      return "Please select a journey date.";
    }

    if (formData.journey_date > today) {
      return "Journey date cannot be in the future.";
    }

    if (
      formData.cost === "" ||
      !Number.isFinite(Number(formData.cost))
    ) {
      return "Please enter a valid journey cost.";
    }

    if (Number(formData.cost) < 0) {
      return "Journey cost cannot be negative.";
    }

    if (
      formData.duration === "" ||
      !Number.isFinite(Number(formData.duration))
    ) {
      return "Please enter a valid journey duration.";
    }

    if (Number(formData.duration) <= 0) {
      return "Journey duration must be greater than zero.";
    }

    if (
      formData.distance !== "" &&
      (!Number.isFinite(Number(formData.distance)) ||
        Number(formData.distance) < 0)
    ) {
      return "Please enter a valid distance.";
    }

    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setSaving(true);

    try {
      const journeyData = {
        ...formData,
        start_location: formData.start_location.trim(),
        destination: formData.destination.trim(),
        cost: Number(formData.cost),
        duration: Number(formData.duration),
        distance:
          formData.distance === ""
            ? null
            : Number(formData.distance),
        notes: formData.notes.trim()
      };

      await createJourney(journeyData);

      await onSaved();
      onClose();
    } catch (err) {
      setError(
        err.message || "Could not save your journey. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="form-overlay">
      <div className="journey-form-card">

        <div className="form-heading">
          <div>
            <h2>Add New Journey</h2>
            <p>Enter the details of your trip.</p>
          </div>

          <button
            type="button"
            className="close-form-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close form"
          >
            <X />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>

          <div className="form-grid">

            <div className="form-group">
              <label>Starting Location</label>
              <input
                type="text"
                name="start_location"
                placeholder="e.g. Home"
                value={formData.start_location}
                onChange={handleChange}
                maxLength="100"
                required
              />
            </div>

            <div className="form-group">
              <label>Destination</label>
              <input
                type="text"
                name="destination"
                placeholder="e.g. College"
                value={formData.destination}
                onChange={handleChange}
                maxLength="100"
                required
              />
            </div>

            <div className="form-group">
              <label>Journey Date</label>
              <input
                type="date"
                name="journey_date"
                value={formData.journey_date}
                onChange={handleChange}
                max={today}
                required
              />
            </div>

            <div className="form-group">
              <label>Transport Mode</label>
              <select
                name="transport_mode"
                value={formData.transport_mode}
                onChange={handleChange}
                required
              >
                <option value="bus">Bus</option>
                <option value="metro">Metro</option>
                <option value="train">Train</option>
                <option value="auto">Auto</option>
                <option value="taxi">Taxi</option>
                <option value="car">Car</option>
                <option value="walk">Walk</option>
                <option value="bicycle">Bicycle</option>
                <option value="ferry">Ferry</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label>Cost (₹)</label>
              <input
                type="number"
                name="cost"
                placeholder="e.g. 25"
                min="0"
                step="0.01"
                value={formData.cost}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Duration (minutes)</label>
              <input
                type="number"
                name="duration"
                placeholder="e.g. 40"
                min="0.01"
                step="0.01"
                value={formData.duration}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Distance (km)</label>
              <input
                type="number"
                name="distance"
                placeholder="e.g. 12"
                min="0"
                step="0.01"
                value={formData.distance}
                onChange={handleChange}
              />
            </div>

            <div className="form-group full-width">
              <label>Notes (Optional)</label>
              <textarea
                name="notes"
                placeholder="Add any details about your journey..."
                value={formData.notes}
                onChange={handleChange}
                maxLength="1000"
                rows="3"
              />
            </div>

          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="cancel-button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="save-button"
              disabled={saving}
            >
              <Save size={17} />
              {saving ? "Saving..." : "Save Journey"}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

export default AddJourney;
