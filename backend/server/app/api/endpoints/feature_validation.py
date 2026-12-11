from fastapi import APIRouter, HTTPException
from datetime import date, datetime
from typing import Dict, List
import pandas_market_calendars as mcal
import yfinance as yf

from ...api.schemas.feature_validation_schema import (
    StockValidationRequest,
    ValidationResponse
)

router = APIRouter()

@router.post("/validate-features/", response_model=ValidationResponse)
async def validate_features(request: StockValidationRequest):
    """
    Validates parameters in correct order:
    1. Check if total points needed < available days
    2. Check after prediction horizon reduction
    3. Check after indicator period reduction
    """
    try:
        # Get NYSE calendar for accurate market days
        nyse = mcal.get_calendar('NYSE')
        market_days = nyse.valid_days(
            start_date=request.start_date,
            end_date=request.end_date
        )
        total_market_days = len(market_days)

        # Quick check for each ticker's first available date
        market_days_per_ticker = {}
        for ticker in request.tickers:
            ticker_obj = yf.Ticker(ticker)
            info = ticker_obj.info
            
            if 'firstTradingDate' in info:
                start = datetime.fromtimestamp(info['firstTradingDate']).date()
                if start > request.start_date:
                    valid_days = nyse.valid_days(start, request.end_date)
                    market_days_per_ticker[ticker] = len(valid_days)
                else:
                    market_days_per_ticker[ticker] = total_market_days
            else:
                market_days_per_ticker[ticker] = total_market_days

        min_days = min(market_days_per_ticker.values())
        total_points = request.in_sample + request.out_of_sample
        
        # Initialize response
        validation = {
            "is_valid": True,
            "errors": [],
            "warnings": [],
            "market_days": market_days_per_ticker,
            "data_points": {
                "total_days": min_days,
                "required_points": total_points,
                "initial": 0,
                "after_indicators": 0,
                "final_points": 0
            }
        }

        # 1. First convert market days to prediction points
        available_points = min_days // request.pred_horizon
        validation["data_points"]["initial"] = available_points

        # 2. Check if we have enough points for in_sample + out_sample
        if total_points > available_points:
            validation["is_valid"] = False
            validation["errors"].append(
                f"Total points needed ({total_points}) cannot be more than available points ({available_points}). "
                f"Please reduce in_sample ({request.in_sample}) + out_of_sample ({request.out_of_sample}) "
                f"or increase date range."
            )
            return ValidationResponse(**validation)

        # 3. Calculate impact of indicator periods
        max_indicator_period = max(
            [period for periods in request.indicators.values() for period in periods]
        ) if request.indicators else 0

        points_after_indicators = available_points - max_indicator_period
        validation["data_points"]["after_indicators"] = points_after_indicators
        validation["data_points"]["final_points"] = points_after_indicators

        if points_after_indicators < total_points:
            validation["is_valid"] = False
            validation["errors"].append(
                f"After indicator period of {max_indicator_period} days, only {points_after_indicators} points available "
                f"but need {total_points} points. Consider:\n"
                f"• Using shorter indicator periods\n"
                f"• Reducing total points needed\n"
                f"• Increasing date range"
            )
            return ValidationResponse(**validation)

        # 4. Add warnings if close to limits
        if validation["is_valid"]:
            buffer_points = points_after_indicators - total_points
            min_buffer = max(5, int(total_points * 0.1))  # At least 5 points or 10% buffer
            
            if buffer_points < min_buffer:
                validation["warnings"].append(
                    f"Only {buffer_points} extra points available. For better model performance, consider:\n"
                    f"• Using shorter indicator periods (current max: {max_indicator_period})\n"
                    f"• Reducing prediction horizon (current: {request.pred_horizon})\n"
                    f"• Reducing total points needed (current: {total_points})\n"
                    f"• Increasing date range"
                )
        
        return ValidationResponse(**validation)
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))