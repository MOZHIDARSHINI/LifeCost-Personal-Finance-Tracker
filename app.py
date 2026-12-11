
from flask import (
    Flask,
    render_template,
    request,
    redirect,
    url_for,
    session,
    jsonify
)

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from database import get_db_connection, init_db

app = Flask(__name__)

app.secret_key = "lifecost_secret_key_change_later"

init_db()


# -------------------------------
# LOGIN CHECK
# -------------------------------

def login_required():
    return "user_id" in session


def api_login_required():
    if not login_required():
        return jsonify({"error": "Please login first."}), 401

    return None


# -------------------------------
# HOME
# -------------------------------

@app.route("/")
def home():
    if not login_required():
        return redirect(url_for("auth"))

    return render_template("index.html")


# -------------------------------
# AUTH PAGE
# -------------------------------

@app.route("/auth")
def auth():
    if login_required():
        return redirect(url_for("home"))

    return render_template("auth.html")


# -------------------------------
# REGISTER
# -------------------------------

@app.route("/register", methods=["POST"])
def register():

    name = request.form.get("name", "").strip()
    email = request.form.get("email", "").strip().lower()
    password = request.form.get("password", "")

    if not name or not email or len(password) < 8:
        return render_template(
            "auth.html",
            error="Please enter valid details. Password must contain at least 8 characters.",
            show_register=True
        )

    hashed_password = generate_password_hash(password)

    conn = get_db_connection()

    try:

        cursor = conn.execute(
            """
            INSERT INTO users (name, email, password)
            VALUES (?, ?, ?)
            """,
            (name, email, hashed_password)
        )

        user_id = cursor.lastrowid

        conn.execute(
            "INSERT INTO settings (user_id) VALUES (?)",
            (user_id,)
        )

        conn.commit()

        session.clear()
        session["user_id"] = user_id
        session["user_name"] = name

        return redirect(url_for("home"))

    except Exception:

        conn.rollback()

        return render_template(
            "auth.html",
            error="This email may already be registered. Try another email.",
            show_register=True
        )

    finally:
        conn.close()


# -------------------------------
# LOGIN
# -------------------------------

@app.route("/login", methods=["POST"])
def login():

    email = request.form.get("email", "").strip().lower()
    password = request.form.get("password", "")

    conn = get_db_connection()

    user = conn.execute(
        "SELECT * FROM users WHERE email = ?",
        (email,)
    ).fetchone()

    conn.close()

    if user and check_password_hash(user["password"], password):

        session.clear()
        session["user_id"] = user["id"]
        session["user_name"] = user["name"]

        return redirect(url_for("home"))

    return render_template(
        "auth.html",
        error="Invalid email or password. Please try again."
    )


# -------------------------------
# LOGOUT
# -------------------------------

@app.route("/logout")
def logout():

    session.clear()

    return redirect(url_for("auth"))


# -------------------------------
# GET DASHBOARD DATA
# -------------------------------

@app.route("/api/data", methods=["GET"])
def get_data():

    auth_error = api_login_required()

    if auth_error:
        return auth_error

    user_id = session["user_id"]

    conn = get_db_connection()

    transactions = conn.execute(
        """
        SELECT id, type, title, amount, date, category, note
        FROM transactions
        WHERE user_id = ?
        ORDER BY date DESC, id DESC
        """,
        (user_id,)
    ).fetchall()

    settings = conn.execute(
        """
        SELECT monthly_salary, savings_target,
               fixed_bills, monthly_budget
        FROM settings
        WHERE user_id = ?
        """,
        (user_id,)
    ).fetchone()

    conn.close()

    transaction_data = [
        {
            "id": row["id"],
            "type": row["type"],
            "title": row["title"],
            "amount": row["amount"],
            "date": row["date"],
            "category": row["category"],
            "note": row["note"]
        }
        for row in transactions
    ]

    settings_data = dict(settings) if settings else {
        "monthly_salary": 0,
        "savings_target": 0,
        "fixed_bills": 0,
        "monthly_budget": 0
    }

    return jsonify({
        "transactions": transaction_data,
        "settings": settings_data
    })


# -------------------------------
# ADD TRANSACTION
# -------------------------------

@app.route("/api/transactions", methods=["POST"])
def add_transaction():

    auth_error = api_login_required()

    if auth_error:
        return auth_error

    data = request.get_json(silent=True) or {}

    transaction_type = data.get("type", "")
    title = str(data.get("title", "")).strip()
    date = str(data.get("date", "")).strip()
    category = str(data.get("category", "")).strip()
    note = str(data.get("note", "")).strip()

    try:
        amount = float(data.get("amount", 0))
    except (ValueError, TypeError):
        return jsonify({"error": "Invalid amount."}), 400

    if transaction_type not in ["income", "expense"]:
        return jsonify({"error": "Invalid transaction type."}), 400

    if not title or len(title) > 150:
        return jsonify({"error": "Enter a valid transaction title."}), 400

    if amount <= 0:
        return jsonify({"error": "Amount must be greater than zero."}), 400

    if len(date) != 10:
        return jsonify({"error": "Enter a valid transaction date."}), 400

    if len(category) > 80 or len(note) > 500:
        return jsonify({"error": "Category or note is too long."}), 400

    user_id = session["user_id"]

    conn = get_db_connection()

    conn.execute(
        """
        INSERT INTO transactions
        (user_id, type, title, amount, date, category, note)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            transaction_type,
            title,
            amount,
            date,
            category,
            note
        )
    )

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": "Transaction saved successfully."
    }), 201


# -------------------------------
# UPDATE FINANCIAL SETTINGS
# -------------------------------

@app.route("/api/settings", methods=["POST"])
def update_settings():

    auth_error = api_login_required()

    if auth_error:
        return auth_error

    data = request.get_json(silent=True) or {}

    fields = [
        "monthly_salary",
        "savings_target",
        "fixed_bills",
        "monthly_budget"
    ]

    values = {}

    for field in fields:

        try:
            value = float(data.get(field, 0))
        except (ValueError, TypeError):
            return jsonify({
                "error": "Invalid value for " + field
            }), 400

        if value < 0:
            return jsonify({
                "error": "Amounts cannot be negative."
            }), 400

        values[field] = value

    if values["savings_target"] + values["fixed_bills"] > values["monthly_salary"]:
        return jsonify({
            "error": "Savings target and fixed bills cannot exceed monthly salary."
        }), 400

    user_id = session["user_id"]

    conn = get_db_connection()

    conn.execute(
        """
        INSERT INTO settings
        (
            user_id,
            monthly_salary,
            savings_target,
            fixed_bills,
            monthly_budget
        )
        VALUES (?, ?, ?, ?, ?)

        ON CONFLICT(user_id)
        DO UPDATE SET
            monthly_salary = excluded.monthly_salary,
            savings_target = excluded.savings_target,
            fixed_bills = excluded.fixed_bills,
            monthly_budget = excluded.monthly_budget
        """,
        (
            user_id,
            values["monthly_salary"],
            values["savings_target"],
            values["fixed_bills"],
            values["monthly_budget"]
        )
    )

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": "Financial settings updated successfully."
    })


# -------------------------------
# RUN APPLICATION
# -------------------------------

if __name__ == "__main__":
    app.run(debug=True)
