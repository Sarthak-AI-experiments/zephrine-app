from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from sqlalchemy.orm import selectinload
from ...database.db import get_session
from ...database.models import Recipe, BacktestResult, TimeConfiguration, Model, RecipeModelConfig, RecipeFeatureConfig, User
from datetime import datetime
from typing import Dict, Any
from ...main_tool.new_utils.model_training import run_models
from ...main_tool.utils.classify_predictions import classify_predictions
from ...main_tool.utils.backtest import backtest
from ...main_tool.new_utils.hyperparameter_validation import validate_hyperparams, EXPECTED_HYPERPARAMS
from ...main_tool.new_utils.exceptions import create_error_response
from ...main_tool.new_utils.recipe_summary import restructure_summary_results
from ...main_tool.new_utils.user_friendly_error import get_user_friendly_db_error
import json
from ...core.auth.authentication import get_current_active_user
import pandas as pd
import numpy as np
from ...main_tool.utils.logger import logger
from ...main_tool.common.data_utils import restructure_stocks_results,dataframe_to_dict_safe,clean_json_data


router = APIRouter()

@router.patch("/api/v2/recipes/{recipe_id}")
async def update_recipe(
    recipe_id: str, 
    payload: Dict[str, Any], 
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    try:
        logger.debug("Starting recipe update", extra={
            'recipe_id': recipe_id,
            'user_id': str(current_user.id)
        })

        # Find the recipe
        query = select(Recipe).where(Recipe.id == recipe_id).options(selectinload(Recipe.time_config))
        result = await db.execute(query)
        recipe = result.scalar_one_or_none()
        
        if not recipe:
            logger.error("Recipe not found", extra={'recipe_id': recipe_id, 'user_id': str(current_user.id)})
            return create_error_response(
                status_code=404,
                message="Recipe Not Found"
            )

        # Check if user owns this recipe or is admin
        if recipe.created_by != current_user.id and current_user.role != "admin":
            logger.error("Not authorized to update this recipe", extra={
                'recipe_id': recipe_id,
                'user_id': str(current_user.id)
            })
            return create_error_response(
                status_code=403,
                message="You don't have permission to update this recipe"
            )

        logger.debug("Found recipe", extra={'recipe_id': recipe_id,'user_id': str(current_user.id)})

        # Validate payload fields similar to create_new_recipe
        if 'start_date' in payload or 'end_date' in payload:
            current_date = datetime.now()
            min_date = datetime(2010, 1, 1)

            
            if 'start_date' in payload:
                start_date = payload.get('start_date', None)

                if not isinstance(start_date, str):
                    logger.error("Invalid start_date format", extra={
                        'recipe_id': recipe_id,
                        'user_id': str(current_user.id)
                    })
                    return create_error_response(
                    status_code=400,
                    message="start_date and end_date must be strings in ISO format (YYYY-MM-DD)"
                    )
                try:
                    start_date=datetime.strptime(start_date, "%Y-%m-%d")
                except ValueError:
                    logger.error("Invalid start_date format", extra={
                        'recipe_id': recipe_id,
                        'user_id': str(current_user.id)
                    })
                    return create_error_response(
                    status_code=400,
                    message="start_date and end_date must be strings in ISO format (YYYY-MM-DD)"
                )

                if start_date > current_date:
                    logger.error("start_date cannot be in the future", extra={
                        'recipe_id': recipe_id,
                        'user_id': str(current_user.id)
                    })
                    return create_error_response(
                        status_code=400,
                        message="start_date and end_date cannot be in the future"
                    )
                if start_date < min_date:
                    logger.error("start_date cannot be before year 2010", extra={
                        'recipe_id': recipe_id,
                        'user_id': str(current_user.id)
                    })
                    return create_error_response(
                        status_code=400,
                        message="start_date cannot be before year 2010"
                    )
            

            if "end_date" in payload:
                end_date = payload.get('end_date', None)

                if not isinstance(end_date, str):
                    logger.error("Invalid end_date format", extra={
                        'recipe_id': recipe_id,
                        'user_id': str(current_user.id)
                    })
                    return create_error_response(
                    status_code=400,
                    message="start_date and end_date must be strings in ISO format (YYYY-MM-DD)"
            )
                
                try:
                    end_date=datetime.strptime(end_date, "%Y-%m-%d")
                except ValueError:
                    logger.error("Invalid end_date format", extra={
                        'recipe_id': recipe_id,
                        'user_id': str(current_user.id)
                    })
                    return create_error_response(
                    status_code=400,
                    message="start_date and end_date must be strings in ISO format (YYYY-MM-DD)"
                )

                if end_date > current_date:
                    logger.error("end_date cannot be in the future", extra={
                        'recipe_id': recipe_id,
                        'user_id': str(current_user.id)
                    })
                    return create_error_response(
                        status_code=400,
                        message="start_date and end_date cannot be in the future"
                    )
                
                if end_date < min_date:
                    logger.error("end_date cannot be before year 2010", extra={
                        'recipe_id': recipe_id,
                        'user_id': str(current_user.id)
                    })
                    return create_error_response(
                        status_code=400,
                        message="end_date cannot be before year 2010"
                    )
                
        if 'tickers' in payload:
            if not isinstance(payload['tickers'], list) or not all(isinstance(t, str) for t in payload['tickers']):
                logger.error("Invalid tickers format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                raise HTTPException(status_code=400, detail="tickers must be a list of strings")

        if 'indicators' in payload:
            if not isinstance(payload['indicators'], dict):
                logger.error("Invalid indicators format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                                status_code=400,
                                message="indicators must be in correct format"
                            )
            indicators = payload.get("indicators")
            ohlcv_columns = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"]
            include_ohlcv = [col.title() for col in indicators.keys() if col in ohlcv_columns]
            if not include_ohlcv:
                include_ohlcv = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"]
                
            # Remove OHLCV columns from indicators list since they'll be handled separately
            indicator_list = {
                ind: indicators[ind] for ind in indicators if ind not in ohlcv_columns
            }
            # if not indicator_list:
            #     indicator_list = [{"SMA": [2]}]
            indicators = indicator_list
            
            
        if 'models_to_run' in payload:
            if not isinstance(payload['models_to_run'], list) or not all(isinstance(m, str) for m in payload['models_to_run']):
                logger.error("Invalid models_to_run format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                                status_code=400,
                                message="models_to_run must be a list of strings"
                            )
        if 'pred_horizon' in payload:
            if not isinstance(payload['pred_horizon'], int) or payload['pred_horizon'] <= 0:
                logger.error("Invalid pred_horizon format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                status_code=400,
                message="prediction_horizon must be a positive integer greater than 1."
            )
        if 'in_sample' in payload:
            if not isinstance(payload['in_sample'], int) or payload['in_sample'] <= 0:
                logger.error("Invalid in_sample format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                status_code=400,
                message="train_days must be a positive integer greater than 1"
            )

        if 'out_of_sample' in payload:
            if not isinstance(payload['out_of_sample'], int) or payload['out_of_sample'] <= 0:
                logger.error("Invalid out_of_sample format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                status_code=400,
                message="test_days must be a positive integer greater than 1"
            )

        if 'initial_investment' in payload:
            if not isinstance(payload['initial_investment'], (int, float)) or payload['initial_investment'] < 0:
                logger.error("Invalid initial_investment format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                status_code=400,
                message="initial_investment must be a non-negative number"
            )

        if 'annual_risk_free_rate' in payload:
            if not isinstance(payload['annual_risk_free_rate'], (int, float)) or payload['annual_risk_free_rate'] < 0:
                logger.error("Invalid annual_risk_free_rate format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                status_code=400,
                message="annual_risk_free_rate must be a non-negative number"
            )

        if 'trading_fee' in payload:
            if not isinstance(payload['trading_fee'], (int, float)) or payload['trading_fee'] < 0 or payload['trading_fee'] >1:
                logger.error("Invalid trading_fee format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                status_code=400,
                message="trading_fee must be a non-negative number"
            )
        if 'backtest_type' in payload:
            if not isinstance(payload["backtest_type"], (str)) or not (payload["backtest_type"] in ("fixed", "compounded")):
                logger.error("Invalid backtest_type format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                    status_code=400,
                    message="Backtest type can only be between 'fixed' and 'compounded'"
                )
        if 'strategy_type' in payload:
            if not isinstance(payload["strategy_type"], (str)) or not (payload["strategy_type"] in ("long", "short")):
                logger.error("Invalid strategy_type format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                    status_code=400,
                    message="Strategy type type can only be between 'Long' and 'Short"
                )
        if 'prob_threshold' in payload:
           if not isinstance(payload["prob_threshold"], (int, float)) or not (0 <= payload["prob_threshold"] <= 1):
                logger.error("Invalid prob_threshold format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                    status_code=400,
                    message="prob_threshold must be a float between 0 and 0.7"
                )
        if 'pca_variance' in payload:
            if not isinstance(payload["pca_variance"], (int, float)) or not (0 <= payload["pca_variance"] <= 1):
                logger.error("Invalid pca_variance format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                    status_code=400,
                    message="pca_variance must be a number between 0 and 1"
                )

        if 'enable_pca' in payload:
            valid_enable_pca_values = ["Y", "N"]
            if payload['enable_pca'] not in valid_enable_pca_values:
                logger.error("Invalid enable_pca format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                status_code=400,
                message="enable_pca must be 'Y' or 'N'"
            )

        if 'feature_importance_switch' in payload:
            valid_feature_importance_values = ["Y", "N"]
            if payload['feature_importance_switch'] not in valid_feature_importance_values:
                logger.error("Invalid feature_importance_switch format", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id)
                })
                return create_error_response(
                status_code=400,
                message="feature_importance_switch must be 'Y' or 'N'"
            )

        # Update TimeConfiguration if it exists
        if recipe.time_config_id:
            time_config = recipe.time_config

            if time_config:
                if 'start_date' in payload:
                    time_config.start_date = datetime.strptime(payload['start_date'], "%Y-%m-%d").date()
                if 'end_date' in payload:
                    time_config.end_date = datetime.strptime(payload['end_date'], "%Y-%m-%d").date()
                if 'pred_horizon' in payload:
                    time_config.prediction_horizon = payload['pred_horizon']
                if 'in_sample' in payload:
                    time_config.train_days = payload['in_sample']
                if 'out_of_sample' in payload:
                    time_config.test_days = payload['out_of_sample']


        # Update RecipeModelConfig if models_to_run is provided
        if 'models_to_run' in payload:
            # First, validate that all models exist
            model_names = payload['models_to_run']
            models_query = select(Model).where(Model.name.in_(model_names))
            models_result = await db.execute(models_query)
            models = models_result.scalars().all()
            models_by_name = {model.name: model for model in models}

            if len(models) != len(model_names):
                existing_model_names = set(models_by_name.keys())
                missing_models = [name for name in model_names if name not in existing_model_names]
                logger.error("Models not found", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id),
                    'missing_models': missing_models
                })
                return create_error_response(
                    status_code=400,
                    message=f"Models not found: {missing_models}"
                )

            # Get existing model configs for parameter preservation
            configs_query = select(RecipeModelConfig, Model).join(Model).where(RecipeModelConfig.recipe_id == recipe.id)
            configs_result = await db.execute(configs_query)
            existing_configs = configs_result.all()
            existing_params = {
                model.name: config.parameters.get("hyperparams", {})
                for config, model in existing_configs
            }

            # Initialize hyperparameters dictionary
            model_hyperparams = {}
            # Handle hyperparameters for each model
            for model_name in model_names:
                if 'hyperparams' in payload and payload['hyperparams'] and model_name in payload['hyperparams']:
                    # Use new parameters from payload if provided
                    model_hyperparams[model_name] = payload['hyperparams'][model_name]
                elif model_name in existing_params:
                    # Keep existing parameters for models that aren't being updated
                    model_hyperparams[model_name] = existing_params[model_name]
                else:
                    # Use default parameters for new models
                    model_hyperparams[model_name] = EXPECTED_HYPERPARAMS.get(model_name, {})

            # Validate all hyperparameters
            valid, validation_message, model_parameter = validate_hyperparams(model_names, model_hyperparams)
            if not valid:
                logger.error("Invalid hyperparameters", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id),
                    'validation_message': validation_message
                })
                return create_error_response(
                    status_code=400,
                    message=validation_message
                )
                
            # Delete existing model configs
            for model_name in model_names:
                model = models_by_name[model_name]
                
                # Look up existing config for this model
                existing_config = next((config for config, m in existing_configs if m.name == model_name), None)
                existing_params = existing_config.parameters if existing_config else {}

                # Prepare new parameters dict, merging with existing ones
                new_parameters = {
                    "hyperparams": model_parameter[model_name],  # Required/validated input
                    "prob_threshold": payload.get("prob_threshold", existing_params.get("prob_threshold", 0.5)),
                    "enable_pca": payload.get("enable_pca", existing_params.get("enable_pca", "N")),
                    "pca_variance": payload.get("pca_variance", existing_params.get("pca_variance", 0.8)),
                    "pca_method": payload.get("pca_type", existing_params.get("pca_method", "linear")),
                }

                # PCA-specific fields (outside of parameters JSON)
                pca_enabled = payload.get("enable_pca", existing_config.pca_enabled if existing_config else "N") == "Y"
                pca_variance = (
                    payload.get("pca_variance", existing_config.pca_varience_threshold if existing_config else 0.8)
                    if pca_enabled else None
                )
                pca_method = (
                    payload.get("pca_type", existing_config.pca_method if existing_config else "linear")
                    if pca_enabled else None
                )

                if existing_config:
                    # ✅ Update existing config
                    existing_config.parameters = new_parameters
                    existing_config.pca_enabled = pca_enabled
                    existing_config.pca_varience_threshold = pca_variance
                    existing_config.pca_method = pca_method
                else:
                    # ✅ Create new config
                    new_model_config = RecipeModelConfig(
                        recipe_id=recipe.id,
                        model_id=model.id,
                        parameters=new_parameters,
                        pca_enabled=pca_enabled,
                        pca_varience_threshold=pca_variance,
                        pca_method=pca_method
                    )
                    db.add(new_model_config)

            # ✅ Save all changes
            await db.flush()


        # Update recipe fields
        for field, value in payload.items():
            if field not in ['results', 'time_config_id', 'feature_configs', 'model_configs', 'indicators', 'tickers'] and hasattr(recipe, field):
                setattr(recipe, field, value)

        # Handle tickers update (maps to stock_list)
        if 'tickers' in payload:
            recipe.stock_list = payload['tickers']

        # Handle indicators update (features)
        if 'indicators' in payload:
            # Get or create feature config
            feature_config_query = select(RecipeFeatureConfig).where(RecipeFeatureConfig.recipe_id == recipe.id)
            feature_config_result = await db.execute(feature_config_query)
            feature_config = feature_config_result.scalar_one_or_none()

            if feature_config:
                feature_config.selected_features = payload.get('indicators')
            else:
                new_feature_config = RecipeFeatureConfig(
                    recipe_id=recipe.id,
                    selected_features=payload.get('indicators')
                )
                db.add(new_feature_config)

        # Update last edited timestamp
        recipe.last_edited_at = datetime.utcnow()

        # If only name is being updated, just commit and return
        if set(payload.keys()) == {'name'}:
            await db.commit()
            return {
                "status": "success",
                "message": "Recipe name updated successfully",
                "data": {
                    "id": str(recipe.id),
                    "name": recipe.name,
                    "last_edited_at": recipe.last_edited_at.isoformat()
                }
            }

        # Prepare to run models if necessary fields were updated
        model_related_fields = {'start_date', 'end_date', 'pred_horizon', 'in_sample', 'out_of_sample',
                              'models_to_run', 'selected_features', 'indicators', 'tickers', 'norm_method',
                              'enable_pca', 'pca_variance', 'pca_type', 'feature_importance_switch', 'hyperparams'}
        
        backtest_only_fields = {'backtest_type', 'strategy_type', 'annual_risk_free_rate', 'initial_investment','prob_threshold', 'trading_fee'}
        # Check if only backtest-related fields are being updated
        updated_fields = set(payload.keys())
        needs_full_model_run = bool(updated_fields & model_related_fields)
        needs_backtest_only = bool(updated_fields & backtest_only_fields) and not needs_full_model_run
        logger.debug(f"Fields being updated: {updated_fields}")
        logger.debug(f"Needs full model run: {needs_full_model_run}")
        logger.debug(f"Needs backtest only: {needs_backtest_only}")

        if needs_backtest_only:
            try:
                # Delete existing backtest results
                await db.execute(delete(BacktestResult).where(BacktestResult.recipe_id == recipe.id))
                # Convert stored predictions to DataFrames
                is_wf_pred_bt = pd.DataFrame(recipe.is_wf_pred_bt)
                os_wf_pred_bt = pd.DataFrame(recipe.os_wf_pred_bt)  # Fixed attribute name
                
                # Log parameters for debugging
                logger.debug("Starting backtest with parameters:")
                logger.debug(f"is_wf_pred shape: {is_wf_pred_bt.shape}")
                logger.debug(f"oos_wf_pred shape: {os_wf_pred_bt.shape}")
                logger.debug(f"pred_horizon: {recipe.time_config.prediction_horizon}")
                logger.debug(f"backtest_type: {payload.get('backtest_type', 'fixed')}")
                
                # Import backtest function here to avoid naming conflicts
                from ...main_tool.utils.backtest import backtest
                
                # Get existing model configs to use their values
                existing_model_configs = await db.execute(
                    select(RecipeModelConfig)
                    .where(RecipeModelConfig.recipe_id == recipe.id)
                )
                existing_model_configs = {config.model_id: config for config in existing_model_configs.scalars().all()}

                # Get existing backtest results for trading parameters
                existing_backtest = await db.execute(
                    select(BacktestResult)
                    .where(BacktestResult.recipe_id == recipe.id)
                    .order_by(BacktestResult.run_at.desc())
                    .limit(1)
                )
                existing_backtest = existing_backtest.scalar_one_or_none()
                # Use existing values if not provided in payload
                initial_investment = payload.get("initial_investment", existing_backtest.initial_investment if existing_backtest else 1000)
                trading_fee = payload.get("trading_fee", existing_backtest.trading_fee if existing_backtest else 0.0)
                prob_threshold = payload.get("prob_threshold", existing_backtest.prob_threshold if existing_backtest else 0.5)
                backtest_type = payload.get("backtest_type", existing_backtest.backtest_type if existing_backtest else "fixed")
                strategy_type = payload.get("strategy_type", existing_backtest.strategy_type if existing_backtest else "Long")
                annual_risk_free_rate = payload.get("annual_risk_free_rate", existing_backtest.annual_risk_free_rate if existing_backtest else 0.0)
                # Run classify_predictions with all three required arguments
                is_wf_pred_bt, os_wf_pred_bt = classify_predictions(is_wf_pred_bt, os_wf_pred_bt, prob_threshold)
                # Run backtest with existing values
                results = backtest(
                    is_wf_pred=is_wf_pred_bt,
                    oos_wf_pred=os_wf_pred_bt,
                    initial_investment=initial_investment,
                    pred_horizon=recipe.time_config.prediction_horizon,
                    trading_fee=trading_fee,
                    backtest_type=backtest_type,
                    annual_risk_free_rate=annual_risk_free_rate
                )
                
                # Unpack results tuple - backtest only returns is_backtest_df and oos_backtest_df
                is_wf_pred_bt, os_wf_pred_bt = results
                
                # Process results similar to create recipe
                stocks_results = {}
                
                # Get tickers and models from recipe configs
                model_configs = await db.execute(
                    select(RecipeModelConfig, Model)
                    .join(Model, RecipeModelConfig.model_id == Model.id)
                    .where(RecipeModelConfig.recipe_id == recipe.id)
                )
                model_configs = model_configs.all()
                models_to_run = [model.name for _, model in model_configs]
                
                tickers = recipe.stock_list if recipe.stock_list else []
                for ticker in tickers:
                    if ticker not in stocks_results:
                        stocks_results[ticker] = {"models": {}}
                    
                    ticker_is_wf = is_wf_pred_bt[is_wf_pred_bt['Ticker'] == ticker]
                    ticker_oos_wf = os_wf_pred_bt[os_wf_pred_bt['Ticker'] == ticker]
                    
                    # Skip if no results for this ticker
                    if ticker_is_wf.empty or ticker_oos_wf.empty:
                        logger.warning(f"No results found for ticker {ticker}")
                        continue
                    
                    for model in models_to_run:
                        if model not in stocks_results[ticker]["models"]:
                            stocks_results[ticker]["models"][model] = {}
                        
                        # Use correct filtering
                        model_is_wf_pred_bt = ticker_is_wf[ticker_is_wf['Model'] == model]
                        model_oos_wf_pred_bt = ticker_oos_wf[ticker_oos_wf['Model'] == model]
                        model_oos_wf_pred_bt = model_oos_wf_pred_bt.iloc[:-1]

                        # Skip if no results for this model
                        if model_is_wf_pred_bt.empty or model_oos_wf_pred_bt.empty:
                            logger.warning(f"No results found for model {model} on ticker {ticker}")
                            continue
                            
                        model_oos_wf_pred_bt = model_oos_wf_pred_bt.iloc[:-1]
                        
                        # Calculate metrics with error handling
                        stocks_results[ticker]["models"][model]["metrics"] = {
                            "in_sample": {
                                "accuracy": float(model_is_wf_pred_bt['Accuracy_All_IS'].unique()[0]) if not model_is_wf_pred_bt.empty and len(model_is_wf_pred_bt['Accuracy_All_IS'].unique()) > 0 else 0.0,
                                "recall": float(model_is_wf_pred_bt['Recall_All_IS'].unique()[0]) if not model_is_wf_pred_bt.empty and len(model_is_wf_pred_bt['Recall_All_IS'].unique()) > 0 else 0.0,
                                "f1_score": float(model_is_wf_pred_bt['F1 Score_All_IS'].unique()[0]) if not model_is_wf_pred_bt.empty and len(model_is_wf_pred_bt['F1 Score_All_IS'].unique()) > 0 else 0.0,
                                "auc_roc": float(model_is_wf_pred_bt['AUC-ROC_All_IS'].unique()[0]) if not model_is_wf_pred_bt.empty and len(model_is_wf_pred_bt['AUC-ROC_All_IS'].unique()) > 0 else 0.0,
                                "precision": float(model_is_wf_pred_bt['Precision_All_IS'].unique()[0]) if not model_is_wf_pred_bt.empty and len(model_is_wf_pred_bt['Precision_All_IS'].unique()) > 0 else 0.0
                            },
                            "out_of_sample": {
                                "accuracy": float(model_oos_wf_pred_bt['Accuracy_All_OOS'].unique()[0]) if not model_oos_wf_pred_bt.empty and len(model_oos_wf_pred_bt['Accuracy_All_OOS'].unique()) > 0 else 0.0,
                                "recall": float(model_oos_wf_pred_bt['Recall_All_OOS'].unique()[0]) if not model_oos_wf_pred_bt.empty and len(model_oos_wf_pred_bt['Recall_All_OOS'].unique()) > 0 else 0.0,
                                "f1_score": float(model_oos_wf_pred_bt['F1 Score_All_OOS'].unique()[0]) if not model_oos_wf_pred_bt.empty and len(model_oos_wf_pred_bt['F1 Score_All_OOS'].unique()) > 0 else 0.0,
                                "auc_roc": float(model_oos_wf_pred_bt['AUC-ROC_All_OOS'].unique()[0]) if not model_oos_wf_pred_bt.empty and len(model_oos_wf_pred_bt['AUC-ROC_All_OOS'].unique()) > 0 else 0.0,
                                "precision": float(model_oos_wf_pred_bt['Precision_All_OOS'].unique()[0]) if not model_oos_wf_pred_bt.empty and len(model_oos_wf_pred_bt['Precision_All_OOS'].unique()) > 0 else 0.0
                            }
                        }
                        
                        stocks_results[ticker]["models"][model]["activity"] = {
                            "buy_and_hold": {
                                "buy_days": int(model_oos_wf_pred_bt['Total_Days'].iloc[-1]) if not pd.isna(model_oos_wf_pred_bt['Total_Days'].iloc[-1]) else 0,
                                "sell_days": 0,
                                "dollars_risked": float(os_wf_pred_bt['BH_Total_Invested'].iloc[-1]) if not pd.isna(os_wf_pred_bt['BH_Total_Invested'].iloc[-1]) else 0,
                                "buy_activity": 100.0
                            },
                            "model": {
                                "buy_days": int(model_oos_wf_pred_bt[model_oos_wf_pred_bt['Prediction'] == 1]['Date'].count() * recipe.time_config.prediction_horizon) if not pd.isna(model_oos_wf_pred_bt['Model_Traded_Days'].iloc[-1]) else 0,
                                "sell_days": int(model_oos_wf_pred_bt[model_oos_wf_pred_bt['Prediction'] == 0]['Date'].count() * recipe.time_config.prediction_horizon) if not pd.isna(model_oos_wf_pred_bt['Model_Do_Nothing_Days'].iloc[-1]) else 0,
                                "dollars_risked": float(model_oos_wf_pred_bt['Prediction'].cumsum().iloc[-1] * initial_investment) if not pd.isna(model_oos_wf_pred_bt['Model_Total_Invested'].iloc[-1]) else 0,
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
                                "dates": pd.to_datetime(model_oos_wf_pred_bt['Date']).dt.strftime('%Y-%m-%d').tolist(),
                                "buy_and_hold": {
                                    "name": "Buy and Hold",
                                    "values": model_oos_wf_pred_bt['BH_Value'].fillna(0).astype(float).tolist()
                                },
                                "model": {
                                    "name": model,
                                    "values": model_oos_wf_pred_bt['Model_Value'].fillna(0).astype(float).tolist()
                                }
                            }
                        }
                
                # Calculate summary like in create_recipe       
                final_data=restructure_stocks_results(stocks_results)
                summary = restructure_summary_results(stocks_results)
            
                is_wf_pred_bt = is_wf_pred_bt.replace([float('inf'), float('-inf')], None)
                oos_wf_pred_bt = os_wf_pred_bt.replace([float('inf'), float('-inf')], None)

                # First convert DataFrames to dictionaries with safe values
                is_wf_pred_bt_dict = dataframe_to_dict_safe(is_wf_pred_bt)
                os_wf_pred_bt_dict = dataframe_to_dict_safe(oos_wf_pred_bt)

                # Then clean any remaining NaN values in the nested dictionaries
                is_wf_pred_bt_clean = clean_json_data(is_wf_pred_bt_dict)
                os_wf_pred_bt_clean = clean_json_data(os_wf_pred_bt_dict)
                # Create new backtest result with summary
                try:
                    new_backtest = BacktestResult(
                        recipe_id=recipe.id,
                        run_at=datetime.utcnow(),
                        metrics=final_data['metrics'],
                        activity=final_data['activity'],
                        equity_curve=final_data['equity_curve'],
                        summary=summary['summary'],
                        trading_parameters={
                            "initial_investment": initial_investment,
                            "prob_threshold": prob_threshold,
                            "trading_fee": trading_fee,
                            "backtest_type": backtest_type,
                            "strategy_type": strategy_type
                        },
                        backtest_type=backtest_type.upper(),
                        initial_investment=initial_investment,
                        trading_fee=trading_fee,
                        annual_risk_free_rate=annual_risk_free_rate,
                        strategy_type=strategy_type.upper(),
                        total_runtime=0.0
                    )
                    
                    db.add(new_backtest)
                    await db.commit()
                    await db.refresh(new_backtest)
                
                except SQLAlchemyError as db_error:
                    await db.rollback()
                    user_friendly_message = get_user_friendly_db_error(db_error)
                    logger.error("Error creating backtest result", extra={
                        'recipe_id': recipe_id,
                        'user_id': str(current_user.id),
                        'error': str(db_error)
                    })
                    return create_error_response(
                        status_code=400,
                        message=user_friendly_message
                    )

                # Fetch all required data for response
                query = (
                    select(Recipe)
                    .where(Recipe.id == recipe_id)
                    .options(
                        selectinload(Recipe.time_config),
                        selectinload(Recipe.feature_configs)
                    )
                )
                result = await db.execute(query)
                recipe = result.scalar_one_or_none()

                # Fetch model configs separately
                model_configs_query = (
                    select(RecipeModelConfig, Model)
                    .join(Model)
                    .where(RecipeModelConfig.recipe_id == recipe_id)
                )
                model_configs_result = await db.execute(model_configs_query)
                model_configs = model_configs_result.all()

                # Fetch feature configs
                feature_configs_query = select(RecipeFeatureConfig).where(RecipeFeatureConfig.recipe_id == recipe_id)
                feature_configs_result = await db.execute(feature_configs_query)
                feature_configs = feature_configs_result.scalars().all()

                # Construct the response
                response_data = {
                    "recipe": {
                        "id": str(recipe.id),
                        "name": recipe.name,
                        "description": recipe.description,
                        "stock_list": recipe.stock_list,
                        "created_by": recipe.created_by,
                        "status": "modified",
                        "normalization": recipe.normalization,
                        "created_at": recipe.created_at.isoformat(),
                        "last_edited_at": recipe.last_edited_at.isoformat()
                    },
                    "backtest_result": {
                        "metrics": new_backtest.metrics if new_backtest and new_backtest.metrics else {},
                        "summary": new_backtest.summary if new_backtest and new_backtest.summary else {},
                        "equity_curve": new_backtest.equity_curve if new_backtest and new_backtest.equity_curve else {},
                        "activity": new_backtest.activity if new_backtest and new_backtest.activity else {},
                        "backtest_type": new_backtest.backtest_type if new_backtest and new_backtest.backtest_type else {},
                        "strategy_type": new_backtest.strategy_type if new_backtest and new_backtest.strategy_type else {},                
                        "feature_importance": new_backtest.feature_importance if new_backtest and hasattr(new_backtest, 'feature_importance') else {},
                        "total_runtime": new_backtest.total_runtime if new_backtest else None,
                        "trading_parameters": new_backtest.trading_parameters if new_backtest and new_backtest.trading_parameters else {},
                        "initial_investment": new_backtest.initial_investment if new_backtest and new_backtest.initial_investment else None,
                        "trading_fee": new_backtest.trading_fee if new_backtest and new_backtest.trading_fee else None
                    },
                    "feature_configs": [
                        {
                            "selected_features": feature_config.selected_features,
                        } for feature_config in feature_configs
                    ],
                    "time_config": {
                        "start_date": recipe.time_config.start_date.isoformat(),
                        "end_date": recipe.time_config.end_date.isoformat(),
                        "prediction_horizon": recipe.time_config.prediction_horizon,
                        "train_days": recipe.time_config.train_days,
                        "test_days": recipe.time_config.test_days,
                    } if recipe.time_config else None
                }
                hyperparameters = {}
                for model_config, model in model_configs:
                    if model:
                        hyperparameters[model.name] = {
                            "model_id": model.id,
                            "parameters": model_config.parameters
                        }

                response_data["hyperparameters"] = hyperparameters
                
                return {
                    "status": "success",
                    "message": "Recipe updated successfully",
                    "data": response_data
                }
        
            except Exception as e:
                await db.rollback()
                logger.error("Error during backtest processing", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id),
                    'error': str(e)
                })
                return create_error_response(
                    status_code=400,
                    message=f"Error during backtest processing: {str(e)}"
                )

        elif needs_full_model_run:
            logger.debug("Preparing to process updates...")
            
            # # Delete existing backtest results
            # await db.execute(delete(BacktestResult).where(BacktestResult.recipe_id == recipe.id))
            # logging.debug("Deleted existing backtest results")

            # Get current recipe state
            time_config = recipe.time_config
            logger.debug(f"Time config: {time_config.__dict__ if time_config else None}")
            
            model_configs = await db.execute(select(RecipeModelConfig, Model).join(Model, RecipeModelConfig.model_id == Model.id).where(RecipeModelConfig.recipe_id == recipe.id))
            model_configs = model_configs.all()
            logger.debug(f"Found {len(model_configs) if model_configs else 0} model configs")

            # Get feature config for indicators
            feature_config = await db.execute(
                select(RecipeFeatureConfig).where(RecipeFeatureConfig.recipe_id == recipe.id)
            )
            feature_config = feature_config.scalar_one_or_none()
            logger.debug(f"Feature config found: {feature_config is not None}")
            
            current_indicators = feature_config.selected_features if feature_config else {}
            ohlcv_columns = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"]
            include_ohlcv = [col.title() for col in current_indicators.keys() if col in ohlcv_columns]
            if not include_ohlcv:
                include_ohlcv = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"]
                
            # Remove OHLCV columns from indicators list since they'll be handled separately
            indicator_list = {
                ind: current_indicators[ind] for ind in current_indicators if ind not in ohlcv_columns
            }
            # if not indicator_list:
            #     indicator_list = [{"SMA": [2]}]
            current_indicators = indicator_list
            logger.debug(f"Current indicators: {current_indicators}")

            # Process indicators based on whether they're in payload
            if "indicators" in payload:
                indicators = payload.get("indicators")
                ohlcv_columns = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"]
                include_ohlcv = [col.title() for col in indicators.keys() if col in ohlcv_columns]
                if not include_ohlcv:
                    include_ohlcv = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"]
                    
                # Remove OHLCV columns from indicators list since they'll be handled separately
                indicator_list = {
                ind: indicators[ind] for ind in indicators if ind not in ohlcv_columns
            }
                # if not indicator_list:
                #     indicator_list = [{"SMA": [2]}]
                indicators = indicator_list
            else:
                # Use existing indicators from recipe
                indicators = current_indicators
                # Extract OHLCV from existing indicators
                ohlcv_columns = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"]
                include_ohlcv = [col for col in current_indicators.keys() if col in ohlcv_columns]
                if not include_ohlcv:
                    include_ohlcv = ["OPEN", "HIGH", "LOW", "CLOSE", "VOLUME"]
                
                # Remove OHLCV from current indicators
                indicators = {ind: params for ind, params in current_indicators.items() if ind not in ohlcv_columns}
            
            # Get most recent backtest result
            latest_backtest = await db.execute(
                select(BacktestResult)
                .where(BacktestResult.recipe_id == recipe.id)
                .order_by(BacktestResult.run_at.desc())
            )
            latest_backtest = latest_backtest.scalar_one_or_none()
            logger.debug(f"Latest backtest found: {latest_backtest is not None}")

            await db.execute(delete(BacktestResult).where(BacktestResult.recipe_id == recipe.id))
            logger.debug("Deleted existing backtest results")

            # Define current state from existing values or defaults
            # Get model parameters from existing configs
            model_parameters = {}
            for config, model in model_configs:
                if config.parameters:  # If parameters exist
                    model_parameters[model.name] = config.parameters
                else:  # Use default parameters from model
                    model_parameters[model.name] = model.default_parameters
            current_state = {
                "indicators":  current_indicators,
                "tickers": payload.get("tickers", recipe.stock_list),
                "models_to_run": payload.get("models_to_run", [config.model.name for config, _ in model_configs]),
                "start_date": payload.get("start_date", time_config.start_date.strftime("%Y-%m-%d")),
                "end_date": payload.get("end_date", time_config.end_date.strftime("%Y-%m-%d")),
                "prob_threshold": payload.get("prob_threshold", latest_backtest.trading_parameters.get("prob_threshold", 0.5) if latest_backtest else 0.5),
                "in_sample": payload.get("in_sample", time_config.train_days),
                "out_of_sample": payload.get("out_of_sample", time_config.test_days),
                "initial_investment": payload.get("initial_investment", latest_backtest.initial_investment if latest_backtest else 1000),
                "annual_risk_free_rate": payload.get("annual_risk_free_rate", latest_backtest.annual_risk_free_rate if latest_backtest else 0.0),
                "backtest_type": payload.get("backtest_type", latest_backtest.backtest_type.value if latest_backtest else "fixed"),
                "strategy_type": payload.get("strategy_type", latest_backtest.strategy_type.value if latest_backtest else "Long"),
                "trading_fee": payload.get("trading_fee", latest_backtest.trading_fee if latest_backtest else 0.0),
                "norm_method": payload.get("norm_method", recipe.normalization or "zscore"),
                "enable_pca": payload.get("enable_pca", any(config.pca_enabled for config, _ in model_configs)),
                "pca_variance": payload.get("pca_variance", next((config.pca_varience_threshold for config, _ in model_configs if config.pca_enabled), 0.8)),
                "pca_type": payload.get("pca_type", next((config.pca_method for config, _ in model_configs if config.pca_enabled), "linear")),
                "feature_importance_switch": payload.get("feature_importance_switch", "N"),
                "indicator_comp": payload.get("indicator_comp", "agg_rows"),
                "aggregation_method": payload.get("aggregation_method", "agg_row"),
                "pred_horizon": payload.get("pred_horizon", time_config.prediction_horizon),
                "models_parameters": payload.get("models_parameters", model_parameters)  # Add model parameters
            }
            try:
                # Run models with parameters
                results = run_models(
                    indicators=current_state["indicators"],
                    prob_threshold=current_state["prob_threshold"],
                    tickers=current_state["tickers"],
                    start_date=current_state["start_date"],
                    end_date=current_state["end_date"],
                    pred_horizon=current_state["pred_horizon"],
                    in_sample=current_state["in_sample"],
                    out_of_sample=current_state["out_of_sample"],
                    models_to_run=current_state["models_to_run"],
                    norm_method=current_state["norm_method"],
                    enable_pca=current_state["enable_pca"],
                    pca_variance=current_state["pca_variance"],
                    pca_type=current_state["pca_type"],
                    include_ohlcv=include_ohlcv,
                    feature_importance_switch=current_state["feature_importance_switch"],
                    initial_investment=current_state["initial_investment"],
                    trading_fee=current_state["trading_fee"],
                    backtest_type=current_state["backtest_type"],
                    strategy_type= current_state["strategy_type"],
                    annual_risk_free_rate=current_state["annual_risk_free_rate"],
                    indicator_comp=current_state["indicator_comp"],
                    aggregation_method=current_state["aggregation_method"],
                    models_parameters=current_state["models_parameters"]
                )
                if not isinstance(results, tuple) or len(results) != 6:
                    min_required_days = max(
                    current_state['pred_horizon'] * 10,  # At least 10 prediction periods
                    current_state['in_sample'] + current_state['out_of_sample'],  # Combined training periods
                    30  # Minimum trading days
                )
                    error_body = results.body.decode("utf-8")
                    error_data = json.loads(error_body)
                    error_msg = str(error_data['message'])
                    if "Ticker" in error_msg:
                        error_msg = "Unable to fetch Ticker due to RateLimiting, Please try again after some time"
                    # date_diff = (current_state['end_date'] - current_state['start_date']).days
                    suggested_days = min_required_days * 2  # Double the minimum days for better variation

                    # error_msg = (
                    #         f"Current date range: {current_state['start_date']} to {current_state['end_date']} days. "
                    #         f"Try selecting a wider date range and adjust the prediction horizon"
                    #     )
                    logger.error("Model execution failed", extra={
                        'recipe_id': recipe_id,
                        'user_id': str(current_user.id),
                        'error': error_msg
                    })
                    return create_error_response(
                        status_code=400,
                        message=f"Model execution failed: {error_msg}"
                    )

            # Unpack results
                is_wf_pred_bt, oos_wf_pred_bt, oos_results_latest, oos_results_yesterday_results_archive, total_runtime, feature_importance_df = results

            except HTTPException:
                raise
            except Exception as e:
                logger.exception("Unexpected error during model execution", extra={
                    'recipe_id': recipe_id,
                    'user_id': str(current_user.id),
                    'error': str(e)
                })
                return create_error_response(
                        status_code=400,
                        message=f"Unexpected error during model execution: {str(e)}"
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
            # Store the results
            stocks_results = {}
            # oos_wf_pred_bt = oos_wf_pred_bt.iloc[:-1]
            model_configs = await db.execute(select(RecipeModelConfig, Model).join(Model, RecipeModelConfig.model_id == Model.id).where(RecipeModelConfig.recipe_id == recipe.id))
            model_configs = model_configs.all()
            models_to_run = [model.name for _, model in model_configs]
            
            tickers = recipe.stock_list if recipe.stock_list else []
            for ticker in tickers:
                if ticker not in stocks_results:
                    stocks_results[ticker]={"models":{}}            
                
                ticker_is_wf = is_wf_pred_bt[is_wf_pred_bt['Ticker'] == ticker]
                ticker_oos_wf = oos_wf_pred_bt[oos_wf_pred_bt['Ticker'] == ticker]
                # ticker_oos_wf =ticker_oos_wf.iloc[:-1]
                ticker_latest = oos_results_latest[oos_results_latest['Ticker'] == ticker]

                for model in models_to_run:

                    if model not in stocks_results[ticker]["models"]:
                        stocks_results[ticker]["models"][model] = {}
                
                    # Use same filtering as create_recipe
                    model_is_wf_pred_bt = ticker_is_wf[ticker_is_wf['Model'] == model]
                    model_oos_wf_pred_bt = ticker_oos_wf[ticker_oos_wf['Model'] == model]
                    model_oos_wf_pred_bt = model_oos_wf_pred_bt.iloc[:-1]
                    model_oos_results_latest = ticker_latest[ticker_latest['Model'] == model]

                    # Skip if no results for this model
                    if model_is_wf_pred_bt.empty or model_oos_wf_pred_bt.empty:
                        logger.warning(f"No results found for model {model} on ticker {ticker}")
                        continue
                                                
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
                            "dollars_risked": float(model_oos_wf_pred_bt['BH_Total_Invested'].iloc[-1]) if not pd.isna(model_oos_wf_pred_bt['BH_Total_Invested'].iloc[-1]) else 0,
                            "buy_activity": 100.0
                        },
                        "model": {
                            "buy_days": int(model_oos_wf_pred_bt[model_oos_wf_pred_bt['Prediction'] == 1]['Date'].count() * current_state['pred_horizon']) if not pd.isna(model_oos_wf_pred_bt['Model_Traded_Days'].iloc[-1]) else 0,
                            "sell_days": int(model_oos_wf_pred_bt[model_oos_wf_pred_bt['Prediction'] == 0]['Date'].count() * current_state['pred_horizon']) if not pd.isna(model_oos_wf_pred_bt['Model_Do_Nothing_Days'].iloc[-1]) else 0,
                            "dollars_risked": float(model_oos_wf_pred_bt['Prediction'].cumsum().iloc[-1] * current_state['initial_investment']) if not pd.isna(model_oos_wf_pred_bt['Model_Total_Invested'].iloc[-1]) else 0,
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
                                "values": model_oos_wf_pred_bt['BH_Value'].fillna(0).astype(float).tolist()
                            },
                            "model": {
                                "name": model,
                                "values": model_oos_wf_pred_bt['Model_Value'].fillna(0).astype(float).tolist()
                            }
                        }
                    }

                    stocks_results[ticker]["models"][model]["latest_predictions"] = model_oos_results_latest['Prediction'].to_dict()
                    stocks_results[ticker]["models"][model]["latest_probabilities"] = model_oos_results_latest['Prediction_Prob'].to_dict()
                    stocks_results[ticker]["models"][model]["latest_dates"] = pd.to_datetime(model_oos_results_latest['Date'].max())
   
            
            final_data=restructure_stocks_results(stocks_results)
            final_summary_data = restructure_summary_results(stocks_results)
            
            is_wf_pred_bt = is_wf_pred_bt.replace([float('inf'), float('-inf')], None)
            oos_wf_pred_bt = oos_wf_pred_bt.replace([float('inf'), float('-inf')], None)

            # First convert DataFrames to dictionaries with safe values
            is_wf_pred_bt_dict = dataframe_to_dict_safe(is_wf_pred_bt)
            os_wf_pred_bt_dict = dataframe_to_dict_safe(oos_wf_pred_bt)

            # Then clean any remaining NaN values in the nested dictionaries
            is_wf_pred_bt_clean = clean_json_data(is_wf_pred_bt_dict)
            os_wf_pred_bt_clean = clean_json_data(os_wf_pred_bt_dict)


            # Update recipe normalization method
            recipe.normalization = current_state["norm_method"]
            recipe.is_wf_pred_bt = is_wf_pred_bt_clean
            recipe.os_wf_pred_bt = os_wf_pred_bt_clean
            db.add(recipe)

            # Convert latest_predictions DataFrame to a serializable format
            latest_predictions = {}
            if isinstance(oos_results_latest, pd.DataFrame):
                for col in oos_results_latest.columns:
                    if pd.api.types.is_datetime64_any_dtype(oos_results_latest[col]):
                        # Convert datetime columns to string
                        latest_predictions[col] = oos_results_latest[col].dt.strftime('%Y-%m-%d').to_dict()
                    else:
                        # Convert other columns ensuring they're JSON serializable
                        latest_predictions[col] = oos_results_latest[col].apply(lambda x: float(x) if isinstance(x, (int, float)) else str(x)).to_dict()
            
            trading_parameters ={"initial_investment":current_state['initial_investment'],
                                 "prob_threshold":current_state['prob_threshold'],
                                 "trading_fee":current_state["trading_fee"],
                                 "backtest_type":current_state["backtest_type"],
                                 "strategy_type": current_state["strategy_type"]}
            
            # Create backtest result
            backtest_result = BacktestResult(
                recipe_id=recipe.id,
                run_at=datetime.utcnow(),
                metrics=final_data['metrics'],
                activity=final_data['activity'],
                equity_curve=final_data['equity_curve'],
                latest_predictions=final_data['latest_predictions'],
                latest_probabilities=final_data['latest_probabilities'],
                summary=final_summary_data['summary'],
                trading_parameters=trading_parameters,
                backtest_type=current_state["backtest_type"].upper(),
                strategy_type= current_state["strategy_type"].upper(),
                trading_fee=float(current_state['trading_fee']),
                initial_investment= int(current_state['initial_investment']),
                annual_risk_free_rate= float(current_state['annual_risk_free_rate']),
                total_runtime=float(total_runtime)
            )
            
            db.add(backtest_result)
            logger.debug("Added backtest result to database")

        await db.commit()
        logger.debug("Database changes committed")

        # Fetch the backtest result
        backtest_result = await db.execute(select(BacktestResult).where(BacktestResult.recipe_id == recipe_id))
        backtest = backtest_result.scalar_one_or_none()

        # Fetch the feature configurations
        feature_config_result = await db.execute(select(RecipeFeatureConfig).where(RecipeFeatureConfig.recipe_id == recipe_id))
        feature_configs = feature_config_result.scalars().all()

        # Fetch the time configuration
        time_config_result = await db.execute(select(TimeConfiguration).where(TimeConfiguration.id == recipe.time_config_id))
        time_config = time_config_result.scalar_one_or_none()
        # Construct the response
        response_data = {
            "recipe": {
                "id": str(recipe.id),
                "name": recipe.name,
                "description": recipe.description,
                "stock_list": recipe.stock_list,
                "created_by": recipe.created_by,
                "status": "modified",
                "normalization": recipe.normalization,
                "created_at": recipe.created_at.isoformat(),
                "last_edited_at": recipe.last_edited_at.isoformat()
            },
            "backtest_result": {
                "metrics": backtest.metrics if backtest and backtest.metrics else {},
                "summary": backtest.summary if backtest and backtest.summary else {},
                "equity_curve": backtest.equity_curve if backtest and backtest.equity_curve else {},
                "activity": backtest.activity if backtest and backtest.activity else {},
                "backtest_type": backtest.backtest_type if backtest and backtest.backtest_type else {},
                "strategy_type": backtest.strategy_type if backtest and backtest.strategy_type else {},                
                "feature_importance": backtest.feature_importance if backtest and hasattr(backtest, 'feature_importance') else {},
                "total_runtime": backtest.total_runtime if backtest else None,
                "trading_parameters": backtest.trading_parameters if backtest and backtest.trading_parameters else {}
            },
            "feature_configs": [
                {
                    "id": feature_config.id,
                    "recipe_id": feature_config.recipe_id,
                    "selected_features": feature_config.selected_features,
                    "created_at": feature_config.created_at.isoformat()
                } for feature_config in feature_configs
            ],
            "time_config": {
                "id": time_config.id,
                "start_date": time_config.start_date.isoformat(),
                "end_date": time_config.end_date.isoformat(),
                "prediction_horizon": time_config.prediction_horizon,
                "train_days": time_config.train_days,
                "test_days": time_config.test_days,
                "created_at": time_config.created_at.isoformat()
            } if time_config else None
        }
        hyperparameters = {}
        for model_config, model in model_configs:
            if model:
                hyperparameters[model.name] = {
                    "model_id": model.id,
                    "parameters": model_config.parameters
                }

        response_data["hyperparameters"] = hyperparameters
        return {
            "status":"success",
            "message":"Recipe updated successfully",
            "data":response_data
        }

    except SQLAlchemyError as db_error:
            await db.rollback()
            user_friendly_message = get_user_friendly_db_error(db_error)
            logger.error("Database error", extra={
                'recipe_id': recipe_id,
                'user_id': str(current_user.id),
                'error': str(db_error)
            })
            return create_error_response(
                status_code=400,
                message=user_friendly_message
            )
    
    except Exception as e:
        await db.rollback()
        import traceback
        error_traceback = traceback.format_exc()
        logger.error("Error in update_recipe", exc_info=True, extra={
            'error': str(e),
            'traceback': error_traceback,
            'user_id': str(current_user.id),
            'recipe_name': payload.get('name', 'unknown'),
            'recipe_id': recipe_id
        })
        return create_error_response(
            status_code=500,
            message=f"An unexpected error occurred: {str(e)}\nTraceback:\n{error_traceback}"
        )