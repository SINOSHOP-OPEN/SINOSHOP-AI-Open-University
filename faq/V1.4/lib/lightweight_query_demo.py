#!/usr/bin/env python3
"""SINOSHOP AI Academy FAQ lightweight retrieval demo (no LLM call)."""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))


def load(lang="ZH"):
    name = "SINOSHOP_AI_Academy_FullLib_V1.4_%s.json" % lang
    with open(os.path.join(HERE, name), "r", encoding="utf-8") as fh:
        return json.load(fh)


def query(full_lib, user_input):
    text = user_input.lower()
    hits = set()
    for group, qids in full_lib["keyword_map"].items():
        keys = [k.strip().lower() for k in group.split(",") if k.strip()]
        if keys and all(k in text for k in keys):
            hits.update(qids)
    if not hits:
        return {"hit": False, "raw_query": user_input}
    return {"hit": True, "data": [full_lib["qa_bank"][q] for q in sorted(hits)]}


if __name__ == "__main__":
    lib = load("ZH")
    for q in ["什么是证据三元组", "悬浮隧道潜深为什么30米", "氢能源救生舱怎么浮升"]:
        r = query(lib, q)
        print(q, "->", "HIT " + str(len(r["data"])) if r["hit"] else "MISS (forward to LLM)")
