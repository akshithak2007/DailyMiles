
import { useEffect, useState } from "react";

import {
  MapPin,
  Route as RouteIcon,
  Wallet,
  Clock
} from "lucide-react";

import { getJourneys } from "./api";
import "./Routes.css";

function Routes() {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Format transport mode
  const formatMode = (mode) => {
    if (!mode) return "Other";

    return mode.charAt(0).toUpperCase() + mode.slice(1);
  };

  // Load and organize journeys into routes
  useEffect(() => {
    async function loadRoutes() {
      try {
        setLoading(true);
        setError("");

        const result = await getJourneys();
        const journeys = result.journeys || [];

        // Group journeys by starting point and destination
        const routeMap = {};

        journeys.forEach((journey) => {
          const start = (journey.start_location || "").trim();
          const destination = (journey.destination || "").trim();

          // Create a unique key for each route
          const key = JSON.stringify([
            start.toLowerCase(),
            destination.toLowerCase()
          ]);

          if (!routeMap[key]) {
            routeMap[key] = {
              start_location: start,
              destination: destination,
              trips: 0,
              totalCost: 0,
              totalDuration: 0,
              totalDistance: 0,
              distanceCount: 0,
              modes: {}
            };
          }

          const route = routeMap[key];

          route.trips += 1;
          route.totalCost += Number(journey.cost) || 0;
          route.totalDuration += Number(journey.duration) || 0;

          // Calculate average distance only from journeys
          // where distance has actually been provided
          if (
            journey.distance !== null &&
            journey.distance !== undefined &&
            journey.distance !== ""
          ) {
            route.totalDistance += Number(journey.distance) || 0;
            route.distanceCount += 1;
          }

          const mode = journey.transport_mode || "other";

          route.modes[mode] = (route.modes[mode] || 0) + 1;
        });

        // Calculate route statistics
        const routeList = Object.entries(routeMap).map(
          ([key, route]) => {
            const mostUsedMode = Object.entries(route.modes)
              .sort((a, b) => b[1] - a[1])[0]?.[0] || "other";

            return {
              key,
              ...route,

              averageCost:
                route.trips > 0
                  ? route.totalCost / route.trips
                  : 0,

              averageDuration:
                route.trips > 0
                  ? route.totalDuration / route.trips
                  : 0,

              averageDistance:
                route.distanceCount > 0
                  ? route.totalDistance / route.distanceCount
                  : null,

              mostUsedMode
            };
          }
        );

        // Show most frequently travelled routes first
        routeList.sort((a, b) => b.trips - a.trips);

        setRoutes(routeList);

      } catch (err) {
        console.error("Routes loading error:", err);
        setError("Could not load your routes. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadRoutes();
  }, []);

  // Summary calculations
  const totalTrips = routes.reduce(
    (sum, route) => sum + route.trips,
    0
  );

  // Loading state
  if (loading) {
    return (
      <div className="routes-message">
        Loading your routes...
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="routes-message">
        <h2>Unable to load routes</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <section className="routes-page">

      {/* Page Heading */}
      <div className="routes-heading">
        <div>
          <h1>My Routes</h1>
          <p>Explore the routes you travel regularly.</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="routes-summary">

        <div className="route-summary-card">
          <div className="route-summary-icon">
            <RouteIcon size={21} />
          </div>

          <div>
            <p>Unique Routes</p>
            <h2>{routes.length}</h2>
          </div>
        </div>

        <div className="route-summary-card">
          <div className="route-summary-icon">
            <MapPin size={21} />
          </div>

          <div>
            <p>Total Trips</p>
            <h2>{totalTrips}</h2>
          </div>
        </div>

      </div>

      {/* Routes List */}
      <div className="routes-list-card">

        <div className="routes-list-heading">
          <h2>Your Travel Routes</h2>

          <span>
            {routes.length}{" "}
            {routes.length === 1 ? "route" : "routes"}
          </span>
        </div>

        {routes.length === 0 ? (

          // Empty State
          <div className="empty-routes">
            <MapPin size={35} />

            <h3>No routes yet</h3>

            <p>
              Add your first journey to see it here.
            </p>
          </div>

        ) : (

          // Individual Route Cards
          <div className="routes-list">

            {routes.map((route) => (

              <div className="route-item" key={route.key}>

                {/* Route Name and Trip Count */}
                <div className="route-item-top">

                  <div className="route-name">

                    <div className="route-pin">
                      <MapPin size={19} />
                    </div>

                    <div>
                      <h3>{route.start_location}</h3>
                      <p>to {route.destination}</p>
                    </div>

                  </div>

                  <span className="route-trip-count">
                    {route.trips}{" "}
                    {route.trips === 1 ? "trip" : "trips"}
                  </span>

                </div>

                {/* Route Statistics */}
                <div className="route-details">

                  <div>
                    <Wallet size={16} />

                    <span>
                      ₹{route.averageCost.toFixed(2)} avg. cost
                    </span>
                  </div>

                  <div>
                    <Clock size={16} />

                    <span>
                      {route.averageDuration.toFixed(0)} min avg.
                    </span>
                  </div>

                  {route.averageDistance !== null && (
                    <div>
                      <MapPin size={16} />

                      <span>
                        {route.averageDistance.toFixed(1)} km avg.
                      </span>
                    </div>
                  )}

                </div>

                {/* Most Used Transport Mode */}
                <div className="route-mode">
                  Most-used transport: {formatMode(route.mostUsedMode)}
                </div>

              </div>

            ))}

          </div>

        )}

      </div>

    </section>
  );
}

export default Routes;
