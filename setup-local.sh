#!/bin/bash

echo "========================================="
echo "数据中台指标平台 - 本地配置脚本"
echo "========================================="
echo ""

# 设置npm使用淘宝镜像
echo "正在配置npm镜像..."
npm config set registry https://registry.npmmirror.com
echo "✓ npm镜像配置完成"
echo ""

# 清理可能存在的node_modules
echo "正在清理旧依赖..."
rm -rf node_modules package-lock.json
echo "✓ 清理完成"
echo ""

# 安装依赖
echo "正在安装项目依赖（这可能需要几分钟）..."
npm install

if [ $? -eq 0 ]; then
  echo ""
  echo "✓ 依赖安装成功！"
  echo ""
  echo "========================================="
  echo "正在启动开发服务器..."
  echo "========================================="
  npm run dev
else
  echo ""
  echo "✗ 依赖安装失败，请检查网络连接"
  echo ""
  echo "手动安装步骤："
  echo "1. cd /Users/wensheng/Documents/trae_projects/qyzk"
  echo "2. npm config set registry https://registry.npmmirror.com"
  echo "3. npm install"
  echo "4. npm run dev"
  exit 1
fi
