
from flask import Blueprint, jsonify, request, session
from functools import wraps
from database import get_db_connection
from datetime import date, datetime
import calendar


analytics_bp = Blueprint(
    "analytics",
    __name__,
    url_prefix="/api/analytics"
)


# --------------------------------------------------
# LOGIN PROTECTION
# --------------------------------------------------

def login_required(function):

    @wraps(function)
    def decorated_function(*args, **kwargs):

        if not session.get("user_id"):
            return jsonify({
                "error": "Please log in to view your analytics."
            }), 401

        return function(*args, **kwargs)

    return decorated_function


# --------------------------------------------------
# HELPER FUNCTIONS
# --------------------------------------------------

def get_current_month():
    return date.today().strftime("%Y-%m")


def validate_month(month):
    try:
        datetime.strptime(month, "%Y-%m")
        return True
    except (ValueError, TypeError):
        return False


# 1. Dashboard overview
@analytics_bp.route("/overview", methods=["GET"])
@login_required
def overview():

    user_id = session["user_id"]
    month = request.args.get("month", get_current_month())

    if not validate_month(month):
        return jsonify({
            "error": "Month must use YYYY-MM format."
        }), 400

    connection = get_db_connection()

    try:
        total = connection.execute("""
            SELECT
                COUNT(*) AS total_journeys,
                COALESCE(SUM(cost), 0) AS total_spending,
                COALESCE(AVG(duration), 0) AS average_duration,
                COALESCE(SUM(distance), 0) AS total_distance
            FROM journeys
            WHERE user_id = ?
        """, (user_id,)).fetchone()

        monthly = connection.execute("""
            SELECT
                COUNT(*) AS monthly_journeys,
                COALESCE(SUM(cost), 0) AS monthly_spending,
                COALESCE(AVG(duration), 0) AS monthly_average_duration
            FROM journeys
            WHERE user_id = ?
            AND substr(journey_date, 1, 7) = ?
        """, (user_id, month)).fetchone()

        most_used = connection.execute("""
            SELECT
                transport_mode,
                COUNT(*) AS trip_count
            FROM journeys
            WHERE user_id = ?
            GROUP BY transport_mode
            ORDER BY trip_count DESC, transport_mode ASC
            LIMIT 1
        """, (user_id,)).fetchone()

        transport_rows = connection.execute("""
            SELECT
                transport_mode,
                COUNT(*) AS count,
                SUM(cost) AS total_spending
            FROM journeys
            WHERE user_id = ?
            GROUP BY transport_mode
            ORDER BY count DESC, transport_mode ASC
        """, (user_id,)).fetchall()

        fastest = connection.execute("""
            SELECT
                start_location,
                destination,
                AVG(duration) AS average_duration,
                COUNT(*) AS trip_count
            FROM journeys
            WHERE user_id = ?
            GROUP BY LOWER(start_location), LOWER(destination)
            HAVING COUNT(*) >= 1
            ORDER BY average_duration ASC
            LIMIT 1
        """, (user_id,)).fetchone()

        cheapest = connection.execute("""
            SELECT
                start_location,
                destination,
                AVG(cost) AS average_cost,
                COUNT(*) AS trip_count
            FROM journeys
            WHERE user_id = ?
            GROUP BY LOWER(start_location), LOWER(destination)
            HAVING COUNT(*) >= 1
            ORDER BY average_cost ASC
            LIMIT 1
        """, (user_id,)).fetchone()

        return jsonify({
            "status": "success",
            "month": month,
            "overview": dict(total),
            "monthly": dict(monthly),
            "most_used_mode": dict(most_used) if most_used else None,
            "transport_breakdown": [
                dict(row) for row in transport_rows
            ],
            "fastest_route": dict(fastest) if fastest else None,
            "cheapest_route": dict(cheapest) if cheapest else None
        }), 200

    finally:
        connection.close()


# 2. Monthly spending for the last six months
@analytics_bp.route("/monthly", methods=["GET"])
@login_required
def monthly_spending():

    user_id = session["user_id"]

    today = date.today()
    months = []

    for offset in range(5, -1, -1):
        year = today.year
        month = today.month - offset

        while month <= 0:
            month += 12
            year -= 1

        months.append(f"{year:04d}-{month:02d}")

    connection = get_db_connection()

    try:
        rows = connection.execute("""
            SELECT
                substr(journey_date, 1, 7) AS month,
                SUM(cost) AS spending,
                COUNT(*) AS journeys
            FROM journeys
            WHERE user_id = ?
            AND substr(journey_date, 1, 7) BETWEEN ? AND ?
            GROUP BY substr(journey_date, 1, 7)
        """, (user_id, months[0], months[-1])).fetchall()

        results = {
            row["month"]: {
                "spending": row["spending"],
                "journeys": row["journeys"]
            }
            for row in rows
        }

        return jsonify({
            "status": "success",
            "monthly_spending": [
                {
                    "month": month,
                    "label": calendar.month_abbr[int(month[5:7])],
                    "spending": results.get(month, {}).get("spending", 0),
                    "journeys": results.get(month, {}).get("journeys", 0)
                }
                for month in months
            ]
        }), 200

    finally:
        connection.close()


# 3. Transport mode spending breakdown
@analytics_bp.route("/modes", methods=["GET"])
@login_required
def mode_breakdown():

    user_id = session["user_id"]
    month = request.args.get("month", get_current_month())

    if not validate_month(month):
        return jsonify({
            "error": "Month must use YYYY-MM format."
        }), 400

    connection = get_db_connection()

    try:
        rows = connection.execute("""
            SELECT
                transport_mode,
                COUNT(*) AS trip_count,
                SUM(cost) AS total_spending,
                AVG(cost) AS average_cost,
                AVG(duration) AS average_duration
            FROM journeys
            WHERE user_id = ?
            AND substr(journey_date, 1, 7) = ?
            GROUP BY transport_mode
            ORDER BY total_spending DESC
        """, (user_id, month)).fetchall()

        return jsonify({
            "status": "success",
            "month": month,
            "transport_breakdown": [
                dict(row) for row in rows
            ]
        }), 200

    finally:
        connection.close()


# 4. Route comparisons
@analytics_bp.route("/routes", methods=["GET"])
@login_required
def route_comparison():

    user_id = session["user_id"]

    connection = get_db_connection()

    try:
        rows = connection.execute("""
            SELECT
                start_location,
                destination,
                COUNT(*) AS trip_count,
                AVG(cost) AS average_cost,
                AVG(duration) AS average_duration,
                MIN(cost) AS lowest_cost,
                MIN(duration) AS shortest_duration
            FROM journeys
            WHERE user_id = ?
            GROUP BY LOWER(start_location), LOWER(destination)
            ORDER BY trip_count DESC
        """, (user_id,)).fetchall()

        routes = [dict(row) for row in rows]

        fastest = min(
            routes,
            key=lambda route: route["average_duration"]
        ) if routes else None

        cheapest = min(
            routes,
            key=lambda route: route["average_cost"]
        ) if routes else None

        return jsonify({
            "status": "success",
            "total_routes": len(routes),
            "routes": routes,
            "fastest_route": fastest,
            "cheapest_route": cheapest
        }), 200

    finally:
        connection.close()


# 5. Weekday travel patterns
@analytics_bp.route("/weekdays", methods=["GET"])
@login_required
def weekday_analysis():

    user_id = session["user_id"]
    month = request.args.get("month")

    if month and not validate_month(month):
        return jsonify({
            "error": "Month must use YYYY-MM format."
        }), 400

    connection = get_db_connection()

    try:
        query = """
            SELECT
                CAST(strftime('%w', journey_date) AS INTEGER)
                    AS weekday_number,
                COUNT(*) AS trip_count,
                AVG(duration) AS average_duration,
                AVG(cost) AS average_cost
            FROM journeys
            WHERE user_id = ?
        """

        parameters = [user_id]

        if month:
            query += " AND substr(journey_date, 1, 7) = ?"
            parameters.append(month)

        query += """
            GROUP BY weekday_number
            ORDER BY weekday_number
        """

        rows = connection.execute(
            query,
            parameters
        ).fetchall()

        weekday_names = [
            "Sunday", "Monday", "Tuesday", "Wednesday",
            "Thursday", "Friday", "Saturday"
        ]

        results = [
            {
                "weekday": weekday_names[row["weekday_number"]],
                "trip_count": row["trip_count"],
                "average_duration": round(row["average_duration"], 2),
                "average_cost": round(row["average_cost"], 2)
            }
            for row in rows
        ]

        return jsonify({
            "status": "success",
            "weekday_analysis": results
        }), 200

    finally:
        connection.close()
