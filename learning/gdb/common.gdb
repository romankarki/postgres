# Postgres Internals Lab - settings for every gdb session on a backend.
# Usage:  gdb -p <backend pid> -x gdb/common.gdb

set pagination off
set print pretty on
set print object on
set print elements 200

# Backends receive SIGUSR1 (latch wakeups, procsignals) all the time.
# Don't stop on them; just pass them to the process.
handle SIGUSR1 nostop noprint pass
handle SIGUSR2 nostop noprint pass
handle SIGPIPE nostop noprint pass

# Note: the backend is paused as soon as gdb attaches.
# Type `continue` (or `c`) to let it run again.
