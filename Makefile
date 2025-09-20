run:
	tmux new-session -d -s dev
	tmux send-keys -t dev:0 "cd backend && docker compose up && exit" C-m
	tmux new-window -t dev:1
	tmux send-keys -t dev:1 "cd backend && direnv exec . django-admin runserver" C-m
	tmux new-window -t dev:2
	tmux send-keys -t dev:2 "cd frontend && npm run dev && exit" C-m
	tmux new-window -t dev:3
	tmux send-keys -t dev:3 "cd backend && direnv exec . ./etc/run_worker.sh" C-m
	tmux attach -t dev

e2e-backend:
	cd backend && JWT_ACCESS_LIFETIME_SECONDS=10 JWT_REFRESH_LIFETIME_SECONDS=3600 direnv exec . django-admin runserver 0.0.0.0:8001

stop:
	tmux list-windows -t dev -F "#{window_index}" | \
	while read -r win; do \
	  tmux send-keys -t dev:"$$win" C-c; \
	  tmux send-keys -t dev:"$$win" "exit" C-m; \
	done
