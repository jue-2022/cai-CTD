#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
妊娠不良结局风险预测系统（科研辅助工具）
整合CTD和RSA两项专利技术
"""

from flask import Flask, render_template, request, jsonify
import json
import os
import webbrowser
import threading
from database.db import init_db, save_evaluation, get_recent_evaluations
from models import CTDPatientData, CTDRiskPredictionSystem
from models import RSAPatientData, RSARiskPredictionSystem

app = Flask(__name__)

# 初始化数据库
init_db()

# 初始化预测系统（单例）
ctd_system = CTDRiskPredictionSystem()
rsa_system = RSARiskPredictionSystem()


@app.route('/')
def index():
    """首页"""
    return render_template('index.html')


@app.route('/api/ctd/predict', methods=['POST'])
def ctd_predict():
    """CTD风险预测接口"""
    try:
        data = request.get_json()
        patient = CTDPatientData(
            la_positive=bool(data.get('la_positive', False)),
            anti_b2gpi_positive=bool(data.get('anti_b2gpi_positive', False)),
            d_dimer=float(data.get('d_dimer', 0)),
            nlr=float(data.get('nlr', 0)),
            hb=float(data.get('hb', 0))
        )
        result = ctd_system.predict(patient)

        response = {
            'probability': round(result['probability'] * 100, 1),
            'risk_level': result['risk_level'],
            'advice': result['advice'],
            'total_score': round(result['total_score'], 1)
        }

        # 保存评估记录
        save_evaluation('ctd', data, response)

        return jsonify(response)
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/rsa/predict', methods=['POST'])
def rsa_predict():
    """RSA风险预测接口"""
    try:
        data = request.get_json()
        patient = RSAPatientData(
            miscarriage_count=int(data.get('miscarriage_count', 0)),
            ana_positive=bool(data.get('ana_positive', False)),
            apa_positive=bool(data.get('apa_positive', False)),
            nk_cell_ratio=float(data.get('nk_cell_ratio', 0)),
            vitamin_d=float(data.get('vitamin_d', 0)),
            protein_c_activity=float(data.get('protein_c_activity', 0)),
            aspirin_use=bool(data.get('aspirin_use', False)),
            lmwh_use=bool(data.get('lmwh_use', False)),
            gc_use=bool(data.get('gc_use', False))
        )
        result = rsa_system.predict(patient)

        response = {
            'immune_type': result['immune_type'],
            'immune_description': result['immune_description'],
            'probability': round(result['probability'] * 100, 1),
            'risk_level': result['risk_level'],
            'advice': result['advice']
        }

        # 保存评估记录
        save_evaluation('rsa', data, response)

        return jsonify(response)
    except Exception as e:
        return jsonify({'error': str(e)}), 400


@app.route('/api/history', methods=['GET'])
def get_history():
    """获取最近评估记录"""
    limit = request.args.get('limit', 10, type=int)
    records = get_recent_evaluations(limit)
    return jsonify(records)


def open_browser():
    """自动打开浏览器"""
    import time
    time.sleep(2)  # 等待服务启动
    webbrowser.open('http://127.0.0.1:5000')

if __name__ == '__main__':
    print("\n" + "="*60)
    print("  妊娠不良结局风险预测系统（科研辅助工具）")
    print("  整合CTD与RSA两项专利技术")
    print("="*60)
    print("  访问地址: http://127.0.0.1:5000")
    print("  按 Ctrl+C 停止服务\n")
    
    # 启动浏览器线程
    browser_thread = threading.Thread(target=open_browser)
    browser_thread.daemon = True
    browser_thread.start()
    
    app.run(host='0.0.0.0', port=5000, debug=True)