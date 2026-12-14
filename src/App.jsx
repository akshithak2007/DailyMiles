
import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  PlusCircle,
  Route,
  ChartNoAxesCombined,
  CalendarDays,
  Settings as SettingsIcon,
  Wallet,
  Clock,
  MapPin,
  Bus,
  Train,
  Car,
  ArrowUpRight,
  LogOut,
  UserRound
} from "lucide-react";

import {
  getAnalyticsOverview,
  getJourneys,
  getCurrentUser,
  logoutUser
} from "./api";

import Auth from "./Auth";
import AddJourney from "./AddJourney";
import Routes from "./Routes";
import History from "./History";
import Analytics from "./Analytics";
import SettingsPage from "./Settings";
import Account from "./Account";

import "./App.css";

function App() {
  const [analytics, setAnalytics] = useState(null);
  const [journeys, setJourneys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Authentication state
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [showAddJourney, setShowAddJourney] = useState(false);
  const [activePage, setActivePage] = useState("dashboard");

  // Load saved theme preference
  const [theme, setTheme] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("dailymilesSettings")
      );

      return ["light", "dark", "system"].includes(saved?.theme)
        ? saved.theme
        : "light";
    } catch {
      return "light";
    }
  });

  // Detect device theme preference
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => {
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const handleChange = (event) => {
      setSystemPrefersDark(event.matches);
    };

    setSystemPrefersDark(mediaQuery.matches);

    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  // Save theme preference
  useEffect(() => {
    try {
      const saved =
        JSON.parse(localStorage.getItem("dailymilesSettings")) || {};

      localStorage.setItem(
        "dailymilesSettings",
        JSON.stringify({
          ...saved,
          theme
        })
      );
    } catch (error) {
      console.error("Unable to save theme preference:", error);
    }
  }, [theme]);

  // Determine active theme
  const activeTheme =
    theme === "system"
      ? systemPrefersDark
        ? "dark"
        : "light"
      : theme;

  // Load dashboard information
  async function refreshDashboard() {
    try {
      setError("");

      const [analyticsData, journeyData] = await Promise.all([
        getAnalyticsOverview(),
        getJourneys()
      ]);

      setAnalytics(analyticsData);

      setJourneys(
        Array.isArray(journeyData)
          ? journeyData
          : journeyData.journeys || []
      );
    } catch (err) {
      console.error("Dashboard loading error:", err);

      setError(
        "Unable to load dashboard data. Please check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  // Check whether a user is already logged in
  useEffect(() => {
    const checkLogin = async () => {
      try {
        const result = await getCurrentUser();

        if (result.user) {
          setCurrentUser(result.user);
          await refreshDashboard();
        } else {
          setLoading(false);
        }
      } catch (error) {
        console.error("Authentication check failed:", error);
        setLoading(false);
      } finally {
        setAuthChecking(false);
      }
    };

    checkLogin();
  }, []);

  // Handle successful login or registration
  const handleLogin = async (user) => {
    setCurrentUser(user);
    setActivePage("dashboard");
    setLoading(true);
    setError("");

    await refreshDashboard();
  };

  // Handle logout
  const handleLogout = async () => {
    try {
      await logoutUser();

      setCurrentUser(null);
      setAnalytics(null);
      setJourneys([]);
      setError("");
      setLoading(false);
      setActivePage("dashboard");
      setShowAddJourney(false);
    } catch (error) {
      console.error("Logout failed:", error);
      setError("Unable to log out. Please try again.");
    }
  };

  // Handle updated account details
  const handleUserUpdated = (updatedUser) => {
    setCurrentUser((previousUser) => ({
      ...previousUser,
      ...updatedUser
    }));
  };

  // Formatting helpers
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format(Number(amount) || 0);
  };

  const formatMode = (mode) => {
    let modeName = mode;

    if (typeof mode === "object" && mode !== null) {
      modeName =
        mode.transport_mode ||
        mode.mode ||
        mode.name ||
        "Unknown";
    }

    if (typeof modeName !== "string" || !modeName) {
      return "Unknown";
    }

    return modeName.charAt(0).toUpperCase() + modeName.slice(1);
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  };

  const getTransportIcon = (mode) => {
    const modeName =
      typeof mode === "object" && mode !== null
        ? mode.transport_mode || mode.mode || mode.name
        : mode;

    switch (modeName?.toLowerCase()) {
      case "bus":
        return <Bus size={18} />;

      case "train":
      case "metro":
        return <Train size={18} />;

      case "car":
      case "taxi":
      case "auto":
        return <Car size={18} />;

      default:
        return <Route size={18} />;
    }
  };

  // Dashboard analytics values
  const totalJourneys =
    analytics?.overview?.total_journeys ?? 0;

  const monthlySpending =
    analytics?.monthly?.monthly_spending ?? 0;

  const averageDuration =
    analytics?.overview?.average_duration ?? 0;

  const mostUsedMode =
    analytics?.most_used_mode?.transport_mode ?? "None";

  // Monthly spending chart data
  const monthlyData = analytics?.monthly
    ? [
        {
          month: analytics.month,
          spending: analytics.monthly.monthly_spending
        }
      ]
    : [];

  // Transport breakdown
  const transportData =
    analytics?.transport_breakdown || [];

  // Recent journeys
  const recentJourneys = [...journeys]
    .sort((a, b) => {
      const dateComparison =
        new Date(b.journey_date) - new Date(a.journey_date);

      if (dateComparison !== 0) return dateComparison;

      return (b.id || 0) - (a.id || 0);
    })
    .slice(0, 5);

  // Sidebar navigation item
  const NavigationItem = ({ page, icon, children }) => (
    <button
      type="button"
      className={`nav-item ${activePage === page ? "active" : ""}`}
      onClick={() => setActivePage(page)}
    >
      {icon}
      <span>{children}</span>
    </button>
  );

  // Check login status before showing the application
  if (authChecking) {
    return (
      <div className="auth-loading">
        <div className="loading-spinner"></div>
        <p>Checking your account...</p>
      </div>
    );
  }

  // Show login/register page when user is logged out
  if (!currentUser) {
    return <Auth onLogin={handleLogin} />;
  }

  // Loading screen
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading DailyMiles...</p>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="loading-screen">
        <p>{error}</p>

        <button
          className="primary-button"
          onClick={refreshDashboard}
        >
          Try Again
        </button>

        <button
          className="logout-button"
          onClick={handleLogout}
          type="button"
        >
          <LogOut size={17} />
          Logout
        </button>
      </div>
    );
  }

  return (
    <div className="app" data-theme={activeTheme}>

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="logo">
          <div className="logo-icon">
            <Route size={23} />
          </div>

          <div>
            <h2>DailyMiles</h2>
          </div>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">MENU</p>

          <nav className="sidebar-nav">

            <NavigationItem
              page="dashboard"
              icon={<LayoutDashboard size={19} />}
            >
              Dashboard
            </NavigationItem>

            <button
              type="button"
              className="nav-item"
              onClick={() => setShowAddJourney(true)}
            >
              <PlusCircle size={19} />
              <span>Add Journey</span>
            </button>

            <NavigationItem
              page="routes"
              icon={<Route size={19} />}
            >
              My Routes
            </NavigationItem>

            <NavigationItem
              page="analytics"
              icon={<ChartNoAxesCombined size={19} />}
            >
              Analytics
            </NavigationItem>

            <NavigationItem
              page="history"
              icon={<CalendarDays size={19} />}
            >
              Journey History
            </NavigationItem>

            <NavigationItem
              page="settings"
              icon={<SettingsIcon size={19} />}
            >
              Settings
            </NavigationItem>

            <NavigationItem
              page="account"
              icon={<UserRound size={19} />}
            >
              My Account
            </NavigationItem>

          </nav>
        </div>

        <div className="sidebar-footer">
          <p>DailyMiles</p>
          <span>Track your everyday journeys.</span>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* TOP HEADER */}
        <header className="topbar">

          <div className="page-title">
            <h1>
              {activePage === "dashboard" && "Dashboard"}
              {activePage === "routes" && "My Routes"}
              {activePage === "history" && "Journey History"}
              {activePage === "analytics" && "Analytics"}
              {activePage === "settings" && "Settings"}
              {activePage === "account" && "My Account"}
            </h1>

            <p>
              {activePage === "dashboard" &&
                "Your travel overview at a glance."}

              {activePage === "routes" &&
                "Explore your frequently travelled routes."}

              {activePage === "history" &&
                "View and manage your past journeys."}

              {activePage === "analytics" &&
                "Understand your travel patterns."}

              {activePage === "settings" &&
                "Manage your DailyMiles preferences."}

              {activePage === "account" &&
                "Manage your profile and account status."}
            </p>
          </div>

          <div className="account-controls">
            <span className="user-greeting">
              Welcome, {currentUser.name}
            </span>

            <button
              className="logout-button"
              onClick={handleLogout}
              type="button"
            >
              <LogOut size={17} />
              <span>Logout</span>
            </button>

            <button
              className="primary-button"
              onClick={() => setShowAddJourney(true)}
              type="button"
            >
              <PlusCircle size={18} />
              Add Journey
            </button>
          </div>

        </header>

        {/* DASHBOARD PAGE */}
        {activePage === "dashboard" && (
          <div className="dashboard-page">

            <section className="welcome-section">
              <div>
                <h2>Welcome back, {currentUser.name}!</h2>
                <p>Here's what's happening with your journeys.</p>
              </div>

              <div className="welcome-date">
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric"
                })}
              </div>
            </section>

            {/* STATISTICS */}
            <section className="stats-grid">

              <div className="stat-card">
                <div className="stat-icon purple">
                  <Route size={21} />
                </div>

                <div>
                  <p>Total Journeys</p>
                  <h2>{totalJourneys}</h2>
                  <span>Journeys recorded</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">
                  <Wallet size={21} />
                </div>

                <div>
                  <p>Monthly Spending</p>
                  <h2>{formatCurrency(monthlySpending)}</h2>
                  <span>Current month</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon blue">
                  <Clock size={21} />
                </div>

                <div>
                  <p>Average Duration</p>
                  <h2>{averageDuration} min</h2>
                  <span>Per journey</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">
                  <Bus size={21} />
                </div>

                <div>
                  <p>Most Used Mode</p>
                  <h2>{formatMode(mostUsedMode)}</h2>
                  <span>Your preferred transport</span>
                </div>
              </div>

            </section>

            {/* CHARTS */}
            <section className="content-grid">

              {/* MONTHLY SPENDING */}
              <div className="panel spending-panel">

                <div className="panel-heading">
                  <div>
                    <h3>Monthly Spending</h3>
                    <p>Your travel expenses over time</p>
                  </div>

                  <Wallet size={21} />
                </div>

                {monthlyData.length > 0 ? (
                  <div className="monthly-chart">

                    {monthlyData.map((item, index) => {
                      const amount = Number(
                        item.spending ??
                        item.total_spending ??
                        item.total ??
                        0
                      );

                      const highest = Math.max(
                        ...monthlyData.map((entry) =>
                          Number(
                            entry.spending ??
                            entry.total_spending ??
                            entry.total ??
                            0
                          )
                        ),
                        1
                      );

                      return (
                        <div
                          className="chart-column"
                          key={index}
                        >
                          <span className="chart-value">
                            {formatCurrency(amount)}
                          </span>

                          <div className="chart-bar-container">
                            <div
                              className="chart-bar"
                              style={{
                                height: `${Math.max(
                                  (amount / highest) * 100,
                                  3
                                )}%`
                              }}
                            ></div>
                          </div>

                          <span className="chart-label">
                            {item.month ||
                              item.label ||
                              item.period ||
                              ""}
                          </span>
                        </div>
                      );
                    })}

                  </div>
                ) : (
                  <div className="chart-empty">
                    <ChartNoAxesCombined size={35} />
                    <p>Monthly spending data will appear here.</p>
                  </div>
                )}

              </div>

              {/* TRANSPORT BREAKDOWN */}
              <div className="panel transport-panel">

                <div className="panel-heading">
                  <div>
                    <h3>Transport Breakdown</h3>
                    <p>How you travel</p>
                  </div>

                  <Route size={21} />
                </div>

                {transportData.length > 0 ? (
                  <div className="transport-list">

                    {transportData.map((item, index) => {
                      const mode =
                        item.transport_mode ||
                        item.mode ||
                        "Other";

                      const count = Number(
                        item.count ?? item.total ?? 0
                      );

                      return (
                        <div
                          className="transport-item"
                          key={index}
                        >
                          <div className="transport-item-icon">
                            {getTransportIcon(mode)}
                          </div>

                          <div className="transport-item-info">

                            <div className="transport-item-heading">
                              <span>{formatMode(mode)}</span>
                              <strong>{count} trips</strong>
                            </div>

                            <div className="transport-progress">
                              <div
                                style={{
                                  width: `${
                                    totalJourneys > 0
                                      ? Math.min(
                                          (count / totalJourneys) * 100,
                                          100
                                        )
                                      : 0
                                  }%`
                                }}
                              ></div>
                            </div>

                          </div>
                        </div>
                      );
                    })}

                  </div>
                ) : (
                  <div className="chart-empty">
                    <Bus size={35} />
                    <p>Transport details will appear here.</p>
                  </div>
                )}

              </div>

            </section>

            {/* RECENT JOURNEYS */}
            <section className="panel recent-panel">

              <div className="panel-heading">
                <div>
                  <h3>Recent Journeys</h3>
                  <p>Your latest travel activity</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActivePage("history")}
                  type="button"
                >
                  View all <ArrowUpRight size={16} />
                </button>
              </div>

              {recentJourneys.length > 0 ? (
                <div className="recent-journeys-list">

                  {recentJourneys.map((journey) => (
                    <div
                      className="recent-journey-item"
                      key={journey.id}
                    >

                      <div className="recent-journey-icon">
                        {getTransportIcon(journey.transport_mode)}
                      </div>

                      <div className="recent-journey-route">
                        <strong>
                          {journey.start_location} → {journey.destination}
                        </strong>

                        <span>
                          {formatDate(journey.journey_date)} ·{" "}
                          {formatMode(journey.transport_mode)}
                        </span>
                      </div>

                      <div className="recent-journey-cost">
                        <strong>
                          {formatCurrency(journey.cost)}
                        </strong>

                        <span>{journey.duration} min</span>
                      </div>

                    </div>
                  ))}

                </div>
              ) : (
                <div className="empty-state">
                  <MapPin size={35} />
                  <h3>No journeys yet</h3>
                  <p>Add your first journey to see it here.</p>

                  <button
                    className="primary-button"
                    onClick={() => setShowAddJourney(true)}
                    type="button"
                  >
                    <PlusCircle size={17} />
                    Add Journey
                  </button>
                </div>
              )}

            </section>

          </div>
        )}

        {/* MY ROUTES PAGE */}
        {activePage === "routes" && (
          <Routes />
        )}

        {/* JOURNEY HISTORY PAGE */}
        {activePage === "history" && (
          <History />
        )}

        {/* ANALYTICS PAGE */}
        {activePage === "analytics" && (
          <Analytics />
        )}

        {/* SETTINGS PAGE */}
        {activePage === "settings" && (
          <SettingsPage
            theme={theme}
            onThemeChange={setTheme}
          />
        )}

        {/* MY ACCOUNT PAGE */}
        {activePage === "account" && (
          <Account
            user={currentUser}
            onLogout={handleLogout}
            onUserUpdated={handleUserUpdated}
          />
        )}

        {/* FOOTER */}
        <footer className="app-footer">
          <p>DailyMiles</p>
        </footer>

      </main>

      {/* ADD JOURNEY MODAL */}
      {showAddJourney && (
        <AddJourney
          onClose={() => setShowAddJourney(false)}
          onSaved={async () => {
            setShowAddJourney(false);
            await refreshDashboard();
          }}
        />
      )}

    </div>
  );
}

export default App;
