section() {
  echo
  echo -e "${BLUE}============================================================${NC}"
  echo -e "${BLUE} $*${NC}"
  echo -e "${BLUE}============================================================${NC}"
}
print_system_report() {
  section "SYSTEM REPORT"
  echo "Date/time: $(date)"
  echo "Hostname: $(hostname)"
  echo "Kernel: $(uname -a)"
  echo
  echo "OS release:"
  cat /etc/os-release || true
  echo
  echo "CPU:"
  (lscpu 2>/dev/null || cat /proc/cpuinfo) | sed -n '1,25p'
  echo
  echo "Memory:"
  free -m || true
  echo
  echo "Disk usage:"
  df -h || true
  echo
  echo "Block devices:"
  lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINTS,MODEL 2>/dev/null || cat /proc/partitions
  echo
  echo "Network addresses:"
  ip addr || true
  echo
  echo "Default route:"
  ip route show default || true
  echo
  echo "Temperatures, if sensors are available:"
  sensors 2>/dev/null || true
}
print_system_report
