
import math
import os
from datetime import date
from pathlib import Path
from functools import wraps

from flask import Flask, request, jsonify, session
from flask_cors import CORS
from flask_session import Session

from database import get_db_connection, initialize_database
from auth import auth_bp
from analytics import analytics_bp


app = Flask(__name__)


# --------------------------------------------------
# SESSION CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
SESSION_DIR = BASE_DIR / "flask_session"
SESSION_DIR.mkdir(exist_ok=True)

IS_PRODUCTION = os.environ.get("RENDER") == "true"

SECRET_KEY = os.environ.get("DAILYMILES_SECRET_KEY")

if IS_PRODUCTION and not SECRET_KEY:
    raise RuntimeError(
        "DAILYMILES_SECRET_KEY must be configured."
    )

app.config["SECRET_KEY"] = SECRET_KEY or (
    "daily-miles-local-development-key-change-before-deployment"
)

app.config["SESSION_TYPE"] = "filesystem"
app.config["SESSION_FILE_DIR"] = str(SESSION_DIR)
app.config["SESSION_PERMANENT"] = False
app.config["SESSION_USE_SIGNER"] = True

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = (
    "None" if IS_PRODUCTION else "Lax"
)
app.config["SESSION_COOKIE_SECURE"] = IS_PRODUCTION

Session(app)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

FRONTEND_ORIGIN = os.environ.get(
    "FRONTEND_ORIGIN",
    "http://localhost:5173"
).rstrip("/")

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [FRONTEND_ORIGIN]
        }
    },
    supports_credentials=True,
    allow_headers=[
        "Content-Type",
        "X-Requested-With"
    ],
    methods=[
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ]
)


# --------------------------------------------------
# BLUEPRINT REGISTRATION
# --------------------------------------------------

app.register_blueprint(auth_bp)
app.register_blueprint(analytics_bp)


# --------------------------------------------------
# DATABASE INITIALIZATION
# --------------------------------------------------

# Runs when Gunicorn imports this application.
# Make sure initialize_database() uses CREATE TABLE IF NOT EXISTS
# and does not overwrite existing user data.

initialize_database()


# --------------------------------------------------
# HOMEPAGE
# --------------------------------------------------

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "application": "DailyMiles",
        "message": "DailyMiles backend is running!",
        "status": "success"
    }), 200


# --------------------------------------------------
# REQUEST PROTECTION
# --------------------------------------------------

@app.before_request
def protect_api_requests():

    if request.path.startswith("/api/") and request.method in [
        "POST",
        "PUT",
        "PATCH",
        "DELETE"
    ]:

        if request.headers.get(
            "X-Requested-With"
        ) != "XMLHttpRequest":

            return jsonify({
                "error": "Invalid request."
            }), 403


# --------------------------------------------------
# LOGIN PROTECTION
# --------------------------------------------------

def login_required(function):

    @wraps(function)
    def decorated_function(*args, **kwargs):

        if not session.get("user_id"):

            return jsonify({
                "error": "Please log in to continue."
            }), 401

        return function(*args, **kwargs)

    return decorated_function


# --------------------------------------------------
# JOURNEY CONFIGURATION
# --------------------------------------------------

ALLOWED_MODES = [
    "bus",
    "metro",
    "train",
    "auto",
    "taxi",
    "car",
    "walk",
    "bicycle",
    "ferry",
    "other"
]

ALLOWED_FIELDS = [
    "journey_date",
    "start_location",
    "destination",
    "transport_mode",
    "cost",
    "duration",
    "distance",
    "notes"
]


# --------------------------------------------------
# JOURNEY VALIDATION
# --------------------------------------------------

def validate_journey(data, partial=False):

    if not isinstance(data, dict):
        return None, "Invalid journey data."

    cleaned_data = {}

    required_fields = [
        "journey_date",
        "start_location",
        "destination",
        "transport_mode",
        "cost",
        "duration"
    ]

    if not partial:

        for field in required_fields:

            if field not in data or data[field] in [None, ""]:

                return None, (
                    f"{field.replace('_', ' ').title()} is required."
                )

    for field in ALLOWED_FIELDS:

        if field not in data:
            continue

        value = data[field]

        if field in [
            "journey_date",
            "start_location",
            "destination",
            "transport_mode",
            "notes"
        ]:

            if value is None:

                if field == "notes":
                    cleaned_data[field] = None
                    continue

                return None, (
                    f"Invalid {field.replace('_', ' ')}."
                )

            if not isinstance(value, str):

                return None, (
                    f"{field.replace('_', ' ').title()} must be text."
                )

            value = value.strip()

            if field in ["start_location", "destination"]:

                if not value:

                    return None, (
                        f"{field.replace('_', ' ').title()} is required."
                    )

                if len(value) > 150:

                    return None, (
                        f"{field.replace('_', ' ').title()} is too long."
                    )

            if field == "journey_date":

                try:
                    date.fromisoformat(value)

                except ValueError:
                    return None, "Please provide a valid journey date."

            if field == "transport_mode":

                value = value.lower()

                if value not in ALLOWED_MODES:
                    return None, "Please select a valid transport mode."

            if field == "notes" and len(value) > 1000:

                return None, "Notes must be 1000 characters or fewer."

            cleaned_data[field] = value

        elif field in ["cost", "duration", "distance"]:

            if value is None or value == "":

                if field == "distance":
                    cleaned_data[field] = None
                    continue

                return None, f"{field.title()} is required."

            if isinstance(value, bool):
                return None, f"Invalid {field} value."

            try:
                number = float(value)

            except (TypeError, ValueError):
                return None, f"{field.title()} must be a number."

            if not math.isfinite(number):
                return None, f"Invalid {field} value."

            if field == "cost" and number < 0:
                return None, "Cost cannot be negative."

            if field == "duration" and number <= 0:
                return None, "Duration must be greater than zero."

            if field == "distance" and number < 0:
                return None, "Distance cannot be negative."

            cleaned_data[field] = number

    if partial and not cleaned_data:
        return None, "No valid fields were provided for updating."

    return cleaned_data, None


# --------------------------------------------------
# CONVERT DATABASE ROW TO JSON
# --------------------------------------------------

def journey_to_dict(journey):

    return {
        "id": journey["id"],
        "journey_date": journey["journey_date"],
        "start_location": journey["start_location"],
        "destination": journey["destination"],
        "transport_mode": journey["transport_mode"],
        "cost": journey["cost"],
        "duration": journey["duration"],
        "distance": journey["distance"],
        "notes": journey["notes"],
        "created_at": journey["created_at"],
        "updated_at": journey["updated_at"]
    }


# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------

@app.route("/api/health", methods=["GET"])
def health_check():

    return jsonify({
        "status": "success",
        "message": "DailyMiles backend is running!"
    }), 200


# --------------------------------------------------
# CREATE JOURNEY
# --------------------------------------------------

@app.route("/api/journeys", methods=["POST"])
@login_required
def create_journey():

    data = request.get_json(silent=True) or {}

    cleaned_data, error = validate_journey(data)

    if error:
        return jsonify({"error": error}), 400

    connection = get_db_connection()

    try:

        cursor = connection.execute(
            """
            INSERT INTO journeys (
                journey_date,
                start_location,
                destination,
                transport_mode,
                cost,
                duration,
                distance,
                notes,
                user_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                cleaned_data["journey_date"],
                cleaned_data["start_location"],
                cleaned_data["destination"],
                cleaned_data["transport_mode"],
                cleaned_data["cost"],
                cleaned_data["duration"],
                cleaned_data.get("distance"),
                cleaned_data.get("notes", ""),
                session["user_id"]
            )
        )

        connection.commit()

        journey = connection.execute(
            """
            SELECT *
            FROM journeys
            WHERE id = ? AND user_id = ?
            """,
            (cursor.lastrowid, session["user_id"])
        ).fetchone()

        return jsonify({
            "message": "Journey added successfully.",
            "journey": journey_to_dict(journey)
        }), 201

    except Exception:

        connection.rollback()

        return jsonify({
            "error": "Unable to add journey."
        }), 500

    finally:
        connection.close()


# --------------------------------------------------
# GET ALL JOURNEYS
# --------------------------------------------------

@app.route("/api/journeys", methods=["GET"])
@login_required
def get_journeys():

    connection = get_db_connection()

    try:

        query = """
            SELECT *
            FROM journeys
            WHERE user_id = ?
        """

        parameters = [session["user_id"]]

        mode = request.args.get("mode")
        start_date = request.args.get("start_date")
        end_date = request.args.get("end_date")
        route = request.args.get("route")

        if mode:
            query += " AND transport_mode = ?"
            parameters.append(mode.lower())

        if start_date:
            query += " AND journey_date >= ?"
            parameters.append(start_date)

        if end_date:
            query += " AND journey_date <= ?"
            parameters.append(end_date)

        if route:

            query += """
                AND (
                    start_location LIKE ?
                    OR destination LIKE ?
                )
            """

            search_route = f"%{route}%"
            parameters.extend([search_route, search_route])

        query += " ORDER BY journey_date DESC, id DESC"

        journeys = connection.execute(
            query,
            parameters
        ).fetchall()

        return jsonify({
            "count": len(journeys),
            "journeys": [
                journey_to_dict(journey)
                for journey in journeys
            ]
        }), 200

    finally:
        connection.close()


# --------------------------------------------------
# GET ONE JOURNEY
# --------------------------------------------------

@app.route("/api/journeys/<int:journey_id>", methods=["GET"])
@login_required
def get_journey(journey_id):

    connection = get_db_connection()

    try:

        journey = connection.execute(
            """
            SELECT *
            FROM journeys
            WHERE id = ? AND user_id = ?
            """,
            (journey_id, session["user_id"])
        ).fetchone()

        if not journey:

            return jsonify({
                "error": "Journey not found."
            }), 404

        return jsonify({
            "journey": journey_to_dict(journey)
        }), 200

    finally:
        connection.close()


# --------------------------------------------------
# UPDATE JOURNEY
# --------------------------------------------------

@app.route("/api/journeys/<int:journey_id>", methods=["PUT"])
@login_required
def update_journey(journey_id):

    data = request.get_json(silent=True) or {}

    cleaned_data, error = validate_journey(
        data,
        partial=True
    )

    if error:
        return jsonify({"error": error}), 400

    connection = get_db_connection()

    try:

        existing = connection.execute(
            """
            SELECT id
            FROM journeys
            WHERE id = ? AND user_id = ?
            """,
            (journey_id, session["user_id"])
        ).fetchone()

        if not existing:

            return jsonify({
                "error": "Journey not found."
            }), 404

        update_fields = list(cleaned_data.keys())

        assignments = ", ".join(
            f"{field} = ?" for field in update_fields
        )

        values = [
            cleaned_data[field]
            for field in update_fields
        ]

        query = f"""
            UPDATE journeys
            SET {assignments},
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND user_id = ?
        """

        values.extend([
            journey_id,
            session["user_id"]
        ])

        connection.execute(query, values)
        connection.commit()

        updated_journey = connection.execute(
            """
            SELECT *
            FROM journeys
            WHERE id = ? AND user_id = ?
            """,
            (journey_id, session["user_id"])
        ).fetchone()

        return jsonify({
            "message": "Journey updated successfully.",
            "journey": journey_to_dict(updated_journey)
        }), 200

    except Exception:

        connection.rollback()

        return jsonify({
            "error": "Unable to update journey."
        }), 500

    finally:
        connection.close()


# --------------------------------------------------
# DELETE JOURNEY
# --------------------------------------------------

@app.route("/api/journeys/<int:journey_id>", methods=["DELETE"])
@login_required
def delete_journey(journey_id):

    connection = get_db_connection()

    try:

        cursor = connection.execute(
            """
            DELETE FROM journeys
            WHERE id = ? AND user_id = ?
            """,
            (journey_id, session["user_id"])
        )

        connection.commit()

        if cursor.rowcount == 0:

            return jsonify({
                "error": "Journey not found."
            }), 404

        return jsonify({
            "message": "Journey deleted successfully."
        }), 200

    except Exception:

        connection.rollback()

        return jsonify({
            "error": "Unable to delete journey."
        }), 500

    finally:
        connection.close()


# --------------------------------------------------
# START APPLICATION
# --------------------------------------------------

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
