.PHONY: dev-backend dev-frontend test migrate lint build

PYTHON ?= .venv/Scripts/python.exe
ifeq (,$(wildcard $(PYTHON)))
	PYTHON := python
endif

dev-backend:
	cd backend && ../$(PYTHON) -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

dev-frontend:
	cd frontend && npm run dev

migrate:
	cd backend && ../$(PYTHON) -m alembic upgrade head

test:
	cd backend && ../$(PYTHON) -m pytest tests -q

build:
	cd frontend && npm run build
