# 🏦 Amaan Finance — AI Lending Suite

A full-stack loan approval web application: a custom-designed HTML/CSS/JS
frontend backed by a real Flask API serving a trained LightGBM model. Unlike
a Streamlit dashboard, this is a proper multi-page-feeling product — hero
section, multi-step application form, a live animated eligibility gauge,
and an instant AI-scored decision — all wired to an actual machine learning
model underneath.

⚠️ **Disclaimer:** Educational/portfolio project only. Not a real lender,
and not financial advice.

---

## 🧠 Overview

This project takes the loan approval classifier (originally compared across
CatBoost, XGBoost, and LightGBM) and deploys the best-performing model
(LightGBM) behind a real API, then wraps it in a custom-built frontend
designed to feel like an actual fintech product rather than a data-science
demo.

**Architecture:**

```
Browser (HTML/CSS/JS)  ──POST /predict──▶  Flask API  ──▶  model.pkl (LightGBM)
        ▲                                                        │
        └────────────────── JSON prediction ◀───────────────────┘
```

---

## ✨ Features

- 🎨 **Custom-designed frontend** — navy & gold fintech visual identity, serif
  display type, hero section, multi-step form with a sticky stepper
- 📊 **Live eligibility gauge** — an animated SVG gauge that updates in real
  time as the applicant fills in income/loan fields (client-side estimate,
  purely visual feedback before submission)
- 🤖 **Real backend prediction** — the "Get instant decision" button calls a
  genuine Flask API endpoint that runs the applicant's data through the
  trained model and returns actual probabilities
- 📱 **Fully responsive** — works down to mobile, respects reduced-motion
  preferences, visible keyboard focus states
- 🔐 **Clean separation of concerns** — `train_model.py` (offline training),
  `app.py` (API + serving), `templates/` + `static/` (frontend)

---

## 🛠️ Tech Stack

| Layer | Tools |
|---|---|
| Frontend | HTML5, CSS3 (custom, no framework), vanilla JavaScript |
| Backend | Flask (Python) |
| ML Model | LightGBM, tuned via GridSearchCV |
| Model Serialization | joblib |
| Fonts | Fraunces (display), Inter (body), IBM Plex Mono (data) |

---

## 📂 Dataset

Same Loan Prediction dataset used in the original model comparison project:
`Gender`, `Married`, `Dependents`, `Education`, `Self_Employed`,
`ApplicantIncome`, `CoapplicantIncome`, `LoanAmount`, `Loan_Amount_Term`,
`Credit_History`, `Property_Area` → `Loan_Status`.

---

## 🚀 Running Locally

**1. Clone the repository**
```bash
git clone https://github.com/Muhammad-Raafe/Amaan-Finance-Lending-Suite.git
cd Amaan-Finance-Lending-Suite
```

**2. Install dependencies**
```bash
pip install -r requirements.txt
```

**3. Add your dataset**
Place `data.csv` (the loan dataset) in the project root.

**4. Train the model** (generates `model.pkl`)
```bash
python train_model.py
```

**5. Run the website**
```bash
python app.py
```

Then open **http://localhost:5000** in your browser.

---

## 📁 Project Structure

```
Amaan-Finance-Lending-Suite/
│
├── app.py                  # Flask backend — serves the site + /predict API
├── train_model.py           # Trains LightGBM model, exports model.pkl
├── data.csv                  # Dataset (add your own)
├── model.pkl                  # Generated after running train_model.py
├── requirements.txt
├── templates/
│   └── index.html             # Main page (multi-step application form)
├── static/
│   ├── css/style.css           # Full design system
│   └── js/script.js             # Step logic, live gauge, API calls
└── README.md
```

---

## 🌐 Deployment

This app needs a Python process running (unlike a static site), so it's
best deployed on a platform that supports Flask, such as **Render**,
**Railway**, or **PythonAnywhere**:

1. Push this repo to GitHub
2. Create a new Web Service on Render/Railway, point it at the repo
3. Build command: `pip install -r requirements.txt && python train_model.py`
4. Start command: `python app.py` (or `gunicorn app:app` for production)

---

## 🔮 Future Improvements

- Add a `/health` endpoint and proper error logging
- Swap Flask's dev server for `gunicorn` in production
- Add form-level client-side validation messages (beyond native HTML5)
- Add a small admin view showing recent predictions (in-memory or DB-backed)
- Add SHAP-based "why was I rejected" explanation on the result screen

---

## 👤 Author

**Muhammad Raafe**
AI/ML Enthusiast | Building a portfolio in Machine Learning & Data Science

GitHub: [@Muhammad-Raafe](https://github.com/Muhammad-Raafe)
