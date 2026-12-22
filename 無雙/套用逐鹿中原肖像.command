#!/bin/zsh
# 在原庫先建立改版前的本機標籤，再套用預覽版。保留未追蹤素材，不提交、不推送。
set -eu
base="${0:A:h}"
repo="${1:-/Users/jason.chuang/Code/AddContacts}"
before=487272dc4bc438d32e8b280addda5cdc57333185
tag=sangoku-before-portrait-refresh-487272d
bundle="$base/$tag.bundle"
patch="$base/sangoku-portraits.patch"
cd "$repo"
[[ "$(git rev-parse HEAD)" == "$before" ]] || { echo '目前提交已變動，停止套用。'; exit 1; }
if git show-ref --quiet --verify "refs/tags/$tag"; then
  [[ "$(git rev-parse "refs/tags/$tag^{}")" == "$before" ]] || { echo '同名標籤指向別的提交，停止套用。'; exit 1; }
else
  git bundle verify "$bundle"
  git fetch --no-write-fetch-head --no-tags "$bundle" "refs/tags/${tag}:refs/tags/${tag}"
  [[ "$(git rev-parse "refs/tags/$tag^{}")" == "$before" ]] || exit 1
fi
echo "已確認本機標籤 $tag"
if git apply --reverse --check "$patch" 2>/dev/null; then
  echo '此版武將畫冊已套用。'
  exit 0
fi
git apply --check "$patch"
git apply "$patch"
echo '武將畫冊已套用。請開啟 sangoku/dist/qunxiong.html 試玩。未提交或推送任何變更。'
