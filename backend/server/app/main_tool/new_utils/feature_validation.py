import pandas as pd
import yfinance as yf
from datetime import date, datetime
from typing import Dict, List, Optional

def get_market_days_info(stock_symbol: str, start_date: date, end_date: date) -> Dict:
    """Get actual market days information for a stock"""
    try:
        # Get stock info for IPO date
        stock = yf.Ticker(stock_symbol)
        stock_info = stock.info
        ipo_date = None
        if 'firstTradingDate' in stock_info:
            ipo_date = datetime.fromtimestamp(stock_info['firstTradingDate']).date()

        # Get actual market data
        df = yf.download(stock_symbol, start=start_date, end=end_date)
        
        return {
            "available_market_days": len(df),
            "ipo_date": ipo_date,
            "first_available_date": df.index[0].date() if not df.empty else None,
            "last_available_date": df.index[-1].date() if not df.empty else None,
            "min_start_date": date(2010, 1, 1)
        }
    except Exception as e:
        raise ValueError(f"Error fetching data for {stock_symbol}: {str(e)}")

def validate_recipe_parameters(stock_data: pd.DataFrame, params: dict) -> dict:
    """
    Validates recipe parameters based on actual data availability.
    
    Args:
        stock_data: DataFrame with stock data
        params: Dictionary with:
            - pred_horizon: Prediction horizon
            - in_sample: In-sample days
            - out_of_sample: Out-of-sample days
            - indicators: Dict of indicator names and periods
    """
    validation = {
        "is_valid": True,
        "errors": [],
        "warnings": []
    }
    
    # Get available days per ticker
    days_per_ticker = stock_data.groupby('Ticker').size()
    min_days = days_per_ticker.min()
    
    # 1. Calculate data loss from indicators
    max_indicator_period = max(
        [period for periods in params['indicators'].values() for period in periods]
    ) if params['indicators'] else 0
    
    rows_after_indicators = min_days - max_indicator_period
    
    # 2. Calculate data loss from prediction horizon
    rows_after_pred_horizon = rows_after_indicators - params['pred_horizon']
    
    # 3. Calculate points needed for walkforward validation
    min_points_needed = params['in_sample'] + params['out_of_sample']
    
    # 4. Calculate final available points after filtering nth rows
    final_points = rows_after_pred_horizon // params['pred_horizon']
    
    # Validate parameters
    if rows_after_indicators < 30:
        validation["is_valid"] = False
        validation["errors"].append(
            f"After calculating indicators (max period: {max_indicator_period}), "
            f"only {rows_after_indicators} points remain. Minimum required: 30"
        )
    
    if rows_after_pred_horizon < min_points_needed:
        validation["is_valid"] = False
        validation["errors"].append(
            f"After prediction horizon ({params['pred_horizon']} days), "
            f"only {rows_after_pred_horizon} points remain. "
            f"Need {min_points_needed} for walkforward validation "
            f"(in_sample: {params['in_sample']}, out_of_sample: {params['out_of_sample']})"
        )
    
    if final_points < min_points_needed:
        validation["is_valid"] = False
        validation["errors"].append(
            f"After filtering every {params['pred_horizon']}th row, "
            f"only {final_points} points remain. "
            f"Need {min_points_needed} for walkforward validation"
        )
    
    # Calculate minimum days needed
    min_days_needed = (
        max_indicator_period +  # For indicators
        params['pred_horizon'] +  # For prediction horizon
        (min_points_needed * params['pred_horizon'])  # For walkforward after filtering
    )
    
    # Add warnings if close to limits
    if min_days - min_days_needed < 60:  # Less than 2 months buffer
        validation["warnings"].append(
            f"Limited data buffer ({min_days - min_days_needed} days). "
            "Consider reducing indicator periods or prediction horizon"
        )
    
    # Add recommendations if invalid
    if not validation["is_valid"]:
        recommended_pred_horizon = max(1, min(5, rows_after_indicators // 100))
        recommended_in_sample = max(30, rows_after_indicators // 4)
        recommended_out_sample = max(10, recommended_in_sample // 5)
        
        validation["recommendations"] = {
            "pred_horizon": recommended_pred_horizon,
            "in_sample": recommended_in_sample,
            "out_of_sample": recommended_out_sample,
            "max_indicator_period": rows_after_indicators // 4
        }
    
    return validation

def validate_feature_parameters(
    stock_symbol: str,
    start_date: date,
    end_date: date,
    pred_horizon: int,
    in_sample: int,
    out_of_sample: int,
    indicators: Dict[str, List[int]]
) -> Dict:
    """
    Validates feature parameters for recipe creation.
    
    Args:
        stock_symbol: Stock symbol to validate
        start_date: Start date for analysis
        end_date: End date for analysis
        pred_horizon: Prediction horizon in days
        in_sample: Number of in-sample days
        out_of_sample: Number of out-sample days
        indicators: Dictionary of indicators and their parameters
    """
    # Get market days info
    market_info = get_market_days_info(stock_symbol, start_date, end_date)
    
    # Create validation request
    params = {
        "pred_horizon": pred_horizon,
        "in_sample": in_sample,
        "out_of_sample": out_of_sample,
        "indicators": indicators
    }
    
    # Get stock data for validation
    stock_data = yf.download(stock_symbol, start=start_date, end=end_date)
    stock_data['Ticker'] = stock_symbol
    
    # Validate parameters
    validation = validate_recipe_parameters(stock_data, params)
    
    # Add market info
    validation["market_info"] = market_info
    
    return validation