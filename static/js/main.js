// 全局变量，存储当前预测数据，供打印和查看使用
let currentCTDInput = null;
let currentCTDResult = null;
let currentRSAInput = null;
let currentRSAResult = null;

$(document).ready(function() {
    loadHistory();

    // CTD表单提交
    $('#ctdPredictForm').on('submit', function(e) {
        e.preventDefault();
        const formData = $(this).serializeArray();
        const data = {};
        formData.forEach(item => {
            data[item.name] = item.name.includes('positive') ? item.value === 'true' : parseFloat(item.value) || item.value;
        });

        $.ajax({
            url: '/api/ctd/predict',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(data),
            success: function(res) {
                currentCTDInput = data;
                currentCTDResult = res;

                $('#ctdProb').text(res.probability + '%');
                $('#ctdLevel').text(res.risk_level);
                $('#ctdScore').text(res.total_score + ' 分');
                $('#ctdAdvice').text(res.advice);
                $('#ctdResult').show();
                loadHistory();
            },
            error: function(xhr) {
                alert('预测失败：' + (xhr.responseJSON?.error || '未知错误'));
            }
        });
    });

    // RSA表单提交
    $('#rsaPredictForm').on('submit', function(e) {
        e.preventDefault();
        const formData = $(this).serializeArray();
        const data = {};
        formData.forEach(item => {
            if (item.name.includes('positive') || item.name.includes('_use')) {
                data[item.name] = item.value === 'true';
            } else {
                data[item.name] = parseFloat(item.value) || item.value;
            }
        });

        $.ajax({
            url: '/api/rsa/predict',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(data),
            success: function(res) {
                currentRSAInput = data;
                currentRSAResult = res;

                $('#rsaImmuneType').text(res.immune_type);
                $('#rsaImmuneDesc').text(res.immune_description);
                $('#rsaProb').text(res.probability + '%');
                $('#rsaLevel').text(res.risk_level);
                $('#rsaAdvice').text(res.advice);
                $('#rsaResult').show();
                loadHistory();
            },
            error: function(xhr) {
                alert('预测失败：' + (xhr.responseJSON?.error || '未知错误'));
            }
        });
    });

    // 打印CTD报告
    $('#printCTDBtn').on('click', function() {
        if (!currentCTDInput || !currentCTDResult) {
            alert('请先进行一次CTD风险预测');
            return;
        }
        printCTDReport(currentCTDInput, currentCTDResult);
    });

    // 打印RSA报告
    $('#printRSABtn').on('click', function() {
        if (!currentRSAInput || !currentRSAResult) {
            alert('请先进行一次RSA风险预测');
            return;
        }
        printRSAReport(currentRSAInput, currentRSAResult);
    });
});

// ========== 打印报告核心函数 ==========

function printCTDReport(input, result) {
    const reportHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>CTD风险预测报告</title>
            <style>
                body { font-family: '宋体', SimSun, serif; padding: 30px; max-width: 800px; margin: 0 auto; }
                h1 { text-align: center; font-size: 22px; margin-bottom: 5px; }
                .subhead { text-align: center; color: #555; margin-top: 0; font-size: 14px; }
                .section { margin: 25px 0; border-top: 1px solid #333; }
                h2 { font-size: 16px; margin: 15px 0 10px; }
                table { width: 100%; border-collapse: collapse; margin: 10px 0; }
                th, td { border: 1px solid #333; padding: 8px 12px; text-align: left; }
                th { background-color: #f0f0f0; }
                .result-highlight { background-color: #f9f9f9; padding: 12px; border-left: 4px solid #007bff; margin: 15px 0; }
                .footer { margin-top: 30px; font-size: 12px; color: #666; border-top: 1px solid #ccc; padding-top: 10px; }
                .patent-info { font-size: 12px; color: #444; margin-top: 15px; }
                @media print {
                    body { padding: 0.5in; }
                    .no-print { display: none; }
                }
            </style>
        </head>
        <body>
            <h1>🏥 妊娠不良结局风险预测报告（CTD）</h1>
            <p class="subhead">结缔组织病相关不良妊娠结局风险预测</p>
            
            <div class="section">
                <h2>一、患者基本信息与检测指标</h2>
                <table>
                    <tr><th>指标</th><th>值</th><th>参考范围/说明</th></tr>
                    <tr><td>狼疮抗凝物 (LA)</td><td>${input.la_positive ? '阳性' : '阴性'}</td><td>阳性为危险因素</td></tr>
                    <tr><td>抗β₂糖蛋白I抗体</td><td>${input.anti_b2gpi_positive ? '阳性' : '阴性'}</td><td>阳性为危险因素</td></tr>
                    <tr><td>D-二聚体</td><td>${input.d_dimer} mg/L</td><td>正常参考 ≤0.5 mg/L</td></tr>
                    <tr><td>中性粒细胞/淋巴细胞比值 (NLR)</td><td>${input.nlr}</td><td>正常参考 ≤3.5</td></tr>
                    <tr><td>血红蛋白 (Hb)</td><td>${input.hb} g/L</td><td>正常参考 ≥110 g/L，降低为危险因素</td></tr>
                </table>
            </div>

            <div class="section">
                <h2>二、预测结果</h2>
                <div class="result-highlight">
                    <p><strong>列线图总分：</strong>${result.total_score} 分</p>
                    <p><strong>风险概率：</strong>${result.probability}%</p>
                    <p><strong>风险等级：</strong>${result.risk_level}</p>
                    <p><strong>管理建议：</strong>${result.advice}</p>
                </div>
                <p style="font-size: 14px;"><em>※ 风险分层标准：低危＜10%，中危10%–30%，高危＞30%。</em></p>
            </div>

            <div class="section">
                <h2>三、模型信息与专利对应</h2>
                <p><strong>发明专利：</strong>结缔组织病相关不良妊娠结局风险预测方法及系统</p>
                <p><strong>模块对应：</strong>101 数据采集 · 102 模型计算 · 103 风险分层 · 104 输出显示</p>
                <p><strong>算法说明：</strong>基于LASSO回归与多因素Logistic回归构建的列线图模型，训练集AUC=0.935，测试集AUC=0.887。</p>
            </div>

            <div class="footer">
                <p>报告生成时间：${new Date().toLocaleString()}</p>
                <p><strong>声明：</strong>本报告仅作为科研辅助工具提供参考，不用于临床疾病诊断。临床决策请结合患者具体情况及医师专业判断。</p>
            </div>
            
            <p class="no-print" style="text-align: center; margin-top: 20px;">
                <button onclick="window.print()" style="padding: 8px 20px; font-size: 14px;">🖨️ 打印 / 保存为PDF</button>
                <button onclick="window.close()" style="padding: 8px 20px; font-size: 14px; margin-left: 10px;">关闭</button>
            </p>
        </body>
        </html>
    `;

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    printWindow.document.write(reportHTML);
    printWindow.document.close();
}

function printRSAReport(input, result) {
    const reportHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>RSA风险预测报告</title>
            <style>
                body { font-family: '宋体', SimSun, serif; padding: 30px; max-width: 800px; margin: 0 auto; }
                h1 { text-align: center; font-size: 22px; margin-bottom: 5px; }
                .subhead { text-align: center; color: #555; margin-top: 0; font-size: 14px; }
                .section { margin: 25px 0; border-top: 1px solid #333; }
                h2 { font-size: 16px; margin: 15px 0 10px; }
                table { width: 100%; border-collapse: collapse; margin: 10px 0; }
                th, td { border: 1px solid #333; padding: 8px 12px; text-align: left; }
                th { background-color: #f0f0f0; }
                .result-highlight { background-color: #f9f9f9; padding: 12px; border-left: 4px solid #28a745; margin: 15px 0; }
                .footer { margin-top: 30px; font-size: 12px; color: #666; border-top: 1px solid #ccc; padding-top: 10px; }
                .patent-info { font-size: 12px; color: #444; margin-top: 15px; }
                @media print {
                    body { padding: 0.5in; }
                    .no-print { display: none; }
                }
            </style>
        </head>
        <body>
            <h1>🏥 妊娠不良结局风险预测报告（RSA）</h1>
            <p class="subhead">复发性流产相关不良妊娠结局风险预测</p>
            
            <div class="section">
                <h2>一、患者基本信息与检测指标</h2>
                <table>
                    <tr><th>指标</th><th>值</th><th>说明</th></tr>
                    <tr><td>流产次数</td><td>${input.miscarriage_count} 次</td><td>≥3次为高危因素</td></tr>
                    <tr><td>ANA抗核抗体</td><td>${input.ana_positive ? '阳性' : '阴性'}</td><td>阳性→自身免疫型</td></tr>
                    <tr><td>APA抗磷脂抗体</td><td>${input.apa_positive ? '阳性' : '阴性'}</td><td>阳性→自身免疫型</td></tr>
                    <tr><td>NK细胞比例</td><td>${input.nk_cell_ratio} %</td><td>正常≤18%</td></tr>
                    <tr><td>25-羟维生素D</td><td>${input.vitamin_d} ng/mL</td><td>正常≥30 ng/mL</td></tr>
                    <tr><td>蛋白C活性</td><td>${input.protein_c_activity} %</td><td>正常≥70%</td></tr>
                    <tr><td>使用阿司匹林</td><td>${input.aspirin_use ? '是' : '否'}</td><td>保护因素</td></tr>
                    <tr><td>使用低分子肝素</td><td>${input.lmwh_use ? '是' : '否'}</td><td>保护因素</td></tr>
                    <tr><td>使用糖皮质激素</td><td>${input.gc_use ? '是' : '否'}</td><td>保护因素（同种免疫型）</td></tr>
                </table>
            </div>

            <div class="section">
                <h2>二、预测结果</h2>
                <div class="result-highlight">
                    <p><strong>免疫分型：</strong>${result.immune_type}</p>
                    <p><strong>分型说明：</strong>${result.immune_description}</p>
                    <p><strong>风险概率：</strong>${result.probability}%</p>
                    <p><strong>风险等级：</strong>${result.risk_level}</p>
                    <p><strong>管理建议：</strong>${result.advice}</p>
                </div>
                <p style="font-size: 14px;"><em>※ 风险分层标准：低危＜10%，中危10%–30%，高危＞30%。</em></p>
            </div>

            <div class="section">
                <h2>三、模型信息与专利对应</h2>
                <p><strong>发明专利：</strong>复发性流产相关不良妊娠结局风险预测方法及系统</p>
                <p><strong>模块对应：</strong>101 数据采集 · 102 免疫分型 · 103 模型计算 · 104 风险输出 · 105 交互界面</p>
                <p><strong>算法说明：</strong>基于多因素Logistic回归分型构建模型，自身免疫型AUC=0.xxx，同种免疫型AUC=0.xxx（详见论文）。</p>
            </div>

            <div class="footer">
                <p>报告生成时间：${new Date().toLocaleString()}</p>
                <p><strong>声明：</strong>本报告仅作为科研辅助工具提供参考，不用于临床疾病诊断。临床决策请结合患者具体情况及医师专业判断。</p>
            </div>
            
            <p class="no-print" style="text-align: center; margin-top: 20px;">
                <button onclick="window.print()" style="padding: 8px 20px; font-size: 14px;">🖨️ 打印 / 保存为PDF</button>
                <button onclick="window.close()" style="padding: 8px 20px; font-size: 14px; margin-left: 10px;">关闭</button>
            </p>
        </body>
        </html>
    `;

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    printWindow.document.write(reportHTML);
    printWindow.document.close();
}

// ========== 历史记录加载与增强 ==========
function loadHistory() {
    $.ajax({
        url: '/api/history?limit=20',
        method: 'GET',
        success: function(records) {
            const tbody = $('#historyTable');
            tbody.empty();
            if (records.length === 0) {
                tbody.append('<tr><td colspan="6" class="text-center text-muted">暂无评估记录</td></tr>');
                return;
            }
            records.forEach((rec, index) => {
                let extra = '';
                if (rec.model_type === 'rsa' && rec.extra_info) {
                    extra = rec.extra_info.immune_type || '';
                }
                const row = `
                    <tr data-record-index="${index}">
                        <td>${new Date(rec.created_at).toLocaleString()}</td>
                        <td><span class="badge bg-${rec.model_type === 'ctd' ? 'primary' : 'success'}">${rec.model_type.toUpperCase()}</span></td>
                        <td>${rec.probability}%</td>
                        <td>${rec.risk_level}</td>
                        <td>${extra}</td>
                        <td>
                            <button class="btn btn-sm btn-outline-info view-record" data-type="${rec.model_type}" data-input='${JSON.stringify(rec.input_data)}' data-result='${JSON.stringify(rec)}'>查看</button>
                        </td>
                    </tr>
                `;
                tbody.append(row);
            });

            // 绑定查看详情事件
            $('.view-record').on('click', function() {
                const type = $(this).data('type');
                const inputData = $(this).data('input');
                const resultData = $(this).data('result');
                showRecordDetail(type, inputData, resultData);
            });
        }
    });
}

function showRecordDetail(type, input, result) {
    if (type === 'ctd') {
        $('#ctdForm').collapse('show');
        $('select[name="la_positive"]').val(input.la_positive ? 'true' : 'false');
        $('select[name="anti_b2gpi_positive"]').val(input.anti_b2gpi_positive ? 'true' : 'false');
        $('input[name="d_dimer"]').val(input.d_dimer);
        $('input[name="nlr"]').val(input.nlr);
        $('input[name="hb"]').val(input.hb);
        $('#ctdProb').text(result.probability + '%');
        $('#ctdLevel').text(result.risk_level);
        $('#ctdScore').text(result.total_score + ' 分');
        $('#ctdAdvice').text(result.advice);
        $('#ctdResult').show();
        // 更新全局变量
        currentCTDInput = input;
        currentCTDResult = {
            probability: result.probability,
            risk_level: result.risk_level,
            advice: result.advice,
            total_score: result.total_score
        };
    } else {
        $('#rsaForm').collapse('show');
        $('input[name="miscarriage_count"]').val(input.miscarriage_count);
        $('select[name="ana_positive"]').val(input.ana_positive ? 'true' : 'false');
        $('select[name="apa_positive"]').val(input.apa_positive ? 'true' : 'false');
        $('input[name="nk_cell_ratio"]').val(input.nk_cell_ratio);
        $('input[name="vitamin_d"]').val(input.vitamin_d);
        $('input[name="protein_c_activity"]').val(input.protein_c_activity);
        $('select[name="aspirin_use"]').val(input.aspirin_use ? 'true' : 'false');
        $('select[name="lmwh_use"]').val(input.lmwh_use ? 'true' : 'false');
        $('select[name="gc_use"]').val(input.gc_use ? 'true' : 'false');
        $('#rsaImmuneType').text(result.immune_type || '');
        $('#rsaImmuneDesc').text(result.immune_description || '');
        $('#rsaProb').text(result.probability + '%');
        $('#rsaLevel').text(result.risk_level);
        $('#rsaAdvice').text(result.advice);
        $('#rsaResult').show();
        // 更新全局变量
        currentRSAInput = input;
        currentRSAResult = {
            immune_type: result.immune_type,
            immune_description: result.immune_description,
            probability: result.probability,
            risk_level: result.risk_level,
            advice: result.advice
        };
    }
}

function exportHistoryToCSV() {
    $.ajax({
        url: '/api/history?limit=1000',
        method: 'GET',
        success: function(records) {
            if (records.length === 0) {
                alert('没有可导出的记录');
                return;
            }
            let csv = "时间,模型,风险概率(%),风险等级,管理建议,输入数据,额外信息\n";
            records.forEach(rec => {
                let inputStr = JSON.stringify(rec.input_data).replace(/"/g, '""');
                let extraStr = rec.extra_info ? JSON.stringify(rec.extra_info).replace(/"/g, '""') : '';
                csv += `"${rec.created_at}","${rec.model_type}",${rec.probability},"${rec.risk_level}","${rec.advice}","${inputStr}","${extraStr}"\n`;
            });
            const blob = new Blob(["\uFEFF" + csv], {type: 'text/csv;charset=utf-8;'});
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", `history_${new Date().toISOString().slice(0,10)}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    });
}