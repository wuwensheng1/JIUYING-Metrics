#!/bin/bash

echo "=================================="
echo "数据中台指标平台 - 项目启动脚本"
echo "=================================="
echo ""

echo "正在安装项目依赖..."
npm install

if [ $? -eq 0 ]; then
  echo ""
  echo "依赖安装成功！"
  echo ""
  echo "正在启动开发服务器..."
  echo ""
  npm run dev
else
  echo ""
  echo "依赖安装失败，请检查网络连接后重试"
  exit 1
fi
