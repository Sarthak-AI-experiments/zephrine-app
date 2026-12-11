from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from ...database.db import get_session
from ...database.models import Recipe, BacktestResult, User
from ..schemas.recipe import RecipeResponseSchema
from sqlalchemy import select, func
from uuid import UUID 
from ...main_tool.new_utils.exceptions import create_error_response
from ...core.auth.authentication import get_current_active_user, check_user_role

router = APIRouter()

@router.get("/api/v2/recipes/my_recipes")
async def get_my_recipes(
    page: int = 1, 
    limit: int = 6, 
    search: str = None,
    sort_by: str = Query("last_edited_at", description="Sort by field: 'last_edited_at' or 'name'"),
    sort_order: str = Query("desc", description="Sort order: 'asc' or 'desc'"),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    try:
        try:
            page = int(page)
            limit = int(limit)

        except Exception:
            return create_error_response(
                status_code=400,
                message="Page and limit must be valid integers"
            )

        if page < 1:
            return create_error_response(
                status_code=400,
                message="Page number must be greater than 0"
            )
        
        if limit < 1:
            return create_error_response(
                status_code=400,
                message="Limit must be greater than 0"
            )
        
        # Validate sort parameters
        valid_sort_fields = ["last_edited_at", "created_at", "name"]
        valid_sort_orders = ["asc", "desc"]
        
        if sort_by not in valid_sort_fields:
            return create_error_response(
                status_code=400,
                message=f"Invalid sort_by value. Must be one of: {', '.join(valid_sort_fields)}"
            )
            
        if sort_order.lower() not in valid_sort_orders:
            return create_error_response(
                status_code=400,
                message=f"Invalid sort_order value. Must be one of: {', '.join(valid_sort_orders)}"
            )
        
        # Use current_user.id instead of hardcoded user
        created_by_id = current_user.id
        
        # Base query with user filter and sorting
        sort_field = getattr(Recipe, sort_by)
        sort_expression = sort_field.asc() if sort_order.lower() == "asc" else sort_field.desc()
        base_query = select(Recipe).where(Recipe.created_by == created_by_id).order_by(sort_expression)
        
        # Add search filter if search term is provided
        if search:
            base_query = base_query.where(Recipe.name.ilike(f"%{search}%"))
        
        # Fetch total count of recipes for the user with search filter
        total_count_query = select(func.count()).where(Recipe.created_by == created_by_id)
        if search:
            total_count_query = total_count_query.where(Recipe.name.ilike(f"%{search}%"))
        
        total_count_result = await db.execute(total_count_query)
        total_count = total_count_result.scalar()

        if total_count == 0:
            return create_error_response(
                status_code=404,
                message="No recipes found. Try searching for something else."
            )

        total_pages = (total_count + limit - 1) // limit  # Ceiling division

        if page > total_pages:
            return create_error_response(
                status_code=400,
                message=f"Page number {page} exceeds total pages {total_pages}"
            )

        offset = (page - 1) * limit
        
        # Add pagination to base query
        query = base_query.offset(offset).limit(limit)
        result = await db.execute(query)
        recipes = result.scalars().all()

        response = {
            "status": "success",
            "message": "Recipes retrieved successfully",
            "data": {
                "page": page,
                "limit": limit,
                "total_count": total_count,
                "total_pages": total_pages,
                "recipes": [
                    {   
                        "id": recipe.id,
                        "name": recipe.name,
                        "created_at": recipe.created_at.isoformat(),
                        "last_edited_at": recipe.last_edited_at.isoformat() if recipe.last_edited_at else None,
                    }
                    for recipe in recipes
                ]
            }
        }
        
        # Add pagination links with search parameter if it exists
        search_param = f"&search={search}" if search else ""
        if page < total_pages:
            response["next_page"] = f"/api/v2/recipes/my_recipes?page={page + 1}&limit={limit}&sort_by={sort_by}&sort_order={sort_order}{search_param}"
        if page > 1:
            response["previous_page"] = f"/api/v2/recipes/my_recipes?page={page - 1}&limit={limit}&sort_by={sort_by}&sort_order={sort_order}{search_param}"

        return response
    
    except Exception as e:
        return create_error_response(
            status_code=500,
            message=f"Failed to fetch recipes: {str(e)}"
        )