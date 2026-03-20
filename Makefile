.PHONY: setup backend-setup frontend-setup run stop commit run-e2e stop-e2e

DB_PORT ?= 5432
REDIS_PORT ?= 6379

define stop_session
	@if tmux has-session -t $(1) 2>/dev/null; then \
	  tmux list-windows -t $(1) -F "#{window_index}" | \
	  while read -r win; do \
	    tmux send-keys -t $(1):"$$win" C-c; \
	    tmux send-keys -t $(1):"$$win" "exit" C-m; \
	  done; \
	  while tmux has-session -t $(1) 2>/dev/null; do \
	    sleep 0.1; \
	  done; \
	fi
endef

setup: backend-setup frontend-setup

backend-setup:
	@if [ ! -f backend/.env ]; then cp backend/.env.example backend/.env; fi
	$(MAKE) -C backend install-dev

frontend-setup:
	@if [ ! -f frontend/.env ]; then cp frontend/.env.example frontend/.env; fi
	cd frontend && npm ci

run:
	cd backend && DB_PORT=$(DB_PORT) REDIS_PORT=$(REDIS_PORT) docker compose up -d --wait postgres redis
	tmux new-session -d -s dev
	tmux send-keys -t dev:0 "cd backend && DB_PORT=$(DB_PORT) REDIS_PORT=$(REDIS_PORT) docker compose up postgres redis && exit" C-m
	tmux new-window -t dev:1
	tmux send-keys -t dev:1 "cd backend && $(if $(FRONTEND_PORT),FRONTEND_ORIGIN=http://localhost:$(FRONTEND_PORT) )DB_PORT=$(DB_PORT) CELERY_BROKER_PORT=$(REDIS_PORT) direnv exec . django-admin runserver $(if $(BACKEND_PORT),$(BACKEND_PORT))" C-m
	tmux new-window -t dev:2
	tmux send-keys -t dev:2 "cd frontend && $(if $(FRONTEND_PORT),FRONTEND_PORT=$(FRONTEND_PORT) )npm run dev && exit" C-m
	tmux new-window -t dev:3
	tmux send-keys -t dev:3 "cd backend && $(if $(FRONTEND_PORT),FRONTEND_ORIGIN=http://localhost:$(FRONTEND_PORT) )DB_PORT=$(DB_PORT) CELERY_BROKER_PORT=$(REDIS_PORT) direnv exec . ./etc/run_worker.sh" C-m
	tmux attach -t dev

stop:
	$(call stop_session,dev)

commit:
	cd backend && direnv exec . $(MAKE) commit
	cd frontend && npm run commit

run-e2e:
	cd frontend && npm run build
	cd backend && DB_PORT=$(DB_PORT) REDIS_PORT=$(REDIS_PORT) docker compose --env-file .env.e2e run --rm app make collectstatic
	cd backend && DB_PORT=$(DB_PORT) REDIS_PORT=$(REDIS_PORT) docker compose --env-file .env.e2e run --rm app ./etc/run_preflight.sh
	cd backend && DB_PORT=$(DB_PORT) REDIS_PORT=$(REDIS_PORT) docker compose --env-file .env.e2e up -d --wait
	cd frontend && npm run test:e2e

stop-e2e:
	cd backend && DB_PORT=$(DB_PORT) REDIS_PORT=$(REDIS_PORT) docker compose --env-file .env.e2e down -v
