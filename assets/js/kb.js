/* 西语教练 · 中拉经贸西语知识库与检索层（v3.1）
 * ------------------------------------------------------------------
 * 定位：把「调一次大模型 API」升级为「知识库约束的领域工作流」。
 *   1) 知识库：5 类结构化条目（术语 / 话术 / 贸易条款 / 国家经贸 / 纠错规则），
 *      全部为团队按公开经贸资料与 A1–A2 教学大纲整理，随前端打包，零后端。
 *   2) 检索层：浏览器端 BM25（k1=1.5, b=0.75）+ 标签/场景加权 + 西语术语强命中，
 *      毫秒级返回 top-k，检索过程可在界面上「看见」，便于答辩现场验证。
 *   3) 工作流：检索 → 提示词装配（术语表硬约束）→ 生成 → 术语一致性审计 → 学情落档。
 *   4) 数据不出浏览器：不使用向量库/嵌入模型，不上传任何学习数据。
 * 用法：window.ES_KB.retrieve(query, {sceneId}) / .contextBlock() / .audit(text)
 */
(function (global) {
  "use strict";

  var META = {
    version: "3.1.0",
    updated: "2026-12-14",
    name: "中拉经贸西语知识库",
    sourceNote: "团队依据 Incoterms 2020 公开释义、海关申报常用西语、A1–A2 教学大纲与中拉经贸公开报道整理"
  };

  /* ---------------- 知识库条目 ----------------
   * cat: term 术语 | phrase 话术 | incoterm 贸易条款 | country 国家经贸 | rule 纠错规则
   * zh/es/note 为正文；tags 参与检索加权；scene 限定适用场景（trade 外贸洽谈 / port 港口物流）
   * avoid 为常见错译（用于生成后审计）
   */
  var ENTRIES = [
    /* ===== 术语 ===== */
    { id: "t-fob", cat: "term", zh: "FOB 离岸价", es: "FOB (libre a bordo)", note: "卖方在装运港把货交到船上即完成交货，海运费与保险由买方承担；询价第一句常为 ¿Cuál es el precio FOB?", tags: ["报价", "价格", "fob", "precio"], scene: "trade", pri: 3 },
    { id: "t-cif", cat: "term", zh: "CIF 到岸价", es: "CIF (costo, seguro y flete)", note: "卖方承担成本、保险与海运费至目的港；与 FOB 的差额即海运+保险成本。", tags: ["报价", "价格", "cif"], scene: "trade", pri: 3 },
    { id: "t-quote", cat: "term", zh: "报价（报价单）", es: "cotización", note: "动词用 cotizar：¿Me puede cotizar este modelo?（能给我报这个型号的价吗？）", tags: ["报价", "询价", "cotizar"], scene: "trade", pri: 3, avoid: ["cotización de precio"] },
    { id: "t-inquiry", cat: "term", zh: "询盘 / 询价请求", es: "solicitud de cotización", note: "也可说 consulta（询问）。邮件标题常用 Solicitud de cotización - [产品名]。", tags: ["询盘", "询价", "consulta"], scene: "trade", pri: 2 },
    { id: "t-discount", cat: "term", zh: "折扣", es: "descuento", note: "百分比读法：un tres por ciento de descuento（3% 折扣）。", tags: ["折扣", "价格", "descuento"], scene: "trade", pri: 2 },
    { id: "t-moq", cat: "term", zh: "最小起订量", es: "pedido mínimo", note: "问法：¿Cuál es el pedido mínimo?（起订量是多少？）", tags: ["订单", "起订量", "pedido"], scene: "trade", pri: 2 },
    { id: "t-order", cat: "term", zh: "订单", es: "pedido", note: "下单：hacer un pedido；确认订单：confirmar el pedido。", tags: ["订单", "pedido"], scene: "trade", pri: 3 },
    { id: "t-container", cat: "term", zh: "集装箱", es: "contenedor", note: "整箱 FCL = contenedor completo；拼箱 LCL = carga consolidada。", tags: ["集装箱", "物流", "contenedor"], scene: "port", pri: 3 },
    { id: "t-delivery", cat: "term", zh: "交货期", es: "plazo de entrega", note: "问交期：¿Cuál es el plazo de entrega?；延期：retraso en la entrega。", tags: ["交期", "交货", "plazo"], scene: "trade", pri: 3 },
    { id: "t-shipment", cat: "term", zh: "装运 / 出运", es: "embarque", note: "装运港 puerto de embarque；装运日期 fecha de embarque。", tags: ["装运", "海运", "embarque"], scene: "port", pri: 2 },
    { id: "t-bl", cat: "term", zh: "提单", es: "conocimiento de embarque (B/L)", note: "提货必备单据；电放提单 conocimiento de embarque telegrafiado。", tags: ["单据", "提单", "documentos"], scene: "port", pri: 2 },
    { id: "t-invoice", cat: "term", zh: "（商业）发票", es: "factura comercial", note: "形式发票 factura proforma，用于开信用证前的确认。", tags: ["单据", "发票", "factura"], scene: "trade", pri: 2 },
    { id: "t-packing", cat: "term", zh: "装箱单", es: "lista de empaque", note: "与提单、发票并称清关三单；毛重 peso bruto，净重 peso neto。", tags: ["单据", "清关", "empaque"], scene: "port", pri: 2 },
    { id: "t-co", cat: "term", zh: "原产地证", es: "certificado de origen", note: "享受自贸协定关税优惠的关键单据。", tags: ["单据", "清关", "origen"], scene: "port", pri: 2 },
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
    { id: "t-coffee", cat: "term", zh: "咖啡", es: "café", note: "哥伦比亚咖啡以产区命名，如 café de Huila。", tags: ["农产品", "哥伦比亚", "cafe"], pri: 1 },
    { id: "t-avocado", cat: "term", zh: "牛油果", es: "aguacate", note: "墨西哥为全球最大产地，对华出口增长快。", tags: ["农产品", "墨西哥", "aguacate"], pri: 1 },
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

    /* ===== 贸易条款 ===== */
    { id: "i-fob", cat: "incoterm", zh: "FOB 船上交货", es: "FOB — libre a bordo", note: "风险在装运港货物越过船舷时转移；出口报关由卖方，海运费与保险由买方。", tags: ["incoterms", "fob", "报价"], scene: "trade", pri: 3 },
    { id: "i-cif", cat: "incoterm", zh: "CIF 成本加保险费加运费", es: "CIF — costo, seguro y flete", note: "卖方付海运费与保险至目的港，但风险仍在装运港转移，这是最易被误解的一点。", tags: ["incoterms", "cif", "报价"], scene: "trade", pri: 3 },
    { id: "i-exw", cat: "incoterm", zh: "EXW 工厂交货", es: "EXW — en fábrica", note: "买方承担全部运输与出口报关，卖方义务最小。", tags: ["incoterms", "exw"], scene: "trade", pri: 2 },
    { id: "i-ddp", cat: "incoterm", zh: "DDP 完税后交货", es: "DDP — entregado con derechos pagados", note: "卖方承担关税与目的港清关，拉美清关复杂，报 DDP 需谨慎核税。", tags: ["incoterms", "ddp", "清关"], scene: "trade", pri: 2 },

    /* ===== 国家经贸 ===== */
    { id: "c-pe", cat: "country", zh: "秘鲁 · 钱凯港", es: "Perú — el puerto de Chancay", note: "2024 年 11 月开港的中秘共建「一带一路」旗舰项目，中秘海运航程缩短约 10 天；铜、鱼粉、蓝莓为主要对华商品。", tags: ["秘鲁", "钱凯港", "港口"], pri: 3 },
    { id: "c-cl", cat: "country", zh: "智利 · 车厘子与铜", es: "Chile — cerezas y cobre", note: "中国连续多年为智利第一大贸易伙伴；车厘子春节档直航快线是跨境电商与生鲜冷链的典型案例。", tags: ["智利", "车厘子", "铜"], pri: 3 },
    { id: "c-mx", cat: "country", zh: "墨西哥 · 汽配与牛油果", es: "México — repuestos y aguacate", note: "全球汽配集散地，近岸外包 nearshoring 带动中资建厂；牛油果对华出口增长快。", tags: ["墨西哥", "汽配", "牛油果"], pri: 2 },
    { id: "c-ar", cat: "country", zh: "阿根廷 · 牛肉与大豆", es: "Argentina — carne y soja", note: "牛肉、大豆、锂资源为对华主力；付款条件与汇率波动是谈判重点。", tags: ["阿根廷", "牛肉", "大豆"], pri: 2 },
    { id: "c-co", cat: "country", zh: "哥伦比亚 · 咖啡与鲜花", es: "Colombia — café y flores", note: "咖啡以产区（Huila、Nariño）分级；鲜花经空运进入中国市场。", tags: ["哥伦比亚", "咖啡"], pri: 1 },
    { id: "c-ec", cat: "country", zh: "厄瓜多尔 · 白虾与香蕉", es: "Ecuador — camarón y banano", note: "白虾对华出口规模大，冷链与检疫证书要求严格。", tags: ["厄瓜多尔", "白虾", "香蕉"], pri: 1 },
    { id: "c-pa", cat: "country", zh: "巴拿马 · 运河与科隆自贸区", es: "Panamá — el canal y la Zona Libre de Colón", note: "运河承担全球约 5% 海运贸易；科隆自贸区是拉美转口贸易枢纽。", tags: ["巴拿马", "运河", "转口"], pri: 1 },
    { id: "c-es", cat: "country", zh: "西班牙 · 橄榄油与火腿", es: "España — aceite de oliva y jamón", note: "欧盟内对华出口主力品类；同时是中国新能源车企进入欧洲的桥头堡。", tags: ["西班牙", "橄榄油", "火腿"], pri: 1 },

    /* ===== 纠错规则 ===== */
    { id: "r-serestar", cat: "rule", zh: "ser 与 estar 的选择", es: "Es proveedor. / Está en la aduana.", note: "身份、职业、本质用 ser；位置、状态、临时情况用 estar。初学者最高频错误。", tags: ["语法", "ser", "estar", "纠错"], pri: 3 },
    { id: "r-gender", cat: "rule", zh: "名词阴阳性与冠词", es: "el contenedor / la factura / el problema", note: "背词必须连冠词一起背；-a 多为阴性但 el problema、el día 是例外。", tags: ["语法", "冠词", "纠错"], pri: 3 },
    { id: "r-usted", cat: "rule", zh: "商务场合用 usted", es: "¿Podría enviarnos...? / ¿Puede enviarnos...?", note: "与客户、海关、货代沟通默认 usted 敬语；tú 仅用于熟人或同事。", tags: ["语用", "敬语", "纠错"], pri: 3 },
    { id: "r-number", cat: "rule", zh: "数字与金额读法", es: "mil quinientos dólares / un tres por ciento", note: "千位用 mil，百位 ciento/cien；金额常说 dos mil quinientos dólares，避免逐位念。", tags: ["数字", "价格", "纠错"], pri: 2 },
    { id: "r-question", cat: "rule", zh: "疑问句双问号", es: "¿Cuál es el plazo de entrega?", note: "西语疑问句必须有倒问号 ¿ 与正问号 ?，写作与邮件中缺失会显得不专业。", tags: ["书写", "标点", "纠错"], pri: 2 },
    { id: "r-seseo", cat: "rule", zh: "seseo 发音差异", es: "cerveza → [ser'βesa]（拉美）", note: "拉美把 z、ce/ci 读作 [s]，西班牙本土读 [θ]；听懂一种即可迁移。", tags: ["发音", "口语", "纠错"], pri: 1 },
    { id: "r-calque", cat: "rule", zh: "避免中文直译", es: "¿Me puede cotizar? / ¿Cuánto cuesta?", note: "不要说 Quiero cotización（我要报价），西语习惯用问句请求；价格用 ¿Cuánto cuesta?。", tags: ["语用", "纠错", "直译"], pri: 3 },
    { id: "r-plural", cat: "rule", zh: "复数与数量表达", es: "cinco contenedores / dos muestras", note: "数词后名词用复数；量词不省略，un contenedor de 20 pies（20 尺柜）。", tags: ["语法", "数量", "纠错"], pri: 2 }
  ];

  /* ---------------- 文本归一化与分词 ---------------- */
  function norm(s) {
    return String(s == null ? "" : s).toLowerCase()
      .normalize ? String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") : String(s).toLowerCase();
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

  /* ---------------- 检索 ---------------- */
  function retrieve(query, opts) {
    opts = opts || {};
    var k = opts.k || 4, sceneId = opts.sceneId || null;
    var qk = tokens(query || "");
    var uniq = {}, terms = [];
    for (var i = 0; i < qk.length; i++) if (!uniq[qk[i]]) { uniq[qk[i]] = 1; terms.push(qk[i]); }
    var qNorm = norm(query || "");
    var scored = [];
    for (var d = 0; d < DOCS.length; d++) {
      var doc = DOCS[d], s = 0, hitTerms = 0;
      for (var t = 0; t < terms.length; t++) {
        var term = terms[t], f = doc.tf[term];
        if (!f) continue;
        hitTerms++;
        s += idf(term) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * doc.len / AVGDL));
      }
      if (!hitTerms) continue;
      /* 标签强命中：查询里直接出现标签词（如 fob、清关）时加权，保证术语优先 */
      for (var tg in doc.tags) if (Object.prototype.hasOwnProperty.call(doc.tags, tg) && qNorm.indexOf(tg) >= 0) s += 1.6;
      /* 场景偏置 */
      if (sceneId && doc.entry.scene === sceneId) s += 0.8;
      /* 重要度微调，避免冷门条目挤掉核心术语 */
      s += (doc.entry.pri || 1) * 0.12;
      scored.push({ entry: doc.entry, score: Math.round(s * 100) / 100, coverage: hitTerms });
    }
    scored.sort(function (a, b) { return b.score - a.score || (b.entry.pri || 1) - (a.entry.pri || 1); });
    /* 结果去重：同类别最多 2 条 + 首词相同的条目只保留高分者，
       避免 top-k 被同一术语的多种说法（如「FOB 离岸价」「FOB 船上交货」）占满提示词预算 */
    var out = [], perCat = {}, seenHead = {};
    for (var s = 0; s < scored.length && out.length < k; s++) {
      var cand = scored[s], cat = cand.entry.cat;
      var head = norm(cand.entry.zh).replace(/\s+/g, "").slice(0, 3);
      if ((perCat[cat] || 0) >= 2) continue;
      if (seenHead[head]) continue;
      perCat[cat] = (perCat[cat] || 0) + 1;
      seenHead[head] = 1;
      out.push(cand);
    }
    lastTrace = { query: String(query || ""), terms: terms.length, hits: out.length, at: Date.now() };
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
      return "- [" + (CAT_LABEL[e.cat] || e.cat) + "] " + e.zh + " → " + e.es + "。要点：" + e.note;
    });
    var text = "【本轮检索到的知识库条目（必须优先使用其中的西语说法与中文释义，不得自行改写术语）】\n" + lines.join("\n");
    return { text: text, hits: hits };
  }

  /* ---------------- 生成后审计：术语一致性 ---------------- */
  function audit(text) {
    var raw = String(text || ""), n = norm(raw), issues = [];
    for (var i = 0; i < ENTRIES.length; i++) {
      var e = ENTRIES[i];
      if (!e.avoid) continue;
      for (var j = 0; j < e.avoid.length; j++) {
        if (n.indexOf(norm(e.avoid[j])) >= 0) { issues.push({ id: e.id, wrong: e.avoid[j], right: e.es, zh: e.zh }); break; }
      }
    }
    return issues;
  }

  /* ---------------- 工作流状态（可解释、可演示） ---------------- */
  var WORKFLOW = [
    { step: 1, name: "检索", desc: "BM25 在 " + ENTRIES.length + " 条知识条目中取 top-k，术语/场景加权" },
    { step: 2, name: "装配", desc: "命中条目写入系统提示，形成术语硬约束" },
    { step: 3, name: "生成", desc: "大模型按「回应 + 中文 + 点评」结构输出" },
    { step: 4, name: "审计", desc: "术语一致性校验，命中常见错译则提示纠正" },
    { step: 5, name: "落档", desc: "对话轮次与命中条目写入本机学习档案" }
  ];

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
    trace: function () { return lastTrace; },
    counts: function () {
      var c = {};
      ENTRIES.forEach(function (e) { c[e.cat] = (c[e.cat] || 0) + 1; });
      return c;
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
