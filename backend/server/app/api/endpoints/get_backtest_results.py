from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from ...database.db import get_session
from ...database.models import Recipe, BacktestResult, RecipeFeatureConfig, TimeConfiguration, User, RecipeModelConfig, Model
from ..schemas.backtest_result_schema import BacktestResultResponseSchema, BacktestResponse
from ...main_tool.new_utils.exceptions import create_error_response
from ...core.auth.authentication import get_current_active_user

router = APIRouter()

@router.get("/api/v2/backtest_results/{recipe_id}", response_model=BacktestResponse)
async def get_backtest_result(
    recipe_id: str, 
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    try:
        # Fetch the recipe
        recipe_result = await db.execute(select(Recipe).where(Recipe.id == recipe_id))
        recipe = recipe_result.scalar_one_or_none()
        if not recipe:
            return create_error_response(
                status_code=404,
                message="Recipe not found"
            )

        # Check if user owns this recipe or is admin
        if recipe.created_by != current_user.id and current_user.role != "admin":
            return create_error_response(
                status_code=403,
                message="You don't have permission to view backtest results for this recipe"
            )

        # Fetch the backtest result
        backtest_result = await db.execute(select(BacktestResult).where(BacktestResult.recipe_id == recipe_id))
        backtest = backtest_result.scalar_one_or_none()
        if not backtest:
            return create_error_response(
                status_code=404,
                message="Backtest result not found for the provided recipe ID"
            )

        # Fetch the feature configurations
        feature_config_result = await db.execute(select(RecipeFeatureConfig).where(RecipeFeatureConfig.recipe_id == recipe_id))
        feature_configs = feature_config_result.scalars().all()

        # Fetch the time configuration
        time_config_result = await db.execute(select(TimeConfiguration).where(TimeConfiguration.id == recipe.time_config_id))
        time_config = time_config_result.scalar_one_or_none()
        if not time_config:
            return create_error_response(
                status_code=404,
                message="Time configuration not found for the provided recipe ID"
            )
        
        # Fetch model configs with hyperparameters
        model_configs_query = (
            select(RecipeModelConfig, Model)
            .join(Model)
            .where(RecipeModelConfig.recipe_id == recipe_id)
        )
        model_configs_result = await db.execute(model_configs_query)
        model_configs = model_configs_result.all()

        # Prepare hyperparameters for response
        hyperparameters = {}
        for model_config, model in model_configs:
            hyperparameters[model.name] = {
                "model_id": model.id,
                "parameters": model_config.parameters
            }

    
        # response_data["data"]["hyperparameters"] = hyperparameters

        # Construct the response
        response_data = {
            "status": "success",
            "message": "Backtest results retrieved successfully",
            "data": {
            "recipe": {
                "id": str(recipe.id),
                "name": recipe.name,
                "description": recipe.description,
                "stock_list": recipe.stock_list,
                "created_by": recipe.created_by,
                "status": recipe.status,
                "normalization": recipe.normalization,
                "created_at": recipe.created_at.isoformat(),
                "last_edited_at": recipe.last_edited_at.isoformat()
            },
            "backtest_result": {
                "metrics": backtest.metrics if backtest.metrics else {},
                "summary": backtest.summary if backtest.summary else {},
                "equity_curve":backtest.equity_curve if backtest.equity_curve else {},
                "activity": backtest.activity if backtest.activity else {},
                "feature_importance": backtest.feature_importance if hasattr(backtest, 'feature_importance') else {},
                "total_runtime": backtest.total_runtime,
                "trading_parameters": backtest.trading_parameters if backtest.trading_parameters else {}
            },
            "feature_configs": [
                {
                    "selected_features": feature_config.selected_features,
                } for feature_config in feature_configs
            ],
            "time_config": {
                "start_date": time_config.start_date.isoformat(),
                "end_date": time_config.end_date.isoformat(),
                "prediction_horizon": time_config.prediction_horizon,
                "train_days": time_config.train_days,
                "test_days": time_config.test_days,
            } if time_config else None
        }
        }
        response_data["data"]["hyperparameters"] = hyperparameters


        return response_data

    except Exception as e:
        return create_error_response(
            status_code=500,
            message=f"Failed to fetch backtest results: {str(e)}"
        )