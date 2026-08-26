from fastapi import APIRouter
from typing import List
from app.schemas.models import HabitCreate, HabitResponse
from app.services.habit_service import HabitService

router = APIRouter(prefix="/api/habits", tags=["Habits"])

@router.get("", response_model=List[HabitResponse])
def get_habits():
    return HabitService.get_habits()

@router.post("", response_model=HabitResponse, status_code=201)
def create_habit(payload: HabitCreate):
    return HabitService.create_habit(payload)

@router.delete("/{habit_id}", status_code=204)
def delete_habit(habit_id: int):
    HabitService.delete_habit(habit_id)
