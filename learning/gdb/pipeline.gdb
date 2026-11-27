# Postgres Internals Lab - lesson 03: breakpoints on every pipeline stage.
# Usage:  gdb -p <backend pid> -x gdb/common.gdb -x gdb/pipeline.gdb

break exec_simple_query
break pg_parse_query
break pg_analyze_and_rewrite_fixedparams
break pg_rewrite_query
break pg_plan_queries
break PortalStart
break PortalRun
break standard_ExecutorRun
break printtup
break EndCommand

# Print a one-line marker each time a stage is reached, then stop.
commands 1
  printf "\n===== exec_simple_query: \"%s\" =====\n", query_string
end
commands 2
  printf "--> [1] PARSE\n"
end
commands 3
  printf "--> [2] ANALYZE\n"
end
commands 4
  printf "--> [3] REWRITE\n"
end
commands 5
  printf "--> [4] PLAN\n"
end
commands 6
  printf "--> [5] PORTAL START (ExecutorStart)\n"
end
commands 7
  printf "--> [6] PORTAL RUN\n"
end
commands 8
  printf "--> [7] EXECUTOR RUN\n"
end
commands 9
  printf "--> [8] SEND ROW to client (printtup)\n"
end
commands 10
  printf "--> [9] COMMAND COMPLETE\n"
end

printf "Pipeline breakpoints set. Type `c` and run a query in psql.\n"
