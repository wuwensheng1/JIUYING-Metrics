#!/bin/bash
NACOS_ADDR=${NACOS_SERVER_ADDR:-localhost:8848}
NAMESPACE=${NACOS_NAMESPACE:-public}

curl -X POST "http://${NACOS_ADDR}/nacos/v1/cs/configs" \
  -d "dataId=common.yml&group=DEFAULT_GROUP&content=$(cat <<'EOF'
cors:
  allowed-origins: \${CORS_ALLOWED_ORIGINS:http://localhost:3000,http://localhost:5173}

jwt:
  access-token-expiration: \${JWT_ACCESS_TOKEN_EXPIRATION:7200000}
  refresh-token-expiration: \${JWT_REFRESH_TOKEN_EXPIRATION:604800000}

monitoring:
  slow-sql-threshold-ms: \${SLOW_SQL_THRESHOLD_MS:3000}
EOF
)&type=yaml"

curl -X POST "http://${NACOS_ADDR}/nacos/v1/cs/configs" \
  -d "dataId=datasource.yml&group=DEFAULT_GROUP&content=$(cat <<'EOF'
spring:
  datasource:
    driver-class-name: com.mysql.cj.jdbc.Driver
    url: \${DB_URL:jdbc:mysql://localhost:3306/metric_platform?useUnicode=true&characterEncoding=utf8&useSSL=false&serverTimezone=Asia/Shanghai&allowPublicKeyRetrieval=true}
    username: \${DB_USERNAME:root}
    password: \${DB_PASSWORD:root}
EOF
)&type=yaml"

curl -X POST "http://${NACOS_ADDR}/nacos/v1/cs/configs" \
  -d "dataId=redis.yml&group=DEFAULT_GROUP&content=$(cat <<'EOF'
spring:
  data:
    redis:
      host: \${REDIS_HOST:localhost}
      port: \${REDIS_PORT:6379}
      database: 0
      timeout: 3000ms
EOF
)&type=yaml"

echo "Nacos configuration initialized."
