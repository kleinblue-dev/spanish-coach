/* 西语教练 · 中拉经贸西语知识库与检索层（v4.0）
 * ------------------------------------------------------------------
 * 定位：把「调一次大模型 API」升级为「知识库约束的领域工作流」。
 *   1) 知识库：5 类结构化条目（术语 / 话术 / 贸易条款 / 国家经贸 / 纠错规则），
 *      全部为团队按公开经贸资料（Incoterms 2020 等）与 A1–A2 教学大纲整理，随前端打包，零后端。
 *   2) 检索层：浏览器端 BM25（k1=1.5, b=0.75）+ 标签/场景加权 + 西语术语强命中
 *      + 贸易术语别名（离岸价→FOB / 到岸价→CIF）+ 术语对强制召回（FOB 与 CIF 对比必同现）
 *      + 停用词过滤，毫秒级返回 top-k，检索过程可在界面上「看见」，便于答辩现场验证。
 *   3) 工作流：检索 → 提示词装配（术语表硬约束）→ 生成 → 术语与事实审计 → 学情落档。
 *   4) 数据不出浏览器：不使用向量库/嵌入模型，不上传任何学习数据。
 * 用法：window.ES_KB.retrieve(query, {sceneId}) / .contextBlock() / .audit(text)
 */
(function (global) {
  "use strict";

  var META = {
    version: "4.0.0",
    updated: "2026-12-15",
    name: "中拉经贸西语知识库",
    sourceNote: "团队依据 Incoterms 2020 公开释义、海关申报常用西语、A1–A2 教学大纲与中拉经贸公开报道整理"
  };

  /* ---------------- 知识库条目 ----------------
   * cat: term 术语 | phrase 话术 | incoterm 贸易条款 | country 国家经贸 | rule 纠错规则
   * zh/es/note 为正文；tags 参与检索加权；scene 限定适用场景（trade 外贸洽谈 / port 港口物流）
   * avoid 为常见错译（用于生成后审计）
   * 说明：FOB/CIF 风险转移按 Incoterms 2020：均为装运港货物装上船时转移；CIF 卖方只多承担至目的港的运费与保险。
   */
  var ENTRIES = [
    /* ===== 术语 ===== */
    { id: "t-fob", cat: "term", zh: "FOB（船上交货 / 离岸价）", es: "FOB (libre a bordo)", note: "卖方在装运港把货物装上船即完成交货，风险自装运港货物装上船时转移；海运费与保险由买方承担。询价常问：¿Cuál es el precio FOB? 中文常称“离岸价”，不是“自由装卸”。", tags: ["报价", "价格", "fob", "离岸价", "船上交货", "precio"], scene: "trade", pri: 3 },
    { id: "t-cif", cat: "term", zh: "CIF（成本加保险费加运费 / 到岸价）", es: "CIF (costo, seguro y flete)", note: "卖方承担至目的港的运费与保险，但风险仍在装运港货物装上船时转移，不是到目的港；“到岸价”只说明费用，不代表风险到岸。与 FOB 的差额即海运费 + 保险费。", tags: ["报价", "价格", "cif", "到岸价", "precio"], scene: "trade", pri: 3 },
    { id: "t-quote", cat: "term", zh: "报价（报价单）", es: "cotización", note: "动词用 cotizar：¿Me puede cotizar este modelo?（能给我报这个型号的价吗？）", tags: ["报价", "询价", "cotizar"], scene: "trade", pri: 3, avoid: ["cotización de precio"] },
    { id: "t-inquiry", cat: "term", zh: "询盘 / 询价请求", es: "solicitud de cotización", note: "也可说 consulta（询问）。邮件标题常用 Solicitud de cotización - [产品名]。", tags: ["询盘", "询价", "consulta"], scene: "trade", pri: 2 },
    { id: "t-discount", cat: "term", zh: "折扣", es: "descuento", note: "百分比读法：un tres por ciento de descuento（3% 折扣）。", tags: ["折扣", "价格", "descuento"], scene: "trade", pri: 2 },
    { id: "t-moq", cat: "term", zh: "最小起订量", es: "pedido mínimo", note: "问法：¿Cuál es el pedido mínimo?（起订量是多少？）", tags: ["订单", "起订量", "pedido"], scene: "trade", pri: 2 },
    { id: "t-order", cat: "term", zh: "订单", es: "pedido", note: "下单：hacer un pedido；确认订单：confirmar el pedido。", tags: ["订单", "pedido"], scene: "trade", pri: 3 },
    { id: "t-container", cat: "term", zh: "集装箱", es: "contenedor", note: "整箱 FCL = contenedor completo；拼箱 LCL = carga consolidada。", tags: ["集装箱", "物流", "contenedor"], scene: "port", pri: 3 },
    { id: "t-delivery", cat: "term", zh: "交货期", es: "plazo de entrega", note: "问交期：¿Cuál es el plazo de entrega?；延期：retraso en la entrega。", tags: ["交期", "交货", "plazo"], scene: "trade", pri: 3 },
    { id: "t-shipment", cat: "term", zh: "装运 / 出运", es: "embarque", note: "装运港 puerto de embarque；装运日期 fecha de embarque。", tags: ["装运", "海运", "embarque"], scene: "port", pri: 2 },
    { id: "t-bl", cat: "term", zh: "提单", es: "conocimiento de embarque (B/L)", note: "提货必备单据；电放提单 liberación telemática (telex release)。", tags: ["单据", "提单", "documentos"], scene: "port", pri: 2 },
    { id: "t-invoice", cat: "term", zh: "（商业）发票", es: "factura comercial", note: "形式发票 factura proforma，用于开信用证前的确认。", tags: ["单据", "发票", "factura"], scene: "trade", pri: 2 },
    { id: "t-packing", cat: "term", zh: "装箱单", es: "lista de empaque", note: "与提单、发票并称清关三单；毛重 peso bruto，净重 peso neto。", tags: ["单据", "清关", "empaque"], scene: "port", pri: 2 },
    { id: "t-co", cat: "term", zh: "原产地证", es: "certificado de origen", note: "享受自贸协定关税优惠的关键单据。", tags: ["单据", "清关", "origen"], scene: "port", pri: 2 },
    { id: "t-docs", cat: "term", zh: "清关单据（清关三单）", es: "documentos para el despacho de aduanas", note: "最常用三单：商业发票 factura comercial、装箱单 lista de empaque、提单 conocimiento de embarque (B/L)；另需原产地证 certificado de origen；按品类可能还要熏蒸证明 certificado de fumigación、质检报告 informe de control de calidad、保险单 póliza de seguro。", tags: ["清关", "单据", "单证", "documentos", "aduana", "发票", "装箱单", "提单", "原产地证"], scene: "port", pri: 3 },
    { id: "t-lc", cat: "term", zh: "信用证", es: "carta de crédito (L/C)", note: "即期信用证 carta de crédito a la vista；信用证付款是拉美客户常用方式。", tags: ["付款", "信用证", "pago"], scene: "trade", pri: 3 },
    { id: "t-tt", cat: "term", zh: "电汇", es: "transferencia bancaria (T/T)", note: "常见组合：30% 定金 + 70% 见提单副本付款。", tags: ["付款", "电汇", "pago"], scene: "trade", pri: 2 },
    { id: "t-deposit", cat: "term", zh: "定金", es: "anticipo", note: "也可说 depósito；余款 el saldo。", tags: ["付款", "定金", "pago"], scene: "trade", pri: 2 },
    { id: "t-payment", cat: "term", zh: "付款条件", es: "condiciones de pago", note: "谈判必问：¿Cuáles son las condiciones de pago?（付款条件是什么？）", tags: ["付款", "条件", "pago"], scene: "trade", pri: 3 },
    { id: "t-customs", cat: "term", zh: "海关", es: "aduana", note: "海关查验 revisión de la aduana；报关行 agente de aduanas。", tags: ["清关", "海关", "aduana"], scene: "port", pri: 3 },
    { id: "t-clearance", cat: "term", zh: "清关", es: "despacho aduanero", note: "动词短语 despachar la mercancía（办理清关）。", tags: ["清关", "despacho"], scene: "port", pri: 3 },
    { id: "t-duty", cat: "term", zh: "关税", es: "arancel", note: "拉美多用复数 aranceles；关税税率 tasa arancelaria。", tags: ["清关", "关税", "arancel"], scene: "trade", pri: 2 },
    { id: "t-inspection", cat: "term", zh: "检验 / 验货", es: "inspección", note: "装运前验货 inspección antes del embarque；质检报告 informe de control de calidad。", tags: ["验货", "质检", "inspeccion"], scene: "trade", pri: 2 },
    { id: "t-claim", cat: "term", zh: "索赔", es: "reclamación", note: "提出索赔 presentar una reclamación；破损 daños，短装 faltante。", tags: ["索赔", "售后", "reclamacion"], scene: "trade", pri: 2 },
    { id: "t-sample", cat: "term", zh: "样品", es: "muestra", note: "大货样 muestra de producción；样品费 costo de la muestra。", tags: ["样品", "muestra"], scene: "trade", pri: 2 },
    { id: "t-supplier", cat: "term", zh: "供应商", es: "proveedor", note: "采购商 comprador；分销商 distribuidor。", tags: ["供应商", "proveedor"], scene: "trade", pri: 2 },
    { id: "t-freight", cat: "term", zh: "运费", es: "flete", note: "海运费 flete marítimo；运费到付 flete por cobrar。", tags: ["物流", "运费", "flete"], scene: "port", pri: 2 },
    { id: "t-insurance", cat: "term", zh: "保险", es: "seguro", note: "投保 contratar un seguro；保险费 prima del seguro。", tags: ["保险", "seguro"], scene: "trade", pri: 1 },
    { id: "t-pickup", cat: "term", zh: "提货", es: "retiro de la mercancía", note: "动词 recoger la mercancía；提货单 orden de retiro。", tags: ["提货", "港口", "retiro"], scene: "port", pri: 3 },
    { id: "t-arrival", cat: "term", zh: "到港", es: "llegada al puerto", note: "问法：¿Ya llegó el contenedor al puerto?（集装箱到港了吗？）", tags: ["到港", "港口", "llegada"], scene: "port", pri: 3 },
    { id: "t-tolerance", cat: "term", zh: "溢短装 / 数量公差", es: "tolerancia de cantidad", note: "大宗商品常用 ±5% 溢短装条款。", tags: ["数量", "公差"], scene: "trade", pri: 1 },
    { id: "t-fumigation", cat: "term", zh: "熏蒸", es: "fumigación", note: "农产品出口木质包装需熏蒸证明 certificado de fumigación。", tags: ["清关", "农产品", "fumigacion"], scene: "port", pri: 1 },
    { id: "t-fair", cat: "term", zh: "展会 / 广交会", es: "feria", note: "Feria de Cantón 即广交会；展位 puesto。", tags: ["展会", "客户开发", "feria"], scene: "trade", pri: 1 },
    { id: "t-cherry", cat: "term", zh: "车厘子（樱桃）", es: "cereza", note: "智利车厘子是中拉贸易明星品类，旺季靠冷链 contenedor refrigerado 直航。", tags: ["农产品", "智利", "cereza"], pri: 1 },
    { id: "t-copper", cat: "term", zh: "铜", es: "cobre", note: "智利、秘鲁是全球主要铜出口国，铜精矿 concentrado de cobre。", tags: ["矿产品", "智利", "秘鲁", "cobre"], pri: 1 },
    { id: "t-soy", cat: "term", zh: "大豆", es: "soja", note: "阿根廷、巴西为主要供应国；豆粕 harina de soja。", tags: ["农产品", "阿根廷", "soja"], pri: 1 },
    { id: "t-beef", cat: "term", zh: "牛肉", es: "carne de res", note: "阿根廷、乌拉圭牛肉以冷鲜 carne fresca 为主。", tags: ["农产品", "阿根廷", "carne"], pri: 1 },
    { id: "t-shrimp", cat: "term", zh: "白虾", es: "camarón", note: "厄瓜多尔白虾对中国出口量大；冻虾 camarón congelado。", tags: ["水产", "厄瓜多尔", "camaron"], pri: 1 },
    { id: "t-coffee", cat: "term", zh: "咖啡", es: "café", note: "哥伦比亚咖啡以产区命名，如 café de Huila；复数 cafés（重音保留，加 -s）。", tags: ["农产品", "哥伦比亚", "cafe"], pri: 1 },    { id: "t-avocado", cat: "term", zh: "牛油果", es: "aguacate", note: "墨西哥为全球最大产地，对华出口增长快。", tags: ["农产品", "墨西哥", "aguacate"], pri: 1 },
    { id: "t-solar", cat: "term", zh: "光伏板", es: "panel solar", note: "中国光伏产品出口拉美增长迅速，常与电站项目 proyecto de energía solar 绑定。", tags: ["新能源", "出口", "solar"], pri: 1 },
    { id: "t-parts", cat: "term", zh: "汽车零部件", es: "repuestos de automóvil", note: "墨西哥是全球汽配集散地，保税加工区 IMMEX 常见。", tags: ["汽配", "墨西哥", "repuestos"], pri: 1 },

    /* ===== 话术 ===== */
    { id: "p-open", cat: "phrase", zh: "开场询价", es: "Buenos días, nos interesa su producto. ¿Podría enviarnos una cotización?", note: "正式场合用 podría（您能否）；商务默认 usted 敬语。", tags: ["询价", "开场", "报价"], scene: "trade", pri: 3 },
    { id: "p-price", cat: "phrase", zh: "问 FOB 单价", es: "¿Cuál es el precio FOB por contenedor?", note: "按单位问价：por unidad / por tonelada / por contenedor。", tags: ["报价", "价格", "fob"], scene: "trade", pri: 3 },
    { id: "p-discount", cat: "phrase", zh: "谈折扣", es: "Si pedimos cinco contenedores, ¿qué descuento pueden ofrecer?", note: "条件句 si + 陈述式现在时，用于议价很自然。", tags: ["折扣", "议价"], scene: "trade", pri: 3 },
    { id: "p-delivery", cat: "phrase", zh: "问交期", es: "¿Cuál es el plazo de entrega después de confirmar el pedido?", note: "confirmar el pedido 确认订单。", tags: ["交期", "订单"], scene: "trade", pri: 2 },
    { id: "p-payment", cat: "phrase", zh: "谈付款方式", es: "¿Aceptan carta de crédito a la vista?", note: "a la vista 即期；也可问 ¿Aceptan T/T?（接受电汇吗？）", tags: ["付款", "信用证"], scene: "trade", pri: 2 },
    { id: "p-sample", cat: "phrase", zh: "要样品", es: "¿Pueden enviarnos una muestra antes del pedido?", note: "antes del pedido 下单前；样品费可谈 costo de la muestra。", tags: ["样品"], scene: "trade", pri: 2 },
    { id: "p-inspect", cat: "phrase", zh: "要求验货", es: "Quisiéramos una inspección antes del embarque.", note: "quisiéramos 是 querríamos 的谦和说法，商务书面常用。", tags: ["验货", "质检"], scene: "trade", pri: 2 },
    { id: "p-urge", cat: "phrase", zh: "催装运", es: "¿Podría confirmar la fecha de embarque?", note: "催单语气要软：先确认日期，再提客户等货。", tags: ["装运", "催单"], scene: "port", pri: 2 },
    { id: "p-claim", cat: "phrase", zh: "提出索赔", es: "La mercancía llegó con daños. Necesitamos presentar una reclamación.", note: "先陈述事实，再提诉求，附照片与验货报告。", tags: ["索赔", "破损"], scene: "trade", pri: 2 },
    { id: "p-pickup", cat: "phrase", zh: "港口提货", es: "¿Ya llegó el contenedor al puerto? ¿Cuándo podemos retirarlo?", note: "retirarlo 中 lo 指集装箱；滞港费 gastos de almacenaje。", tags: ["提货", "港口", "到港"], scene: "port", pri: 3 },
    { id: "p-customs", cat: "phrase", zh: "海关查验", es: "La aduana pidió revisar la documentación.", note: "documentación 单证总称；补交单证 presentar documentos adicionales。", tags: ["清关", "海关", "查验"], scene: "port", pri: 3 },
    { id: "p-close", cat: "phrase", zh: "收尾推进", es: "Gracias por su tiempo. Les enviaremos el pedido esta semana.", note: "les 指对方团队；结尾给明确时间点，推进成交。", tags: ["收尾", "订单"], scene: "trade", pri: 2 },

    /* ===== 贸易条款（Incoterms 2020） ===== */
    { id: "i-fob", cat: "incoterm", zh: "FOB 船上交货（离岸价）", es: "FOB — libre a bordo (puerto de embarque)", note: "Incoterms 2020：卖方在装运港把货物装上船即完成交货，风险自装运港货物装上船时转移；出口报关由卖方办理，海运费与保险由买方承担。中文常称“离岸价”，不是“自由装卸”。", tags: ["incoterms", "fob", "离岸价", "船上交货", "报价", "风险", "风险转移", "装运港"], scene: "trade", pri: 3 },
    { id: "i-cif", cat: "incoterm", zh: "CIF 成本加保险费加运费（到岸价）", es: "CIF — costo, seguro y flete (puerto de destino)", note: "Incoterms 2020：卖方承担至目的港的运费与保险，但风险在装运港货物装上船时转移，而不是到目的港——这是最易被误解的一点；中文常称“到岸价”，只说明费用，不代表风险到岸。", tags: ["incoterms", "cif", "到岸价", "成本加保险费加运费", "报价", "风险", "风险转移", "装运港", "目的港", "保险"], scene: "trade", pri: 3 },
    { id: "i-cfr", cat: "incoterm", zh: "CFR 成本加运费", es: "CFR — coste y flete (puerto de destino)", note: "Incoterms 2020：卖方承担至目的港的海运费，但不负责保险；风险仍在装运港货物装上船时转移。CIF = CFR + 保险，所以 CIF 报价通常比 CFR 高。", tags: ["incoterms", "cfr", "成本加运费", "报价", "风险", "装运港", "目的港"], scene: "trade", pri: 2 },
    { id: "i-compare", cat: "incoterm", zh: "FOB / CFR / CIF 风险与费用对照", es: "FOB, CFR y CIF: riesgo y costes", note: "风险转移点相同：三者都在装运港货物装上船时转移，区别只在费用——FOB 买方付海运费与保险；CFR 卖方付海运费、买方买保险；CIF 卖方付海运费与保险至目的港。CIF/CFR 的“到岸/成本加运费”只说明费用，不改变风险点。EXW 风险在卖方所在地交货时转移；DDP 才是卖方承担到目的地（含进口清关）的风险与费用。", tags: ["incoterms", "fob", "cif", "cfr", "风险", "风险转移", "费用", "装运港", "目的港", "报价"], scene: "trade", pri: 3 },
    { id: "i-exw", cat: "incoterm", zh: "EXW 工厂交货", es: "EXW — en fábrica", note: "买方承担全部运输与出口报关，卖方义务最小；风险在卖方所在地把货物交给买方处置时转移。", tags: ["incoterms", "exw", "工厂交货", "风险"], scene: "trade", pri: 2 },
    { id: "i-ddp", cat: "incoterm", zh: "DDP 完税后交货", es: "DDP — entregado con derechos pagados", note: "卖方承担关税与目的港清关，风险在目的地交付时转移；拉美清关复杂，报 DDP 需谨慎核税。", tags: ["incoterms", "ddp", "完税后交货", "清关", "风险"], scene: "trade", pri: 2 },

    /* ===== 国家经贸 ===== */
    { id: "c-pe", cat: "country", zh: "秘鲁 · 钱凯港", es: "Perú — el puerto de Chancay", note: "2024 年 11 月开港的中秘共建「一带一路」旗舰项目，中秘海运航程缩短约 10 天；铜、鱼粉、蓝莓为主要对华商品。", tags: ["秘鲁", "钱凯港", "港口"], pri: 3 },
    { id: "c-cl", cat: "country", zh: "智利 · 车厘子与铜", es: "Chile — cerezas y cobre", note: "中国连续多年为智利第一大贸易伙伴；车厘子春节档直航快线是跨境电商与生鲜冷链的典型案例。", tags: ["智利", "车厘子", "铜"], pri: 3 },
    { id: "c-mx", cat: "country", zh: "墨西哥 · 汽配与牛油果", es: "México — repuestos y aguacate", note: "全球汽配集散地，近岸外包 nearshoring 带动中资建厂；牛油果对华出口增长快。", tags: ["墨西哥", "汽配", "牛油果"], pri: 2 },
    { id: "c-ar", cat: "country", zh: "阿根廷 · 牛肉与大豆", es: "Argentina — carne y soja", note: "牛肉、大豆、锂资源为对华主力；付款条件与汇率波动是谈判重点。", tags: ["阿根廷", "牛肉", "大豆"], pri: 2 },
    { id: "c-co", cat: "country", zh: "哥伦比亚 · 咖啡与鲜花", es: "Colombia — café y flores", note: "咖啡以产区（Huila、Nariño）分级；鲜花经空运进入中国市场。", tags: ["哥伦比亚", "咖啡"], pri: 1 },
    { id: "c-ec", cat: "country", zh: "厄瓜多尔 · 白虾与香蕉", es: "Ecuador — camarón y banano", note: "白虾对华出口规模大，冷链与检疫证书要求严格。", tags: ["厄瓜多尔", "白虾", "香蕉"], pri: 1 },
    { id: "c-pa", cat: "country", zh: "巴拿马 · 运河与科隆自贸区", es: "Panamá — el canal y la Zona Libre de Colón", note: "运河承担全球约 5% 海运贸易；科隆自贸区是拉美转口贸易枢纽。", tags: ["巴拿马", "运河", "转口"], pri: 1 },
    { id: "c-es", cat: "country", zh: "西班牙 · 橄榄油与火腿", es: "España — aceite de oliva y jamón", note: "西班牙对华出口的明星品类；同时是中国新能源车企进入欧洲的桥头堡。", tags: ["西班牙", "橄榄油", "火腿"], pri: 1 },

    /* ===== 纠错规则 ===== */
    { id: "r-serestar", cat: "rule", zh: "ser 与 estar 的选择", es: "Es proveedor. / Está en la aduana.", note: "身份、职业、本质用 ser；位置、状态、临时情况用 estar。初学者最高频错误。", tags: ["语法", "ser", "estar", "纠错"], pri: 3 },
    { id: "r-gender", cat: "rule", zh: "名词阴阳性与冠词", es: "el contenedor / la factura / el problema", note: "背词必须连冠词一起背；-a 多为阴性但 el problema、el día 是例外。", tags: ["语法", "冠词", "纠错"], pri: 3 },
    { id: "r-usted", cat: "rule", zh: "商务场合用 usted", es: "¿Podría enviarnos...? / ¿Puede enviarnos...?", note: "与客户、海关、货代沟通默认 usted 敬语；tú 仅用于熟人或同事。", tags: ["语用", "敬语", "纠错"], pri: 3 },
    { id: "r-number", cat: "rule", zh: "数字与金额读法", es: "mil quinientos dólares / un tres por ciento", note: "千位用 mil，百位 ciento/cien；金额常说 dos mil quinientos dólares，避免逐位念。", tags: ["数字", "价格", "纠错"], pri: 2 },
    { id: "r-question", cat: "rule", zh: "疑问句双问号", es: "¿Cuál es el plazo de entrega?", note: "西语疑问句必须有倒问号 ¿ 与正问号 ?，写作与邮件中缺失会显得不专业。", tags: ["书写", "标点", "纠错"], pri: 2 },
    { id: "r-seseo", cat: "rule", zh: "seseo 发音差异", es: "cerveza → [seˈβesa]（拉美）", note: "拉美把 z、ce/ci 读作 [s]，西班牙本土读 [θ]；听懂一种即可迁移。", tags: ["发音", "口语", "纠错"], pri: 1 },
    { id: "r-calque", cat: "rule", zh: "避免中文直译", es: "¿Me puede cotizar? / ¿Cuánto cuesta?", note: "不要说 Quiero cotización（我要报价），西语习惯用问句请求；价格用 ¿Cuánto cuesta?。", tags: ["语用", "纠错", "直译"], pri: 3 },
    { id: "r-plural", cat: "rule", zh: "复数与数量表达", es: "cinco contenedores / dos muestras / cafés", note: "数词后名词用复数；量词不省略，un contenedor de 20 pies（20 尺柜）。以元音结尾加 -s：café → cafés（ca-FÉ，重音在 é；加 -s 后重音仍在 é、发音不变）、sofá → sofás、menú → menús；以辅音结尾加 -es：papel → papeles、flor → flores；以 z 结尾改 -ces：lápiz → lápices。", tags: ["语法", "数量", "复数", "cafe", "纠错"], pri: 2 }
  ];
  /* ---------------- 文本归一化与分词 ---------------- */
  function norm(s) {
    var t = String(s == null ? "" : s).toLowerCase();
    try { t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) {}
    return t;
  }
  function tokens(s) {
    var t = norm(s), out = [], i, run;
    var latin = t.match(/[a-z0-9]+/g) || [];
    for (i = 0; i < latin.length; i++) out.push(latin[i]);
    var cjk = t.match(/[\u4e00-\u9fa5]+/g) || [];
    for (i = 0; i < cjk.length; i++) {
      run = cjk[i];
      if (run.length === 1) out.push(run);
      for (var j = 0; j < run.length - 1; j++) out.push(run.slice(j, j + 2));
    }
    return out;
  }

  /* 查询停用词：只过滤问句里的虚词/疑问词 bigram，避免“什么/怎么/和”等噪声把无关条目顶进 top-k */
  var STOP = {};
  ("的 了 吗 呢 和 与 在 是 我 你 他 她 它 请 把 被 就 都 也 很 要 会 能 有 个 这 那 哪 吧 啊 呀 哦 " +
   "什么 怎么 哪些 哪个 如何 请问 一下 可以 能否 是否 这个 那个 我们 你们 他们 的是 是什 么是 为什 么样 " +
   "多少 怎样 么办 么说 么写 么变 是多 少钱 在哪 哪里 哪儿 时候 需要 应该 告诉 帮我 我想 想问 一个 一些 昨晚 今天 明天 昨天")
    .split(/\s+/).forEach(function (w) { if (w) STOP[w] = 1; });

  /* ---------------- 建索引（BM25） ---------------- */
  var K1 = 1.5, B = 0.75;
  var DOCS = [], DF = {}, AVGDL = 0, N = 0;
  (function build() {
    for (var i = 0; i < ENTRIES.length; i++) {
      var e = ENTRIES[i];
      var text = [e.zh, e.es, e.note, (e.tags || []).join(" ")].join(" ");
      var tf = {}, tk = tokens(text);
      for (var j = 0; j < tk.length; j++) tf[tk[j]] = (tf[tk[j]] || 0) + 1;
      var len = tk.length;
      DOCS.push({ entry: e, tf: tf, len: len, tags: {} });
      (e.tags || []).forEach(function (tg) { DOCS[DOCS.length - 1].tags[norm(tg)] = 1; });
      for (var k in tf) if (Object.prototype.hasOwnProperty.call(tf, k)) DF[k] = (DF[k] || 0) + 1;
      AVGDL += len;
    }
    N = DOCS.length;
    AVGDL = AVGDL / Math.max(1, N);
  })();

  function idf(term) {
    var df = DF[term] || 0;
    return Math.log(1 + (N - df + 0.5) / (df + 0.5));
  }

  /* 贸易术语别名：查询里出现中文俗称时，也让对应标签获得强命中加权 */
  var TAG_ALIAS = {
    fob: ["离岸价", "船上交货", "自由装卸"],
    cif: ["到岸价", "成本加保险费加运费", "成本加运费加保险"],
    cfr: ["成本加运费"],
    exw: ["工厂交货"],
    ddp: ["完税后交货"]
  };
  var INCOTERMS = ["fob", "cif", "cfr", "exw", "ddp"];
  var COMPARE_RE = /区别|不同|差异|对比|比较|区分|分不清|记混|怎么选|哪个好|哪个更|diferencia|comparar|versus|\bvs\b/;

  function incotermRefs(qNorm) {
    var refs = [];
    for (var i = 0; i < INCOTERMS.length; i++) {
      var t = INCOTERMS[i];
      if (new RegExp("(^|[^a-z])" + t + "([^a-z]|$)").test(qNorm) && refs.indexOf(t) < 0) refs.push(t);
    }
    if (refs.indexOf("fob") < 0 && /自由装卸|离岸价|船上交货/.test(qNorm)) refs.push("fob");
    if (refs.indexOf("cif") < 0 && /到岸价|成本加保险费加运费|成本加运费加保险/.test(qNorm)) refs.push("cif");
    if (refs.indexOf("cfr") < 0 && /成本加运费/.test(qNorm)) refs.push("cfr");
    if (refs.indexOf("exw") < 0 && /工厂交货/.test(qNorm)) refs.push("exw");
    if (refs.indexOf("ddp") < 0 && /完税后交货/.test(qNorm)) refs.push("ddp");
    return refs;
  }

  /* 每类最多保留几条：贸易术语对比允许 3 条条款 + 3 条术语，其余类别 2 条 */
  var CAT_CAP = { term: 3, phrase: 2, incoterm: 3, country: 2, rule: 2 };

  /* ---------------- 检索 ----------------
   * 1) BM25 + 标签/别名强命中 + 场景偏置 + 重要度微调
   * 2) 术语对召回：查询同时出现 FOB/CIF 等两个以上贸易术语，或出现“区别/对比/记混”等比较意图时，
   *    强制把 i-compare / i-<术语> / t-<术语> 放到最前，保证风险转移条款一定进入提示词。
   * 3) 同类别上限 + 按 id 去重；不再按中文首三字跨类去重（避免 i-fob 被 t-fob 挤掉）。
   */
  function retrieve(query, opts) {
    opts = opts || {};
    var k = opts.k || 4, sceneId = opts.sceneId || null;
    if (sceneId !== "trade" && sceneId !== "port") sceneId = null;
    var qNorm = norm(query || "");
    var refs = incotermRefs(qNorm);
    var compareIntent = COMPARE_RE.test(qNorm);
    var forceDocs = /(清关|报关|通关)/.test(qNorm) && /(单据|单证|文件|资料|准备|材料|手续)/.test(qNorm);

    var qk = tokens(query || "").filter(function (t) { return !STOP[t]; });
    /* 贸易术语类查询补检索词：把“风险/装运港/费用/目的港”等要点拉进打分（只影响含这些词的贸易条款条目） */
    if (refs.length) {
      qk = qk.concat(["风险", "装运港"]);
      if (refs.length >= 2 || compareIntent) qk = qk.concat(["费用", "目的港"]);
    }
    var uniq = {}, terms = [];
    for (var i = 0; i < qk.length; i++) if (!uniq[qk[i]]) { uniq[qk[i]] = 1; terms.push(qk[i]); }

    var scored = [];
    for (var d = 0; d < DOCS.length; d++) {
      var doc = DOCS[d], s = 0, hitTerms = 0;
      /* 对照条款只对提到贸易术语的查询开放，避免 ser/estar 等比较类问题被无关条款干扰 */
      if (doc.entry.id === "i-compare" && !refs.length) continue;
      for (var t = 0; t < terms.length; t++) {
        var term = terms[t], f = doc.tf[term];
        if (!f) continue;
        hitTerms++;
        s += idf(term) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * doc.len / AVGDL));
      }
      if (!hitTerms) continue;
      /* 标签强命中：查询里直接出现标签词（如 fob、清关、风险）或中文别名（离岸价→fob）时加权 */
      for (var tg in doc.tags) {
        if (!Object.prototype.hasOwnProperty.call(doc.tags, tg)) continue;
        var alias = TAG_ALIAS[tg] || [];
        var tagged = qNorm.indexOf(tg) >= 0;
        for (var a = 0; !tagged && a < alias.length; a++) if (qNorm.indexOf(alias[a]) >= 0) tagged = true;
        if (tagged) s += 1.6;
      }
      /* 场景偏置 */
      if (sceneId && doc.entry.scene === sceneId) s += 0.8;
      /* 重要度微调，避免冷门条目挤掉核心术语 */
      s += (doc.entry.pri || 1) * 0.12;
      scored.push({ entry: doc.entry, score: Math.round(s * 100) / 100, coverage: hitTerms });
    }
    scored.sort(function (a, b) { return b.score - a.score || (b.entry.pri || 1) - (a.entry.pri || 1); });

    var byId = {};
    for (var si = 0; si < scored.length; si++) byId[scored[si].entry.id] = scored[si];

    var out = [], used = {}, perCat = {};
    function pushCand(cand) {
      if (!cand || used[cand.entry.id]) return false;
      var cat = cand.entry.cat;
      if ((perCat[cat] || 0) >= (CAT_CAP[cat] || 2)) return false;
      used[cand.entry.id] = 1;
      perCat[cat] = (perCat[cat] || 0) + 1;
      out.push(cand);
      return true;
    }

    /* 清关单据类查询：强制把 t-docs（含三单+产地证清单）放到最前 */
    if (forceDocs) pushCand(byId["t-docs"]);

    /* 术语对强制召回：先放对照条款，再放各术语的条款与术语条目 */
    if (refs.length >= 2 || (refs.length === 1 && compareIntent)) {
      var forcedIds = [];
      if (refs.length >= 2) forcedIds.push("i-compare");
      refs.forEach(function (t) { forcedIds.push("i-" + t); });
      refs.forEach(function (t) { forcedIds.push("t-" + t); });
      for (var fi = 0; fi < forcedIds.length && out.length < k; fi++) pushCand(byId[forcedIds[fi]]);
    }
    for (var sc = 0; sc < scored.length && out.length < k; sc++) pushCand(scored[sc]);

    lastTrace = { query: String(query || ""), terms: terms.length, refs: refs, compare: compareIntent, hits: out.length, at: Date.now() };
    return out;
  }

  var lastTrace = null;
  /* ---------------- 提示词装配：知识库 → 系统提示 ---------------- */
  var CAT_LABEL = { term: "术语", phrase: "话术", incoterm: "贸易条款", country: "国家经贸", rule: "表达规则" };

  function contextBlock(query, opts) {
    var hits = retrieve(query, opts);
    if (!hits.length) return { text: "", hits: [] };
    var lines = hits.map(function (h) {
      var e = h.entry;
      return "- [" + (CAT_LABEL[e.cat] || e.cat) + "] " + e.zh + " ｜ " + e.es + "。要点：" + e.note;
    });
    var text = "【本轮检索到的知识库条目（术语中文译名与西语说法必须逐字采用，不得自行改写；与条目矛盾的说法一律不得出现）】\n" + lines.join("\n");
    return { text: text, hits: hits };
  }

  /* ---------------- 生成后审计：术语一致性 + 事实校对 ----------------
   * 返回 [{ id, kind:'term'|'fact', wrong, right, zh, note, evidence }]
   * 规则分两类：
   *   1) 条目 avoid 错译（如 cotización de precio → cotización）
   *   2) 事实/译名规则（自由装卸、CIF/FOB 风险点、费用承担、越过船舷、进出口报关）
   * 所有规则都带否定/纠正语境守卫：模型写“不是自由装卸 / 风险在装运港装上船，而不是到目的港”不会误报。
   */
  var NEG_BEFORE = /(不是|并非|而非|而不是|不能|不可|不得|不要|不该|不应|别把|别说|不要说|避免|误译|误写|错译|错误|不对|不等于|不是指|并非指|并非说|≠)/;
  /* 元语言/纠正语境：“不要把……误解为/误以为/不要把……当成”等，不报 */
  var META_GUARD = /(不要把|不要误|不要将|别把|切勿|避免|误以为|误解为|误认为|误读为|不得把|不能把|误解|误区|不正确|不准确|不对的)/;
  var FACT_RULES = [
    {
      id: "a-fob-freeload", kind: "term", zh: "FOB 中文译名",
      wrong: "FOB = “自由装卸”", right: "FOB = libre a bordo，中文为“FOB 船上交货（离岸价）”，不是“自由装卸”",
      note: "libre a bordo 意为“船上交货”，与“装卸自由”无关。",
      test: function (c) {
        var idx = c.indexOf("自由装卸");
        if (idx < 0) return false;
        var pre = c.slice(0, idx);
        /* 同一句里“自由装卸”之前出现否定/纠正/误译语境（如“不要把 FOB 误解为自由装卸”），不报 */
        if (/(不要把|不要|别把|切勿|避免|不是|并非|而非|而不是|不能|不可|不得|不该|不应|误以为|误解为|误认为|误译|误写|错译|错|不对|不等于|不代表|不意味着|无关|≠)/.test(pre)) return false;
        if (/自由装卸[^。；\n]{0,10}(错误|不对|误|错|并非|不是|≠|的说法)/.test(c)) return false;
        return true;
      }
    },
    {
      id: "a-cif-risk-dest", kind: "fact", zh: "CIF 风险转移点",
      wrong: "CIF 风险到目的港 / 到岸", right: "CIF 风险在装运港货物装上船时转移，不是到目的港；卖方只承担至目的港的运费与保险",
      note: "“到岸价”只说明费用，不代表风险到岸；这是 CIF 最易被误解的一点。",
      test: function (c) {
        if (META_GUARD.test(c)) return false;
        if (!/(cif|到岸价|成本加保险费加运费|成本加运费加保险)/.test(c)) return false;
        if (!/(风险|riesgo)/.test(c)) return false;
        if (!/(目的港|目的地|destino|到岸|到港)/.test(c)) return false;
        if (/(装运港|embarque|origen|不等于|不代表|不意味着|只说明|只表示|仅说明|不改变|不是|并非|而非|而不是|不在|不转移|不延|不到|没有到|不承担|错|不对|误|×|\bno\b)/.test(c)) return false;
        return /(风险|riesgo)[^。；\n]{0,30}(目的港|目的地|destino|到岸|到港)/.test(c) ||
               /(目的港|目的地|destino)[^。；\n]{0,18}(风险|riesgo)/.test(c);
      }
    },
    {
      id: "a-fob-risk-dest", kind: "fact", zh: "FOB 风险转移点",
      wrong: "FOB 风险到目的港 / 到岸", right: "FOB 风险在装运港货物装上船时转移，不到目的港",
      note: "FOB 与 CIF 的风险转移点相同，都在装运港装上船时。",
      test: function (c) {
        if (META_GUARD.test(c)) return false;
        if (!/(fob|离岸价)/.test(c)) return false;
        if (!/(风险|riesgo)/.test(c)) return false;
        if (!/(目的港|目的地|destino|到岸|到港)/.test(c)) return false;
        if (/(装运港|embarque|origen|不等于|不代表|不意味着|只说明|只表示|仅说明|不改变|不是|并非|而非|而不是|不在|不转移|不延|不到|没有到|不承担|错|不对|误|×|\bno\b)/.test(c)) return false;
        return /(风险|riesgo)[^。；\n]{0,30}(目的港|目的地|destino|到岸|到港)/.test(c) ||
               /(目的港|目的地|destino)[^。；\n]{0,18}(风险|riesgo)/.test(c);
      }
    },
    {
      id: "a-fob-seller-freight", kind: "fact", zh: "FOB 费用承担",
      wrong: "FOB 卖方承担海运费/保险", right: "FOB 下海运费与保险由买方承担；卖方负责出口报关并把货物装上船",
      note: "FOB 卖方只承担装运港装船前的费用与出口报关；海运费与保险归买方。",
      test: function (c) {
        if (META_GUARD.test(c)) return false;
        if (!/(fob|离岸价)/.test(c)) return false;
        if (!/(卖方|vendedor)/.test(c)) return false;
        if (!/(海运费|运费|保险|flete|seguro)/.test(c)) return false;
        if (/(买方|comprador)/.test(c)) return false;
        if (/(不承担|不负责|不支付|不由|无需|无须|不用|不必|不需要|不等于|不代表|不意味着|不包含|不包括|不是|并非|而非|而不是|错|不对|误|×)/.test(c)) return false;
        if (!/(承担|负责|支付|负担|paga|corre|asume)/.test(c)) return false;
        if (/(出口报关|出口清关|出口手续)/.test(c) && !/(海运费|运费|保险)/.test(c.replace(/出口报关|出口清关|出口手续/g, ""))) return false;
        return /(卖方|vendedor)[^。；\n]{0,12}(承担|负责|支付|负担|paga|corre|asume)[^。；\n]{0,18}(海运费|运费|保险|flete|seguro)/.test(c);
      }
    },
    {
      id: "a-cif-seller-no-freight", kind: "fact", zh: "CIF 费用承担",
      wrong: "CIF 卖方不承担运费/保险", right: "CIF 卖方承担至目的港的运费与保险（CIF = 成本 + 保险费 + 运费）",
      note: "CIF 卖方多承担的是至目的港的运费与保险；风险仍只在装运港装上船前由卖方承担。",
      test: function (c) {
        if (META_GUARD.test(c)) return false;
        if (!/(cif|到岸价)/.test(c)) return false;
        if (!/(卖方|vendedor)/.test(c)) return false;
        if (!/(海运费|运费|保险|flete|seguro)/.test(c)) return false;
        if (/(买方|comprador|不等于|不代表|不意味着|不包含|不包括|不涉及|错|不对|误|×)/.test(c)) return false;
        return /(卖方|vendedor)[^。；\n]{0,10}(不|不用|无需|无须|不必|不负责|不承担|不支付)[^。；\n]{0,6}(承担|负责|支付|投保|购买|买)?[^。；\n]{0,10}(海运费|运费|保险|flete|seguro)/.test(c) ||
               /(海运费|运费|保险)[^。；\n]{0,8}(不由卖方|不是卖方|无需卖方)/.test(c);
      }
    },
    {
      id: "a-rail-outdated", kind: "fact", zh: "风险转移的表述（Incoterms 2020）",
      wrong: "风险“越过船舷”时转移", right: "Incoterms 2020：风险在装运港货物装上船（on board）时转移；“越过船舷”是 Incoterms 2000 的旧表述",
      note: "课堂常沿用旧说法；答辩/合同表述应以“装上船”为准。",
      test: function (c) {
        if (META_GUARD.test(c)) return false;
        if (!/越过(船舷|船弦|船眩)/.test(c)) return false;
        if (/(旧版|旧说法|旧规则|2000|此前|曾经|不再|已改为|改为|改成|不是|并非|而非|而不是|过时|被替换|取代|错|不对|误|×)/.test(c)) return false;
        return true;
      }
    },    {
      id: "a-fob-buyer-export", kind: "fact", zh: "FOB 出口报关",
      wrong: "FOB 买方负责出口报关", right: "FOB 下出口报关由卖方办理，进口清关由买方办理",
      note: "卖方负责出口报关；买方负责进口清关与进口关税。",
      test: function (c) {
        if (META_GUARD.test(c)) return false;
        if (!/(fob|离岸价)/.test(c)) return false;
        if (!/(买方|comprador)/.test(c)) return false;
        if (!/(出口报关|出口清关|出口手续|exportaci)/.test(c)) return false;
        if (/(进口|importaci|无需|无须|不用|不必|不需要|不办理|不负责|不承担|不支付|不等于|不代表|不意味着|不是|并非|而非|而不是|不由|错|不对|误|×)/.test(c)) return false;
        return /(买方|comprador)[^。；\n]{0,10}(负责|办理|承担|支付|paga|corre|hace)[^。；\n]{0,14}(出口报关|出口清关|出口手续|exportaci)/.test(c);
      }
    },
    {
      id: "a-cif-seller-import", kind: "fact", zh: "CIF/FOB 进口清关",
      wrong: "CIF/FOB 卖方负责进口清关", right: "CIF/FOB/CFR 下进口清关由买方办理；只有 DDP 才由卖方负责进口清关",
      note: "CIF 卖方负责的是出口报关与至目的港的运费、保险，不负责进口清关。",
      test: function (c, full) {
        if (META_GUARD.test(c)) return false;
        if (!/(卖方|vendedor)/.test(c)) return false;
        if (!/(进口清关|进口报关|进口手续|importaci)/.test(c)) return false;
        if (!/(负责|办理|承担|支付|paga|corre|hace)/.test(c)) return false;
        /* 独立成句（如“卖方负责进口清关。”）时用全文判断 CIF/FOB/CFR 语境；DDP 语境不报 */
        var ctx = /(cif|到岸价|fob|离岸价|cfr|成本加运费)/.test(c) ? c : (full || "");
        if (!/(cif|到岸价|fob|离岸价|cfr|成本加运费)/.test(ctx)) return false;
        if (/(ddp|完税后交货|不负责|不承担|不办理|不支付|无需|无须|不需要|不等于|不代表|不意味着|而不是|而非|不是|错|不对|误|×)/.test(c)) return false;
        /* 买方负责进口清关的句子不报（如“FOB 卖方办理出口报关，买方办理进口清关”“FOB 下出口报关由卖方办理，进口清关由买方办理”） */
        if (/(买方|comprador)[^。；\n]{0,10}(负责|办理|承担|支付|paga|corre|hace)[^。；\n]{0,8}(进口清关|进口报关|进口手续|importaci)/.test(c)) return false;
        if (/(进口清关|进口报关|进口手续|importaci)[^。；\n]{0,8}(由|由买方|买方|comprador)[^。；\n]{0,4}(负责|办理|承担|支付|paga|corre|hace)/.test(c)) return false;
        /* 只认“卖方（中间无逗号）……负责/办理/承担……进口清关”，或“，并/还/也负责进口清关”；避免跨逗号误配“卖方办理，进口清关由买方办理” */
        if (/(卖方|vendedor)[^。；，,、\n]{0,12}(负责|办理|承担|支付|paga|corre|hace)[^。；，,、\n]{0,12}(进口清关|进口报关|进口手续|importaci)/.test(c)) return true;
        return /(卖方|vendedor)[^。；\n]{0,24}[，,]\s*(并|还|也|且)?\s*(负责|办理|承担|支付)[^。；，,、\n]{0,8}(进口清关|进口报关|进口手续|importaci)/.test(c);
      }
    }
  ];

  function splitClauses(raw) {
    var out = [], re = /[^。；;！!？?\n]+/g, m;
    while ((m = re.exec(raw)) !== null) {
      var t = m[0].trim();
      if (t) out.push(t);
    }
    return out;
  }

  function audit(text) {
    var raw = String(text || "");
    if (!raw.trim()) return [];
    var clauses = splitClauses(raw);
    var nFull = norm(raw);
    var out = [], seen = {};

    /* 1) 条目 avoid：常见错译（带否定/纠正语境守卫） */
    for (var i = 0; i < ENTRIES.length; i++) {
      var e = ENTRIES[i];
      if (!e.avoid) continue;
      for (var j = 0; j < e.avoid.length; j++) {
        var wrongN = norm(e.avoid[j]);
        for (var ci = 0; ci < clauses.length; ci++) {
          var seg = clauses[ci], nSeg = norm(seg);
          var idx = nSeg.indexOf(wrongN);
          if (idx < 0) continue;
          var before = nSeg.slice(Math.max(0, idx - 12), idx);
          if (NEG_BEFORE.test(before)) continue;
          var key = e.id + "|" + ci;
          if (seen[key]) continue;
          seen[key] = 1;
          out.push({ id: e.id, kind: "term", wrong: e.avoid[j], right: e.es, zh: e.zh, note: "知识库术语：" + e.zh + " → " + e.es, evidence: seg.slice(0, 80) });
        }
      }
    }

    /* 2) 事实/译名规则（逐句匹配；否定/纠正语境由各规则守卫放行） */
    for (var r = 0; r < FACT_RULES.length; r++) {
      var rule = FACT_RULES[r];
      for (var c = 0; c < clauses.length; c++) {
        var clause = clauses[c], nClause = norm(clause);
        if (!rule.test(nClause, nFull)) continue;
        var key2 = rule.id + "|" + c;
        if (seen[key2]) continue;
        seen[key2] = 1;
        out.push({ id: rule.id, kind: rule.kind, wrong: rule.wrong, right: rule.right, zh: rule.zh, note: rule.note, evidence: clause.slice(0, 80) });
      }
    }
    return out;
  }

  /* ---------------- 工作流状态（可解释、可演示） ---------------- */
  var WORKFLOW = [
    { step: 1, name: "检索", desc: "BM25 在 " + ENTRIES.length + " 条知识条目中取 top-k；术语别名 + 术语对强制召回" },
    { step: 2, name: "装配", desc: "命中条目写入系统提示，形成术语与事实硬约束" },
    { step: 3, name: "生成", desc: "本机 Qwen 3-4B 按「回应 + 例句/中文 + 提示/点评」结构输出" },
    { step: 4, name: "审计", desc: "术语与事实校对（自由装卸、CIF/FOB 风险点、越过船舷等），命中则给出纠正注记" },
    { step: 5, name: "落档", desc: "对话轮次与命中条目写入本机学习档案（localStorage，数据不出本机）" }
  ];

  var AVOID_COUNT = ENTRIES.reduce(function (n, e) { return n + ((e.avoid && e.avoid.length) || 0); }, 0);

  global.ES_KB = {
    meta: META,
    entries: ENTRIES,
    size: ENTRIES.length,
    workflow: WORKFLOW,
    catLabel: CAT_LABEL,
    tokenize: tokens,
    retrieve: retrieve,
    contextBlock: contextBlock,
    audit: audit,
    auditRuleCount: AVOID_COUNT + FACT_RULES.length,
    auditRules: FACT_RULES.map(function (r) { return { id: r.id, kind: r.kind, zh: r.zh }; }).concat(
      ENTRIES.filter(function (e) { return e.avoid; }).map(function (e) { return { id: e.id + ":avoid", kind: "term", zh: e.zh }; })
    ),
    trace: function () { return lastTrace; },
    counts: function () {
      var c = {};
      ENTRIES.forEach(function (e) { c[e.cat] = (c[e.cat] || 0) + 1; });
      return c;
    }
  };
})(typeof window !== "undefined" ? window : globalThis);