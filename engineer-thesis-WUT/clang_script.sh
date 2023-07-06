#!/bin/sh
clang-tidy --config-file=./.clang-tidy -p ./build/compile_commands.json ./breakout/breakout.cpp 

cpplint ./breakout/breakout.cpp 