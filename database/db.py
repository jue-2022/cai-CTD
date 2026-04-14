# database/db.py
import sqlite3
import json
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(__file__), 'predictions.db')


def init_db():
    """初始化数据库表"""
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS evaluations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            model_type TEXT NOT NULL,
            input_data TEXT NOT NULL,
            probability REAL NOT NULL,
            risk_level TEXT NOT NULL,
            advice TEXT,
            extra_info TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()


def save_evaluation(model_type, input_data, result):
    """保存评估记录"""
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()

    # 提取公共字段
    probability = result.get('probability', 0)
    risk_level = result.get('risk_level', '')
    advice = result.get('advice', '')

    # 将RSA特有的分型信息放入extra_info
    extra_info = {}
    if model_type == 'rsa':
        extra_info['immune_type'] = result.get('immune_type', '')
        extra_info['immune_description'] = result.get('immune_description', '')

    c.execute('''
        INSERT INTO evaluations (model_type, input_data, probability, risk_level, advice, extra_info)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (
        model_type,
        json.dumps(input_data, ensure_ascii=False),
        probability,
        risk_level,
        advice,
        json.dumps(extra_info, ensure_ascii=False) if extra_info else None
    ))
    conn.commit()
    conn.close()


def get_recent_evaluations(limit=10):
    """获取最近的评估记录"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute('''
        SELECT * FROM evaluations
        ORDER BY created_at DESC
        LIMIT ?
    ''', (limit,))
    rows = c.fetchall()
    conn.close()

    records = []
    for row in rows:
        record = dict(row)
        record['input_data'] = json.loads(record['input_data'])
        if record['extra_info']:
            record['extra_info'] = json.loads(record['extra_info'])
        records.append(record)
    return records