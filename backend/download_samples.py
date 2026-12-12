# download_samples.py
# Run ONCE to create the 3 sample CSVs in backend/samples/:
#     python download_samples.py
# The CSVs are committed to git, so the app itself never needs the internet for them.

import io
import urllib.request

import pandas as pd
from sklearn.datasets import fetch_california_housing

import config

TITANIC_URL = "https://raw.githubusercontent.com/datasciencedojo/datasets/master/titanic.csv"
TELCO_URL = "https://raw.githubusercontent.com/IBM/telco-customer-churn-on-icp4d/master/data/Telco-Customer-Churn.csv"


def download_csv(url):
    with urllib.request.urlopen(url, timeout=60) as response:
        return pd.read_csv(io.BytesIO(response.read()))


def main():
    config.SAMPLES_DIR.mkdir(parents=True, exist_ok=True)

    titanic = download_csv(TITANIC_URL)
    titanic.to_csv(config.SAMPLES_DIR / "titanic.csv", index=False)
    print("titanic:", titanic.shape)

    # as_frame=True gives a pandas table with the target column MedHouseVal.
    housing = fetch_california_housing(as_frame=True).frame
    housing.to_csv(config.SAMPLES_DIR / "california_housing.csv", index=False)
    print("california_housing:", housing.shape)

    telco = download_csv(TELCO_URL)
    telco.to_csv(config.SAMPLES_DIR / "telco_churn.csv", index=False)
    print("telco_churn:", telco.shape)


if __name__ == "__main__":
    main()
