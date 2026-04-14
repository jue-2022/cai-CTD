# 妊娠不良结局风险预测系统

## 项目简介
本系统整合了两项发明专利技术：
1. **结缔组织病相关不良妊娠结局风险预测方法及系统**（CTD）
2. **复发性流产相关不良妊娠结局风险预测方法及系统**（RSA）

提供Web界面进行风险预测、结果展示、历史记录保存和报告打印。

## 专利对应关系
| 模块 | 专利标记 | 实现文件 |
|------|----------|----------|
| CTD数据采集 | 101 | `models/ctd_risk_prediction.py` - PatientData |
| CTD模型计算 | 102 | `models/ctd_risk_prediction.py` - RiskCalculator |
| CTD风险分层 | 103 | `models/ctd_risk_prediction.py` - RiskStratifier |
| CTD输出显示 | 104 | `models/ctd_risk_prediction.py` - OutputDisplay |
| RSA数据采集 | 101 | `models/rsa_risk_prediction.py` - PatientData |
| RSA免疫分型 | 102 | `models/rsa_risk_prediction.py` - ImmuneClassifier |
| RSA模型计算 | 103 | `models/rsa_risk_prediction.py` - RiskCalculator |
| RSA风险输出 | 104 | `models/rsa_risk_prediction.py` - RiskStratifier |
| RSA交互界面 | 105 | `models/rsa_risk_prediction.py` - OutputDisplay |

## 运行方式
```bash
# 安装依赖
pip install -r requirements.txt

# 启动服务
python app.py

# 浏览器访问
http://127.0.0.1:5000
```

## 声明
本系统仅作为科研辅助工具，不用于临床疾病诊断。