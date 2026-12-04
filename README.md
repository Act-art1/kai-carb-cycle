# 碳循环代谢舱 (`kai-carb-cycle`)

基于抖音健身博主**凯圣王碳水循环方案**（并支持**谭成义极速循环**切换）打造的 Apple Fitness 暗钛风格代谢与营养规划 PWA 应用，全面适配 iPhone 全屏主屏幕运行。

## 核心功能
- **精准代谢与宏量计算**：Mifflin-St Jeor BMR / TDEE 能量拆解，智能校准高低碳热差（≤ 500 kcal）与周总量守恒。
- **Apple Fitness 交互仪表盘**：同心 SVG 发光三环、7 天可拖拽/批量排期日历、高/低碳对比滑块、命令面板（`⌘K`）、动态弹簧数字与堆叠通知。
- **每日训练部位与心率处方**：按碳日自动匹配力量训练部位、建议有氧时长（高碳护糖原、中碳力量后 LISS、低碳燃脂与休息日步数）及基于年龄的心率 5 区间色带。
- **四餐自动食谱换算**：内置《中国食物成分表第6版》常见食材密度，一键切换食材实时反算生熟克数并支持打卡统计。
- **Apple Health 快捷指令桥接**：支持通过 iOS「快捷指令」传入体重、活动能量、静息能量与步数，自动切换实测消耗校准。

## 本地开发
```bash
npm install
npm run dev
```

## Cloudflare Pages 部署配置（连接 GitHub 自动构建）
- **Production branch**: `main`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
