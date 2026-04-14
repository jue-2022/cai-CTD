# models/rsa_risk_prediction.py
"""
复发性流产相关不良妊娠结局风险预测系统
对应发明专利：复发性流产相关不良妊娠结局风险预测方法及系统
"""

import math

class PatientData:
    """患者数据类（101 数据采集）"""
    def __init__(self, miscarriage_count, ana_positive, apa_positive, nk_cell_ratio, 
                 vitamin_d, protein_c_activity, aspirin_use, lmwh_use, gc_use):
        self.miscarriage_count = miscarriage_count  # 流产次数
        self.ana_positive = ana_positive  # ANA抗核抗体阳性
        self.apa_positive = apa_positive  # APA抗磷脂抗体阳性
        self.nk_cell_ratio = nk_cell_ratio  # NK细胞比例 (%)
        self.vitamin_d = vitamin_d  # 25-羟维生素D (ng/mL)
        self.protein_c_activity = protein_c_activity  # 蛋白C活性 (%)
        self.aspirin_use = aspirin_use  # 使用阿司匹林
        self.lmwh_use = lmwh_use  # 使用低分子肝素
        self.gc_use = gc_use  # 使用糖皮质激素


class ImmuneClassifier:
    """免疫分型类（102 免疫分型）"""
    NK_THRESHOLD = 18.0

    @classmethod
    def classify(cls, patient):
        if patient.ana_positive or patient.apa_positive:
            return "自身免疫型", "ANA或APA阳性，存在自身抗体介导的免疫异常"
        elif patient.nk_cell_ratio > cls.NK_THRESHOLD:
            return "同种免疫型", "ANA/APA均阴性，但NK细胞比例升高，提示同种免疫异常"
        else:
            return "未分型", "未满足明确免疫分型标准，建议进一步评估"


class RiskCalculator:
    """风险计算器类（103 模型计算）"""
    # 自身免疫型模型参数（表9）
    BETA_AUTO_MISCARRIAGE_GE3 = -0.339
    BETA_AUTO_PC = 0.064
    BETA_AUTO_APA = 1.197
    BETA_AUTO_ANA = 1.421
    BETA_AUTO_ASPIRIN = -2.388
    BETA_AUTO_LMWH = -0.968
    BETA_AUTO_VITD = -0.094
    INTERCEPT_AUTO = -1.5  # 根据临床阈值校准

    # 同种免疫型模型参数（表16）
    BETA_ALLO_NK = 0.346
    BETA_ALLO_GC = -1.475
    BETA_ALLO_LMWH = -1.235
    BETA_ALLO_VITD = -0.144
    INTERCEPT_ALLO = -1.2  # 校准值

    # 参考阈值
    MISCARRIAGE_GE3_THRESHOLD = 3
    PC_NORMAL = 70.0
    VITAMIN_D_NORMAL = 30.0
    NK_NORMAL = 18.0

    @staticmethod
    def _sigmoid(x):
        return 1.0 / (1.0 + math.exp(-x))

    def calculate_linear_predictor(self, patient, immune_type):
        lp = 0.0

        if immune_type == "自身免疫型":
            if patient.miscarriage_count >= self.MISCARRIAGE_GE3_THRESHOLD:
                lp += self.BETA_AUTO_MISCARRIAGE_GE3
            if patient.protein_c_activity < self.PC_NORMAL:
                deficit = self.PC_NORMAL - patient.protein_c_activity
                lp += self.BETA_AUTO_PC * (deficit / 10.0)
            if patient.apa_positive:
                lp += self.BETA_AUTO_APA
            if patient.ana_positive:
                lp += self.BETA_AUTO_ANA
            if patient.aspirin_use:
                lp += self.BETA_AUTO_ASPIRIN
            if patient.lmwh_use:
                lp += self.BETA_AUTO_LMWH
            if patient.vitamin_d < self.VITAMIN_D_NORMAL:
                lp += self.BETA_AUTO_VITD * (self.VITAMIN_D_NORMAL - patient.vitamin_d)
            lp += self.INTERCEPT_AUTO

        elif immune_type == "同种免疫型":
            if patient.nk_cell_ratio > self.NK_NORMAL:
                lp += self.BETA_ALLO_NK * (patient.nk_cell_ratio - self.NK_NORMAL)
            if patient.gc_use:
                lp += self.BETA_ALLO_GC
            if patient.lmwh_use:
                lp += self.BETA_ALLO_LMWH
            if patient.vitamin_d < self.VITAMIN_D_NORMAL:
                lp += self.BETA_ALLO_VITD * (self.VITAMIN_D_NORMAL - patient.vitamin_d)
            lp += self.INTERCEPT_ALLO

        else:  # 未分型
            lp = -2.0  # 默认低风险

        return lp

    def calculate_risk(self, patient, immune_type):
        lp = self.calculate_linear_predictor(patient, immune_type)
        return self._sigmoid(lp)


class RiskStratifier:
    """风险分层类（104 风险输出）"""
    LOW_RISK = 0.10
    HIGH_RISK = 0.30

    @classmethod
    def stratify(cls, probability):
        if probability < cls.LOW_RISK:
            return "低危", "常规孕前及孕期监测，维持健康生活方式，定期随访。"
        elif probability <= cls.HIGH_RISK:
            return "中危", "加强监测频率，考虑阿司匹林或低分子肝素干预，补充维生素D，密切随访。"
        else:
            return "高危", "多学科团队管理，积极抗凝及免疫调节治疗，严密监护母胎状况。"


class OutputDisplay:
    """输出显示类（105 交互界面）"""
    @staticmethod
    def generate_result(immune_type, immune_description, probability, risk_level, advice):
        """生成预测结果"""
        return {
            'immune_type': immune_type,
            'immune_description': immune_description,
            'probability': probability,
            'risk_level': risk_level,
            'advice': advice
        }


class RSARiskPredictionSystem:
    """RSA风险预测系统"""
    def __init__(self):
        self.classifier = ImmuneClassifier()
        self.calculator = RiskCalculator()
        self.stratifier = RiskStratifier()
        self.display = OutputDisplay()

    def predict(self, patient):
        """预测风险"""
        immune_type, immune_desc = self.classifier.classify(patient)
        probability = self.calculator.calculate_risk(patient, immune_type)
        level, advice = self.stratifier.stratify(probability)
        return {
            'immune_type': immune_type,
            'immune_description': immune_desc,
            'probability': probability,
            'risk_level': level,
            'advice': advice
        }