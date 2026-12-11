from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from ...database.db import get_session
from ...database.models import Recipe, BacktestResult, TimeConfiguration, RecipeFeatureConfig, RecipeModelConfig, User
from ..schemas.recipe import APIResponseSchema
from datetime import datetime
from typing import Dict, Any
from ...core.auth.authentication import get_current_active_user
from ...main_tool.utils.logger import logger

router = APIRouter()

@router.delete("/api/v2/recipes/{recipe_id}", response_model=APIResponseSchema)
async def delete_recipe(
    recipe_id: str,
    db: AsyncSession = Depends(get_session)
):
    try:
        # Find the recipe
        query = select(Recipe).where(Recipe.id == recipe_id)
        result = await db.execute(query)
        recipe = result.scalar_one_or_none()
        
        if not recipe:
            return JSONResponse(
                status_code=404,
                content={
                    "status": "error",
                    "message": "Recipe not found",
                    "data": None
                }
            )

        # Store recipe details for response before deletion
        recipe_details = {
            "id": str(recipe.id),
            "name": recipe.name,
            "description": recipe.description
        }
        
        try:
            # Delete associated BacktestResult first (no dependencies)
            backtest_query = delete(BacktestResult).where(BacktestResult.recipe_id == recipe.id)
            await db.execute(backtest_query)

            # Delete associated RecipeFeatureConfig (no dependencies)
            feature_config_query = delete(RecipeFeatureConfig).where(RecipeFeatureConfig.recipe_id == recipe.id)
            await db.execute(feature_config_query)

            # Delete associated RecipeModelConfig (no dependencies)
            model_config_query = delete(RecipeModelConfig).where(RecipeModelConfig.recipe_id == recipe.id)
            await db.execute(model_config_query)

            # Store the time_config_id if it exists
            time_config_id = recipe.time_config_id
            
            # Remove the reference to time_config before deleting
            if time_config_id:
                recipe.time_config_id = None
                await db.flush()

            # Delete the recipe
            await db.delete(recipe)
            
            # Now delete the TimeConfiguration if it existed
            if time_config_id:
                time_config_query = delete(TimeConfiguration).where(TimeConfiguration.id == time_config_id)
                await db.execute(time_config_query)

            await db.commit()

            return APIResponseSchema(
                status="success",
                message=f"Recipe '{recipe_details['name']}' and all associated data deleted successfully",
                data=None
            )

        except Exception as e:
            await db.rollback()
            raise HTTPException(
                status_code=500,
                detail=f"Failed to delete recipe and associated data: {str(e)}"
            )

    except Exception as e:
        await db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"An unexpected error occurred: {str(e)}"
        )

@router.get("/api/v2/recipes/check_name/{recipe_name}")
async def check_recipe_name(
    recipe_name: str,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """
    Check if a recipe name already exists for the current user
    """
    try:
        logger.debug("Checking recipe name existence", extra={
            'recipe_name': recipe_name,
            'user_id': str(current_user.id)
        })
        
        # Query to check if recipe name exists for current user
        query = select(Recipe).where(
            Recipe.name == recipe_name,
            Recipe.created_by == current_user.id
        )
        result = await db.execute(query)
        existing_recipe = result.scalar_one_or_none()
        
        if existing_recipe:
            logger.debug("Recipe name already exists", extra={
                'recipe_name': recipe_name,
                'user_id': str(current_user.id)
            })
            return {
                "exists": True,
                "message": "Recipe name already exists"
            }
            
        logger.debug("Recipe name is available", extra={
            'recipe_name': recipe_name,
            'user_id': str(current_user.id)
        })
        return {
            "exists": False,
            "message": "Recipe name is available"
        }

    except Exception as e:
        logger.error("Error checking recipe name", extra={
            'recipe_name': recipe_name,
            'user_id': str(current_user.id),
            'error': str(e)
        })
        raise HTTPException(
            status_code=500,
            detail=f"Error checking recipe name: {str(e)}"
        )