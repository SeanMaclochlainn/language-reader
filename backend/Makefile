.PHONY: env

env:
	@if [ ! -d venv ]; then python3 -m venv venv; fi
	venv/bin/pip install -U -r requirements/dev.txt

lint:
	isort --check-only .
	black --check --preview .
	flake8
	mypy .

fixup:
	autoflake --in-place --remove-all-unused-imports -r .
	isort .
	black --preview .
