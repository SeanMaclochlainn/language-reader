tmux list-windows -t dev -F "#{window_index}" | while read -r win; do
  tmux send-keys -t dev:"$win" C-c
  tmux send-keys -t dev:"$win" "exit" C-m
done
