.PHONY: env install-dev install-runtime compile-requirements collectstatic lint test fixup commit

PYTHON := python3.14
PIP := $(PYTHON) -m pip
VENV_DIR := .venv-3.14
VENV_PYTHON := $(VENV_DIR)/bin/python
VENV_PIP := $(VENV_PYTHON) -m pip

export DJANGO_SETTINGS_MODULE=language_reader.site.settings

env:
	@if [ ! -d $(VENV_DIR) ]; then $(PYTHON) -m venv $(VENV_DIR); fi

install-runtime:
	$(PIP) install -r requirements.txt -e .

install-dev: env
	$(VENV_PIP) install -U -r requirements/dev.txt
	$(VENV_PIP) install -e .

compile-requirements:
	$(VENV_DIR)/bin/pip-compile -U requirements/main.in

collectstatic:
	DJANGO_SETTINGS_MODULE=language_reader.site.settings $(PYTHON) -m django collectstatic --noinput --clear

lint:
	$(VENV_PYTHON) -m isort --check-only .
	$(VENV_PYTHON) -m black --check --preview .
	$(VENV_PYTHON) -m flake8
	$(VENV_PYTHON) -m mypy .

test:
	$(VENV_PYTHON) -m pytest -v

fixup:
	$(VENV_PYTHON) -m autoflake --in-place --remove-all-unused-imports -r .
	$(VENV_PYTHON) -m isort .
	$(VENV_PYTHON) -m black --preview .

commit: fixup lint test
