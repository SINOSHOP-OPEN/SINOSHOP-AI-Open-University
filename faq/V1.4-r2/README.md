# SINOSHOP AI Academy FAQ V1.4-r2 — 开源发布包

> 版本：V1.4-r2‑2026-12-05｜语言：中文 / English｜问答：108 条（Q1‑Q108）

## 强制免责声明

> 免责声明：本套问答文档全部属于 C 级公开教学资料；项目处于「算得通、验得过、造得出」研究闭环阶段，尚未开工、不存在实海试验段；所有仿真样例为开源教学原型，**不等于实体工程验收结论**；受控实现参数、控制律、材料配比不予公开，禁止从公开规格反向推导内部受控参数。

## 目录

- `doc/SINOSHOP‑AI‑Academy‑FAQ‑V1.4‑ZH.md` — 修订中文问答
- `doc/SINOSHOP‑AI‑Academy‑FAQ‑V1.4‑EN.md` — 修订英文问答
- `doc/SINOSHOP‑AI‑Academy_Glossary_ZH‑EN.md` — 术语中英对照表
- `doc/REVISION_TRACKING_V1.4.md` — 修订跟踪表（108 条）
- `lib/SINOSHOP_AI_Academy_FullLib_V1.4_ZH.json` — 中文完整检索库
- `lib/SINOSHOP_AI_Academy_FullLib_V1.4_EN.json` — 英文完整检索库
- `lib/lightweight_query_demo.py` — Python 轻量检索示例
- `RELEASE_NOTES_V1.4.md` — 版本发布说明
- `INTERNAL_REVIEW_V1.4.md` — 内部评审记录

> r2 纠偏：旧 Q108「创意应用场景」为纯场景枚举，内容已被 Q18/Q35/Q40/Q79/Q84/Q85/Q96 覆盖；本次将其位置改为求真第一课与预习信号条目，总数仍为 108 条。Q109 仅为历史增补文件，不再作为独立编号。

## 使用示例

```python
from lightweight_query_demo import load, query
lib = load("ZH")
result = query(lib, "什么是证据三元组")
# 命中则直接返回 Q&A 原文，未命中再交给大模型推理，降低算力消耗
```

## 判定总则

人员仅可撰写文档文案，不得手动标记 PASS。PASS 仅由脚本 EXIT=0 判定；数据源缺失或脚本异常标记为 BLOCKED。
