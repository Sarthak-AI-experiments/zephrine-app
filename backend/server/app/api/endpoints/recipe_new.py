from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from ...database.db import get_session
from ...database.models import Recipe, BacktestResult, TimeConfiguration,Model, User, RecipeModelConfig, RecipeFeatureConfig
from datetime import datetime
import numpy as np
import json
import pandas as pd
from typing import Dict, Any
from ...main_tool.new_utils.model_training import run_models
from ...main_tool.new_utils.error_classes import APIError
from ...main_tool.new_utils.exceptions import create_error_response
from ...main_tool.new_utils.recipe_summary import restructure_summary_results
from ...main_tool.new_utils.hyperparameter_validation import validate_hyperparams,EXPECTED_HYPERPARAMS
from ...main_tool.new_utils.user_friendly_error import get_user_friendly_db_error
from ...main_tool.new_utils.feature_validation import validate_recipe_parameters
from ..schemas.summary_response_schema import SummaryItem
from sqlalchemy.exc import SQLAlchemyError
from ...core.auth.authentication import get_current_active_user
from ...main_tool.utils.logger import logger
from ...main_tool.common.data_utils import restructure_stocks_results,dataframe_to_dict_safe,clean_json_data

router = APIRouter()

@router.post("/api/v2/recipes", status_code=201)
async def create_new_recipe(
    payload: Dict[str, Any],
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    try:
        recipe_name = payload.get("name", "Default Recipe Name")
        
        # Log start of recipe creation
        logger.info("Starting recipe creation", extra={
            'user_id': str(current_user.id),
            'recipe_name': recipe_name,
            'operation': 'create_recipe'
        })

        # Check if recipe name already exists for this user
        existing_recipe = await db.execute(
            select(Recipe).where(
                Recipe.name == recipe_name,
                Recipe.created_by == current_user.id
            )
        )
        
        if existing_recipe.scalar_one_or_none():
            logger.warning("Recipe name already exists", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'operation': 'create_recipe'
            })
            return create_error_response(
                status_code=400,
                message=f"You already have a recipe named '{recipe_name}'. Please choose a different name."
            )

        # Get indicators from payload and extract OHLCV features
        indicators = payload.get("indicators")
        ohlcv_columns = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"]
        include_ohlcv = [col.title() for col in ohlcv_columns if col in indicators]        
        if not include_ohlcv:
            include_ohlcv = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"]
            logger.info("Using default OHLCV columns", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name
            })
            
        indicator_list = {
            ind: indicators[ind] for ind in indicators if ind not in ohlcv_columns
        }
        indicators = indicator_list

        required_data = {
            # Fields required for RecipeCreate
            "name": payload.get("name", "Default Recipe Name"),  
            "description": payload.get("description", "Sample description 5"),
            "start_date": payload.get("start_date"), 
            "end_date": payload.get("end_date"),  
            "pred_horizon": payload.get("pred_horizon", 1),  
            "in_sample": payload.get("in_sample", 100),  
            "out_of_sample": payload.get("out_of_sample", 30),  
            "normalization_method": payload.get("norm_method", "minmax"),
            "created_by": current_user.id,  # Set the creator to current user
            "created_at": datetime.utcnow(),
            "last_edited_at": datetime.utcnow(),

            # Extra fields (not part of RecipeCreate)
            "models_to_run": payload.get("models_to_run", ['xgboost']),
            "tickers": payload.get("tickers", ['QQQ']),
            "indicators": indicators,  # Use filtered indicators list
            "aggregation_method": payload.get("aggregation_method", "agg_row"),
            "indicator_comp": payload.get("indicator_comp", "agg_rows"),
            "initial_investment": payload.get("initial_investment", 1000),
            "annual_risk_free_rate": payload.get("annual_risk_free_rate", 0.0),
            "trading_fee": payload.get("trading_fee", 0),
            "backtest_type": payload.get("backtest_type", "fixed"),
            "strategy_type": payload.get("strategy_type", "Long"),
            "prob_threshold": payload.get("prob_threshold", 0.5),
            "enable_pca": payload.get("enable_pca", "N"),
            "pca_variance": payload.get("pca_variance", 0.8),
            "pca_type": payload.get("pca_type", "linear"),
            "feature_importance_switch": payload.get("feature_importance_switch", "N"),
            "hyperparams": payload.get("hyperparams", None)
        }
        logger.info("Validating recipe parameters", extra={
            'user_id': str(current_user.id),
            'recipe_name': recipe_name,
            'parameters': {
                'start_date': payload.get('start_date'),
                'end_date': payload.get('end_date'),
                'models': payload.get('models_to_run', ['xgboost'])
            }
        })

        if not required_data["start_date"] or not required_data["end_date"]:
            logger.error("Missing start_date or end_date", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "start_date and end_date are required fields"
            })
            return create_error_response(
                status_code=400,
                message="start_date and end_date are required fields"
            )

        if not isinstance(required_data["tickers"], list) or not all(isinstance(t, str) for t in required_data["tickers"]):
            logger.error("Invalid tickers", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "tickers must be a list of strings"
            })
            return create_error_response(
                status_code=400,
                message="tickers must be a list of strings"
            )

        if not isinstance(required_data["start_date"], str) or not isinstance(required_data["end_date"], str):
            logger.error("Invalid start_date or end_date", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "start_date and end_date must be strings in ISO format (YYYY-MM-DD)"
            })
            return create_error_response(
                status_code=400,
                message="start_date and end_date must be strings in ISO format (YYYY-MM-DD)"
            )

        try:
            start_date = datetime.strptime(required_data["start_date"], "%Y-%m-%d")
            end_date = datetime.strptime(required_data["end_date"], "%Y-%m-%d")
            current_date = datetime.now()

            if required_data["start_date"] > required_data["end_date"]:
                logger.error("Invalid date range", extra={
                    'user_id': str(current_user.id),
                    'recipe_name': recipe_name,
                    'error': "start_date cannot be greater than end_date"
                })
                return create_error_response(
                    status_code=400,
                    message="start_date cannot be greater than end_date"
                )
            # Check if dates are in the future
            if start_date > current_date or end_date > current_date:
                logger.error("Dates in the future", extra={
                    'user_id': str(current_user.id),
                    'recipe_name': recipe_name,
                    'error': "start_date and end_date cannot be in the future"
                })
                return create_error_response(
                    status_code=400,
                    message="start_date and end_date cannot be in the future"
                )
            
            # Check if start_date is too old (e.g., before 2000)
            min_date = datetime(2010, 1, 1)
            if start_date < min_date or end_date < min_date:
                logger.error("Invalid date range", extra={
                    'user_id': str(current_user.id),
                    'recipe_name': recipe_name,
                    'error': "start_date cannot be before year 2010"
                })
                return create_error_response(
                    status_code=400,
                    message="start_date cannot be before year 2010"
                )
            
        except ValueError:
            logger.error("Invalid date format", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "start_date and end_date must be strings in ISO format (YYYY-MM-DD)"
            })
            return create_error_response(
                status_code=400,
                message="start_date and end_date must be strings in ISO format (YYYY-MM-DD)"
            )
            # raise HTTPException(status_code=400, detail="start_date and end_date must be in the format YYYY-MM-DD")

        if not isinstance(required_data["indicators"], dict):
            logger.error("Invalid indicators", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "indicators must be in correct format"
            })
            return create_error_response(
                status_code=400,
                message="indicators must be in correct format"
            )
            # raise HTTPException(status_code=400, detail="indicators must be a dictionary")

        if not isinstance(required_data["models_to_run"], list) or not all(isinstance(m, str) for m in required_data["models_to_run"]):
            logger.error("Invalid models_to_run", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "models_to_run must be a list of strings"
            })
            return create_error_response(
                status_code=400,
                message="models_to_run must be a list of strings"
            )

        if not isinstance(required_data["pred_horizon"], int) or required_data["pred_horizon"] <0:
            logger.error("Invalid prediction horizon", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "prediction_horizon must be a positive integer greater than 1."
            })
            return create_error_response(
                status_code=400,
                message="prediction_horizon must be a positive integer greater than 1."
            )

        if not isinstance(required_data["in_sample"], int) or required_data["in_sample"] <= 0:
            logger.error("Invalid in_sample", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "train_days must be a positive integer greater than 1"
            })
            return create_error_response(
                status_code=400,
                message="train_days must be a positive integer greater than 1"
            )

        if not isinstance(required_data["out_of_sample"], int) or required_data["out_of_sample"] <= 0:
            logger.error("Invalid out_of_sample", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "test_days must be a positive integer greater than 1"
            })
            return create_error_response(
                status_code=400,
                message="test_days must be a positive integer greater than 1"
            )

        if not isinstance(required_data["initial_investment"], (int, float)) or required_data["initial_investment"] < 0:
            logger.error("Invalid initial_investment", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "initial_investment must be a non-negative number"
            })
            return create_error_response(
                status_code=400,
                message="initial_investment must be a non-negative number"
            )

        if not isinstance(required_data["annual_risk_free_rate"], (int, float)) or required_data["annual_risk_free_rate"] < 0:
            logger.error("Invalid annual_risk_free_rate", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "annual_risk_free_rate must be a non-negative number"
            })
            return create_error_response(
                status_code=400,
                message="annual_risk_free_rate must be a non-negative number"
            )

        if not isinstance(required_data["trading_fee"], (int, float)) or required_data["trading_fee"] < 0:
            logger.error("Invalid trading_fee", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "trading_fee must be a non-negative number"
            })
            return create_error_response(
                status_code=400,
                message="trading_fee must be a non-negative number"
            )
        
        if not isinstance(required_data["backtest_type"], (str)) or not ( required_data["backtest_type"] in ("fixed", "compounded")):
            logger.error("Invalid backtest_type", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "Backtest type can only be between 'fixed' and 'compounded'"
            })
            return create_error_response(
                status_code=400,
                message="Backtest type can only be between 'fixed' and 'compounded'"
            )
        
        if not isinstance(required_data["strategy_type"], (str)) or not ( required_data["strategy_type"] in ("Long", "Short")):
            logger.error("Invalid strategy_type", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "Strategy type type can only be between 'Long' and 'Short'"
            })
            return create_error_response(
                status_code=400,
                message="Strategy type type can only be between 'Long' and 'Short'"
            )
        
        if not isinstance(required_data["prob_threshold"], (int, float)) or not (0 <= required_data["prob_threshold"] <= 1):
            logger.error("Invalid prob_threshold", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "prob_threshold must be a number between 0 and 1"
            })
            return create_error_response(
                status_code=400,
                message="prob_threshold must be a number between 0 and 1"
            )

        if not isinstance(required_data["pca_variance"], (int, float)) or not (0 <= required_data["pca_variance"] <= 1):
            logger.error("Invalid pca_variance", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "pca_variance must be a number between 0 and 1"
            })
            return create_error_response(
                status_code=400,
                message="pca_variance must be a number between 0 and 1"
            )

        valid_enable_pca_values = ["Y", "N"]
        if required_data["enable_pca"] not in valid_enable_pca_values:
            logger.error("Invalid enable_pca", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "enable_pca must be 'Y' or 'N'"
            })
            return create_error_response(
                status_code=400,
                message="enable_pca must be 'Y' or 'N'"
            )
        
        valid_feature_importance_values = ["Y", "N"]
        if required_data["feature_importance_switch"] not in valid_feature_importance_values:
            logger.error("Invalid feature_importance_switch", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "feature_importance_switch must be 'Y' or 'N'"
            })
            return create_error_response(
                status_code=400,
                message="feature_importance_switch must be 'Y' or 'N'"
            )
        
        if required_data["pred_horizon"] >= required_data["in_sample"]:
            logger.error("Invalid prediction horizon", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': "prediction horizon must be less than in_sample period"
            })
            return create_error_response(
                status_code=400,
                message="prediction horizon must be less than in_sample period"
            )

        if required_data["hyperparams"] is None:
            required_data["hyperparams"] = {model: EXPECTED_HYPERPARAMS[model] for model in required_data["models_to_run"] if model in EXPECTED_HYPERPARAMS}

        else:
            for model in required_data["models_to_run"]:
                if model not in required_data["hyperparams"]:
                    required_data["hyperparams"][model] = EXPECTED_HYPERPARAMS[model]
        
        valid, validation_message,model_parameter = validate_hyperparams(required_data["models_to_run"], required_data["hyperparams"])
        
        if not valid:
            logger.error("Invalid hyperparameters", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': validation_message
            })
            return create_error_response(
                status_code=400,
                message=validation_message
            )
        
        try:
            logger.info("Starting model training", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'models': payload.get('models_to_run', ['xgboost'])
            })
            results = run_models(
                indicators=required_data["indicators"],
                tickers=required_data["tickers"],
                models_to_run=required_data["models_to_run"],
                start_date=required_data["start_date"],
                end_date=required_data["end_date"],
                prob_threshold=required_data["prob_threshold"],
                in_sample=required_data["in_sample"],
                out_of_sample=required_data["out_of_sample"],
                initial_investment=required_data["initial_investment"],
                annual_risk_free_rate=required_data["annual_risk_free_rate"],
                trading_fee=required_data["trading_fee"],
                backtest_type= required_data["backtest_type"],
                strategy_type=required_data["strategy_type"],
                pred_horizon=required_data["pred_horizon"],
                norm_method=required_data["normalization_method"],
                enable_pca=required_data["enable_pca"],
                pca_variance=required_data["pca_variance"],
                pca_type=required_data["pca_type"],
                indicator_comp=required_data["indicator_comp"],
                aggregation_method=required_data["aggregation_method"],
                include_ohlcv=include_ohlcv,  # Use extracted OHLCV features
                feature_importance_switch=required_data["feature_importance_switch"],
                models_parameters=model_parameter
            )
            if not isinstance(results, tuple) or len(results) != 6:
                error_body = results.body.decode("utf-8")
                error_data = json.loads(error_body)
                error_msg = str(error_data['message'])
                if "Ticker" in error_msg:
                    error_msg = "Unable to fetch Ticker due to RateLimiting, Please try again after some time"
                elif "Error in running the model" in error_msg:
                    min_required_days = max(
                        required_data['pred_horizon'] * 10,  # At least 10 prediction periods
                        required_data['in_sample'] + required_data['out_of_sample'],  # Combined training periods
                        30  # Minimum trading days
                    )
                    date_diff = (end_date - start_date).days
                    suggested_days = min_required_days * 2  # Double the minimum days for better variation
                    error_msg = f"{error_msg}\nPlease try reducing the prediction horizon or other parameters."

                import traceback
                error_traceback = traceback.format_exc()
                logger.error("Model execution failed", extra={
                    'user_id': str(current_user.id),
                    'recipe_name': recipe_name,
                    'error': error_msg,
                    'traceback': error_traceback
                })
                return create_error_response(
                    status_code=400,
                    message=f"Model execution failed: {error_msg}\nTraceback:\n{error_traceback}"
                )

                    
            is_wf_pred_bt, oos_wf_pred_bt, oos_results_latest, oos_results_yesterday_results_archive, total_runtime, feature_importance_df = results

        except Exception as e:
            await db.rollback()
            import traceback
            x=traceback.print_exc()
            logger.error("Unexpected error", exc_info=True, extra={
                'recipe_id': None,
                'user_id': str(current_user.id),
                'error': str(x)
            })
            return create_error_response(
                status_code=400,
                message=f"An unexpected error occurred: {str(x)}"
            )

        if not feature_importance_df.empty:
            feature_importance_results = {}
            for (ticker, model), group in feature_importance_df.groupby(["Ticker", "Model"]):
                if ticker not in feature_importance_results:
                    feature_importance_results[ticker] = {}
                
                group = group.dropna(subset=["Feature Importance Score (abs)"])
                top_features = group.nlargest(min(5, len(group)), "Feature Importance Score (abs)").copy()
                
                if top_features.empty:
                    continue
                
                total_importance_topN = top_features["Feature Importance Score (abs)"].sum()
                top_features["Feature Importance Percentage"] = (top_features["Feature Importance Score (abs)"] / total_importance_topN) * 100
                
                feature_importance_results[ticker][model] = {
                    row["Feature Name"]: {
                        "percentage": round(float(row["Feature Importance Percentage"]), 2) if not pd.isna(row["Feature Importance Percentage"]) else 0.0
                    }
                    for _, row in top_features.iterrows()
                }
        else:
            feature_importance_results = {}

        query = select(User.id).order_by(User.created_at.desc()).limit(1)
        result = await db.execute(query)
        latest_user_id = result.scalar()

        stocks_results = {}
        # oos_wf_pred_bt = oos_wf_pred_bt.iloc[:-1]
        for ticker in required_data["tickers"]:

            if ticker not in stocks_results:
                stocks_results[ticker]={"models":{}}            
            
            ticker_is_wf = is_wf_pred_bt[is_wf_pred_bt['Ticker'] == ticker]
            ticker_oos_wf = oos_wf_pred_bt[oos_wf_pred_bt['Ticker'] == ticker]
            # ticker_oos_wf =ticker_oos_wf.iloc[:-1]
            ticker_latest = oos_results_latest[oos_results_latest['Ticker'] == ticker]
            for model in required_data["models_to_run"]:

                if model not in stocks_results[ticker]["models"]:
                    stocks_results[ticker]["models"][model] = {}
            
                model_is_wf_pred_bt = ticker_is_wf[is_wf_pred_bt['Model'] == model]
                model_oos_wf_pred_bt = ticker_oos_wf[oos_wf_pred_bt['Model'] == model]
                model_oos_wf_pred_bt = model_oos_wf_pred_bt.iloc[:-1]
                model_oos_results_latest = ticker_latest[oos_results_latest['Model'] == model]

                stocks_results[ticker]["models"][model]["metrics"] = {
                    "in_sample": {
                        "accuracy": float(model_is_wf_pred_bt['Accuracy_All_IS'].unique()[0]),
                        "recall": float(model_is_wf_pred_bt['Recall_All_IS'].unique()[0]),
                        "f1_score": float(model_is_wf_pred_bt['F1 Score_All_IS'].unique()[0]),
                        "auc_roc": float(model_is_wf_pred_bt['AUC-ROC_All_IS'].unique()[0]),
                        "precision": float(model_is_wf_pred_bt['Precision_All_IS'].unique()[0])
                    },
                    "out_of_sample": {
                        "accuracy": float(model_oos_wf_pred_bt['Accuracy_All_OOS'].unique()[0]),
                        "recall": float(model_oos_wf_pred_bt['Recall_All_OOS'].unique()[0]),
                        "f1_score": float(model_oos_wf_pred_bt['F1 Score_All_OOS'].unique()[0]),
                        "auc_roc": float(model_oos_wf_pred_bt['AUC-ROC_All_OOS'].unique()[0]),
                        "precision": float(model_oos_wf_pred_bt['Precision_All_OOS'].unique()[0])
                    }
                }

                stocks_results[ticker]["models"][model]["activity"] = {
                    "buy_and_hold": {
                        "buy_days": int(model_oos_wf_pred_bt['Total_Days'].iloc[-1]) if not pd.isna(model_oos_wf_pred_bt['Total_Days'].iloc[-1]) else 0,
                        "sell_days": 0,
                        "dollars_risked": float(oos_wf_pred_bt['BH_Total_Invested'].iloc[-1]) if not pd.isna(oos_wf_pred_bt['BH_Total_Invested'].iloc[-1]) else 0,
                        "buy_activity": 100.0
                    },
                    "model": {
                        "buy_days": int(model_oos_wf_pred_bt[model_oos_wf_pred_bt['Prediction'] == 1]['Date'].count() * required_data['pred_horizon']) if not pd.isna(model_oos_wf_pred_bt['Model_Traded_Days'].iloc[-1]) else 0,
                        "sell_days": int(model_oos_wf_pred_bt[model_oos_wf_pred_bt['Prediction'] == 0]['Date'].count() * required_data['pred_horizon']) if not pd.isna(model_oos_wf_pred_bt['Model_Do_Nothing_Days'].iloc[-1]) else 0,
                        "dollars_risked": float(model_oos_wf_pred_bt['Prediction'].cumsum().iloc[-1] * required_data['initial_investment']) if not pd.isna(model_oos_wf_pred_bt['Model_Total_Invested'].iloc[-1]) else 0,
                        "buy_activity": float(model_oos_wf_pred_bt['Model_Traded_Days'].iloc[-1] / model_oos_wf_pred_bt['Total_Days'].iloc[-1] * 100) if not pd.isna(model_oos_wf_pred_bt['Model_Active_Trading_Days'].iloc[-1]) else 0
                    }
                }

                stocks_results[ticker]["models"][model]["equity_curve"] = {
                    "metrics": {
                        "buy_and_hold": {
                            "ending_value": float(model_oos_wf_pred_bt['BH_Value'].iloc[-1]) if not pd.isna(model_oos_wf_pred_bt['BH_Value'].iloc[-1]) else 0,
                            "activity_adjusted_value": float(model_oos_wf_pred_bt['BH_Value'].iloc[-1] / 1) if not pd.isna(model_oos_wf_pred_bt['BH_Value'].iloc[-1]) else 0,
                            "sharp_ratio": float(model_oos_wf_pred_bt['BH_Annualized_Sharpe_Ratio'].iloc[-1]) if not pd.isna(model_oos_wf_pred_bt['BH_Annualized_Sharpe_Ratio'].iloc[-1]) else 0
                        },
                        "model": {
                            "ending_value": float(model_oos_wf_pred_bt['Model_Value'].iloc[-1]) if not pd.isna(model_oos_wf_pred_bt['Model_Value'].iloc[-1]) else 0,
                            "activity_adjusted_value": float(model_oos_wf_pred_bt['Model_Value'].iloc[-1] / (model_oos_wf_pred_bt['Model_Traded_Days'].iloc[-1] / model_oos_wf_pred_bt['Total_Days'].iloc[-1])) if not pd.isna(model_oos_wf_pred_bt['Model_Value_Over_Activity'].iloc[-1]) else 0,
                            "sharp_ratio": float(model_oos_wf_pred_bt['Model_Annualized_Sharpe_Ratio'].iloc[-1]) if not pd.isna(model_oos_wf_pred_bt['Model_Annualized_Sharpe_Ratio'].iloc[-1]) else 0
                        }
                    },
                    "chart_data": {
                        "dates": model_oos_wf_pred_bt['Date'].dt.strftime('%Y-%m-%d').tolist(),
                        "buy_and_hold": {
                            "name": "Buy and Hold",
                            "values": model_oos_wf_pred_bt['BH_Value'].fillna(0).tolist()
                        },
                        "model": {
                            "name": model,
                            "values": model_oos_wf_pred_bt['Model_Value'].fillna(0).tolist()
                        }
                    }
                }

                stocks_results[ticker]["models"][model]["latest_predictions"] = model_oos_results_latest['Prediction'].to_dict()
                stocks_results[ticker]["models"][model]["latest_probabilities"] = model_oos_results_latest['Prediction_Prob'].to_dict()
                stocks_results[ticker]["models"][model]["latest_dates"] = pd.to_datetime(model_oos_results_latest['Date'].max())
   
        
        final_data=restructure_stocks_results(stocks_results)
        final_summary_data = restructure_summary_results(stocks_results)

        try:
            logger.info("Saving recipe to database", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name
            })
            time_config = TimeConfiguration(
                start_date=datetime.strptime(required_data["start_date"], "%Y-%m-%d").date(),
                end_date=datetime.strptime(required_data["end_date"], "%Y-%m-%d").date(),
                prediction_horizon=required_data["pred_horizon"],
                train_days=required_data["in_sample"],
                test_days=required_data["out_of_sample"]
            )
            db.add(time_config)
            await db.flush()

            
            is_wf_pred_bt = is_wf_pred_bt.replace([float('inf'), float('-inf'),np.nan], None)
            oos_wf_pred_bt = oos_wf_pred_bt.replace([float('inf'), float('-inf'),np.nan], None)
            

            # First convert DataFrames to dictionaries with safe values
            is_wf_pred_bt_dict = dataframe_to_dict_safe(is_wf_pred_bt)
            os_wf_pred_bt_dict = dataframe_to_dict_safe(oos_wf_pred_bt)

            # Then clean any remaining NaN values in the nested dictionaries
            is_wf_pred_bt_clean = clean_json_data(is_wf_pred_bt_dict)
            os_wf_pred_bt_clean = clean_json_data(os_wf_pred_bt_dict)

        
            recipe = Recipe(
                name=required_data["name"],
                description=required_data["description"],
                created_by=current_user.id,
                created_at=datetime.utcnow(),
                stock_list=required_data['tickers'],
                time_config_id=time_config.id,
                normalization=required_data['normalization_method'],
                status="created",
                is_wf_pred_bt=is_wf_pred_bt_clean,  # Convert DataFrame safely
                os_wf_pred_bt=os_wf_pred_bt_clean  # Convert DataFrame safely
            )
            db.add(recipe)
            await db.flush()

            recipe_feature_config = RecipeFeatureConfig(
                recipe_id=recipe.id,
                selected_features=payload.get('indicators'),
                created_at=datetime.utcnow()
            )
            db.add(recipe_feature_config)

            models = []
            for model_name in required_data["models_to_run"]:
                model = await db.execute(select(Model).where(Model.name == model_name))
                model = model.scalar_one_or_none()
                
                if not model:
                    model = Model(name=model_name)
                    db.add(model)
                    await db.flush()
                
                models.append(model)

            for model in models:
                model_config = RecipeModelConfig(
                    model_id=model.id,
                    recipe_id=recipe.id,
                    parameters={
                        "hyperparams": model_parameter[model.name],
                        "prob_threshold": required_data["prob_threshold"],
                        "enable_pca": required_data["enable_pca"],
                        "pca_variance": required_data.get("pca_variance",0.8),
                        "pca_method": required_data.get("pca_method",'linear'),
                    },
                    pca_enabled=required_data["enable_pca"] == "Y",
                    pca_method=required_data.get("pca_method",None),
                    created_at=datetime.utcnow()
                )
                db.add(model_config)

            trading_parameters ={"initial_investment":required_data['initial_investment'],
                                 "prob_threshold":required_data['prob_threshold'],
                                 "trading_fee":required_data["trading_fee"],
                                 "backtest_type":required_data["backtest_type"],
                                 "strategy_type": required_data["strategy_type"]}

            backtest_result = BacktestResult(
                recipe_id=recipe.id,
                run_at=datetime.utcnow(),
                metrics=final_data['metrics'],
                activity=final_data['activity'],
                equity_curve=final_data['equity_curve'],
                latest_predictions=final_data['latest_predictions'],
                latest_probabilities=final_data['latest_probabilities'],
                summary=final_summary_data['summary'],
                feature_importance=feature_importance_results,
                trading_parameters=trading_parameters,
                backtest_type=required_data["backtest_type"].upper(),
                strategy_type= required_data["strategy_type"].upper(),
                trading_fee=required_data['trading_fee'],
                annual_risk_free_rate=required_data['annual_risk_free_rate'],
                initial_investment=required_data['initial_investment'],
                total_runtime=float(total_runtime)
            )
            db.add(backtest_result)
            
            await db.commit()

            logger.info("Recipe creation completed", extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'recipe_id': str(recipe.id),
                'runtime': backtest_result.total_runtime
            })

            return {
                "status": "success",
                "message": "Recipe created and models trained successfully",
                "data": {
                    "recipe_id": recipe.id,
                    "backtest_result_id": backtest_result.id,
                    "normalization_method": recipe.normalization,
                    "stocks": {
                        ticker: {
                            "models": {
                                model: {
                                    "metrics": stocks_results[ticker]["models"][model]["metrics"],
                                    "activity": stocks_results[ticker]["models"][model]["activity"],
                                    "equity_curve": stocks_results[ticker]["models"][model]["equity_curve"],
                                    "latest_predictions": stocks_results[ticker]["models"][model]["latest_predictions"],
                                    "latest_probabilities": stocks_results[ticker]["models"][model]["latest_probabilities"]
                                } for model in required_data["models_to_run"]
                            }
                        } for ticker in required_data["tickers"]
                    },
                    "total_runtime": backtest_result.total_runtime,
                    "summary": final_summary_data['summary'],
                    "feature_importance": feature_importance_results,
                    "trading_parameters": backtest_result.trading_parameters,
                }
            }

        except SQLAlchemyError as db_error:
            await db.rollback()
            user_friendly_message = get_user_friendly_db_error(db_error)
            logger.error("Database error", exc_info=True, extra={
                'user_id': str(current_user.id),
                'recipe_name': recipe_name,
                'error': user_friendly_message
            })
            return create_error_response(
                status_code=400,
                message=user_friendly_message
            )

    except HTTPException as http_error:
        logger.error("HTTP error", exc_info=True, extra={
            'user_id': str(current_user.id),
            'recipe_name': recipe_name,
            'status_code': http_error.status_code,
            'error': http_error.detail
        })
        await db.rollback()
        return create_error_response(
            status_code=http_error.status_code,
            message=http_error.detail
        )
    
    except Exception as e:
        await db.rollback()
        import traceback
        error_traceback = traceback.format_exc()
        logger.error("Error in create_new_recipe", exc_info=True, extra={
            'error': str(e),
            'traceback': error_traceback,
            'user_id': str(current_user.id),
            'recipe_name': payload.get('name', 'unknown'),
            'tickers': payload.get('tickers', [])
        })
        return create_error_response(
            status_code=500,
            message=f"An unexpected error occurred: {str(e)}\nTraceback:\n{error_traceback}"
        )