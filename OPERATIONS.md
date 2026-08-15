# Restaurant Management System - Operations Guide

## Production Deployment Checklist

### Pre-Deployment

- [ ] All environment variables configured
- [ ] Database backups automated
- [ ] SSL/TLS certificates obtained
- [ ] Monitoring tools setup
- [ ] Error tracking configured
- [ ] Email service configured
- [ ] Rate limiting tuned
- [ ] Security headers configured

### Deployment Steps

1. **Build Application**
   ```bash
   npm run build
   ```

2. **Database Setup**
   ```bash
   # Create production database
   createdb restaurant_db_prod
   
   # Run migrations
   npm run migrate -w backend
   
   # Optional: seed test data
   npm run seed -w backend
   ```

3. **Environment Configuration**
   ```bash
   # Backend .env
   NODE_ENV=production
   PORT=3001
   DB_HOST=<prod-db-host>
   DB_NAME=restaurant_db_prod
   JWT_SECRET=<strong-random-secret>
   CORS_ORIGIN=https://yourdomain.com
   
   # Frontend .env
   VITE_API_URL=https://api.yourdomain.com
   ```

4. **Start Application**
   ```bash
   npm run start
   ```

## Operational Procedures

### Database Backups

#### Automated Backup (Recommended)

```bash
# Daily backup script (backup.sh)
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump restaurant_db > backup_${DATE}.sql
gzip backup_${DATE}.sql
# Upload to S3, backup service, etc.
```

Schedule with cron:
```bash
0 2 * * * /path/to/backup.sh
```

#### Manual Backup

```bash
# Full database backup
pg_dump restaurant_db > backup.sql

# Specific table backup
pg_dump -t orders restaurant_db > orders_backup.sql

# With compression
pg_dump restaurant_db | gzip > backup.sql.gz
```

#### Restore from Backup

```bash
# Restore full database
psql restaurant_db < backup.sql

# Restore from compressed backup
gunzip -c backup.sql.gz | psql restaurant_db
```

### Database Maintenance

#### Vacuum & Analyze

```bash
# Daily vacuum (automatic in PostgreSQL)
VACUUM ANALYZE;

# Manual analysis
ANALYZE;

# Check table sizes
SELECT 
  relname,
  pg_size_pretty(pg_total_relation_size(relid))
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC;
```

#### Index Maintenance

```bash
-- Reindex if corrupted
REINDEX TABLE orders;

-- View index sizes
SELECT 
  indexrelname,
  pg_size_pretty(pg_relation_size(indexrelid))
FROM pg_stat_user_indexes
ORDER BY pg_relation_size(indexrelid) DESC;
```

### Performance Tuning

#### Database Configuration

Edit `/etc/postgresql/14/main/postgresql.conf`:

```conf
# Memory settings
shared_buffers = 256MB          # 25% of RAM
effective_cache_size = 1GB      # 50% of RAM
work_mem = 16MB                 # 2GB / max_connections

# Connection settings
max_connections = 100

# Query tuning
random_page_cost = 1.1          # SSD specific
```

#### Query Optimization

```sql
-- Analyze slow queries
EXPLAIN ANALYZE SELECT * FROM orders WHERE status = 'pending';

-- Create indexes for common queries
CREATE INDEX idx_orders_status_date ON orders(status, created_at);

-- Check table statistics
SELECT * FROM pg_stat_user_tables;
```

### Monitoring

#### Key Metrics to Monitor

1. **API Response Times**
   - P50, P95, P99 latencies
   - Error rates by endpoint

2. **Database Health**
   - Connection count
   - Query execution time
   - Cache hit ratio
   - Disk space usage

3. **System Resources**
   - CPU usage
   - Memory usage
   - Disk I/O
   - Network traffic

4. **Business Metrics**
   - Orders per day
   - Revenue
   - Average order value
   - Payment approval rate

#### Monitoring Tools Setup

**Prometheus + Grafana**

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'rms-backend'
    static_configs:
      - targets: ['localhost:3001']
  - job_name: 'postgres'
    static_configs:
      - targets: ['localhost:5432']
```

### Logging

#### Application Logging

Winston logger configuration:

```typescript
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});
```

#### Log Rotation

```bash
# Install logrotate
apt-get install logrotate

# Configure /etc/logrotate.d/rms
/var/log/rms/*.log {
  daily
  rotate 14
  compress
  delaycompress
  notifempty
  create 0640 www-data www-data
  sharedscripts
}
```

### Troubleshooting

#### High Database Load

```sql
-- Find slow queries
SELECT 
  query,
  calls,
  mean_exec_time,
  max_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC LIMIT 10;

-- Check active queries
SELECT 
  pid,
  query,
  query_start
FROM pg_stat_activity
WHERE query NOT LIKE '%pg_stat%';
```

#### Connection Pool Issues

```typescript
// Check pool status
const poolStats = pool._clients;
console.log(`Available: ${poolStats.length}`);
console.log(`Total: ${pool.totalCount}`);

// Increase pool size if needed
new Pool({
  max: 50,           // Increase from default
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

#### Memory Leaks

```bash
# Monitor memory usage
node --inspect=0.0.0.0:9229 app.js

# Connect with Chrome DevTools
# chrome://inspect

# Check for growing memory
ps aux | grep node
watch -n 1 'ps aux | grep node'
```

### Scaling Operations

#### Horizontal Scaling

1. **Add Application Servers**
   ```bash
   # Setup new instance with same code
   # Point to load balancer
   ```

2. **Configure Load Balancer (Nginx)**
   ```nginx
   upstream backend {
     server app1:3001;
     server app2:3001;
     server app3:3001;
   }
   
   server {
     listen 80;
     location /api {
       proxy_pass http://backend;
     }
   }
   ```

3. **Database Replication**
   ```sql
   -- Setup replication on slave
   pg_basebackup -h master -D /var/lib/postgresql/14/main -U postgres
   ```

#### Vertical Scaling

- Increase server RAM
- Upgrade CPU
- Upgrade storage

### Security Operations

#### User Management

```sql
-- Lock suspicious user
UPDATE users SET status = 'suspended' 
WHERE email = 'suspicious@email.com';

-- Reset password (admin only)
UPDATE users SET password_hash = $1 
WHERE id = $2;
```

#### API Security

- Rotate JWT secrets periodically
- Update SSL certificates before expiry
- Audit access logs regularly
- Review failed login attempts

```sql
SELECT * FROM audit_logs 
WHERE action = 'login' AND created_at > NOW() - INTERVAL '7 days'
ORDER BY created_at DESC;
```

#### Data Security

```bash
# Encrypt database backups
openssl enc -aes-256-cbc -in backup.sql -out backup.sql.enc

# Decrypt
openssl enc -d -aes-256-cbc -in backup.sql.enc -out backup.sql
```

### Regular Maintenance Schedule

#### Daily
- [ ] Monitor error logs
- [ ] Check disk space
- [ ] Verify backups completed
- [ ] Monitor error rate

#### Weekly
- [ ] Review slow query logs
- [ ] Check connection pool status
- [ ] Analyze performance trends
- [ ] Test disaster recovery procedure

#### Monthly
- [ ] Full database analysis
- [ ] Security audit log review
- [ ] Update dependencies
- [ ] Performance optimization review

#### Quarterly
- [ ] Full disaster recovery test
- [ ] Security vulnerability scan
- [ ] Capacity planning review
- [ ] Documentation update

### Disaster Recovery

#### Recovery Point Objective (RPO)
- Daily incremental backups
- Target: < 24 hours of data loss

#### Recovery Time Objective (RTO)
- Cold standby: 1-2 hours
- Hot standby: 15 minutes

#### Disaster Recovery Plan

```
1. Detect failure (monitoring alert)
2. Promote standby to primary (if exists)
3. Or restore from latest backup
4. Verify data integrity
5. Notify stakeholders
6. Run smoke tests
7. Gradual traffic restoration
8. Post-incident analysis
```

### Update & Upgrade Procedures

#### Minor Updates (e.g., 14.2 → 14.3)

```bash
# PostgreSQL
sudo apt update
sudo apt install postgresql-14

# Node.js
npm update
npm install
npm run build
# Restart application
```

#### Major Upgrades (e.g., 14 → 15)

```bash
# 1. Backup
pg_dump restaurant_db > backup_before_upgrade.sql

# 2. Setup new version
# 3. pg_upgrade or full restore
# 4. Test thoroughly
# 5. Gradual traffic shift
```

### Alerting

#### Critical Alerts

Configure alerts for:
- Database down
- API error rate > 5%
- Response time > 5s
- Disk usage > 90%
- Memory usage > 85%
- Failed payments increasing

```yaml
# Alert rule example (Prometheus)
- alert: DatabaseDown
  expr: up{job="postgres"} == 0
  for: 5m
  annotations:
    summary: "PostgreSQL is down"
    action: "Immediately investigate database connection"
```

### Compliance & Audit

#### Financial Compliance

- Immutable audit logs
- Payment transaction records
- Monthly reconciliation
- Annual audits

#### Data Privacy

- GDPR compliance
- Data retention policies
- Right to deletion procedures
- PII encryption

#### Access Control

- Role-based access logs
- Admin action audits
- Login attempt tracking
- Session management

### Documentation

Maintain updated documentation for:
- Architecture diagrams
- Database schema
- API reference
- Runbooks for common issues
- Security policies
- Disaster recovery procedures

### Support & Escalation

#### Support Levels

1. **Critical** (System down)
   - Immediate response
   - All hands on deck
   - Execute disaster recovery

2. **High** (Severe degradation)
   - Response within 15 min
   - Assign senior engineer

3. **Medium** (Functional issues)
   - Response within 1 hour
   - Assign engineer

4. **Low** (Cosmetic/minor)
   - Response within 4 hours
   - Schedule for next release
