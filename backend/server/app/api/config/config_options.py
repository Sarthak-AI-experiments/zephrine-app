"""Configuration options for the backend.

This module contains all the configuration options that are currently hardcoded
but will be moved to the database in the future.
"""

from typing import Dict, Any

AVAILABLE_STOCKS={"MSFT":[],
                  "QQQ":[],
                  "ICE":[],'MMM': [], 'AOS': [], 'ABT': [], 'ABBV': [], 'ACN': [], 'ADBE': [], 'AMD': [], 'AES': [], 'AFL': [], 'A': [], 'APD': [], 'ABNB': [], 'AKAM': [], 'ALB': [], 'ARE': [], 'ALGN': [], 'ALLE': [], 'LNT': [], 'ALL': [], 'GOOGL': [], 'GOOG': [], 'MO': [], 'AMZN': [], 'AMCR': [], 'AEE': [], 'AEP': [], 'AXP': [], 'AIG': [], 'AMT': [], 'AWK': [], 'AMP': [], 'AME': [], 'AMGN': [], 'APH': [], 'ADI': [], 'ANSS': [], 'AON': [], 'APA': [], 'APO': [], 'AAPL': [], 'AMAT': [], 'APTV': [], 'ACGL': [], 'ADM': [], 'ANET': [], 'AJG': [], 'AIZ': [], 'T': [], 'ATO': [], 'ADSK': [], 'ADP': [], 'AZO': [], 'AVB': [], 'AVY': [], 'AXON': [], 'BKR': [], 'BALL': [], 'BAC': [], 'BAX': [], 'BDX': [], 'BRK.B': [], 'BBY': [], 'TECH': [], 'BIIB': [], 'BLK': [], 'BX': [], 'BK': [], 'BA': [], 'BKNG': [], 'BWA': [], 'BSX': [], 'BMY': [], 'AVGO': [], 'BR': [], 'BRO': [], 'BF.B': [], 'BLDR': [], 'BG': [], 'BXP': [], 'CHRW': [], 'CDNS': [], 'CZR': [], 'CPT': [], 'CPB': [], 'COF': [], 'CAH': [], 'KMX': [], 'CCL': [], 'CARR': [], 'CAT': [], 'CBOE': [], 'CBRE': [], 'CDW': [], 'CE': [], 'COR': [], 'CNC': [], 'CNP': [], 'CF': [], 'CRL': [], 'SCHW': [], 'CHTR': [], 'CVX': [], 'CMG': [], 'CB': [], 'CHD': [], 'CI': [], 'CINF': [], 'CTAS': [], 'CSCO': [], 'C': [], 'CFG': [], 'CLX': [], 'CME': [], 'CMS': [], 'KO': [], 'CTSH': [], 'CL': [], 'CMCSA': [], 'CAG': [], 'COP': [], 'ED': [], 'STZ': [], 'CEG': [], 'COO': [], 'CPRT': [], 'GLW': [], 'CPAY': [], 'CTVA': [], 'CSGP': [], 'COST': [], 'CTRA': [], 'CRWD': [], 'CCI': [], 'CSX': [], 'CMI': [], 'CVS': [], 'DHR': [], 'DRI': [], 'DVA': [], 'DAY': [], 'DECK': [], 'DE': [], 'DELL': [], 'DAL': [], 'DVN': [], 'DXCM': [], 'FANG': [], 'DLR': [], 'DFS': [], 'DG': [], 'DLTR': [], 'D': [], 'DPZ': [], 'DOV': [], 'DOW': [], 'DHI': [], 'DTE': [], 'DUK': [], 'DD': [], 'EMN': [], 'ETN': [], 'EBAY': [], 'ECL': [], 'EIX': [], 'EW': [], 'EA': [], 'ELV': [], 'EMR': [], 'ENPH': [], 'ETR': [], 'EOG': [], 'EPAM': [], 'EQT': [], 'EFX': [], 'EQIX': [], 'EQR': [], 'ERIE': [], 'ESS': [], 'EL': [], 'EG': [], 'EVRG': [], 'ES': [], 'EXC': [], 'EXPE': [], 'EXPD': [], 'EXR': [], 'XOM': [], 'FFIV': [], 'FDS': [], 'FICO': [], 'FAST': [], 'FRT': [], 'FDX': [], 'FIS': [], 'FITB': [], 'FSLR': [], 'FE': [], 'FI': [], 'FMC': [], 'F': [], 'FTNT': [], 'FTV': [], 'FOXA': [], 'FOX': [], 'BEN': [], 'FCX': [], 'GRMN': [], 'IT': [], 'GE': [], 'GEHC': [], 'GEV': [], 'GEN': [], 'GNRC': [], 'GD': [], 'GIS': [], 'GM': [], 'GPC': [], 'GILD': [], 'GPN': [], 'GL': [], 'GDDY': [], 'GS': [], 'HAL': [], 'HIG': [], 'HAS': [], 'HCA': [], 'DOC': [], 'HSIC': [], 'HSY': [], 'HES': [], 'HPE': [], 'HLT': [], 'HOLX': [], 'HD': [], 'HON': [], 'HRL': [], 'HST': [], 'HWM': [], 'HPQ': [], 'HUBB': [], 'HUM': [], 'HBAN': [], 'HII': [], 'IBM': [], 'IEX': [], 'IDXX': [], 'ITW': [], 'INCY': [], 'IR': [], 'PODD': [], 'INTC': [], 'ICE': [], 'IFF': [], 'IP': [], 'IPG': [], 'INTU': [], 'ISRG': [], 'IVZ': [], 'INVH': [], 'IQV': [], 'IRM': [], 'JBHT': [], 'JBL': [], 'JKHY': [], 'J': [], 'JNJ': [], 'JCI': [], 'JPM': [], 'JNPR': [], 'K': [], 'KVUE': [], 'KDP': [], 'KEY': [], 'KEYS': [], 'KMB': [], 'KIM': [], 'KMI': [], 'KKR': [], 'KLAC': [], 'KHC': [], 'KR': [], 'LHX': [], 'LH': [], 'LRCX': [], 'LW': [], 'LVS': [], 'LDOS': [], 'LEN': [], 'LII': [], 'LLY': [], 'LIN': [], 'LYV': [], 'LKQ': [], 'LMT': [], 'L': [], 'LOW': [], 'LULU': [], 'LYB': [], 'MTB': [], 'MPC': [], 'MKTX': [], 'MAR': [], 'MMC': [], 'MLM': [], 'MAS': [], 'MA': [], 'MTCH': [], 'MKC': [], 'MCD': [], 'MCK': [], 'MDT': [], 'MRK': [], 'META': [], 'MET': [], 'MTD': [], 'MGM': [], 'MCHP': [], 'MU': [], 'MSFT': [], 'MAA': [], 'MRNA': [], 'MHK': [], 'MOH': [], 'TAP': [], 'MDLZ': [], 'MPWR': [], 'MNST': [], 'MCO': [], 'MS': [], 'MOS': [], 'MSI': [], 'MSCI': [], 'NDAQ': [], 'NTAP': [], 'NFLX': [], 'NEM': [], 'NWSA': [], 'NWS': [], 'NEE': [], 'NKE': [], 'NI': [], 'NDSN': [], 'NSC': [], 'NTRS': [], 'NOC': [], 'NCLH': [], 'NRG': [], 'NUE': [], 'NVDA': [], 'NVR': [], 'NXPI': [], 'ORLY': [], 'OXY': [], 'ODFL': [], 'OMC': [], 'ON': [], 'OKE': [], 'ORCL': [], 'OTIS': [], 'PCAR': [], 'PKG': [], 'PLTR': [], 'PANW': [], 'PARA': [], 'PH': [], 'PAYX': [], 'PAYC': [], 'PYPL': [], 'PNR': [], 'PEP': [], 'PFE': [], 'PCG': [], 'PM': [], 'PSX': [], 'PNW': [], 'PNC': [], 'POOL': [], 'PPG': [], 'PPL': [], 'PFG': [], 'PG': [], 'PGR': [], 'PLD': [], 'PRU': [], 'PEG': [], 'PTC': [], 'PSA': [], 'PHM': [], 'PWR': [], 'QCOM': [], 'DGX': [], 'RL': [], 'RJF': [], 'RTX': [], 'O': [], 'REG': [], 'REGN': [], 'RF': [], 'RSG': [], 'RMD': [], 'RVTY': [], 'ROK': [], 'ROL': [], 'ROP': [], 'ROST': [], 'RCL': [], 'SPGI': [], 'CRM': [], 'SBAC': [], 'SLB': [], 'STX': [], 'SRE': [], 'NOW': [], 'SHW': [], 'SPG': [], 'SWKS': [], 'SJM': [], 'SW': [], 'SNA': [], 'SOLV': [], 'SO': [], 'LUV': [], 'SWK': [], 'SBUX': [], 'STT': [], 'STLD': [], 'STE': [], 'SYK': [], 'SMCI': [], 'SYF': [], 'SNPS': [], 'SYY': [], 'TMUS': [], 'TROW': [], 'TTWO': [], 'TPR': [], 'TRGP': [], 'TGT': [], 'TEL': [], 'TDY': [], 'TFX': [], 'TER': [], 'TSLA': [], 'TXN': [], 'TPL': [], 'TXT': [], 'TMO': [], 'TJX': [], 'TSCO': [], 'TT': [], 'TDG': [], 'TRV': [], 'TRMB': [], 'TFC': [], 'TYL': [], 'TSN': [], 'USB': [], 'UBER': [], 'UDR': [], 'ULTA': [], 'UNP': [], 'UAL': [], 'UPS': [], 'URI': [], 'UNH': [], 'UHS': [], 'VLO': [], 'VTR': [], 'VLTO': [], 'VRSN': [], 'VRSK': [], 'VZ': [], 'VRTX': [], 'VTRS': [], 'VICI': [], 'V': [], 'VST': [], 'VMC': [], 'WRB': [], 'GWW': [], 'WAB': [], 'WBA': [], 'WMT': [], 'DIS': [], 'WBD': [], 'WM': [], 'WAT': [], 'WEC': [], 'WFC': [], 'WELL': [], 'WST': [], 'WDC': [], 'WY': [], 'WMB': [], 'WTW': [], 'WDAY': [], 'WYNN': [], 'XEL': [], 'XYL': [], 'YUM': [], 'ZBRA': [], 'ZBH': [], 'ZTS': []}


# Available Models Configuration
AVAILABLE_MODELS = {
    "xgboost": {
        "name": "XGBoost",
        "type": "tree_based",
        "description": "Gradient boosting algorithm known for its speed and performance",
        "default_parameters": {
            "n_estimators": 100,
            "learning_rate": 0.3,
            "max_depth": 6,
            "min_child_weight": 1,
            "subsample": 1.0,
            "colsample_bytree": 1.0,
            "gamma": 0,
            "reg_alpha": 0,
            "reg_lambda": 1,
            "scale_pos_weight": 1,
            "objective": "binary:logistic",
            "max_bin": 256,
            "tree_method": "hist"
        },
        "parameter_ranges": {
            "n_estimators": {"min": 100, "max": 1000, "type": "int"},
            "learning_rate": {"min": 0.01, "max": 0.3, "type": "float"},
            "max_depth": {"min": 3, "max": 10, "type": "int"},
            "min_child_weight": {"min": 1, "max": 10, "type": "int"},
            "subsample": {"min": 0.5, "max": 1.0, "type": "float"},
            "colsample_bytree": {"min": 0.5, "max": 1.0, "type": "float"},
            "gamma": {"min": 0, "max": 5, "type": "float"},
            "reg_alpha": {"min": 0, "max": 10, "type": "float"},
            "reg_lambda": {"min": 0, "max": 10, "type": "float"},
            "scale_pos_weight": {"min": 1, "max": 100, "type": "int"},
            "max_bin": {"min": 128, "max": 512, "type": "int"}
        }
    },
    "svm": {
        "name": "Support Vector Machine",
        "type": "kernel_based",
        "description": "Effective for high-dimensional spaces",
        "default_parameters": {
            "C": 1.0,
            "kernel": "rbf",
            "gamma": "scale",
            "degree": 3,
            "coef0": 0.0,
            "shrinking": True,
            "tol": 1e-3,
            "max_iter": -1,
            "probability": True
        },
        "parameter_ranges": {
            "C": {"min": 0.01, "max": 100, "type": "float"},
            "kernel": {"options": ["linear", "poly", "rbf", "sigmoid"], "type": "string"},
            "gamma": {"options": ["scale", "auto"], "type": "string"},
            "degree": {"min": 2, "max": 5, "type": "int"},
            "coef0": {"min": 0, "max": 10, "type": "float"},
            "shrinking": {"options": [True, False], "type": "boolean"},
            "tol": {"min": 1e-4, "max": 1e-2, "type": "float"},
            "max_iter": {"min": -1, "max": 1000, "type": "int"}
        }
    },
    "gbm": {
        "name": "Gradient Boosting Machine",
        "type": "tree_based",
        "description": "Gradient Boosting using scikit-learn's implementation",
        "default_parameters": {
            "n_estimators": 100,
            "learning_rate": 0.1,
            "max_depth": 3,
            "min_samples_split": 2,
            "min_samples_leaf": 1,
            "subsample": 1.0,
            "max_features": "auto",  # Changed from "sqrt"
            "random_state": 42
        },
        "parameter_ranges": {
            "n_estimators": {"min": 100, "max": 1000, "type": "int"},
            "learning_rate": {"min": 0.01, "max": 0.3, "type": "float"},
            "max_depth": {"min": 3, "max": 10, "type": "int"},
            "min_samples_split": {"min": 2, "max": 10, "type": "int"},
            "min_samples_leaf": {"min": 1, "max": 5, "type": "int"},
            "subsample": {"min": 0.5, "max": 1.0, "type": "float"},
            "max_features": {"options": ["sqrt", "log2", "None"], "type": "string"}
        }
    },
    "logistic_regression": {
        "name": "Logistic Regression",
        "type": "linear",
        "description": "Simple but effective linear classifier for binary classification",
        "default_parameters": {
            "C": 1.0,
            "penalty": "l2",
            "solver": "saga",
            "max_iter": 100,
            "random_state": 42
        },
        "parameter_ranges": {
            "C": {"min": 0.01, "max": 100, "type": "float"},
            "penalty": {"options": ["l1", "l2", "elasticnet", "none"], "type": "string"},
            "solver": {"options": ["newton-cg", "lbfgs", "liblinear", "sag", "saga"], "type": "string"},
            "max_iter": {"min": 100, "max": 1000, "type": "int"}
        }
    },
    "lstm": {
        "name": "LSTM Neural Network",
        "type": "deep_learning",
        "description": "Long Short-Term Memory neural network for sequence modeling (requires GPU)",
        "default_parameters": {
            "sequence_length": 10,
            "layers": [64, 32],
            "dropout": [0.2, 0.2],
            "recurrent_dropout": [0.2, 0.2],
            "output_units": 1,
            "output_activation": "sigmoid",
            "optimizer": "adam",
            "loss": "binary_crossentropy",
            "learning_rate": 0.001,
            "lstm_activation": "tanh",
            "epochs": 50,
            "batch_size": 32
        },
        "parameter_ranges": {
            "sequence_length": {"min": 5, "max": 50, "type": "int"},
            "layers": {"min": 1, "max": 3, "type": "int"},
            "dropout": {"min": 0.0, "max": 0.5, "type": "float"},
            "recurrent_dropout": {"min": 0.0, "max": 0.5, "type": "float"},
            "learning_rate": {"min": 0.0001, "max": 0.01, "type": "float"},
            "epochs": {"min": 10, "max": 200, "type": "int"},
            "batch_size": {"min": 16, "max": 128, "type": "int"}
        }
    },
    "random_forest": {
        "name": "Random Forest",
        "type": "tree_based",
        "description": "Ensemble learning method using multiple decision trees",
        "default_parameters": {
            "n_estimators": 100,
            "max_depth": None,
            "min_samples_split": 2,
            "min_samples_leaf": 1,
            "max_features": "auto",  # Changed from "sqrt"
            "bootstrap": True,
            "criterion": "gini",
            "class_weight": None,  # Changed from "balanced"
            "oob_score": False,
            "random_state": 42
        },
        "parameter_ranges": {
            "n_estimators": {"min": 100, "max": 1000, "type": "int"},
            "max_depth": {"min": 3, "max": 30, "type": "int"},
            "min_samples_split": {"min": 2, "max": 10, "type": "int"},
            "min_samples_leaf": {"min": 1, "max": 5, "type": "int"},
            "max_features": {"options": ["sqrt", "log2", "None"], "type": "string"},
            "bootstrap": {"options": [True, False], "type": "boolean"},
            "criterion": {"options": ["gini", "entropy"], "type": "string"},
            "class_weight": {"options": ["balanced", "balanced_subsample", None], "type": "string"},
            "oob_score": {"options": [True, False], "type": "boolean"}
        }
    },
    "lightgbm": {
        "name": "LightGBM",
        "type": "tree_based",
        "description": "Light Gradient Boosting Machine - fast, distributed, high performance gradient boosting",
        "default_parameters": {
            "n_estimators": 100,
            "learning_rate": 0.1,
            "num_leaves": 31,
            "max_depth": -1,
            "min_child_samples": 20,
            "subsample": 1.0,
            "colsample_bytree": 1.0,
            "lambda_l1": 0,
            "lambda_l2": 0,
            "objective": "binary",
            "scale_pos_weight": 1,
            "random_state": 42
        },
        "parameter_ranges": {
            "n_estimators": {"min": 100, "max": 2000, "type": "int"},
            "learning_rate": {"min": 0.01, "max": 0.3, "type": "float"},
            "num_leaves": {"min": 31, "max": 256, "type": "int"},
            "max_depth": {"min": 3, "max": 15, "type": "int"},
            "min_child_samples": {"min": 10, "max": 100, "type": "int"},
            "subsample": {"min": 0.5, "max": 1.0, "type": "float"},
            "colsample_bytree": {"min": 0.5, "max": 1.0, "type": "float"},
            "lambda_l1": {"min": 0, "max": 10, "type": "float"},
            "lambda_l2": {"min": 0, "max": 10, "type": "float"},
            "scale_pos_weight": {"min": 1, "max": 100, "type": "int"}
        }
    },
    "catboost": {
        "name": "CatBoost",
        "type": "tree_based",
        "description": "High performance gradient boosting on decision trees with native support for categorical features",
        "default_parameters": {
            "iterations": 100,
            "learning_rate": 0.03,
            "depth": 6,
            "l2_leaf_reg": 3.0,
            "border_count": 254,
            "bootstrap_type": "Bayesian",
            "bagging_temperature": 1.0,
            "random_strength": 1.0,
            "early_stopping_rounds": 10,
            "random_state": 42,
            "verbose": 0,
            "task_type": "CPU"
        },
        "parameter_ranges": {
            "iterations": {"min": 100, "max": 1000, "type": "int"},
            "learning_rate": {"min": 0.01, "max": 0.3, "type": "float"},
            "depth": {"min": 3, "max": 10, "type": "int"},
            "l2_leaf_reg": {"min": 1, "max": 10, "type": "float"},
            "border_count": {"min": 32, "max": 255, "type": "int"},
            "bootstrap_type": {"options": ["Bayesian", "Bernoulli", "No", "Poisson"], "type": "string"},
            "bagging_temperature": {"min": 0, "max": 10, "type": "float"},
            "random_strength": {"min": 0, "max": 10, "type": "float"},
            "early_stopping_rounds": {"min": 10, "max": 100, "type": "int"}
        }
    }
}

# Normalization Methods Configuration
NORMALIZATION_METHODS = {
    "minmax": {
        "name": "Min-Max Scaling",
        "description": "Scales features to a fixed range of [0,1]",
        "scaler": "MinMaxScaler",
        "default": True
    },
    "zscore": {
        "name": "Z-Score Standardization",
        "description": "Standardizes features by removing mean and scaling to unit variance",
        "scaler": "StandardScaler"
    },
    "maxabs": {
        "name": "Max-Abs Scaling",
        "description": "Scales features by their maximum absolute value",
        "scaler": "MaxAbsScaler"
    },
    "robust": {
        "name": "Robust Scaling",
        "description": "Scales features using statistics that are robust to outliers",
        "scaler": "RobustScaler"
    },
    "l2": {
        "name": "L2 Normalization",
        "description": "Normalizes samples individually to unit norm",
        "scaler": "Normalizer"
    },
    "none": {
        "name": "No Normalization",
        "description": "No scaling applied to features",
        "scaler": "None"
    }
}

# Technical Indicators Configuration
TECHNICAL_INDICATORS = {
            'OPEN':[],
            'HIGH': [],
            'LOW': [],
            'CLOSE': [],
            'VOLUME': [],
            'SMA': [],
              'EMA': [],
              'RSI': [],
              'MOM': [],
              'PPO': [],
              'ATR': [],
              'ADOSC': [],
              'MACD': [],
              'ADX': [],
              'DMP': [],
              'DMN': [],
              'ROC': [],
              'STOCH': [],
              'WILLR': [],
              'WMA': [],
              'STDEV': [],
              'Close/EMA': [],
              'Close/ATR': [],
              'Close/STDEV': [],
              'Close/SMA': [],
              'Close/MOM': [],
              'Open Lag': [],
              'High Lag': [],
              'Low Lag': [],
              'Close Lag': [],
              'Volume Lag': [],
              'Open Return': [],
              'High Return': [],
              'Low Return': [],
              'Close Return': [],
              'Volume Return': []
              }
# Time Configuration
TIME_CONFIG = {
    "prediction_horizon": {
        "type": "integer",
        "min": 1,
        "max": 30,
        "default": 1,
        "description": "Number of days to predict ahead"
    },
    "in_sample": {
        "type": "integer",
        "min": 30,
        "max": 1000,
        "default": 100,
        "description": "Number of days for training"
    },
    "out_of_sample": {
        "type": "integer",
        "min": 10,
        "max": 500,
        "default": 30,
        "description": "Number of days for testing"
    }
}

# PCA Configuration
PCA_CONFIG = {
    "enabled": {
        "type": "boolean",
        "default": False,
        "description": "Enable/disable PCA"
    },
    "type": {
        "type": "string",
        "options": ["linear", "kernel"],
        "default": "linear",
        "description": "Type of PCA to use"
    },
    "variance": {
        "type": "float",
        "min": 0.1,
        "max": 1.0,
        "default": 0.8,
        "description": "Explained variance ratio"
    }
}

# Strategy Configuration
STRATEGY_CONFIG = {
    "initial_investment": {
        "type": "float",
        "min": 100,
        "default": 1000,
        "description": "Initial investment amount"
    },
    "trading_fee": {
        "type": "float",
        "min": 0,
        "max": 0.1,
        "default": 0,
        "description": "Trading fee percentage"
    },
    "annual_risk_free_rate": {
        "type": "float",
        "min": 0,
        "max": 0.1,
        "default": 0.02,
        "description": "Annual risk-free rate"
    }
}

# Aggregation Methods
AGGREGATION_METHODS = {
    "type": "string",
    "options": ["nth_row", "all_rows"],
    "default": "nth_row",
    "description": "Method to aggregate data"
}

# OHLCV Columns Configuration
OHLCV_COLUMNS = {
    "type": "array",
    "options": ["Open", "High", "Low", "Close", "Volume"],
    "default": ["Close"],
    "description": "OHLCV columns to include"
}
