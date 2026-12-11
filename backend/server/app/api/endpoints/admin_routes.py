from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ...database.db import get_session
from ...database.models import Recipe, User
from ...core.auth.authentication import check_user_role
import pandas as pd
from io import StringIO

router = APIRouter(prefix="/admin", tags=["admin"])

@router.get("/recipes/{recipe_id}/download-oos-data")
async def download_recipe_oos_data(
    recipe_id: str,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(check_user_role(["admin"]))
):
    """Download the oos_wf_pred_bt data from a recipe as CSV. Admin only endpoint."""
    
    # Get recipe
    result = await db.execute(
        select(Recipe).where(Recipe.id == recipe_id)
    )
    recipe = result.scalar_one_or_none()
    
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")
    
    # Get the oos_wf_pred_bt data
    oos_data = recipe.os_wf_pred_bt
    
    # Convert to DataFrame
    df = pd.DataFrame(oos_data)
    
    # Convert DataFrame to CSV
    output = StringIO()
    df.to_csv(output, index=True)
    csv_data = output.getvalue()
    
    # Create response with CSV data
    response = Response(
        content=csv_data,
        media_type="text/csv"
    )
    
    # Set filename for download
    response.headers["Content-Disposition"] = f"attachment; filename=recipe_{recipe_id}_oos_data.csv"
    
    return response