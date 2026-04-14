# models/ctd_risk_prediction.py
"""
结缔组织病相关不良妊娠结局风险预测系统
对应发明专利：结缔组织病相关不良妊娠结局风险预测方法及系统
"""

import math

class PatientData:
    """患者数据类（101 数据采集）"""
    def __init__(self, la_positive, anti_b2gpi_positive, d_dimer, nlr, hb):
        self.la_positive = la_positive  # 狼疮抗凝物阳性
        self.anti_b2gpi_positive = anti_b2gpi_positive  # 抗β2糖蛋白I抗体阳性
        self.d_dimer = d_dimer  # D-二聚体 (mg/L)
        self.nlr = nlr  # 中性粒细胞/淋巴细胞比值
        self.hb = hb  # 血红蛋白 (g/L)


class RiskCalculator:
    """风险计算器类（102 模型计算）"""
    # 评分参数（来自论文/专利）
    SCORE_LA = 27.5
    SCORE_ANTI_B2GPI = 18.0
    SCORE_D_DIMER_PER_UNIT = 12.0   # 每超过正常值1单位
    SCORE_NLR_PER_UNIT = 10.0        # 每超过正常值1单位
    SCORE_HB_PER_10_DECREASE = 8.0   # 每低于正常值10g/L
    
    # 参考阈值
    D_DIMER_NORMAL = 0.5
    NLR_NORMAL = 3.5
    HB_NORMAL = 110.0
    
    @staticmethod
    def _score_to_probability(total_score):
        """将列线图总分转换为风险概率（Sigmoid拟合）"""
        if total_score <= 0:
            return 0.01
        k = 0.08
        mid = 40.0
        return 1.0 / (1.0 + math.exp(-k * (total_score - mid)))
    
    def calculate_total_score(self, patient):
        """计算列线图总分"""
        score = 0.0
        
        if patient.la_positive:
            score += self.SCORE_LA
        
        if patient.anti_b2gpi_positive:
            score += self.SCORE_ANTI_B2GPI
        
        if patient.d_dimer > self.D_DIMER_NORMAL:
            excess = patient.d_dimer - self.D_DIMER_NORMAL
            score += excess * self.SCORE_D_DIMER_PER_UNIT
        
        if patient.nlr > self.NLR_NORMAL:
            excess = patient.nlr - self.NLR_NORMAL
            score += excess * self.SCORE_NLR_PER_UNIT
        
        if patient.hb < self.HB_NORMAL:
            deficit = self.HB_NORMAL - patient.hb
            score += (deficit / 10.0) * self.SCORE_HB_PER_10_DECREASE
        
        return score
    
    def calculate_risk(self, patient):
        """计算风险概率（0-1）"""
        total_score = self.calculate_total_score(patient)
        return self._score_to_probability(total_score)


class RiskStratifier:
    """风险分层类（103 风险分层）"""
    LOW_RISK_THRESHOLD = 0.10
    HIGH_RISK_THRESHOLD = 0.30
    
    @classmethod
    def stratify(cls, probability):
        if probability < cls.LOW_RISK_THRESHOLD:
            return "低危", "常规产前监测，维持现有管理方案。"
        elif probability <= cls.HIGH_RISK_THRESHOLD:
            return "中危", "加强监测频率，考虑预防性抗凝治疗，密切随访。"
        else:
            return "高危", "多学科团队管理，积极抗凝及免疫调节治疗，严密监护母胎状况。"


class OutputDisplay:
    """输出显示类（104 输出显示）"""
    @staticmethod
    def generate_result(score, probability, risk_level, advice):
        """生成预测结果"""
        return {
            'total_score': score,
            'probability': probability,
            'risk_level': risk_level,
            'advice': advice
        }


class CTDRiskPredictionSystem:
    """CTD风险预测系统"""
    def __init__(self):
        self.calculator = RiskCalculator()
        self.stratifier = RiskStratifier()
        self.display = OutputDisplay()
    
    def predict(self, patient):
        """预测风险"""
        # 计算评分
        score = self.calculator.calculate_total_score(patient)
        
        # 计算概率
        probability = self.calculator.calculate_risk(patient)
        
        # 风险分层
        risk_level, advice = self.stratifier.stratify(probability)
        
        # 生成结果
        return self.display.generate_result(score, probability, risk_level, advice)