#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
 echo "Потрібен Node.js 22+. Встановіть його, потім запустіть файл повторно."
 read -r -p "Натисніть Enter, щоб завершити."
 exit 1
fi
node demo.mjs
