from fastapi import APIRouter
from typing import List
from app.schemas.models import TaskTypeCreate, TaskTypeResponse
from app.services.task_type_service import TaskTypeService

router = APIRouter(prefix="/api/task-types", tags=["Task Types"])

@router.get("", response_model=List[TaskTypeResponse])
def get_task_types():
    return TaskTypeService.get_all_types()

@router.post("", response_model=TaskTypeResponse)
def upsert_task_type(payload: TaskTypeCreate):
    return TaskTypeService.upsert_type(payload)

@router.delete("/{type_id}", status_code=204)
def delete_task_type(type_id: int):
    TaskTypeService.delete_type(type_id)
