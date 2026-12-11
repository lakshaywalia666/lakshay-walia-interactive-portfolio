mkdir -p /usr/local/bin
cat << 'EOF' >> /etc/bash.bashrc
alias ll='ls -la'
alias k='kubectl'
alias d='docker'
alias dc='docker compose'
EOF
cat << 'EOF' > /usr/local/bin/backup.sh
#!/bin/bash
# Backs up the /etc directory and user home directories
tar -czf /opt/backups/system_backup_$(date +%F).tar.gz /etc /home
# Deletes backups older than 7 days to save space
find /opt/backups -type f -name "*.tar.gz" -mtime +7 -exec rm {} \;
EOF
chmod +x /usr/local/bin/backup.sh
cat /etc/bash.bashrc
ls -l /usr/local/bin/backup.sh
