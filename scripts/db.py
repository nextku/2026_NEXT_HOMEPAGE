#!/usr/bin/env python3
"""운영 DB 에 psql 로 붙는다.

.env.local 의 SUPABASE_DB_URL 을 읽어 psql 에 넘긴다. 접속 문자열과 비밀번호는
화면에 찍지 않는다. .env.local 을 source 하지 않는 이유: 비밀번호에 ! 나 $ 가
있으면 셸이 먼저 건드린다.

  python3 scripts/db.py -c "select count(*) from public.profiles"
  python3 scripts/db.py -1 -f supabase/migrations/0025_demoday.sql   # 한 트랜잭션으로 적용

psql 이 필요하다(brew install libpq).
"""
import os
import shutil
import subprocess
import sys
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main() -> int:
    url = None
    with open(os.path.join(ROOT, ".env.local"), encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line.startswith("SUPABASE_DB_URL="):
                url = line.split("=", 1)[1].strip().strip('"').strip("'")
    if not url:
        print(".env.local 에 SUPABASE_DB_URL 이 없습니다.", file=sys.stderr)
        return 2
    if "[YOUR-DATABASE-PASSWORD]" in url:
        print("SUPABASE_DB_URL 의 비밀번호 자리가 아직 비어 있습니다.", file=sys.stderr)
        return 2

    u = urlsplit(url)
    env = dict(os.environ)
    env.update(
        PGHOST=u.hostname or "",
        PGPORT=str(u.port or 5432),
        PGUSER=unquote(u.username or ""),
        PGPASSWORD=unquote(u.password or ""),
        PGDATABASE=(u.path or "/postgres").lstrip("/") or "postgres",
        PGSSLMODE="require",
        PGCONNECT_TIMEOUT="12",
    )
    psql = shutil.which("psql") or "/opt/homebrew/bin/psql"
    return subprocess.run([psql, "-X", "-v", "ON_ERROR_STOP=1", *sys.argv[1:]], env=env).returncode


if __name__ == "__main__":
    sys.exit(main())
