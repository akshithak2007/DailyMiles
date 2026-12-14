
import { useEffect, useState } from "react";

import {
  UserRound,
  Mail,
  ShieldCheck,
  CircleUserRound,
  LogOut,
  Save,
  Info,
  Pencil,
  X,
  Eye,
  EyeOff,
  LockKeyhole,
  CheckCircle
} from "lucide-react";

import {
  updateUserProfile,
  updateUserStatus,
  changeUserPassword
} from "./api";

import "./Account.css";

const STATUS_OPTIONS = [
  { value: "Available", label: "Available" },
  { value: "Busy", label: "Busy" },
  { value: "Away", label: "Away" },
  { value: "Do Not Disturb", label: "Do not disturb" }
];

function Account({ user, onLogout, onUserUpdated }) {
  const storageKey = `dailymilesAccount_${user?.id ?? user?.email ?? "user"}`;

  const [status, setStatus] = useState(user?.status || "Available");
  const [statusMessage, setStatusMessage] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const [statusLoading, setStatusLoading] = useState(false);

  const [editingProfile, setEditingProfile] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  // Password states
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    setName(user?.name || "");
    setEmail(user?.email || "");
  }, [user?.name, user?.email]);

  useEffect(() => {
    setStatus(user?.status || "Available");
  }, [user?.status]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey)) || {};
      setStatusMessage(saved.statusMessage || "");
    } catch {
      setStatusMessage("");
    }
  }, [storageKey]);

  // Save account status
  const saveStatus = async (event) => {
    event.preventDefault();

    setSavedMessage("");
    setStatusLoading(true);

    try {
      const result = await updateUserStatus(status);
      const updatedStatus = result.status || status;

      setStatus(updatedStatus);

      onUserUpdated?.({
        ...user,
        status: updatedStatus
      });

      localStorage.setItem(
        storageKey,
        JSON.stringify({
          statusMessage: statusMessage.trim()
        })
      );

      setSavedMessage("Your status has been saved to your account.");
    } catch (error) {
      setSavedMessage(
        error.message || "Unable to save your status. Please try again."
      );
    } finally {
      setStatusLoading(false);
    }
  };

  // Save profile changes
  const saveProfile = async (event) => {
    event.preventDefault();

    setProfileError("");
    setProfileMessage("");

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName || !trimmedEmail) {
      setProfileError("Please enter both your name and email address.");
      return;
    }

    if (trimmedName.length > 80) {
      setProfileError("Your name must be 80 characters or fewer.");
      return;
    }

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      setProfileError("Please enter a valid email address.");
      return;
    }

    setProfileLoading(true);

    try {
      const result = await updateUserProfile({
        name: trimmedName,
        email: trimmedEmail
      });

      onUserUpdated?.(result.user);

      setName(result.user.name);
      setEmail(result.user.email);
      setEditingProfile(false);
      setProfileMessage("Your profile has been updated successfully.");
    } catch (error) {
      setProfileError(error.message || "Unable to update your profile.");
    } finally {
      setProfileLoading(false);
    }
  };

  const cancelEditing = () => {
    setName(user?.name || "");
    setEmail(user?.email || "");
    setProfileError("");
    setProfileMessage("");
    setEditingProfile(false);
  };

  // Change password
  const savePassword = async (event) => {
    event.preventDefault();

    setPasswordError("");
    setPasswordMessage("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("Your new password must contain at least 8 characters.");
      return;
    }

    if (newPassword.length > 128) {
      setPasswordError("Your new password is too long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "Your new password must be different from your current password."
      );
      return;
    }

    setPasswordLoading(true);

    try {
      const result = await changeUserPassword({
        current_password: currentPassword,
        new_password: newPassword
      });

      setPasswordMessage(
        result.message || "Your password has been changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
    } catch (error) {
      setPasswordError(
        error.message || "Unable to change your password. Please try again."
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const initials = (user?.name || "User")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="account-page">

      {/* PROFILE CARD */}
      <section className="account-profile-card">
        <div className="account-avatar">{initials || "U"}</div>

        <div className="account-profile-info">
          <p className="account-eyebrow">YOUR PROFILE</p>
          <h2>{user?.name || "DailyMiles user"}</h2>
          <p>{user?.email || "Email unavailable"}</p>

          <span className="account-member-label">
            <ShieldCheck size={15} />
            DailyMiles account
          </span>
        </div>
      </section>

      {/* PROFILE INFORMATION */}
      <section className="account-section">
        <div className="account-section-heading">
          <div className="account-section-icon">
            <CircleUserRound size={20} />
          </div>

          <div>
            <h3>Profile information</h3>
            <p>View and update your account details.</p>
          </div>

          {!editingProfile && (
            <button
              className="primary-button"
              type="button"
              onClick={() => {
                setProfileMessage("");
                setProfileError("");
                setEditingProfile(true);
              }}
            >
              <Pencil size={16} />
              Edit profile
            </button>
          )}
        </div>

        {editingProfile ? (
          <form className="account-status-form" onSubmit={saveProfile}>
            <label htmlFor="account-name">Full name</label>

            <input
              id="account-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              required
            />

            <label htmlFor="account-email">Email address</label>

            <input
              id="account-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              required
            />

            {profileError && (
              <p className="account-save-message" role="alert">
                {profileError}
              </p>
            )}

            <div className="account-form-bottom">
              <button
                className="account-signout-button"
                type="button"
                onClick={cancelEditing}
                disabled={profileLoading}
              >
                <X size={16} />
                Cancel
              </button>

              <button
                className="primary-button"
                type="submit"
                disabled={profileLoading}
              >
                <Save size={17} />
                {profileLoading ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="account-detail-list">
              <div className="account-detail-row">
                <span><UserRound size={17} /> Full name</span>
                <strong>{user?.name || "Not available"}</strong>
              </div>

              <div className="account-detail-row">
                <span><Mail size={17} /> Email address</span>
                <strong>{user?.email || "Not available"}</strong>
              </div>
            </div>

            {profileMessage && (
              <p className="account-save-message" role="status">
                {profileMessage}
              </p>
            )}
          </>
        )}
      </section>

      {/* ACCOUNT STATUS */}
      <section className="account-section">
        <div className="account-section-heading">
          <div className="account-section-icon">
            <Info size={20} />
          </div>

          <div>
            <h3>Set your status</h3>
            <p>Your status is saved to your DailyMiles account.</p>
          </div>
        </div>

        <form className="account-status-form" onSubmit={saveStatus}>
          <label htmlFor="account-status">Status</label>

          <select
            id="account-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setSavedMessage("");
            }}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <label htmlFor="account-status-message">
            Status message <span>(optional)</span>
          </label>

          <textarea
            id="account-status-message"
            value={statusMessage}
            onChange={(event) => {
              setStatusMessage(event.target.value);
              setSavedMessage("");
            }}
            maxLength={120}
            rows={3}
            placeholder="Add a short message..."
          />

          <div className="account-form-bottom">
            <span>{statusMessage.length}/120</span>

            <button
              className="primary-button"
              type="submit"
              disabled={statusLoading}
            >
              <Save size={17} />
              {statusLoading ? "Saving..." : "Save status"}
            </button>
          </div>

          {savedMessage && (
            <p className="account-save-message" role="status">
              {savedMessage}
            </p>
          )}

          <p className="account-status-note">
            Your selected status syncs with your account. The optional
            message is currently stored only on this device.
          </p>
        </form>
      </section>

      {/* SECURITY */}
      <section className="account-section account-security-section">
        <div className="account-section-heading">
          <div className="account-section-icon">
            <ShieldCheck size={20} />
          </div>

          <div>
            <h3>Security and sign-in</h3>
            <p>Keep your account access under control.</p>
          </div>
        </div>

        {/* CHANGE PASSWORD */}
        <form className="account-status-form password-change-form" onSubmit={savePassword}>
          <div className="password-heading">
            <LockKeyhole size={19} />
            <strong>Change password</strong>
          </div>

          <label htmlFor="current-password">Current password</label>

          <div className="password-input-wrapper">
            <input
              id="current-password"
              type={showCurrentPassword ? "text" : "password"}
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                setPasswordError("");
                setPasswordMessage("");
              }}
              autoComplete="current-password"
              placeholder="Enter your current password"
              maxLength={128}
              required
            />

            <button
              type="button"
              className="password-visibility-button"
              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
              aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
            >
              {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <label htmlFor="new-password">New password</label>

          <div className="password-input-wrapper">
            <input
              id="new-password"
              type={showNewPassword ? "text" : "password"}
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                setPasswordError("");
                setPasswordMessage("");
              }}
              autoComplete="new-password"
              placeholder="Enter your new password"
              minLength={8}
              maxLength={128}
              required
            />

            <button
              type="button"
              className="password-visibility-button"
              onClick={() => setShowNewPassword(!showNewPassword)}
              aria-label={showNewPassword ? "Hide new password" : "Show new password"}
            >
              {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <label htmlFor="confirm-password">Confirm new password</label>

          <div className="password-input-wrapper">
            <input
              id="confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setPasswordError("");
                setPasswordMessage("");
              }}
              autoComplete="new-password"
              placeholder="Enter your new password again"
              minLength={8}
              maxLength={128}
              required
            />

            <button
              type="button"
              className="password-visibility-button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? "Hide confirmation" : "Show confirmation"}
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <p className="password-help-text">
            Your new password must contain at least 8 characters.
          </p>

          {passwordError && (
            <p className="account-save-message password-error" role="alert">
              {passwordError}
            </p>
          )}

          {passwordMessage && (
            <p className="account-save-message password-success" role="status">
              <CheckCircle size={16} />
              {passwordMessage}
            </p>
          )}

          <div className="account-form-bottom">
            <span></span>

            <button
              className="primary-button"
              type="submit"
              disabled={passwordLoading}
            >
              <LockKeyhole size={17} />
              {passwordLoading ? "Updating..." : "Update password"}
            </button>
          </div>
        </form>

        {/* SIGN OUT */}
        <div className="account-security-row">
          <div>
            <strong>Sign out</strong>
            <p>Sign out of DailyMiles on this device.</p>
          </div>

          <button
            className="account-signout-button"
            onClick={onLogout}
            type="button"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </section>

    </div>
  );
}

export default Account;
