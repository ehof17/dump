FROM python:3.13-slim-bookworm as base
ENV PYTHONFAULTHANDLER=1 \
    PYTHONHASHSEED=random \
    PYTHONUNBUFFERED=1

WORKDIR /app

FROM base as builder

ENV PIP_DEFAULT_TIMEOUT=100 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PIP_NO_CACHE_DIR=1 \
    POETRY_VERSION=2.2.1

RUN pip install "poetry==$POETRY_VERSION"

COPY pyproject.toml poetry.lock ./
# if your project is stored in src, uncomment line below
# COPY src ./src
# or this if your file is stored in $PROJECT_NAME, assuming `myproject`
# COPY myproject ./myproject

RUN poetry config virtualenvs.in-project true && \
    poetry install --only=main --no-root 




COPY . .



FROM base as final

COPY --from=builder /app/.venv ./.venv
COPY --from=builder /app /app

ENV PATH="/app/.venv/bin:$PATH"
CMD ["./.venv/bin/litestar", "run", "--host", "0.0.0.0", "--port", "8000"]


