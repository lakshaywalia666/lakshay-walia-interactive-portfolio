#!/usr/bin/env bash
set -u
echo "===== SYSTEM INFO ====="
hostnamectl 2>/dev/null || hostname
echo
echo "===== UPTIME ====="
uptime
echo
echo "===== CPU ====="
(lscpu 2>/dev/null || cat /proc/cpuinfo) | sed -n '1,12p'
echo
echo "===== MEMORY ====="
free -m
echo
echo "===== DISK ====="
df -h
echo
echo "===== NETWORK ====="
ip addr || true
echo
echo "===== TOP PROCESSES ====="
ps | head -10
