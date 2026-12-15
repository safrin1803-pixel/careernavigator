from typing import List, Optional
import uuid

from pydantic import BaseModel, Field


class AssessmentAnswerInput(BaseModel):
    question_id: uuid.UUID
    selected_option_ids: List[uuid.UUID] = Field(default_factory=list)
    rating_value: Optional[int] = Field(default=None, ge=1, le=5)
    text_response: Optional[str] = None


class AssessmentSubmitRequest(BaseModel):
    responses: List[AssessmentAnswerInput] = Field(..., min_length=1)


class CareerCompareRequest(BaseModel):
    career_ids: List[uuid.UUID] = Field(..., min_length=2, max_length=3)
