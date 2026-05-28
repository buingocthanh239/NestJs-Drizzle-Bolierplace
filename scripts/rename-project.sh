#!/usr/bin/env bash
# rename-project.sh — rename the project after cloning from base-nestjs template
# Usage: ./scripts/rename-project.sh <new-project-name>
# Example: ./scripts/rename-project.sh my-awesome-api

set -euo pipefail

# ─── helpers ────────────────────────────────────────────────────────────────

usage() {
  echo "Usage: $0 <new-project-name>"
  echo "  new-project-name: kebab-case (e.g. my-awesome-api)"
  exit 1
}

to_display() {
  # my-awesome-api → My Awesome Api (cross-platform, no \U sed)
  echo "$1" | awk -F'-' '{for(i=1;i<=NF;i++) printf "%s%s", toupper(substr($i,1,1)) substr($i,2), (i<NF?" ":""); print ""}'
}

to_snake() {
  # my-awesome-api → my_awesome_api
  echo "$1" | tr '-' '_'
}

confirm() {
  read -r -p "$1 [y/N] " reply
  case "$reply" in
    [yY][eE][sS]|[yY]) return 0 ;;
    *) return 1 ;;
  esac
}

# ─── validation ─────────────────────────────────────────────────────────────

[[ $# -lt 1 ]] && usage

NEW_NAME="$1"

if ! echo "$NEW_NAME" | grep -qE '^[a-z][a-z0-9-]+$'; then
  echo "Error: project name must be kebab-case (lowercase letters, numbers, hyphens; start with a letter)"
  echo "  Bad:  MyProject, my_project, 1project"
  echo "  Good: my-project, awesome-api, project123"
  exit 1
fi

# ─── derive name variants ────────────────────────────────────────────────────

OLD_KEBAB="base-nestjs"
OLD_PASCAL="Base-NestJS"
OLD_SNAKE="base_db"
OLD_SNAKE_TEST="base_db_test"
OLD_DISPLAY="Base NestJS"

NEW_KEBAB="$NEW_NAME"
NEW_SNAKE="$(to_snake "$NEW_NAME")_db"
NEW_SNAKE_TEST="$(to_snake "$NEW_NAME")_db_test"
NEW_DISPLAY="$(to_display "$NEW_NAME")"

# ─── preview ────────────────────────────────────────────────────────────────

echo ""
echo "Project rename plan:"
echo "  kebab  : $OLD_KEBAB      → $NEW_KEBAB"
echo "  snake  : $OLD_SNAKE      → $NEW_SNAKE"
echo "  display: $OLD_DISPLAY → $NEW_DISPLAY"
echo ""
echo "Files to update:"
echo "  package.json"
echo "  README.md"
echo "  .env.example"
echo "  .env  (if exists)"
echo "  .env.development  (if exists)"
echo "  .env.test  (if exists)"
echo ""

confirm "Proceed?" || { echo "Aborted."; exit 0; }

# ─── sed helper (cross-platform: macOS + Linux) ──────────────────────────────

inplace() {
  local file="$1"
  shift
  if [[ "$(uname)" == "Darwin" ]]; then
    sed -i '' "$@" "$file"
  else
    sed -i "$@" "$file"
  fi
}

replace_in_file() {
  local file="$1"
  local old="$2"
  local new="$3"
  if [[ -f "$file" ]]; then
    inplace "$file" "s|${old}|${new}|g"
  fi
}

# ─── apply renames ───────────────────────────────────────────────────────────

echo "Renaming..."

# package.json — name stays kebab-case, description uses display name
replace_in_file package.json "$OLD_KEBAB" "$NEW_KEBAB"
replace_in_file package.json "$OLD_DISPLAY" "$NEW_DISPLAY"

# README.md
replace_in_file README.md "$OLD_DISPLAY Backend" "$NEW_DISPLAY Backend"
replace_in_file README.md "cd $OLD_KEBAB" "cd $NEW_KEBAB"
replace_in_file README.md "docker build -t $OLD_KEBAB" "docker build -t $NEW_KEBAB"
replace_in_file README.md "docker run -p 3000:3000 --env-file .env $OLD_KEBAB" "docker run -p 3000:3000 --env-file .env $NEW_KEBAB"

# env files — APP_NAME and DATABASE_NAME
for env_file in .env.example .env .env.development .env.test; do
  if [[ -f "$env_file" ]]; then
    replace_in_file "$env_file" "APP_NAME=${OLD_KEBAB}" "APP_NAME=${NEW_KEBAB}"
    replace_in_file "$env_file" "DATABASE_NAME=${OLD_SNAKE_TEST}" "DATABASE_NAME=${NEW_SNAKE_TEST}"
    replace_in_file "$env_file" "DATABASE_NAME=${OLD_SNAKE}" "DATABASE_NAME=${NEW_SNAKE}"
    echo "  updated $env_file"
  fi
done

echo "  updated package.json"
echo "  updated README.md"
echo ""
echo "Done. Project renamed to '$NEW_DISPLAY'."

# ─── rename directory ────────────────────────────────────────────────────────

CURRENT_DIR="$(basename "$PWD")"
PARENT_DIR="$(dirname "$PWD")"

if [[ "$CURRENT_DIR" == "$OLD_KEBAB" ]]; then
  echo ""
  if confirm "Also rename directory '$CURRENT_DIR' → '$NEW_KEBAB'?"; then
    cd "$PARENT_DIR"
    mv "$CURRENT_DIR" "$NEW_KEBAB"
    echo "  renamed directory → $NEW_KEBAB"
    echo ""
    echo "Next steps:"
    echo "  1. cd ../$NEW_KEBAB"
    echo "  2. Review git diff to confirm changes"
    echo "  3. Create the new database: CREATE DATABASE ${NEW_SNAKE};"
    echo "  4. Run migrations: yarn migration:run"
  else
    echo ""
    echo "Next steps:"
    echo "  1. mv ../$CURRENT_DIR ../$NEW_KEBAB && cd ../$NEW_KEBAB"
    echo "  2. Review git diff to confirm changes"
    echo "  3. Create the new database: CREATE DATABASE ${NEW_SNAKE};"
    echo "  4. Run migrations: yarn migration:run"
  fi
else
  echo ""
  echo "Next steps:"
  echo "  1. Review git diff to confirm changes"
  echo "  2. Create the new database: CREATE DATABASE ${NEW_SNAKE};"
  echo "  3. Run migrations: yarn migration:run"
fi
