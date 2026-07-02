"""
app.py
-------
Flask backend for the loan approval website.

- Serves the frontend (templates/index.html + static assets)
- Loads the trained model bundle (model.pkl, produced by train_model.py)
- Exposes POST /predict which takes the applicant's form data and
  returns a real prediction from the trained model.

Run:
    python train_model.py   (once, to generate model.pkl)
    python app.py           (starts the website on http://localhost:5000)
"""

from flask import Flask, render_template, request, jsonify
import pandas as pd
import joblib
import os

app = Flask(__name__)

MODEL_PATH = "model.pkl"
bundle = None

if os.path.exists(MODEL_PATH):
    bundle = joblib.load(MODEL_PATH)
else:
    print("WARNING: model.pkl not found. Run `python train_model.py` first.")


def preprocess_input(raw: dict) -> pd.DataFrame:
    """Apply the exact same encoding used during training to a single
    raw applicant record, then align columns to the training schema."""
    row = pd.DataFrame([raw])

    row["Married"] = bundle["le_married"].transform(row["Married"])
    row["Gender"] = bundle["le_gender"].transform(row["Gender"])
    row["Self_Employed"] = bundle["le_selfemp"].transform(row["Self_Employed"])

    row_encoded = pd.get_dummies(row, columns=["Dependents", "Education", "Property_Area"], drop_first=True)
    row_final = row_encoded.reindex(columns=bundle["train_columns"], fill_value=0)
    return row_final


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/predict", methods=["POST"])
def predict():
    if bundle is None:
        return jsonify({"error": "Model not loaded. Run train_model.py first."}), 500

    try:
        data = request.get_json()

        raw = {
            "Gender": data["gender"],
            "Married": data["married"],
            "Dependents": data["dependents"],
            "Education": data["education"],
            "Self_Employed": data["selfEmployed"],
            "ApplicantIncome": float(data["applicantIncome"]),
            "CoapplicantIncome": float(data["coapplicantIncome"]),
            "LoanAmount": float(data["loanAmount"]),
            "Loan_Amount_Term": float(data["loanTerm"]),
            "Credit_History": float(data["creditHistory"]),
            "Property_Area": data["propertyArea"],
        }

        processed = preprocess_input(raw)
        model = bundle["model"]

        pred = int(model.predict(processed)[0])
        proba = model.predict_proba(processed)[0]

        result = {
            "approved": bool(pred == 1),
            "approve_probability": round(float(proba[1]) * 100, 1),
            "reject_probability": round(float(proba[0]) * 100, 1),
        }
        return jsonify(result)

    except Exception as e:
        return jsonify({"error": str(e)}), 400


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
