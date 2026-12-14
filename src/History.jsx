
import { useEffect, useState } from "react";

import {
  Search,
  CalendarDays,
  Wallet,
  Clock,
  MapPin,
  Bus,
  Train,
  Car,
  Route,
  X,
  Pencil,
  Trash2,
  Save,
  Download
} from "lucide-react";

import {
  getJourneys,
  updateJourney,
  deleteJourney
} from "./api";

function History() {
  const [journeys, setJourneys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedMode, setSelectedMode] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [editingJourney, setEditingJourney] = useState(null);
  const [formData, setFormData] = useState({});
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Load journeys
  async function loadHistory() {
    try {
      setError("");

      const result = await getJourneys();

      setJourneys(result.journeys || []);
    } catch (err) {
      console.error("History loading error:", err);
      setError(err.message || "Could not load journey history.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  // Export journeys to CSV
  const exportJourneysToCSV = () => {
    if (journeys.length === 0) {
      alert("There are no journeys to export.");
      return;
    }

    const headers = [
      "Date",
      "Starting Location",
      "Destination",
      "Transport Mode",
      "Cost (INR)",
      "Duration (Minutes)",
      "Distance (KM)",
      "Notes"
    ];

    const rows = journeys.map((journey) => [
      `="${journey.journey_date}"`,
      journey.start_location,
      journey.destination,
      journey.transport_mode,
      journey.cost,
      journey.duration,
      journey.distance ?? "",
      journey.notes || ""
    ]);

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(","))
    ].join("\r\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "DailyMiles_Journey_History.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setSuccessMessage("Journey history exported successfully!");
  };

  // Currency formatting
  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  // Date formatting
  const formatDate = (dateString) => {
    if (!dateString) return "";

    return new Date(`${dateString}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
        year: "numeric"
      }
    );
  };

  // Transport mode formatting
  const formatMode = (mode) => {
    if (!mode) return "Other";

    return mode.charAt(0).toUpperCase() + mode.slice(1);
  };

  // Transport icons
  const getTransportIcon = (mode) => {
    switch (mode) {
      case "bus":
        return <Bus size={20} />;

      case "metro":
      case "train":
        return <Train size={20} />;

      case "auto":
      case "taxi":
      case "car":
        return <Car size={20} />;

      default:
        return <Route size={20} />;
    }
  };

  // Open edit modal
  const handleEdit = (journey) => {
    setFormData({
      journey_date: journey.journey_date || "",
      start_location: journey.start_location || "",
      destination: journey.destination || "",
      transport_mode: journey.transport_mode || "bus",
      cost: journey.cost ?? "",
      duration: journey.duration ?? "",
      distance: journey.distance ?? "",
      notes: journey.notes || ""
    });

    setActionError("");
    setSuccessMessage("");

    setEditingJourney(journey);
  };

  // Close edit modal
  const closeEditForm = () => {
    if (saving) return;

    setEditingJourney(null);
    setFormData({});
    setActionError("");
  };

  // Handle form changes
  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Save edited journey
  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!editingJourney || saving) return;

    setSaving(true);
    setActionError("");

    try {
      const updatedData = {
        journey_date: formData.journey_date,
        start_location: formData.start_location.trim(),
        destination: formData.destination.trim(),
        transport_mode: formData.transport_mode,
        cost: Number(formData.cost),
        duration: Number(formData.duration),
        distance:
          formData.distance === ""
            ? null
            : Number(formData.distance),
        notes: formData.notes || ""
      };

      await updateJourney(editingJourney.id, updatedData);

      const result = await getJourneys();

      setJourneys(result.journeys || []);

      setEditingJourney(null);
      setFormData({});
      setSuccessMessage("Journey updated successfully!");
    } catch (err) {
      console.error("Journey update error:", err);
      setActionError(err.message || "Could not update journey.");
    } finally {
      setSaving(false);
    }
  };

  // Delete journey
  const handleDelete = async (journey) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the journey from ${journey.start_location} to ${journey.destination}?`
    );

    if (!confirmed) return;

    setActionError("");
    setSuccessMessage("");

    try {
      await deleteJourney(journey.id);

      setJourneys((previous) =>
        previous.filter((item) => item.id !== journey.id)
      );

      if (editingJourney?.id === journey.id) {
        setEditingJourney(null);
      }

      setSuccessMessage("Journey deleted successfully!");
    } catch (err) {
      console.error("Journey deletion error:", err);
      setActionError(err.message || "Could not delete journey.");
    }
  };

  // Improved search and filters
  const filteredJourneys = journeys
    .filter((journey) => {
      const searchText = search.trim().toLowerCase();

      const searchableFields = [
        journey.start_location,
        journey.destination,
        journey.notes,
        journey.transport_mode,
        journey.journey_date
      ];

      const matchesSearch =
        searchText === "" ||
        searchableFields.some((field) =>
          String(field ?? "").toLowerCase().includes(searchText)
        );

      const matchesMode =
        selectedMode === "all" ||
        String(journey.transport_mode || "").toLowerCase() === selectedMode;

      const matchesStartDate =
        !startDate || journey.journey_date >= startDate;

      const matchesEndDate =
        !endDate || journey.journey_date <= endDate;

      return (
        matchesSearch &&
        matchesMode &&
        matchesStartDate &&
        matchesEndDate
      );
    })
    .sort((a, b) => {
      return (
        new Date(b.journey_date) - new Date(a.journey_date) ||
        b.id - a.id
      );
    });

  // Total spending
  const totalSpending = journeys.reduce(
    (sum, journey) => sum + Number(journey.cost || 0),
    0
  );

  // Reset filters
  const resetFilters = () => {
    setSearch("");
    setSelectedMode("all");
    setStartDate("");
    setEndDate("");
  };

  if (loading) {
    return (
      <div className="history-message">
        Loading your journey history...
      </div>
    );
  }

  if (error) {
    return (
      <div className="history-message">
        <h2>Unable to load history</h2>
        <p>{error}</p>
        <button type="button" onClick={loadHistory}>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <section className="history-page">

      {/* Heading */}
      <div className="history-heading">
        <div>
          <h1>Journey History</h1>
          <p>Keep track of every journey you've taken.</p>
        </div>

        <button
          type="button"
          className="history-export-button"
          onClick={exportJourneysToCSV}
          disabled={journeys.length === 0}
        >
          <Download size={17} />
          Export CSV
        </button>
      </div>

      {/* Success and error messages */}
      {successMessage && (
        <div className="history-success-message">
          {successMessage}
        </div>
      )}

      {actionError && !editingJourney && (
        <div className="history-error-message">
          {actionError}
        </div>
      )}

      {/* Summary cards */}
      <div className="history-summary">

        <div className="history-summary-card">
          <div className="history-summary-icon">
            <Route size={22} />
          </div>

          <div>
            <p>Total Journeys</p>
            <h2>{journeys.length}</h2>
          </div>
        </div>

        <div className="history-summary-card">
          <div className="history-summary-icon">
            <Wallet size={22} />
          </div>

          <div>
            <p>Total Spending</p>
            <h2>{formatCurrency(totalSpending)}</h2>
          </div>
        </div>

      </div>

      {/* Search and filters */}
      <div className="history-filter-panel">

        <div className="history-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search locations, notes, mode or date..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="history-filters">

          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
          >
            <option value="all">All transport modes</option>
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

          <div className="history-date-filter">
            <CalendarDays size={17} />
            <input
              type="date"
              aria-label="Start date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="history-date-filter">
            <CalendarDays size={17} />
            <input
              type="date"
              aria-label="End date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="history-reset-button"
            onClick={resetFilters}
          >
            <X size={16} />
            Reset
          </button>

        </div>
      </div>

      {/* Journey list */}
      <div className="history-list-panel">

        <div className="history-list-heading">
          <div>
            <h2>All Journeys</h2>
            <p>Your recorded travel activity</p>
          </div>

          <span>
            {filteredJourneys.length}{" "}
            {filteredJourneys.length === 1 ? "journey" : "journeys"}
          </span>
        </div>

        {filteredJourneys.length === 0 ? (

          <div className="history-empty">
            <Route size={38} />
            <h3>No journeys found</h3>
            <p>Try changing your search or filters.</p>
          </div>

        ) : (

          <div className="history-journey-list">

            {filteredJourneys.map((journey) => (

              <div
                className="history-journey-item"
                key={journey.id}
              >

                <div className="history-transport-icon">
                  {getTransportIcon(journey.transport_mode)}
                </div>

                <div className="history-journey-main">

                  <h3>
                    {journey.start_location} → {journey.destination}
                  </h3>

                  <div className="history-journey-meta">
                    <span>{formatMode(journey.transport_mode)}</span>
                    <span>·</span>
                    <span>{formatDate(journey.journey_date)}</span>
                  </div>

                  {journey.notes && (
                    <p className="history-notes">
                      {journey.notes}
                    </p>
                  )}

                  <div className="history-duration">
                    <Clock size={14} />
                    {journey.duration} minutes

                    {journey.distance !== null &&
                      journey.distance !== undefined &&
                      journey.distance !== "" && (
                        <>
                          <span>·</span>
                          <MapPin size={14} />
                          {journey.distance} km
                        </>
                      )}
                  </div>

                </div>

                <div className="history-journey-cost">
                  {formatCurrency(journey.cost)}
                </div>

                <div className="history-journey-actions">

                  <button
                    type="button"
                    className="history-edit-button"
                    onClick={() => handleEdit(journey)}
                    title="Edit journey"
                    aria-label="Edit journey"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    className="history-delete-button"
                    onClick={() => handleDelete(journey)}
                    title="Delete journey"
                    aria-label="Delete journey"
                  >
                    <Trash2 size={16} />
                  </button>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

      {/* EDIT JOURNEY MODAL */}
      {editingJourney && (
        <div
          className="history-edit-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeEditForm();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(0, 0, 0, 0.78)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            overflowY: "auto"
          }}
        >

          <div
            className="history-edit-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-journey-title"
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "720px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "var(--surface, #1d1b2c)",
              color: "var(--text-primary, #f1efff)",
              padding: "28px",
              borderRadius: "18px",
              border: "1px solid #6552a0",
              boxShadow: "0 20px 60px rgba(0,0,0,0.5)"
            }}
          >

            <div className="history-edit-heading">
              <div>
                <h2 id="edit-journey-title">
                  Edit Journey
                </h2>
                <p>Update the details of your journey.</p>
              </div>

              <button
                type="button"
                className="history-close-button"
                onClick={closeEditForm}
                disabled={saving}
                aria-label="Close edit form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdate}>

              <div className="history-edit-grid">

                <div className="history-form-group">
                  <label htmlFor="edit-journey-date">Date</label>
                  <input
                    id="edit-journey-date"
                    type="date"
                    name="journey_date"
                    value={formData.journey_date || ""}
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <div className="history-form-group">
                  <label htmlFor="edit-transport-mode">
                    Transport Mode
                  </label>
                  <select
                    id="edit-transport-mode"
                    name="transport_mode"
                    value={formData.transport_mode || "bus"}
                    onChange={handleFormChange}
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

                <div className="history-form-group">
                  <label htmlFor="edit-start-location">
                    Starting Location
                  </label>
                  <input
                    id="edit-start-location"
                    type="text"
                    name="start_location"
                    value={formData.start_location || ""}
                    onChange={handleFormChange}
                    maxLength="150"
                    required
                  />
                </div>

                <div className="history-form-group">
                  <label htmlFor="edit-destination">
                    Destination
                  </label>
                  <input
                    id="edit-destination"
                    type="text"
                    name="destination"
                    value={formData.destination || ""}
                    onChange={handleFormChange}
                    maxLength="150"
                    required
                  />
                </div>

                <div className="history-form-group">
                  <label htmlFor="edit-cost">Cost (₹)</label>
                  <input
                    id="edit-cost"
                    type="number"
                    name="cost"
                    min="0"
                    step="0.01"
                    value={formData.cost ?? ""}
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <div className="history-form-group">
                  <label htmlFor="edit-duration">
                    Duration (minutes)
                  </label>
                  <input
                    id="edit-duration"
                    type="number"
                    name="duration"
                    min="1"
                    step="1"
                    value={formData.duration ?? ""}
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <div className="history-form-group">
                  <label htmlFor="edit-distance">
                    Distance (km)
                  </label>
                  <input
                    id="edit-distance"
                    type="number"
                    name="distance"
                    min="0"
                    step="0.1"
                    value={formData.distance ?? ""}
                    onChange={handleFormChange}
                  />
                </div>

                <div className="history-form-group history-notes-field">
                  <label htmlFor="edit-notes">Notes</label>
                  <textarea
                    id="edit-notes"
                    name="notes"
                    value={formData.notes || ""}
                    onChange={handleFormChange}
                    rows="3"
                    maxLength="1000"
                    placeholder="Add notes about your journey..."
                  />
                </div>

              </div>

              {actionError && (
                <div className="history-error-message">
                  {actionError}
                </div>
              )}

              <div className="history-edit-actions">

                <button
                  type="button"
                  className="history-cancel-button"
                  onClick={closeEditForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="history-save-button"
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

    </section>
  );
}

export default History;
