"""
train_model.py
----------------
Run this once (with data.csv in the same folder) to train the loan
approval model and export it — along with the encoders and the exact
training column order — into a single model.pkl file.

The Flask app (app.py) loads that model.pkl at startup and uses it
to serve real predictions from the website.

Usage:
    python train_model.py
"""

import pandas as pd
import joblib
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.metrics import accuracy_score, classification_report
from sklearn.preprocessing import LabelEncoder
from lightgbm import LGBMClassifier

print("Loading data.csv ...")
df = pd.read_csv("data.csv")

# ---------------- Cleaning ----------------
df["Dependents"].fillna(df["Dependents"].mode()[0], inplace=True)
df["Gender"].fillna(df["Gender"].mode()[0], inplace=True)
df["Married"].fillna(df["Married"].mode()[0], inplace=True)
df["Self_Employed"].fillna(df["Self_Employed"].mode()[0], inplace=True)
df["LoanAmount"].fillna(df["LoanAmount"].median(), inplace=True)
df["Loan_Amount_Term"].fillna(df["Loan_Amount_Term"].median(), inplace=True)
df["Credit_History"].fillna(df["Credit_History"].median(), inplace=True)

# ---------------- Encoding ----------------
le_target = LabelEncoder()
df["Loan_Status"] = le_target.fit_transform(df["Loan_Status"])  # N=0, Y=1

le_married = LabelEncoder()
df["Married"] = le_married.fit_transform(df["Married"])

le_gender = LabelEncoder()
df["Gender"] = le_gender.fit_transform(df["Gender"])

le_selfemp = LabelEncoder()
df["Self_Employed"] = le_selfemp.fit_transform(df["Self_Employed"])

df_encoded = pd.get_dummies(df, columns=["Dependents", "Education", "Property_Area"], drop_first=True)

x = df_encoded.drop(columns=["Loan_Status", "Loan_ID"])
y = df_encoded["Loan_Status"]
train_columns = x.columns.tolist()

x_train, x_test, y_train, y_test = train_test_split(
    x, y, test_size=0.2, random_state=42, stratify=y
)

# ---------------- Train LightGBM (best performer from model comparison) ----------------
print("Training LightGBM with GridSearchCV ...")
model = LGBMClassifier(random_state=42, verbose=-1)

param_grid = {
    "n_estimators": [100, 200, 300],
    "max_depth": [3, 5, 7],
    "learning_rate": [0.01, 0.1, 0.2],
    "subsample": [0.8, 0.9, 1.0],
    "num_leaves": [31, 50, 100],
}

grid = GridSearchCV(estimator=model, param_grid=param_grid, cv=5, scoring="accuracy", n_jobs=-1)
grid.fit(x_train, y_train)

prediction = grid.predict(x_test)
print("\nBest Parameters:", grid.best_params_)
print("Accuracy:", accuracy_score(y_test, prediction))
print("\nClassification Report:\n", classification_report(y_test, prediction))

# ---------------- Export everything the backend needs ----------------
bundle = {
    "model": grid.best_estimator_,
    "train_columns": train_columns,
    "le_married": le_married,
    "le_gender": le_gender,
    "le_selfemp": le_selfemp,
    "le_target": le_target,
}

joblib.dump(bundle, "model.pkl")
print("\nSaved LightGBM model bundle to model.pkl")
print("You can now run: python app.py")
