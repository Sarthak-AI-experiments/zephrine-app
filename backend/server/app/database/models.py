from datetime import datetime
from typing import Optional, Dict, Any, List
from sqlalchemy import String, Boolean, DateTime, ForeignKey, Text, Date, Integer, Numeric, JSON, Column, Float, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .db_base import Base
import uuid
from sqlalchemy import Enum as SQLAlchemyEnum
from enum import Enum

def generate_uuid() -> str:
    return str(uuid.uuid4())

class UserRole(str, Enum):
    ADMIN = "admin"
    PREMIUM = "premium"
    NON_SUBSCRIBED = "non_subscribed"

class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
    username: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String, nullable=True)
    provider: Mapped[str] = mapped_column(String, nullable=True)
    first_name: Mapped[Optional[str]] = mapped_column(String)
    last_name: Mapped[Optional[str]] = mapped_column(String)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    role: Mapped[UserRole] = mapped_column(String, default=UserRole.NON_SUBSCRIBED)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    recipes = relationship("Recipe", back_populates="created_by_user")
    blacklisted_tokens = relationship("BlacklistedToken", back_populates="user")

class SSOUser(Base):
    __tablename__ = "sso_users"

    id = Column(Integer, primary_key=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    provider = Column(String)  # 'google', 'github', etc.
    created_at = Column(DateTime, default=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)
    
    def __repr__(self):
        return f"<User {self.username}>"

# class Stock(Base):
#     __tablename__ = "stocks"

#     id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
#     symbol: Mapped[str] = mapped_column(String, unique=True)
#     name: Mapped[str] = mapped_column(String)
#     description: Mapped[Optional[str]] = mapped_column(Text)
#     is_active: Mapped[bool] = mapped_column(Boolean, default=True)
#     created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

#     # Relationships
#     stock_configs = relationship("RecipeStockConfig", back_populates="primary_stock")

class RecipeFeatureConfig(Base):
    __tablename__ = "recipe_feature_config"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
    recipe_id: Mapped[str] = mapped_column(String, ForeignKey("recipes.id"))
    selected_features: Mapped[Dict[str, Any]] = mapped_column(JSON)
    # feature_parameters: Mapped[Dict[str, Any]] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    recipe = relationship("Recipe", back_populates="feature_configs", foreign_keys=[recipe_id])

class Recipe(Base):
    __tablename__ = "recipes"
    __table_args__ = (
        # Composite unique constraint on name and created_by
        # This allows different users to have recipes with the same name
        UniqueConstraint('name', 'created_by', name='uq_recipe_name_user'),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
    name: Mapped[str] = mapped_column(String)  
    description: Mapped[Optional[str]] = mapped_column(Text)
    created_by: Mapped[str] = mapped_column(String, ForeignKey("users.id"))
    status: Mapped[str] = mapped_column(String)
    # feature_config_id: Mapped[Optional[str]] = mapped_column(String, ForeignKey("recipe_feature_config.id"))
    # normalization_id: Mapped[Optional[str]] = mapped_column(String, ForeignKey("recipe_normalization.id"))
    time_config_id: Mapped[Optional[str]] = mapped_column(String, ForeignKey("time_configurations.id"))
    # model_config_id: Mapped[Optional[str]] = mapped_column(String, ForeignKey("recipe_model_configs.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    last_edited_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    stock_list: Mapped[Optional[List[str]]] = mapped_column(JSON, default=list)
    normalization: Mapped[Optional[str]] = mapped_column(default="minmax")
    is_wf_pred_bt: Mapped[Dict[str, Any]] = mapped_column(JSON, default=lambda: {})
    os_wf_pred_bt: Mapped[Dict[str, Any]] = mapped_column(JSON, default=lambda: {})

    # Relationships
    created_by_user = relationship("User", back_populates="recipes", foreign_keys=[created_by])
    # stock_configs = relationship("RecipeStockConfig", back_populates="recipe")
    feature_configs = relationship("RecipeFeatureConfig", back_populates="recipe", foreign_keys=[RecipeFeatureConfig.recipe_id])
    # feature_config = relationship("RecipeFeatureConfig", back_populates="recipe", foreign_keys=[feature_config_id])
    # normalization = relationship("RecipeNormalization", foreign_keys=[normalization_id], back_populates="recipes")
    time_config = relationship("TimeConfiguration", back_populates="recipes", foreign_keys=[time_config_id])
    model_configs = relationship("RecipeModelConfig", back_populates="recipe", cascade="all, delete-orphan", lazy="dynamic")
    backtest_results = relationship("BacktestResult", back_populates="recipe")

# class RecipeStockConfig(Base):
#     __tablename__ = "recipe_stock_config"

#     id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
#     recipe_id: Mapped[str] = mapped_column(String, ForeignKey("recipes.id"))
#     primary_stock_id: Mapped[str] = mapped_column(String, ForeignKey("stocks.id"))
#     additional_stocks: Mapped[Dict[str, Any]] = mapped_column(JSON)
#     created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

#     # Relationships
#     recipe = relationship("Recipe", back_populates="stock_configs", foreign_keys=[recipe_id])
#     primary_stock = relationship("Stock", back_populates="stock_configs")

# class RecipeNormalization(Base):
#     __tablename__ = "recipe_normalization"

#     id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
#     recipe_id: Mapped[str] = mapped_column(String, ForeignKey("recipes.id"))
#     method: Mapped[str] = mapped_column(String)
#     parameters: Mapped[Dict[str, Any]] = mapped_column(JSON)
#     created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

#     # Relationships
#     recipes = relationship("Recipe", back_populates="normalization", foreign_keys=[Recipe.normalization_id])


class Feature(Base):
    __tablename__ = "features"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
    name: Mapped[str] = mapped_column(String,unique=True)
    default_parameters: Mapped[Dict[str, Any]] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # recipes = relationship("Recipe", back_populates="_config")



class TimeConfiguration(Base):
    __tablename__ = "time_configurations"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
    start_date: Mapped[datetime] = mapped_column(Date)
    end_date: Mapped[datetime] = mapped_column(Date)
    prediction_horizon: Mapped[int] = mapped_column(Integer)
    train_days: Mapped[int] = mapped_column(Integer)
    test_days: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    recipes = relationship("Recipe", back_populates="time_config")

class Model(Base):
    __tablename__ = "models"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
    name: Mapped[str] = mapped_column(String,unique=True)
    type: Mapped[str] = mapped_column(String)
    description: Mapped[Optional[str]] = mapped_column(Text)
    default_parameters: Mapped[Dict[str, Any]] = mapped_column(JSON)
    parameter_ranges: Mapped[Dict[str, Any]] = mapped_column(JSON)    
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    model_configs = relationship("RecipeModelConfig", back_populates="model")

class RecipeModelConfig(Base):
    __tablename__ = "recipe_model_configs"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
    recipe_id: Mapped[str] = mapped_column(String, ForeignKey("recipes.id"))
    model_id: Mapped[str] = mapped_column(String, ForeignKey("models.id"))
    parameters: Mapped[Dict[str, Any]] = mapped_column(JSON)
    pca_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    pca_varience_threshold: Mapped[Optional[float]] = mapped_column(default=None)
    pca_method: Mapped[Optional[str]] = mapped_column(default=None)  
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    # Relationships
    model = relationship("Model", back_populates="model_configs")
    recipe = relationship("Recipe", back_populates="model_configs")


class BacktestType(Enum):
    FIXED = "fixed"
    COMPOUNDED = "compounded"

class StrategyType(Enum):
    LONG = "long"
    SHORT = "short"


class BacktestResult(Base):
    __tablename__ = "backtest_results"
    
    id: Mapped[str] = mapped_column(String, primary_key=True, default=generate_uuid)
    recipe_id = Column(String, ForeignKey("recipes.id"))
    run_at = Column(DateTime, default=datetime.utcnow)
    
    # Store metrics in JSON fields
    metrics = Column(JSON)  # Store in-sample and out-of-sample metrics
    activity = Column(JSON)  # Store activity metrics for both buy-and-hold and model
    equity_curve = Column(JSON)  # Store equity curve metrics and chart data
    summary = Column(JSON)
    feature_importance = Column(JSON)  # Store feature importance data
    
    # Store trading parameters per stock and model
    trading_parameters = Column(JSON)  # Structure: {"TICKER": {"MODEL": {"initial_investment": float, "trading_fee": float, "annual_risk_free_rate": float}}}

    initial_investment = Column(Integer)
    trading_fee = Column(Float)
    annual_risk_free_rate = Column (Float)

    backtest_type = Column(SQLAlchemyEnum(BacktestType), nullable=False)  # Ensure this field is not nullable
    strategy_type = Column(SQLAlchemyEnum(StrategyType), nullable=False)  # Ensure this field is not nullable

    # Latest Results
    latest_predictions = Column(JSON)  # Store latest day predictions
    latest_probabilities = Column(JSON)
    latest_date = Column(DateTime)
    
    # Performance Metrics
    total_runtime = Column(Float)
    
    # Relationships
    recipe = relationship("Recipe", back_populates="backtest_results")

class BlacklistedToken(Base):
    """Model for storing blacklisted/revoked tokens"""
    __tablename__ = "blacklisted_tokens"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    token = Column(String, unique=True, nullable=False, index=True)
    token_type = Column(String, nullable=False)  # 'access' or 'refresh'
    blacklisted_at = Column(DateTime, default=datetime.utcnow)
    expires_at = Column(DateTime, nullable=False)
    user_id = Column(String, ForeignKey('users.id'), nullable=False)
    
    # Relationships
    user = relationship("User", back_populates="blacklisted_tokens")
    
    def __repr__(self):
        return f"<BlacklistedToken(token={self.token[:10]}..., type={self.token_type}, user_id={self.user_id})>"
