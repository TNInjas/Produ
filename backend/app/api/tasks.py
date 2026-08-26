from fastapi import APIRouter
from app.schemas.models import TaskCreate, TaskResponse, TaskStatusUpdate, TaskCancelRequest, TaskCancelResponse
from app.services.task_service import TaskService

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])

@router.post("", response_model=TaskResponse, status_code=201)
def create_task(payload: TaskCreate):
    return TaskService.create_task(payload)

@router.patch("/{task_id}/status", response_model=TaskResponse)
def update_task_status(task_id: int, payload: TaskStatusUpdate):
    return TaskService.update_status(task_id, payload.status)

@router.post("/{task_id}/cancel", response_model=TaskCancelResponse)
def cancel_task(task_id: int, payload: TaskCancelRequest):
    return TaskService.cancel_task(task_id, payload.reason)

@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: int):
    TaskService.delete_task(task_id)
