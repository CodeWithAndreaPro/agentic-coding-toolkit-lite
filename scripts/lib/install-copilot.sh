#!/bin/bash

stage_copilot_skill_entry() {
  local src="$1"
  local dst="$2"
  local child

  if [ -d "$src" ]; then
    if ! mkdir -p "$dst"; then
      return 1
    fi
    for child in "$src"/* "$src"/.[!.]* "$src"/..?*; do
      if [ -L "$child" ] && [ ! -e "$child" ]; then
        echo -e "  ${RED}✗${NC} Dangling symlink in skill source: $child"
        return 1
      fi
      [ -e "$child" ] || continue
      if ! stage_copilot_skill_entry "$child" "$dst/$(basename "$child")"; then
        return 1
      fi
    done
    return 0
  fi

  case "$src" in
    *.md)
      cp -L "$src" "$dst"
      ;;
    *)
      ln -s "$src" "$dst"
      ;;
  esac
}

install_copilot_skill_dir() {
  local source_dir="$1"
  local target_dir="$2"
  local source_path="$3"
  local source_skill="$source_dir/SKILL.md"
  local tmp_dir="$target_dir.tmp.$$"
  local target_exists=false
  local replace_allowed=false
  local entry
  local basename

  if [ ! -f "$source_skill" ]; then
    echo -e "  ${RED}✗${NC} Missing skill source: $source_skill"
    exit 1
  fi

  if [ -e "$target_dir" ] || [ -L "$target_dir" ]; then
    target_exists=true
    if [ ! -L "$target_dir" ] && copilot_skill_generated_for_source "$target_dir" "$source_path"; then
      replace_allowed=true
    else
      echo -e "  ${YELLOW}⚠${NC} $target_dir exists and is not an ACT-generated Copilot skill"
      if read -p "    Replace with generated ACT Lite Copilot skill? [Y/n] " -n 1 -r; then
        echo ""
        if [[ -z "$REPLY" || $REPLY =~ ^[Yy]$ ]]; then
          replace_allowed=true
        fi
      else
        echo ""
      fi
    fi
  else
    replace_allowed=true
  fi

  if [ "$replace_allowed" != true ]; then
    echo -e "    ${CYAN}Kept existing${NC}"
    return
  fi

  rm -rf "$tmp_dir"
  if ! mkdir -p "$tmp_dir"; then
    echo -e "  ${RED}✗${NC} Failed to create temporary directory: $tmp_dir"
    exit 1
  fi

  if ! node "$ACT_SKILL_COPILOT_TRANSFORM_SCRIPT" --input "$source_skill" --output "$tmp_dir/SKILL.md" --source-path "$source_path"; then
    echo -e "  ${RED}✗${NC} Failed to generate Copilot skill from $source_skill"
    rm -rf "$tmp_dir"
    exit 1
  fi

  for entry in "$source_dir"/*; do
    [ -e "$entry" ] || continue
    basename="$(basename "$entry")"
    if [[ "$basename" == "SKILL.md" ]]; then
      continue
    fi
    if ! stage_copilot_skill_entry "$entry" "$tmp_dir/$basename"; then
      echo -e "  ${RED}✗${NC} Failed to stage Copilot skill auxiliary entry: $entry"
      rm -rf "$tmp_dir"
      exit 1
    fi
  done

  while IFS= read -r -d '' md_file; do
    if [[ "$md_file" == "$tmp_dir/SKILL.md" ]]; then
      continue
    fi
    if ! node "$ACT_SKILL_COPILOT_TRANSFORM_SCRIPT" --mode body --input "$md_file" --output "$md_file"; then
      echo -e "  ${RED}✗${NC} Failed to rewrite Copilot skill reference doc: $md_file"
      rm -rf "$tmp_dir"
      exit 1
    fi
  done < <(find "$tmp_dir" -type f -name '*.md' -print0)

  if [ "$target_exists" = true ]; then
    if ! rm -rf "$target_dir"; then
      echo -e "  ${RED}✗${NC} Failed to remove existing Copilot skill dir: $target_dir"
      rm -rf "$tmp_dir"
      exit 1
    fi
  fi
  if ! mv "$tmp_dir" "$target_dir"; then
    echo -e "  ${RED}✗${NC} Failed to install generated Copilot skill: $target_dir"
    rm -rf "$tmp_dir"
    exit 1
  fi

  if [ "$target_exists" = true ]; then
    total_replaced=$((total_replaced + 1))
    echo -e "  ${GREEN}✓${NC} $target_dir ${GREEN}(regenerated)${NC}"
  else
    total_new=$((total_new + 1))
    echo -e "  ${GREEN}✓${NC} $target_dir ${GREEN}(generated)${NC}"
  fi
}
