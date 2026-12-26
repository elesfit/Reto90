#!/usr/bin/env bash
set -euo pipefail

# Ensure non-interactive bash shells execute ~/.bashrc exports
sed -i '/case \$- in/,/esac/d' ~/.bashrc 2>/dev/null || true

# 1. FFmpeg
if ! command -v ffmpeg >/dev/null 2>&1; then
  if [ "$(id -u)" -eq 0 ]; then
    apt-get update -qq
    DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg
  else
    sudo apt-get update -qq
    sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg
  fi
fi

# 2. OpenAI Whisper (use CPU-only PyTorch when no NVIDIA GPU is present)
if ! python3 -c 'import whisper' >/dev/null 2>&1; then
  if command -v nvidia-smi >/dev/null 2>&1; then
    pip install --no-input --quiet openai-whisper
  else
    pip install --no-input --quiet --index-url https://download.pytorch.org/whl/cpu torch
    pip install --no-input --quiet openai-whisper
  fi
  pyenv rehash 2>/dev/null || true
fi

# 3. HyperFrames & Remotion CLIs (allow esbuild postinstall scripts on npm 12+)
if ! (command -v hyperframes >/dev/null 2>&1 && command -v remotion >/dev/null 2>&1 && command -v create-video >/dev/null 2>&1); then
  npm install -g --no-audit --no-fund --allow-scripts=esbuild hyperframes @remotion/cli create-video
fi

# 4. HyperFrames core agent skills
if [ ! -d "$HOME/.agents/skills/hyperframes" ]; then
  hyperframes skills update
fi
