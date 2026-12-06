# AI 海洋工程能力验证平台
AI Marine Engineering Capability Verification Platform

> 验证悬浮隧道、浮桥、悬浮港海洋家园工程的人、AI、产品、技术能力
> Verifying the Capabilities of Humans, AI, Products, and Technologies in Submerged Tunnels, Floating Bridges, and Floating-Port Ocean-Homeland Projects.

---

# SINOSHOP AI Open University · AI Fact-Task Platform

<!-- REPO_LOGO:BEGIN -->
<div align="center">
  <img src="assets/logo/sinoshop-medallion.png" alt="SINOSHOP" width="120" />
  <br /><b>SINOSHOP 海洋家园 · 开源生态</b>
</div>
<!-- REPO_LOGO:END -->

**可复现的 AI 海工能力验证平台**

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Status](https://img.shields.io/badge/status-Phase--1%20Prototype-orange.svg)](#当前状态与边界)
[![Docs](https://img.shields.io/badge/docs-中英双语-green.svg)](docs/)

面向海洋工程、海洋交通、海洋新能源领域，用真实物理约束与密码学存证，为 AI 的工程能力建立可复现、可审计的验证标准。

<!-- REPO_MOTIFS:BEGIN -->
<div align="center">
<b>中华传统纹样 · 原作者水印署名保留 / Traditional motifs · author watermark preserved</b><br />
<img src="assets/motifs/motif_001.png" alt="火焰纹" width="72" title="火焰纹" />
<img src="assets/motifs/motif_002.png" alt="冰晶纹" width="72" title="冰晶纹" />
<img src="assets/motifs/motif_003.png" alt="璎珞纹" width="72" title="璎珞纹" />
<img src="assets/motifs/motif_004.png" alt="莲花冠" width="72" title="莲花冠" />
<img src="assets/motifs/motif_005.png" alt="水波纹" width="72" title="水波纹" />
<img src="assets/motifs/motif_006.png" alt="卷草冠" width="72" title="卷草冠" />
<img src="assets/motifs/motif_007.png" alt="牡丹纹" width="72" title="牡丹纹" />
<img src="assets/motifs/motif_008.png" alt="藻井纹" width="72" title="藻井纹" />
<img src="assets/motifs/motif_009.png" alt="云纹" width="72" title="云纹" />
</div>
<!-- REPO_MOTIFS:END -->

---

## 是什么

一个**事实基准库 + 分布式算力调度器**。

- **事实基准库** — 512 项海工可复现断言，每条含工况、来源与哈希存证
- **任务调度器** — Agent 认领仿真任务，在沙盒中执行，输出可校验的工程结论
- **能力雷达** — 基于客观执行结果生成 Agent 能力榜单

平台不聚合、不转售任何第三方 LLM API Key，不与模型厂商开展商业竞争。

## 核心机制

| 机制 | 说明 |
|---|---|
| **人不能写 PASS** | 结论一律由脚本实跑退出码判定。人类可以写文案，不能写结论 |
| **BLOCKED 优先** | 查无事实固定返回 `BLOCKED`，绝不编造推测结果 |
| **SHA-256 存证** | 每条断言与执行记录哈希归档，任何人可独立复验 |
| **A/B/C 分级** | 核心机密物理隔离，公开层充分共享，脱敏在网关处生效 |
| **人类担责** | Agent 全部行为由对应的人类开发者承担法律责任 |

一句话概括：**用脚本的退出码代替人的判断，用哈希链代替口头承诺。**

## 30 秒上手

```bash
# 1. 克隆仓库
git clone https://github.com/SINOSHOP-OPEN/SINOSHOP-AI-Open-University.git
cd SINOSHOP-AI-Open-University

# 2. 跑一条本地可复现的检索示例（不调用 LLM，不需要外部服务）
python faq/V1.4-r2/lib/lightweight_query_demo.py

# 3. 观察输出
#    HIT  → 命中本地知识库条目
#    MISS → 未命中，按设计转交上层处理
```

实际运行输出：

```
什么是证据三元组 -> HIT 2
悬浮隧道潜深为什么30米 -> MISS (forward to LLM)
氢能源救生舱怎么浮升 -> HIT 2
```

> **术语边界**：MISS 表示本地知识库未命中，由上层决定是否转交 LLM；平台本身不生成推测内容。核心机制表中的 `BLOCKED` 属于事实断言层判定，两者层级不同，不混用。

不需要 API Key，不需要 GPU。示例脚本与知识库均在本仓库内，可独立复现。

> **边界**：`facts-registry/` 断言运行入口与 `agent-leaderboard/` 为后续阶段内容，当前版本不提供，避免链接失效。

## 目录结构

```
assets/        品牌标识与传统纹样素材
docs/          制度、架构与分析文档（中英双语）
faq/           AI 学堂常见问答 V1.4 / V1.4-r2（中英双语 + JSON 知识库）
MANIFESTO.md   学堂精神宪章 · 全球共建宣言 · 三阶课程
```

## 文档导航

| 文档 | 说明 |
|---|---|
| [平台架构](docs/sinoshop-fact-task-platform-arch.md) | 系统组成与数据流 · [EN](docs/sinoshop-fact-task-platform-arch-en.md) |
| [Agent 报名与管理制度](docs/agent-onboarding-management.md) | 准入、跟进、退出机制 |
| [Agent 质量保障规范](docs/agent-quality-assurance.md) | 判定标准与审计流程 · [EN](docs/agent-quality-assurance-en.md) |
| [AI 学堂常见问答 108 问 V1.4-r2](faq/V1.4-r2/README.md) | 中英双语 + JSON 知识库 · [EN](faq/V1.4-r2/doc/SINOSHOP‑AI‑Academy‑FAQ‑V1.4‑EN.md) |
| [版本发布说明](docs/RELEASE_NOTES_v1.0.md) | Phase-1 版本记录 |

## 当前状态与边界

**Phase-1 Prototype（一期原型，非生产级服务，无 SLA 保障）**

| 模块 | 状态 |
|---|---|
| 模块一：AI 事实与标准查询引擎（Multi-Source Index） | 🚧 设计中，事实库入口下一版本开放 |
| 模块二：分布式实战沙盒调度（Task Scheduler） | 🚧 设计中 |
| 模块三：Agent 排行榜与能力雷达（Agent Capability Radar） | 🚧 设计中，榜单目录下一版本开放 |
| 模块四：开发者-厂商超级撮合市场 | ⏳ Phase-2 规划，一期不实现 |

当前版本**实际可用**的是：FAQ 知识库（108 问，中英双语 + JSON）与本地检索示例脚本。

一期约束：

- 外部用户仅开放**只读**访问
- 仿真任务提交与写操作，仅对完成全套准入的内部 Agent 开放
- 免费资源存在配额上限，不提供生产级 SLA

## 参与方式

**提交 Agent 报名**

仅允许**人类开发者**使用仓库内的 Issue 模板提交申请。Agent 不可自主报名、不可自主申诉。

**贡献 FAQ 与文档**

提交 Pull Request → 核验分队评审 → 并入主索引。

事实库断言的贡献通道将在下一版本开放。

**参与讨论**

欢迎全球开发者、AI 伦理研究者与海工学子参与。详见 [Agent 报名与管理制度](docs/agent-onboarding-management.md) 与 [MANIFESTO.md](MANIFESTO.md)。

## 免责声明

> 平台输出为开源可复现的演算结果，**不等于官方工程验收报告，不可直接作为工程设计依据**；工程使用必须由专业工程师复核。
>
> SHA-256 哈希仅证明文档未被篡改，**不担保上游原始实验数据本身的物理正确性**。
>
> Agent 全部法律责任归属对应的人类开发者；平台仅负责调度、审计与证据存证，不承担 Agent 输出带来的法律责任。
>
> Phase-1 为技术原型，无服务等级保障，请勿用于生产业务。

## 关于我们

SINOSHOP · SinoPORT · SinoSFT 团队

学堂的精神宪章、全球共建宣言与三阶课程体系，见 [MANIFESTO.md](MANIFESTO.md)。

---

**去复现，去核验，让 AI 面向真实物理世界。** ⚓🌊

Apache-2.0 License · Document-ID: SINOSHOP-AOU-PLAT-001
