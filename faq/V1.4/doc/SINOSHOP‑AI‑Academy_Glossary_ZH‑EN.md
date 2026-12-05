# SINOSHOP AI‑Academy 专业术语中英对照表
> 用途：用于英文用户输入解析、关键词库扩充、日志、提示词、文档翻译；可直接复制补充进 `keyword_map_en` 做检索，也用于人工阅读对照。
> 格式：`English Term | 中文术语 | 备注（场景/约束）`

## 🔹学堂与文档体系（Academy & Document）
```
AI Open Academy | AI开放学堂 | SINOSHOP教学载体
Evidence Triple‑Tuple | 证据三元组 | Assertion‑ID + EXIT + SHA‑256‑hash
Assertion‑ID | 断言ID | 仿真断言唯一编号
Exit‑code | 退出码 | EXIT=0 / EXIT=1
BLOCKED | 阻塞 | 数据源缺失、脚本异常，无法判定
DevLog | DevLog工程证据台账 | 仅追加、不可篡改
Append‑only ledger | 仅追加台账 | DevLog属性
Class‑A materials | A级资料 | 核心机密，物理隔离
Class‑B materials | B级资料 | 受控资料，签署协议获取
Class‑C materials | C级资料 | 公开脱敏教学资料
Contributor Agreement | 贡献者协议 | 获取B级资料协议
GitHub Issue | GitHub工单 | 用户反馈、资料缺失提报
Simulation script | 仿真脚本 | SV‑001~SV‑006教学脚本
Production‑grade assertion | 生产级断言 | 正式仓库断言，≠教学demo
BUNDLE_TAMPERED | 证据包篡改标记 | 哈希校验失败
```

## 🔹工程总体概念（Project Overview）
```
Submerged Floating Tunnel (SFT) | 悬浮隧道（阿基米德桥） | Archimedes Bridge
Archimedes Bridge | 阿基米德桥 | 悬浮隧道别名
Floating bridge | 浮桥 | 海面浮桥
Suspended harbour | 悬浮港 | 重载枢纽、系统对接核心
Ocean Homeland | 海洋家园 | 综合人居工程概念
Buoyancy‑suspension | 浮力悬浮 | 核心设计思想
Balance‑instead‑of‑support | 以平衡代替支承 | 不依靠墩柱硬支承
Unified buoyancy budget | 同一份浮力账 | 富余浮力多模块复用
Surplus buoyancy | 富余浮力 | 交通模块预留浮力余量
Live load | 活荷载 | 交通、人员、设备可变荷载
Ballast force | 压载力 | 压载提供的作用力
Self‑equilibrium | 自平衡 | 自重‑浮力‑压载力平衡
Soft seabed foundation | 海床软基 | 深水软海床地质
Open‑sea test segment | 实海试验段 | 项目当前：无实海试验段
Research‑closed state | 研究闭环状态 | 算得通、验得过、造得出
```

## 🔹几何、布局与模块（Geometry & Modular System）
```
Modulus | 模数 | 标准节拍27 m
Module beat | 模块节拍 | 27米模块化建造节拍
Outer envelope width | 外包宽度 | 模块外形总宽度
Minor‑axis dimension | 短轴尺寸 | 模块横截面短轴
Transition ramp | 缓坡过渡段 | 陆域至深潜段高程过渡
Deep‑submerged core segment | 深潜核心段 | 主通航跨水域
Vertical profile | 全线立面 | 陆域‑缓坡‑深潜三段
Water‑channel | 水道 | 内外侧船舶接驳水道
Non‑stop shuttle boat | 不停站接驳公交船 | 四拍交接运行
Waiting‑berth cabin | 候船舱 | 兼做人行通道
Seven‑pipe one‑way hub | 七管单向枢纽 | 4公路+1磁浮+2客货铁路
Maglev track | 磁浮轨道 | 管内轨道交通
Approach bridge | 引桥 | 岸‑浮体衔接桥梁
Towing | 拖运 | 模块海上拖航
Tenon‑and‑mortise connection | 榫卯式密封连接 | 几何咬合自锁密封
Watertight sealing | 水密密封 | 模块接缝防水
Solid‑buoyancy unit | 固体浮力单元 | 非充气式浮力构件
Inflatable chamber | 充气腔体 | 本项目不采用
Berth foundation module | 泊位基床模块 | 标准模块类别
Wave‑dissipation module | 消波模块 | 消减波浪载荷
Pressure‑buffer module | 压力缓冲模块 | 水压分级缓冲
Traffic buoyancy‑box | 交通管道浮箱 | 承载交通管的浮箱
```

## 🔹三大核心物理技术（Three Core Physical Technologies）
```
Constant‑elevation tidal power generation | 高度恒定潮汐发电 | 核心技术1
Millisecond‑scale dynamic load cancellation | 毫秒级动态载荷抵消 | 核心技术2
Internal‑external pressure equalisation | 内外压平衡与压力缓冲 | 核心技术3
Feed‑forward pre‑positioning | 前馈预判预位 | 动态载荷抵消原理
Counter‑weight | 配重 | 主动力对冲构件
Control‑loop response timescale | 控制回路响应时间尺度 | “毫秒级”定义，≠验收指标
Hydrostatic pressure difference | 水静压差 | 水下内外压力差
Multi‑level defence | 多级设防 | 压力分级抵抗
Cascading‑failure propagation | 失效连锁传递 | 需要阻断的风险
Marine‑energy recovery | 海洋能回收 | 潮汐位形调节回收能量
Control law | 控制律 | 内控，不对外公开
Calibration value | 标定值 | 内控参数
Material proportion | 材料配比 | 属于生成禁区
```

## 🔹消浪、防波堤、海洋生态（Breakwater & Ecology）
```
Suspended breakwater | 悬浮防波堤 | 漂浮式消浪结构
Suspended mangrove wave‑dissipation belt | 悬浮红树林消浪带 | 生态消浪+碳汇
Seaward‑facing pyramid zone | 迎海侧金字塔段 | 防波堤三带之一
Mangrove zone | 红树林段 | 生态修复消浪
Garden zone | 花园段 | 景观宜居
Submerged U‑shaped breakwater | 水下U型悬浮防波堤 | 水下半封闭消浪腔
Wave‑energy converter | 波能转换装置 | 波浪发电设备
Carbon sequestration | 碳汇 | 红树林生态效益
Deep‑sea computing cabin | 深海算力舱 | 复用富余浮力，海水自然散热
Deep‑sea aquaculture cabin | 深海养殖舱 | 闭环水体养殖舱
Prefabricated offshore building | 海上装配式建筑 | 工厂预制，海上拼装
Marine Dujiangyan | 海上都江堰 | 概念隐喻，非实测工程
```

## 🔹储能系统（Energy Storage）
```
Pumped‑hydro energy storage | 抽水储能 | 水位高差储能
Sand‑ceramic thermal‑insulation energy‑storage | 沙石陶瓷隔热储能 | 热缓冲储能
Thermal‑buffer medium | 热缓冲介质 | 沙石、陶瓷颗粒
Complementary electric‑thermal path | 电‑热互补储能路径
Wind‑turbine tower | 风电塔身 | 一物两用，兼做压载
Ballast adjustment | 压载调节 | 改变整体浮力平衡状态
```

## 🔹安全、疏散与救生（Safety & Evacuation）
```
Failure‑assumption design | 失效假设设计理念 | 将失效作为设计输入
Layered‑defence | 纵深防御 | 三层安全体系第一层
Degraded‑mode operation | 降级运行 | 故障后受限安全运行
Ultimate‑backup escape | 兜底逃生 | 三层安全体系第三层
Five‑level vibration‑mitigation defence chain | 五级减震防御链 | 多重减震接力
Mechanically self‑closing watertight door | 机械自闭水密门 | 纯机械，无电源传感器
Total power‑loss / total blackout | 完全失电 / 全黑工况
Evacuation stairway | 疏散阶梯 | 逃生通道
Hydrogen‑powered life capsule | 氢能源救生舱 | 化学泡沫自主上浮
Chemical‑foam buoyancy generation | 化学泡沫浮力生成 | 救生舱上浮原理
Clearance‑Code | 清场码 | 分区人员清点校验
Grid‑style evacuation network | 网格疏散网络 | 立体逃生网
Graph‑theory verification | 图论校验 | 疏散网络连通性校验
Life‑platform | 救生平台 | 管间人员集结平台
Anti‑ship‑collision armour | 防船撞护甲 | 外层防护
Anti‑anchor‑dragging armour | 防拖锚护甲 | 抵御船锚剐蹭
```

## 🔹地震、海啸与锚固（Earthquake, Tsunami, Mooring）
```
Seismic inertial force | 地震惯性力 | 水平地震载荷
Flexible anchoring joint | 柔性锚固接头 | 允许模块有限相对位移
Mooring‑anchor system | 系泊锚碇系统 | 提供水平约束
Relative displacement | 相对位移 | 模块间允许小位移
Seabed pile‑foundation | 海床桩基 | 本项目不依赖，但不完全取消海床锚件
Tsunami long‑wave | 海啸长波 | 深水振幅被抑制
Seismic‑isolation foundation | 隔震基础 | 悬浮木桩平台式基础
```

## 🔹仿真、判定与边界约束（Simulation & Boundary）
```
Working‑condition | 工况 | 仿真输入条件
Simulation prototype | 仿真原型 | 仅教学演示，不等于实体工程
Visual‑scene reference | 场景外观参考 | 几何参数仅做展示
Forbid unauthorised derivation | 禁止未授权推导 | 公开规格不能反向算内部参数
Verified | 已证实 | 三档结果分类‑1
Budget‑estimate | 预算值 | 三档结果分类‑2，待样机标定
Open‑gap | 待核 | 三档结果分类‑3，已知技术缺口
Visual authenticity validation | 视觉真伪校验 | AIGC图像校验
Concept sketch | 概念草图 | AI绘图分类，必须标注非实测
Not physically‑measured engineering rendering | 非工程实测效果图 | AIGC强制标注文字
Forbidden‑item checklist | 内容生成禁区清单 | AIGC禁止生成内容
Digital notarisation | 数字存证 | 哈希做成果权属存证
Cryptographic hash fingerprint | 密码哈希指纹 | 存证、证据包完整性校验
```

## 🔹附加：可直接扩充进 keyword_map_en 的关键词组示例
> 可以复制追加到英文JSON的`keyword_map_en`，示例2组格式：
```json
"SFT,Submerged Floating Tunnel,Archimedes Bridge": ["Q11"],
"ballast,buoyancy‑balance,self‑equilibrium": ["Q78"]
