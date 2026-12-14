
import os
import re
import sqlite3
import secrets
import hashlib
import html

from pathlib import Path
from urllib.parse import urlencode
from datetime import datetime, timedelta, timezone

import resend
from dotenv import load_dotenv

from flask import Blueprint, request, jsonify, session, current_app
from werkzeug.security import generate_password_hash, check_password_hash

from database import get_db_connection


# Load environment variables from backend/.env
load_dotenv(Path(__file__).resolve().parent / ".env")

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

ALLOWED_STATUSES = [
    "Available",
    "Busy",
    "Away",
    "Do Not Disturb"
]


def valid_email(email):
    pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
    return re.match(pattern, email) is not None


def get_valid_status(value):
    if not isinstance(value, str):
        return None

    value = value.strip().lower()

    for status in ALLOWED_STATUSES:
        if status.lower() == value:
            return status

    return None


# SEND PASSWORD RESET EMAIL
def send_password_reset_email(email, reset_token):
    api_key = os.getenv("RESEND_API_KEY")

    if not api_key:
        raise RuntimeError("RESEND_API_KEY is missing from backend/.env")

    resend.api_key = api_key

    frontend_url = os.getenv(
        "FRONTEND_URL",
        "http://localhost:5173"
    ).rstrip("/")

    reset_link = (
        frontend_url
        + "/?"
        + urlencode({"reset_token": reset_token})
    )

    safe_link = html.escape(reset_link, quote=True)

    resend.Emails.send({
        "from": os.getenv(
            "RESEND_FROM_EMAIL",
            "DailyMiles <onboarding@resend.dev>"
        ),
        "to": [email],
        "subject": "Reset your DailyMiles password",
        "html": f"""
            <div style="font-family: Arial, sans-serif;
                        max-width: 600px; margin: auto;
                        padding: 30px; color: #222;">

                <h2>Reset your DailyMiles password</h2>

                <p>
                    We received a request to reset your
                    DailyMiles account password.
                </p>

                <p>
                    Click the button below to choose a new password.
                </p>

                <p style="margin: 30px 0;">
                    <a href="{safe_link}"
                       style="background: #171717;
                              color: white;
                              padding: 14px 24px;
                              text-decoration: none;
                              border-radius: 8px;
                              display: inline-block;">
                        Reset Password
                    </a>
                </p>

                <p>
                    This link expires in 30 minutes and can
                    only be used once.
                </p>

                <p>
                    If you did not request this password reset,
                    you can ignore this email.
                </p>

                <hr>

                <p style="color: #777; font-size: 12px;">
                    DailyMiles Account Security
                </p>
            </div>
        """,
        "text": (
            "Reset your DailyMiles password using this link: "
            + reset_link
            + "\n\nThis link expires in 30 minutes."
        )
    })


# REGISTER
@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({"error": "All fields are required."}), 400

    if len(name) > 80:
        return jsonify({"error": "Name must be 80 characters or fewer."}), 400

    if not valid_email(email) or len(email) > 254:
        return jsonify({"error": "Please enter a valid email address."}), 400

    if not isinstance(password, str) or len(password) < 8:
        return jsonify({
            "error": "Password must contain at least 8 characters."
        }), 400

    if len(password) > 128:
        return jsonify({"error": "Password is too long."}), 400

    connection = get_db_connection()

    try:
        existing_user = connection.execute(
            "SELECT id FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        if existing_user:
            return jsonify({
                "error": "An account with this email already exists."
            }), 409

        user_count = connection.execute(
            "SELECT COUNT(*) AS total FROM users"
        ).fetchone()["total"]

        password_hash = generate_password_hash(password)

        cursor = connection.execute(
            """
            INSERT INTO users (name, email, password_hash)
            VALUES (?, ?, ?)
            """,
            (name, email, password_hash)
        )

        user_id = cursor.lastrowid

        if user_count == 0:
            connection.execute(
                "UPDATE journeys SET user_id = ? WHERE user_id IS NULL",
                (user_id,)
            )

        connection.commit()

        session.clear()
        session["user_id"] = user_id
        session["user_name"] = name

        return jsonify({
            "message": "Account created successfully.",
            "user": {
                "id": user_id,
                "name": name,
                "email": email,
                "status": "Available"
            }
        }), 201

    except Exception:
        connection.rollback()
        current_app.logger.exception("Registration failed.")
        return jsonify({"error": "Unable to create your account."}), 500

    finally:
        connection.close()


# LOGIN
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}

    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    if not isinstance(password, str):
        return jsonify({"error": "Invalid email or password."}), 401

    connection = get_db_connection()

    try:
        user = connection.execute(
            """
            SELECT id, name, email, password_hash, status
            FROM users
            WHERE email = ?
            """,
            (email,)
        ).fetchone()

        if not user or not check_password_hash(
            user["password_hash"], password
        ):
            return jsonify({"error": "Invalid email or password."}), 401

        session.clear()
        session["user_id"] = user["id"]
        session["user_name"] = user["name"]

        return jsonify({
            "message": "Login successful.",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
                "status": user["status"]
            }
        }), 200

    finally:
        connection.close()


# CURRENT USER
@auth_bp.route("/me", methods=["GET"])
def current_user():
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"user": None}), 200

    connection = get_db_connection()

    try:
        user = connection.execute(
            """
            SELECT id, name, email, created_at, status
            FROM users
            WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

        if not user:
            session.clear()
            return jsonify({"user": None}), 200

        return jsonify({
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
                "created_at": user["created_at"],
                "status": user["status"]
            }
        }), 200

    finally:
        connection.close()


# UPDATE PROFILE
@auth_bp.route("/profile", methods=["PUT"])
def update_profile():
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"error": "Please log in first."}), 401

    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()

    if not name or not email:
        return jsonify({"error": "Name and email are required."}), 400

    if len(name) > 80:
        return jsonify({"error": "Name must be 80 characters or fewer."}), 400

    if not valid_email(email) or len(email) > 254:
        return jsonify({"error": "Please enter a valid email address."}), 400

    connection = get_db_connection()

    try:
        connection.execute(
            """
            UPDATE users
            SET name = ?, email = ?
            WHERE id = ?
            """,
            (name, email, user_id)
        )

        connection.commit()

        session["user_name"] = name

        user = connection.execute(
            """
            SELECT id, name, email, status
            FROM users
            WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

        return jsonify({
            "message": "Profile updated successfully.",
            "user": dict(user)
        }), 200

    except sqlite3.IntegrityError:
        connection.rollback()
        return jsonify({
            "error": "That email address is already being used by another account."
        }), 409

    except Exception:
        connection.rollback()
        current_app.logger.exception("Profile update failed.")
        return jsonify({"error": "Unable to update your profile."}), 500

    finally:
        connection.close()


# UPDATE ACCOUNT STATUS
@auth_bp.route("/status", methods=["PUT"])
def update_status():
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"error": "Please log in first."}), 401

    data = request.get_json(silent=True) or {}

    status = get_valid_status(data.get("status"))

    if not status:
        return jsonify({
            "error": "Please select a valid account status.",
            "allowed_statuses": ALLOWED_STATUSES
        }), 400

    connection = get_db_connection()

    try:
        cursor = connection.execute(
            """
            UPDATE users
            SET status = ?
            WHERE id = ?
            """,
            (status, user_id)
        )

        if cursor.rowcount == 0:
            connection.rollback()
            return jsonify({"error": "Account not found."}), 404

        connection.commit()

        return jsonify({
            "message": "Account status updated successfully.",
            "status": status
        }), 200

    except Exception:
        connection.rollback()
        current_app.logger.exception("Status update failed.")
        return jsonify({"error": "Unable to update account status."}), 500

    finally:
        connection.close()


# CHANGE PASSWORD
@auth_bp.route("/change-password", methods=["PUT"])
def change_password():
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"error": "Please log in first."}), 401

    data = request.get_json(silent=True) or {}

    current_password = data.get("current_password", "")
    new_password = data.get("new_password", "")

    if not isinstance(current_password, str) or not isinstance(new_password, str):
        return jsonify({"error": "Invalid password details."}), 400

    if not current_password or not new_password:
        return jsonify({"error": "Both password fields are required."}), 400

    if len(new_password) < 8:
        return jsonify({
            "error": "New password must contain at least 8 characters."
        }), 400

    if len(new_password) > 128:
        return jsonify({"error": "New password is too long."}), 400

    if current_password == new_password:
        return jsonify({
            "error": "Your new password must be different from your current password."
        }), 400

    connection = get_db_connection()

    try:
        user = connection.execute(
            "SELECT password_hash FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

        if not user:
            return jsonify({"error": "Account not found."}), 404

        if not check_password_hash(user["password_hash"], current_password):
            return jsonify({
                "error": "Your current password is incorrect."
            }), 401

        new_password_hash = generate_password_hash(new_password)

        connection.execute(
            """
            UPDATE users
            SET password_hash = ?
            WHERE id = ?
            """,
            (new_password_hash, user_id)
        )

        connection.commit()

        return jsonify({
            "message": "Password changed successfully."
        }), 200

    except Exception:
        connection.rollback()
        current_app.logger.exception("Password change failed.")
        return jsonify({
            "error": "Unable to change your password. Please try again."
        }), 500

    finally:
        connection.close()


# FORGOT PASSWORD
@auth_bp.route("/forgot-password", methods=["POST"])
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()

    response = {
        "message": "A password reset link will be sent to your registered email address."
    }

    if not valid_email(email) or len(email) > 254:
        return jsonify(response), 200

    connection = get_db_connection()

    try:
        user = connection.execute(
            "SELECT id FROM users WHERE email = ?",
            (email,)
        ).fetchone()

        if user:
            connection.execute(
                """
                DELETE FROM password_reset_tokens
                WHERE user_id = ? AND used_at IS NULL
                """,
                (user["id"],)
            )

            reset_token = secrets.token_urlsafe(32)

            token_hash = hashlib.sha256(
                reset_token.encode("utf-8")
            ).hexdigest()

            expires_at = (
                datetime.now(timezone.utc) + timedelta(minutes=30)
            ).isoformat(timespec="seconds")

            connection.execute(
                """
                INSERT INTO password_reset_tokens
                (user_id, token_hash, expires_at)
                VALUES (?, ?, ?)
                """,
                (user["id"], token_hash, expires_at)
            )

            connection.commit()

            try:
                send_password_reset_email(email, reset_token)

                current_app.logger.info(
                    "Password reset email submitted to Resend."
                )

            except Exception:
                current_app.logger.exception(
                    "Password reset email could not be sent."
                )

                # Invalidate the token if email delivery fails.
                connection.execute(
                    """
                    DELETE FROM password_reset_tokens
                    WHERE token_hash = ?
                    """,
                    (token_hash,)
                )
                connection.commit()

        return jsonify(response), 200

    except Exception:
        connection.rollback()
        current_app.logger.exception("Password reset request failed.")
        return jsonify(response), 200

    finally:
        connection.close()


# RESET PASSWORD
@auth_bp.route("/reset-password", methods=["POST"])
def reset_password():
    data = request.get_json(silent=True) or {}

    token = data.get("token", "")
    new_password = data.get("password", "")

    if not isinstance(token, str) or not isinstance(new_password, str):
        return jsonify({"error": "Invalid reset details."}), 400

    if not token or len(token) > 200:
        return jsonify({"error": "Invalid or expired reset link."}), 400

    if len(new_password) < 8:
        return jsonify({
            "error": "Password must contain at least 8 characters."
        }), 400

    if len(new_password) > 128:
        return jsonify({"error": "Password is too long."}), 400

    token_hash = hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()

    current_time = datetime.now(timezone.utc).isoformat(
        timespec="seconds"
    )

    connection = get_db_connection()

    try:
        connection.execute("BEGIN IMMEDIATE")

        reset_record = connection.execute(
            """
            SELECT id, user_id
            FROM password_reset_tokens
            WHERE token_hash = ?
              AND used_at IS NULL
              AND expires_at > ?
            """,
            (token_hash, current_time)
        ).fetchone()

        if not reset_record:
            connection.rollback()
            return jsonify({
                "error": "This reset link is invalid or has expired. Please request another one."
            }), 400

        new_password_hash = generate_password_hash(new_password)

        connection.execute(
            """
            UPDATE users
            SET password_hash = ?
            WHERE id = ?
            """,
            (new_password_hash, reset_record["user_id"])
        )

        connection.execute(
            """
            UPDATE password_reset_tokens
            SET used_at = ?
            WHERE id = ? AND used_at IS NULL
            """,
            (current_time, reset_record["id"])
        )

        connection.execute(
            """
            DELETE FROM password_reset_tokens
            WHERE user_id = ? AND id != ?
            """,
            (reset_record["user_id"], reset_record["id"])
        )

        connection.commit()

        return jsonify({
            "message": "Your password has been reset successfully."
        }), 200

    except Exception:
        connection.rollback()
        current_app.logger.exception("Password reset failed.")

        return jsonify({
            "error": "Unable to reset your password. Please try again."
        }), 500

    finally:
        connection.close()


# LOGOUT
@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()

    return jsonify({
        "message": "Logged out successfully."
    }), 200
