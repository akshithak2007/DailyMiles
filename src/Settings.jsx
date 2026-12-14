import { useEffect, useState } from "react";
import {
  User,
  Wallet,
  Bus,
  Info,
  Save,
  Palette
} from "lucide-react";
import "./Settings.css";

function getSavedSettings() {
  try {
    return JSON.parse(localStorage.getItem("dailymilesSettings")) || {};
  } catch {
    return {};
  }
}

function SettingsPage({ theme, onThemeChange }) {
  const [profileName, setProfileName] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [defaultMode, setDefaultMode] = useState("bus");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const settings = getSavedSettings();

    setProfileName(settings.profileName || "");
    setCurrency(settings.currency || "INR");
    setDefaultMode(settings.defaultMode || "bus");
  }, []);

  const handleSave = () => {
    const settings = {
      ...getSavedSettings(),
      profileName,
      currency,
      defaultMode,
      theme
    };

    localStorage.setItem(
      "dailymilesSettings",
      JSON.stringify(settings)
    );

    setSaved(true);
  };

  const handleThemeChange = (event) => {
    onThemeChange(event.target.value);
    setSaved(false);
  };

  return (
    <div className="settings-page">
      <div className="settings-header">
        <h1>Settings</h1>
        <p>Manage your DailyMiles preferences.</p>
      </div>

      <div className="settings-card">
        <div className="settings-section-title">
          <Palette size={21} />
          <div>
            <h2>Appearance</h2>
            <p>Choose how DailyMiles looks on your device.</p>
          </div>
        </div>

        <label htmlFor="theme-select">Display Theme</label>
        <select
          id="theme-select"
          value={theme}
          onChange={handleThemeChange}
        >
          <option value="light">Light Mode</option>
          <option value="dark">Dark Mode</option>
          <option value="system">System Default</option>
        </select>

        <p className="settings-help-text">
          System Default automatically follows your computer's
          light or dark appearance.
        </p>
      </div>

      <div className="settings-card">
        <div className="settings-section-title">
          <User size={21} />
          <div>
            <h2>Profile Preferences</h2>
            <p>Personalize your DailyMiles experience.</p>
          </div>
        </div>

        <label htmlFor="profile-name">Display Name</label>
        <input
          id="profile-name"
          type="text"
          placeholder="Enter your name"
          value={profileName}
          onChange={(e) => {
            setProfileName(e.target.value);
            setSaved(false);
          }}
        />
      </div>

      <div className="settings-card">
        <div className="settings-section-title">
          <Wallet size={21} />
          <div>
            <h2>Currency Settings</h2>
            <p>Choose your preferred currency.</p>
          </div>
        </div>

        <label htmlFor="currency-select">Currency</label>
        <select
          id="currency-select"
          value={currency}
          onChange={(e) => {
            setCurrency(e.target.value);
            setSaved(false);
          }}
        >
          <option value="INR">Indian Rupee (₹ INR)</option>
          <option value="USD">US Dollar ($ USD)</option>
          <option value="EUR">Euro (€ EUR)</option>
        </select>
      </div>

      <div className="settings-card">
        <div className="settings-section-title">
          <Bus size={21} />
          <div>
            <h2>Travel Preferences</h2>
            <p>Set your most commonly used transport mode.</p>
          </div>
        </div>

        <label htmlFor="transport-select">
          Default Transport Mode
        </label>
        <select
          id="transport-select"
          value={defaultMode}
          onChange={(e) => {
            setDefaultMode(e.target.value);
            setSaved(false);
          }}
        >
          <option value="bus">Bus</option>
          <option value="train">Train</option>
          <option value="metro">Metro</option>
          <option value="auto">Auto</option>
          <option value="car">Car</option>
          <option value="bike">Bike</option>
          <option value="walk">Walking</option>
        </select>
      </div>

      <div className="settings-card about-card">
        <div className="settings-section-title">
          <Info size={21} />
          <div>
            <h2>About DailyMiles</h2>
            <p>Your personal journey tracking companion.</p>
          </div>
        </div>

        <p className="about-description">
          DailyMiles helps you track daily journeys,
          monitor transportation expenses, compare routes,
          and understand your travel patterns.
        </p>

        <span className="version-text">
          DailyMiles · Version 1.0
        </span>
      </div>

      <div className="settings-save-area">
        {saved && (
          <span className="save-success">
            Settings saved successfully!
          </span>
        )}

        <button onClick={handleSave}>
          <Save size={17} />
          Save Settings
        </button>
      </div>
    </div>
  );
}

export default SettingsPage;