import os
from logging.config import dictConfig
from typing import Any

from celery import Celery
from celery.signals import setup_logging
from django.conf import settings
from django.dispatch import receiver
from django_structlog.celery.signals import bind_extra_task_metadata
from django_structlog.celery.steps import DjangoStructLogInitStep

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "language_reader.site.settings")

app = Celery("language_reader")

app.config_from_object("django.conf:settings", namespace="CELERY")

app.autodiscover_tasks()
app.steps["worker"].add(DjangoStructLogInitStep)


@receiver(bind_extra_task_metadata)
def log_task_arguments(task: Any, logger: Any, **signal_kwargs: Any) -> None:
    logger.info(
        "Task arguments",
        positional_arguments=task.request.args,
        keyword_arguments=task.request.kwargs,
    )


@setup_logging.connect
def configure_worker_logging(**kwargs: Any) -> None:
    dictConfig(settings.LOGGING)
