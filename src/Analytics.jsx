
import { useEffect, useState } from "react";
import {
  Wallet,
  Route,
  Clock,
  MapPin,
  Bus,
  Car,
  Train,
  CalendarDays,
  TrendingUp,
  BarChart3
} from "lucide-react";

import {
  getAnalyticsOverview,
  getMonthlyAnalytics,
  getModeAnalytics,
  getRouteAnalytics,
  getWeekdayAnalytics
} from "./api";

import "./Analytics.css";

function Analytics() {
  const [overview, setOverview] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [modes, setModes] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [weekdays, setWeekdays] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAnalytics() {
      try {
        setLoading(true);
        setError("");

        const [
          overviewData,
          monthlyData,
          modeData,
          routeData,
          weekdayData
        ] = await Promise.all([
          getAnalyticsOverview(),
          getMonthlyAnalytics(),
          getModeAnalytics(),
          getRouteAnalytics(),
          getWeekdayAnalytics()
        ]);

        setOverview(overviewData);
        setMonthly(monthlyData.monthly_spending || []);
        setModes(modeData.transport_breakdown || []);
        setRoutes(routeData.routes || []);
        setWeekdays(weekdayData.weekday_analysis || []);
      } catch (err) {
        console.error("Analytics loading error:", err);
        setError("Unable to load analytics. Please check your backend.");
      } finally {
        setLoading(false);
      }
    }

    loadAnalytics();
  }, []);

  const formatCurrency = (value) =>
    `₹${Number(value || 0).toFixed(2)}`;

  const formatMode = (mode) =>
    mode
      ? mode.charAt(0).toUpperCase() + mode.slice(1)
      : "Other";

  const formatDuration = (value) =>
    Number(value || 0).toFixed(1).replace(/\.0$/, "");

  const getTransportIcon = (mode) => {
    const icons = {
      bus: <Bus size={20} />,
      auto: <Car size={20} />,
      car: <Car size={20} />,
      taxi: <Car size={20} />,
      train: <Train size={20} />,
      metro: <Train size={20} />
    };

    return icons[mode?.toLowerCase()] || <Route size={20} />;
  };

  if (loading) {
    return (
      <div className="analytics-page">
        <p className="analytics-message">Loading your analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-page">
        <p className="analytics-error">{error}</p>
      </div>
    );
  }

  const totalJourneys =
    overview?.overview?.total_journeys || 0;

  const totalSpending =
    overview?.overview?.total_spending || 0;

  const totalDistance =
    overview?.overview?.total_distance || 0;

  const averageDuration =
    overview?.overview?.average_duration || 0;

  const maxSpending = Math.max(
    ...monthly.map((item) => Number(item.spending || 0)),
    1
  );

  const maxModeCount = Math.max(
    ...modes.map((item) => Number(item.trip_count || 0)),
    1
  );

  const maxWeekdayCount = Math.max(
    ...weekdays.map((item) => Number(item.trip_count || 0)),
    1
  );

  return (
    <div className="analytics-page">

      <div className="analytics-heading">
        <div>
          <h1>Analytics</h1>
          <p>Understand your travel habits and spending patterns.</p>
        </div>

        <BarChart3 className="analytics-heading-icon" size={32} />
      </div>

      {/* Summary cards */}
      <div className="analytics-stats">

        <div className="analytics-stat-card">
          <Route className="analytics-stat-icon purple" size={25} />
          <p>Total Journeys</p>
          <h2>{totalJourneys}</h2>
          <span>Journeys recorded</span>
        </div>

        <div className="analytics-stat-card">
          <Wallet className="analytics-stat-icon green" size={25} />
          <p>Total Spending</p>
          <h2>{formatCurrency(totalSpending)}</h2>
          <span>Across all journeys</span>
        </div>

        <div className="analytics-stat-card">
          <MapPin className="analytics-stat-icon blue" size={25} />
          <p>Total Distance</p>
          <h2>{totalDistance} km</h2>
          <span>Distance travelled</span>
        </div>

        <div className="analytics-stat-card">
          <Clock className="analytics-stat-icon orange" size={25} />
          <p>Average Duration</p>
          <h2>{formatDuration(averageDuration)} min</h2>
          <span>Per journey</span>
        </div>

      </div>

      {/* Monthly spending */}
      <div className="analytics-panel">
        <div className="analytics-panel-heading">
          <div>
            <h2>Monthly Spending</h2>
            <p>Track how much you spend each month.</p>
          </div>

          <TrendingUp className="analytics-heading-small-icon" size={23} />
        </div>

        {monthly.length > 0 ? (
          <div className="monthly-analytics-chart">
            {monthly.map((item) => {
              const spending = Number(item.spending || 0);
              const height =
                spending === 0
                  ? 4
                  : Math.max((spending / maxSpending) * 150, 8);

              return (
                <div
                  className="monthly-analytics-column"
                  key={item.month}
                >
                  <span className="monthly-analytics-value">
                    ₹{spending.toFixed(0)}
                  </span>

                  <div className="monthly-analytics-bar-area">
                    <div
                      className="monthly-analytics-bar"
                      style={{ height: `${height}px` }}
                    />
                  </div>

                  <span className="monthly-analytics-label">
                    {item.label}
                  </span>

                  <span className="monthly-analytics-count">
                    {item.journeys} trips
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="analytics-message">No monthly data available.</p>
        )}
      </div>

      {/* Transport and weekday charts */}
      <div className="analytics-two-column">

        <div className="analytics-panel">
          <div className="analytics-panel-heading">
            <div>
              <h2>Transport Breakdown</h2>
              <p>See which transport you use most.</p>
            </div>

            <Bus className="analytics-heading-small-icon" size={23} />
          </div>

          {modes.length > 0 ? (
            <div className="transport-analytics-list">
              {modes.map((item) => {
                const count = Number(item.trip_count || 0);
                const percentage = (count / maxModeCount) * 100;

                return (
                  <div
                    className="transport-analytics-item"
                    key={item.transport_mode}
                  >
                    <div className="transport-analytics-top">
                      <div className="transport-analytics-name">
                        <span className="transport-analytics-icon">
                          {getTransportIcon(item.transport_mode)}
                        </span>

                        <strong>{formatMode(item.transport_mode)}</strong>
                      </div>

                      <span>{count} trips</span>
                    </div>

                    <div className="analytics-progress-track">
                      <div
                        className="analytics-progress-fill"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="transport-analytics-bottom">
                      <span>
                        Average cost: {formatCurrency(item.average_cost)}
                      </span>

                      <strong>
                        {formatCurrency(item.total_spending)}
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="analytics-message">
              No transport data available.
            </p>
          )}
        </div>

        <div className="analytics-panel">
          <div className="analytics-panel-heading">
            <div>
              <h2>Travel by Weekday</h2>
              <p>Explore your weekly travel patterns.</p>
            </div>

            <CalendarDays
              className="analytics-heading-small-icon"
              size={23}
            />
          </div>

          {weekdays.length > 0 ? (
            <div className="weekday-analytics-list">
              {weekdays.map((item) => (
                <div
                  className="weekday-analytics-item"
                  key={item.weekday}
                >
                  <div className="weekday-analytics-top">
                    <strong>{item.weekday}</strong>
                    <span>{item.trip_count} journeys</span>
                  </div>

                  <div className="analytics-progress-track">
                    <div
                      className="analytics-progress-fill weekday-fill"
                      style={{
                        width: `${
                          (Number(item.trip_count || 0) /
                            maxWeekdayCount) *
                          100
                        }%`
                      }}
                    />
                  </div>

                  <span className="weekday-analytics-detail">
                    Average cost: {formatCurrency(item.average_cost)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="analytics-message">
              No weekday data available.
            </p>
          )}
        </div>

      </div>

      {/* Route insights */}
      <div className="analytics-panel route-analytics-panel">
        <div className="analytics-panel-heading">
          <div>
            <h2>Route Insights</h2>
            <p>Compare your frequently travelled routes.</p>
          </div>

          <Route className="analytics-heading-small-icon" size={23} />
        </div>

        {routes.length > 0 ? (
          <div className="route-analytics-list">
            {routes.map((route, index) => (
              <div
                className="route-analytics-card"
                key={`${route.start_location}-${route.destination}`}
              >
                <div className="route-analytics-title">
                  <span className="route-analytics-number">
                    {index + 1}
                  </span>

                  <div>
                    <h3>
                      {route.start_location} → {route.destination}
                    </h3>
                    <p>{route.trip_count} journeys recorded</p>
                  </div>
                </div>

                <div className="route-analytics-details">
                  <div>
                    <span>Average Cost</span>
                    <strong>{formatCurrency(route.average_cost)}</strong>
                  </div>

                  <div>
                    <span>Average Duration</span>
                    <strong>{formatDuration(route.average_duration)} min</strong>
                  </div>

                  <div>
                    <span>Lowest Cost</span>
                    <strong>{formatCurrency(route.lowest_cost)}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="analytics-message">No route data available.</p>
        )}
      </div>

    </div>
  );
}

export default Analytics;
