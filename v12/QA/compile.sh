#!/bin/sh
set -eu
cd "$(dirname "$0")"
clang++ -std=c++17 -fobjc-arc -O3 -mcpu=apple-m1 -Wno-deprecated-declarations frames.mm -framework AVFoundation -framework Foundation -framework CoreMedia -framework CoreVideo -o readframes
