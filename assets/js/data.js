/* 西语教练 · 内容数据层
 * 面向中文母语者的 A1–A2 西语训练内容（拉美/西班牙通用；TTS 默认 es-ES）
 * 单词格式: [西语, 中文, 词性, 例句, 例句翻译]
 * 全部内容与学习数据均保存在本机浏览器，不上传任何服务器。
 */
window.ES_DATA = {
  meta: {
    version: "4.0.0",
    updated: "2026-12-15",
    app: "西语教练 · 小语种一带一路学习平台"
  },

  tips: [
    "西语是拼音文字：看到就能读出来。先把 5 个元音 a e i o u 读准，比背单词更重要。",
    "名词记阴阳性：el libro（书，阳）/ la mesa（桌子，阴）。背词时连冠词一起背。",
    "ser 说本质，estar 说状态：Soy chino（我是中国人）/ Estoy cansado（我累了）。",
    "疑问句开头是倒问号 ¿，结尾是正问号 ?，两个都不能少。",
    "每天 10 个新词 + 复习旧词，比一次背 100 个更有效——闪卡里的间隔复习就是干这个的。",
    "别追求一次说对：先开口，用简单句。说错 10 次的句子，比背 10 遍的句子记得牢。",
    "听不清就连读：西语语速快，先跟读整句节奏，再抠每个词。",
    "西班牙的 c 在 e/i 前、z 在元音前及词尾读 [θ]（咬舌），拉美（seseo）一律读 [s]；听懂一种，另一种也差不多。",
    "拉美多个西语国家已同中国签署共建「一带一路」合作文件：从墨西哥的汽车零件到智利的车厘子，跨境电商和外贸一线都在用西语。",
    "外贸报价里最常听到 FOB（离岸价）和 CIF（到岸价）：两者风险都在装运港货物装上船时转移，CIF 只是卖方多付了到目的港的运费和保险。¿Cuál es el precio FOB? 是询价第一句。"
  ],

  quotes: [
    ["El que la sigue, la consigue.", "坚持的人终会成功。"],
    ["Poco a poco se anda lejos.", "一步一步，也能走得很远。"],
    ["Querer es poder.", "有志者事竟成。"],
    ["Cada día es una nueva oportunidad.", "每一天都是新的机会。"],
    ["No dejes para mañana lo que puedas hacer hoy.", "今日事，今日毕。"],
    ["El que no arriesga, no gana.", "不冒险，就不会赢。"],
    ["Más vale tarde que nunca.", "迟到总比不到好。"],
    ["La práctica hace al maestro.", "熟能生巧。"],
    ["Donde hay voluntad, hay un camino.", "哪里有意志，哪里就有路。"],
    ["Aprender es crecer.", "学习就是成长。"]
  ],

  units: [
    { id: "u1", name: "问候与自我介绍", emoji: "👋", level: "A1", words: [
      ["hola", "你好", "感叹词", "¡Hola! ¿Cómo estás?", "你好！你好吗？"],
      ["buenos días", "早上好", "短语", "Buenos días, señor.", "早上好，先生。"],
      ["buenas tardes", "下午好", "短语", "Buenas tardes, ¿tiene una mesa?", "下午好，有空桌吗？"],
      ["buenas noches", "晚上好 / 晚安", "短语", "Buenas noches, hasta mañana.", "晚安，明天见。"],
      ["me llamo", "我叫", "短语", "Me llamo Ana.", "我叫安娜。"],
      ["soy", "我是", "动词", "Soy estudiante.", "我是学生。"],
      ["mucho gusto", "很高兴认识你", "短语", "Mucho gusto, soy Carlos.", "很高兴认识你，我是卡洛斯。"],
      ["¿Cómo estás?", "你好吗？", "短语", "Hola, ¿cómo estás?", "嗨，你好吗？"],
      ["bien", "好；很好", "副词", "Estoy bien, gracias.", "我很好，谢谢。"],
      ["gracias", "谢谢", "感叹词", "Gracias por tu ayuda.", "谢谢你的帮助。"],
      ["por favor", "请", "短语", "Un café, por favor.", "请来一杯咖啡。"],
      ["adiós", "再见", "感叹词", "Adiós, nos vemos.", "再见，回头见。"]
    ]},

    { id: "u2", name: "数字与时间", emoji: "🕰️", level: "A1", words: [
      ["uno", "一", "数词", "Quiero uno, por favor.", "请给我一个。"],
      ["dos", "二", "数词", "Dos cafés, por favor.", "请来两杯咖啡。"],
      ["tres", "三", "数词", "Tres personas.", "三个人。"],
      ["cuatro", "四", "数词", "Cuatro euros.", "四欧元。"],
      ["cinco", "五", "数词", "Cinco minutos.", "五分钟。"],
      ["diez", "十", "数词", "Diez dólares.", "十美元。"],
      ["cien", "一百", "数词", "Cien pesos, por favor.", "请来一百比索。"],
      ["hoy", "今天", "副词", "Hoy es lunes.", "今天是星期一。"],
      ["mañana", "明天（副词）；早上（la mañana，名词）", "副词", "Mañana es martes.", "明天是星期二。"],
      ["ahora", "现在", "副词", "Ahora no puedo.", "我现在不行。"],
      ["la hora", "时间；小时", "名词", "¿Qué hora es?", "几点了？"],
      ["la tarde", "下午；傍晚", "名词", "La tarde es tranquila.", "下午很安静。"]
    ]},

    { id: "u3", name: "家庭与朋友", emoji: "👨‍👩‍👧", level: "A1", words: [
      ["la familia", "家庭；家人", "名词", "Mi familia es pequeña.", "我家很小。"],
      ["la madre", "母亲", "名词", "Mi madre es profesora.", "我母亲是老师。"],
      ["el padre", "父亲", "名词", "Mi padre trabaja aquí.", "我父亲在这里工作。"],
      ["el hermano", "哥哥；弟弟", "名词", "Tengo un hermano.", "我有一个兄弟。"],
      ["la hermana", "姐姐；妹妹", "名词", "Mi hermana vive en Madrid.", "我姐姐住在马德里。"],
      ["el amigo", "朋友（男）", "名词", "Es mi mejor amigo.", "他是我最好的朋友。"],
      ["la amiga", "朋友（女）", "名词", "Ella es mi amiga.", "她是我的朋友。"],
      ["el novio", "男朋友", "名词", "Su novio es mexicano.", "她男朋友是墨西哥人。"],
      ["la novia", "女朋友", "名词", "Mi novia estudia español.", "我女朋友学西语。"],
      ["el hijo", "儿子", "名词", "Tienen dos hijos.", "他们有两个孩子。"],
      ["la hija", "女儿", "名词", "Su hija tiene cinco años.", "他女儿五岁。"],
      ["mayor", "年长的；年纪更大的（体积大用 más grande）", "形容词", "Mi hermana es mayor que yo.", "我姐姐比我大。"]
    ]},

    { id: "u4", name: "饮食", emoji: "🍞", level: "A1", words: [
      ["el agua", "水", "名词", "Un vaso de agua, por favor.", "请来一杯水。"],
      ["el café", "咖啡", "名词", "¿Quieres un café?", "你想喝咖啡吗？"],
      ["el pan", "面包", "名词", "El pan está fresco.", "面包很新鲜。"],
      ["la leche", "牛奶", "名词", "Bebo leche por la mañana.", "我早上喝牛奶。"],
      ["el arroz", "米饭", "名词", "El arroz está listo.", "米饭好了。"],
      ["la carne", "肉", "名词", "No como carne.", "我不吃肉。"],
      ["el pollo", "鸡肉", "名词", "El pollo es delicioso.", "鸡肉很好吃。"],
      ["la fruta", "水果", "名词", "La fruta es muy fresca.", "水果很新鲜。"],
      ["el desayuno", "早餐", "名词", "El desayuno se sirve a las ocho.", "早餐八点供应。"],
      ["la cena", "晚餐", "名词", "La cena está en la mesa.", "晚餐在桌上。"],
      ["tener hambre", "饿（固定搭配 tener hambre）", "短语", "Tengo hambre.", "我饿了。"],
      ["tener sed", "渴（固定搭配 tener sed）", "短语", "Tengo sed.", "我渴了。"]
    ]},
    { id: "u5", name: "出行与问路", emoji: "🚇", level: "A1", words: [
      ["la calle", "街道", "名词", "Esta calle es muy larga.", "这条街很长。"],
      ["la estación", "车站", "名词", "La estación está cerca.", "车站在附近。"],
      ["el aeropuerto", "机场", "名词", "Voy al aeropuerto.", "我去机场。"],
      ["el tren", "火车", "名词", "El tren sale a las nueve.", "火车九点出发。"],
      ["el autobús", "公交车", "名词", "Tomo el autobús al trabajo.", "我坐公交上班。"],
      ["el taxi", "出租车", "名词", "Llamo un taxi.", "我叫辆出租车。"],
      ["el billete", "票；车票", "名词", "Compro un billete.", "我买一张票。"],
      ["la izquierda", "左边", "名词", "Gira a la izquierda.", "向左转。"],
      ["la derecha", "右边", "名词", "Está a la derecha.", "它在右边。"],
      ["cerca", "近；在附近", "副词", "El hotel está cerca.", "酒店很近。"],
      ["lejos", "远；在远处", "副词", "La playa está lejos.", "海滩很远。"],
      ["¿Dónde está...?", "……在哪里？", "短语", "¿Dónde está el baño?", "洗手间在哪里？"]
    ]},

    { id: "u6", name: "购物与价格", emoji: "🛍️", level: "A1", words: [
      ["la tienda", "商店", "名词", "La tienda abre a las diez.", "商店十点开门。"],
      ["el mercado", "市场", "名词", "Compro fruta en el mercado.", "我在市场买水果。"],
      ["el precio", "价格", "名词", "El precio es justo.", "价格公道。"],
      ["caro", "贵的", "形容词", "Es muy caro.", "太贵了。"],
      ["barato", "便宜的", "形容词", "Este es más barato.", "这个更便宜。"],
      ["el dinero", "钱", "名词", "No tengo dinero.", "我没钱。"],
      ["la tarjeta", "卡；银行卡", "名词", "¿Puedo pagar con tarjeta?", "可以刷卡吗？"],
      ["el efectivo", "现金", "名词", "Pago en efectivo.", "我付现金。"],
      ["la talla", "尺码", "名词", "¿Qué talla usas?", "你穿几码？"],
      ["probar", "试；品尝", "动词", "¿Puedo probarlo?", "我可以试一下吗？"],
      ["llevar", "拿；带走；穿", "动词", "Me llevo este.", "我要这个。"],
      ["el cambio", "找零；变化", "名词", "Quédese con el cambio.", "零钱不用找了。"]
    ]},

    { id: "u7", name: "日常生活", emoji: "🏠", level: "A1", words: [
      ["la casa", "房子；家", "名词", "Mi casa está cerca del parque.", "我家在公园附近。"],
      ["la habitación", "房间", "名词", "La habitación está arriba.", "房间在楼上。"],
      ["la cocina", "厨房", "名词", "Cocino en la cocina.", "我在厨房做饭。"],
      ["el baño", "卫生间", "名词", "El baño está al fondo.", "卫生间在尽头。"],
      ["el parque", "公园", "名词", "Paseamos por el parque.", "我们在公园散步。"],
      ["el trabajo", "工作", "名词", "Voy al trabajo en metro.", "我坐地铁上班。"],
      ["el estudio", "学习；书房", "名词", "El estudio es mi lugar favorito.", "书房是我最喜欢的地方。"],
      ["levantarse", "起床", "动词", "Me levanto a las siete.", "我七点起床。"],
      ["dormir", "睡觉", "动词", "Duermo ocho horas.", "我睡八小时。"],
      ["cansado", "累的", "形容词", "Estoy muy cansado.", "我很累。"],
      ["ocupado", "忙的", "形容词", "Hoy estoy ocupado.", "我今天很忙。"],
      ["el tiempo libre", "空闲时间", "名词", "Leo en mi tiempo libre.", "空闲时我读书。"]
    ]},

    { id: "u8", name: "健康与情感", emoji: "💚", level: "A2", words: [
      ["la salud", "健康", "名词", "La salud es lo primero.", "健康第一。"],
      ["el médico", "医生", "名词", "El médico está ocupado.", "医生很忙。"],
      ["enfermo", "生病的", "形容词", "Estoy enfermo.", "我生病了。"],
      ["la cabeza", "头", "名词", "Me duele la cabeza.", "我头疼。"],
      ["el estómago", "胃", "名词", "Me duele el estómago.", "我胃疼。"],
      ["la medicina", "药", "名词", "Tomo la medicina cada día.", "我每天吃药。"],
      ["el dolor", "疼痛", "名词", "¿Le duele aquí?", "这里疼吗？"],
      ["descansar", "休息", "动词", "Necesito descansar.", "我需要休息。"],
      ["el ejercicio", "锻炼", "名词", "Hago ejercicio por la mañana.", "我早上锻炼。"],
      ["la alegría", "快乐", "名词", "Su alegría es contagiosa.", "她的快乐有感染力。"],
      ["la tristeza", "悲伤", "名词", "La tristeza pasa.", "悲伤会过去。"],
      ["el miedo", "害怕；恐惧", "名词", "No tengo miedo.", "我不害怕。"]
    ]},

    { id: "u9", name: "外贸与丝路商务", emoji: "🚢", level: "A2", words: [
      ["la exportación", "出口", "名词", "La exportación de café crece cada año.", "咖啡出口逐年增长。"],
      ["la importación", "进口", "名词", "La importación de cerezas chilenas aumenta.", "智利车厘子进口在增加。"],
      ["el contenedor", "集装箱", "名词", "Un contenedor llega al puerto de Shanghái.", "一个集装箱抵达上海港。"],
      ["el puerto", "港口", "名词", "El puerto de Chancay conecta Perú y China.", "钱凯港连接秘鲁和中国。"],
      ["la aduana", "海关", "名词", "La aduana revisa la mercancía.", "海关正在查验货物。"],
      ["la factura", "发票", "名词", "Envíeme la factura comercial, por favor.", "请把商业发票发给我。"],
      ["el contrato", "合同", "名词", "Firmamos el contrato mañana.", "我们明天签合同。"],
      ["la mercancía", "货物；商品", "名词", "La mercancía salió del almacén.", "货物已出仓。"],
      ["el cliente", "客户", "名词", "Nuestro cliente es de México.", "我们的客户来自墨西哥。"],
      ["negociar", "谈判；洽谈", "动词", "Negociamos el precio por correo.", "我们通过邮件谈价格。"],
      ["el envío", "发货；货运", "名词", "¿Cuándo sale el envío?", "货什么时候发出？"],
      ["la cooperación", "合作", "名词", "La cooperación entre China y Latinoamérica crece.", "中拉合作不断加深。"]
    ]}
  ],

  phrases: [
    ["¿Cómo se dice esto en español?", "这个用西语怎么说？", "求助"],
    ["No entiendo.", "我不明白。", "求助"],
    ["¿Puedes repetir más despacio, por favor?", "你能慢一点再说一遍吗？", "求助"],
    ["Hablo un poco de español.", "我会说一点西语。", "交流"],
    ["¿Qué significa esta palabra?", "这个词是什么意思？", "求助"],
    ["Disculpe, ¿tiene un momento?", "打扰一下，您有时间吗？", "礼貌"],
    ["Me gustaría un café, por favor.", "请给我一杯咖啡。", "点单"],
    ["¿Cuánto cuesta?", "多少钱？", "购物"],
    ["La cuenta, por favor.", "请结账。", "点单"],
    ["Todo está bien.", "一切都好。", "交流"],
    ["Vamos a ver.", "咱们看看吧。", "交流"],
    ["¡Qué bien!", "太好了！", "日常"],
    ["No pasa nada.", "没关系。", "日常"],
    ["Con mucho gusto.", "乐意效劳。", "礼貌"],
    ["Más o menos.", "马马虎虎。", "日常"],
    ["A lo mejor.", "也许吧。", "日常"],
    ["De acuerdo.", "好的。", "交流"],
    ["¡Buena suerte!", "祝你好运！", "日常"],
    ["Que tengas un buen día.", "祝你今天愉快。", "日常"],
    ["Nos vemos luego.", "回头见。", "日常"]
  ],
  scenes: [
    { id: "cafe", name: "咖啡店", emoji: "☕", level: "A1", title: "En la cafetería · 在咖啡店", lines: [
      ["A", "Buenos días. ¿Qué desea?", "早上好，您要点什么？"],
      ["B", "Un café con leche y un cruasán, por favor.", "一杯牛奶咖啡和一个可颂，谢谢。"],
      ["A", "¿Para tomar aquí o para llevar?", "堂食还是带走？"],
      ["B", "Para tomar aquí, gracias.", "堂食，谢谢。"],
      ["A", "Son tres euros con cincuenta.", "一共三欧元五十。"],
      ["B", "Aquí tiene. Gracias.", "给您，谢谢。"]
    ]},

    { id: "airport", name: "机场值机", emoji: "✈️", level: "A1", title: "En el aeropuerto · 在机场", lines: [
      ["A", "Buenas tardes. Su pasaporte, por favor.", "下午好，请出示您的护照。"],
      ["B", "Aquí está. Tengo un billete para Madrid.", "给您。我有一张去马德里的机票。"],
      ["A", "¿Cuántas maletas lleva?", "您带几件行李？"],
      ["B", "Solo esta maleta.", "就这一件行李。"],
      ["A", "Su vuelo sale a las seis por la puerta doce.", "您的航班六点从 12 号登机口起飞。"],
      ["B", "Muchas gracias. ¿Dónde está la puerta doce?", "非常感谢。12 号登机口在哪里？"]
    ]},

    { id: "hotel", name: "酒店入住", emoji: "🏨", level: "A1", title: "En el hotel · 在酒店", lines: [
      ["A", "Buenos días, ¿en qué puedo ayudarle?", "早上好，有什么可以帮您？"],
      ["B", "Tengo una reserva a nombre de Li.", "我有一个预订，名字是 Li。"],
      ["A", "Un momento... Sí, una habitación doble para dos noches.", "请稍等……对，一间双人房，两晚。"],
      ["B", "¿Está incluido el desayuno?", "包含早餐吗？"],
      ["A", "Sí, el desayuno se sirve de siete a diez.", "是的，早餐七点到十点供应。"],
      ["B", "Perfecto. ¿Cuál es la contraseña del wifi?", "太好了。Wi-Fi 密码是多少？"]
    ]},

    { id: "restaurant", name: "餐厅点餐", emoji: "🍽️", level: "A1", title: "En el restaurante · 在餐厅", lines: [
      ["A", "¿Mesa para dos?", "两位吗？"],
      ["B", "Sí, por favor.", "是的，谢谢。"],
      ["A", "Aquí tienen el menú. ¿Qué les gustaría beber?", "这是菜单。两位想喝点什么？"],
      ["B", "Agua sin gas y una limonada.", "无气泡水，还有一杯柠檬水。"],
      ["A", "¿Y de primero?", "头盘呢？"],
      ["B", "La sopa del día y la ensalada mixta.", "今日例汤和混合沙拉。"]
    ]},

    { id: "directions", name: "问路", emoji: "🗺️", level: "A1", title: "Preguntar el camino · 问路", lines: [
      ["A", "Disculpe, ¿dónde está la estación de metro?", "打扰一下，地铁站在哪里？"],
      ["B", "Siga recto y gire a la derecha en la plaza.", "直走，在广场右转。"],
      ["A", "¿Está lejos?", "远吗？"],
      ["B", "No, está a cinco minutos a pie.", "不远，步行五分钟。"],
      ["A", "¿Hay un supermercado cerca?", "附近有超市吗？"],
      ["B", "Sí, hay uno al lado de la estación.", "有，地铁站旁边就有一家。"]
    ]},

    { id: "shop", name: "购物试衣", emoji: "👕", level: "A1", title: "En la tienda · 在服装店", lines: [
      ["A", "¿Te ayudo en algo?", "需要帮忙吗？"],
      ["B", "Sí, busco una camisa azul.", "是的，我在找一件蓝色衬衫。"],
      ["A", "¿Qué talla usas?", "你穿什么码？"],
      ["B", "La mediana, creo. ¿Puedo probármela?", "我想是中码。我可以试穿吗？"],
      ["A", "Claro, los probadores están al fondo.", "当然，试衣间在尽头。"],
      ["B", "Me queda bien. ¿Cuánto cuesta?", "挺合身的。多少钱？"]
    ]},

    { id: "doctor", name: "看病", emoji: "🩺", level: "A2", title: "En el médico · 看医生", lines: [
      ["A", "Buenos días. ¿Qué le pasa?", "早上好，您哪里不舒服？"],
      ["B", "Me duele la cabeza y tengo fiebre.", "我头疼，还发烧。"],
      ["A", "¿Desde cuándo?", "从什么时候开始？"],
      ["B", "Desde ayer por la noche.", "从昨晚开始。"],
      ["A", "Tómese esta medicina dos veces al día.", "这种药一天吃两次。"],
      ["B", "Gracias, doctora. ¿Puedo trabajar mañana?", "谢谢医生。我明天能上班吗？"]
    ]},

    { id: "friends", name: "认识新朋友", emoji: "🤝", level: "A1", title: "Conocer a alguien · 认识新朋友", lines: [
      ["A", "¡Hola! ¿Eres nuevo aquí?", "你好！你是新来的吗？"],
      ["B", "Sí, me llamo Wei. Soy de China.", "是的，我叫伟。我来自中国。"],
      ["A", "Encantada. Yo soy Lucía. ¿Estudias español?", "很高兴认识你，我是露西娅。你在学西语吗？"],
      ["B", "Sí, estudio español desde hace un año.", "是的，我学西语一年了。"],
      ["A", "¡Hablas muy bien! ¿Vives cerca?", "你说得很好！你住附近吗？"],
      ["B", "Sí, vivo a dos calles de aquí.", "是的，我住在离这里两条街的地方。"]
    ]},

    { id: "trade", name: "外贸洽谈", emoji: "🤝", level: "A2", title: "Negociación comercial · 外贸洽谈", lines: [
      ["A", "Buenos días. Somos una empresa chilena y nos interesan sus productos.", "早上好。我们是一家智利公司，对贵司产品很感兴趣。"],
      ["B", "Bienvenidos. Les presento nuestro catálogo de productos.", "欢迎欢迎。我给二位介绍一下我们的产品目录。"],
      ["A", "¿Cuál es el precio FOB por contenedor?", "每个集装箱的离岸价是多少？"],
      ["B", "Son dos mil quinientos dólares por contenedor.", "每个集装箱两千五百美元。"],
      ["A", "Si pedimos cinco contenedores, ¿hay descuento?", "如果我们订五个集装箱，有折扣吗？"],
      ["B", "Sí, con cinco contenedores ofrecemos un tres por ciento de descuento.", "有的，订五个集装箱可以给百分之三的折扣。"],
      ["A", "Perfecto. Envíeme la factura y el contrato, por favor.", "太好了。请把发票和合同发给我。"],
      ["B", "Claro. La cooperación con Latinoamérica es muy importante para nosotros.", "没问题。和拉美的合作对我们来说非常重要。"]
    ]},

    { id: "port", name: "港口物流", emoji: "⚓", level: "A2", title: "En el puerto · 港口提货", lines: [
      ["A", "Buenas tardes. Quiero información sobre mi envío.", "下午好。我想查询我的货运信息。"],
      ["B", "Claro. ¿Cuál es el número de su factura?", "好的。您的发票号是多少？"],
      ["A", "Es el dos mil veintiséis, guión, ochenta y ocho.", "是 2026－88。"],
      ["B", "Su contenedor llegó al puerto ayer. La aduana lo está revisando.", "您的集装箱昨天到港了，海关正在查验。"],
      ["A", "¿Cuánto tiempo tardará el despacho de aduanas?", "清关大概需要多久？"],
      ["B", "Unos dos días. Después puede recoger la mercancía.", "大约两天。之后您就可以提货了。"]
    ]}
  ],

  /* 一带一路 · 西语区国家卡片（丝路之窗） */
  countries: [
    { code: "ES", flag: "🇪🇸", es: "España", zh: "西班牙", line: "China y España mantienen relaciones comerciales desde hace siglos.", lineZh: "中西两国商贸往来已有数百年历史。", tag: "南欧门户 · 欧盟成员" },
    { code: "MX", flag: "🇲🇽", es: "México", zh: "墨西哥", line: "Los coches y componentes mexicanos llegan al mercado chino.", lineZh: "墨西哥的汽车与零部件进入中国市场。", tag: "拉美制造业大国" },
    { code: "AR", flag: "🇦🇷", es: "Argentina", zh: "阿根廷", line: "La soja argentina viaja por mar hasta puertos chinos.", lineZh: "阿根廷的大豆经海运抵达中国港口。", tag: "世界粮仓" },
    { code: "CL", flag: "🇨🇱", es: "Chile", zh: "智利", line: "Las cerezas chilenas son muy populares en el Festival de la Primavera.", lineZh: "智利车厘子是中国春节的明星水果。", tag: "中拉自贸先行者" },
    { code: "PE", flag: "🇵🇪", es: "Perú", zh: "秘鲁", line: "El puerto de Chancay conecta directamente Perú y China.", lineZh: "钱凯港让秘鲁与中国直航相连，是一带一路标志性项目。", tag: "丝路新地标" },
    { code: "CO", flag: "🇨🇴", es: "Colombia", zh: "哥伦比亚", line: "El café colombiano se exporta a Asia cada semana.", lineZh: "哥伦比亚咖啡每周出口亚洲。", tag: "咖啡之国" },
    { code: "EC", flag: "🇪🇨", es: "Ecuador", zh: "厄瓜多尔", line: "Los camarones ecuatorianos llegan frescos a las mesas chinas.", lineZh: "厄瓜多尔白虾新鲜直达中国餐桌。", tag: "南美渔场" },
    { code: "PA", flag: "🇵🇦", es: "Panamá", zh: "巴拿马", line: "El Canal de Panamá une el comercio de Asia y América.", lineZh: "巴拿马运河连接亚洲与美洲的贸易动脉。", tag: "世界十字路口" }
  ],

  grammar: [
    { id: "g1", title: "名词的阴阳性", level: "A1",
      body: "西语名词分阳性和阴性。一般以 -o 结尾的多为阳性（el libro），以 -a 结尾的多为阴性（la mesa）。也有例外：el día（白天）、la mano（手）、el problema（问题）、el mapa（地图）；另外 el agua（水）、el hambre（饥饿）是阴性名词，但单数用 el 避免 a-a 连读。",
      examples: [["el libro / el chico", "书 / 男孩（阳）"], ["la casa / la chica", "房子 / 女孩（阴）"], ["el problema / la mano", "问题 / 手（例外）"]],
      tip: "背单词时连冠词一起背：背 el libro，不要只背 libro。" },

    { id: "g2", title: "定冠词与不定冠词", level: "A1",
      body: "定冠词：el（阳单）、la（阴单）、los（阳复）、las（阴复）。不定冠词：un、una、unos、unas。冠词要和名词的性、数一致。",
      examples: [["el chico → los chicos", "那个男孩 → 那些男孩"], ["una casa → unas casas", "一座房子 → 一些房子"], ["un café, por favor", "请来一杯咖啡"]],
      tip: "复数名词的形容词也要变复数：los chicos altos。" },

    { id: "g3", title: "ser 与 estar 的区别", level: "A1",
      body: "ser 表示身份、本质、来源、职业、时间；estar 表示状态、位置、正在进行的动作。",
      examples: [["Soy chino.", "我是中国人。（身份）"], ["Estoy cansado.", "我累了。（状态）"], ["La cafetería está aquí.", "咖啡馆在这里。（位置）"]],
      tip: "先判断是「本质」还是「状态」，再记固定搭配：estar de acuerdo（同意）。" },

    { id: "g4", title: "形容词与名词的性数一致", level: "A1",
      body: "形容词一般放在名词后面，并与名词的性、数一致。以 -o 结尾的形容词有阴阳性变化；以 -e 或辅音结尾的通常阴阳同形。",
      examples: [["la casa blanca / los libros nuevos", "白色的房子 / 新书"], ["un chico inteligente / una chica inteligente", "聪明的男孩 / 聪明的女孩"]],
      tip: "先确定名词的性，再决定形容词词尾：-o/-a 或不变。" },

    { id: "g5", title: "人称代词与主语省略", level: "A1",
      body: "yo（我）、tú（你）、él（他）、ella（她）、nosotros/as（我们）、usted（您）、ustedes（你们/诸位）、ellos/as（他们/她们）。因为动词变位已经表明人称，主语通常省略。",
      examples: [["(Yo) hablo español.", "我会说西语。"], ["¿(Tú) vives aquí?", "你住这里吗？"], ["Ustedes son mis amigos.", "你们是我的朋友。"]],
      tip: "拉美西语常用 ustedes 表示「你们」，不使用 vosotros；西班牙本土用 vosotros。" },

    { id: "g6", title: "现在时：-ar 动词", level: "A1",
      body: "以 hablar 为例：yo hablo, tú hablas, él/ella/usted habla, nosotros hablamos, ellos/ustedes hablan。词尾分别是 -o, -as, -a, -amos, -an。",
      examples: [["Hablo un poco de español.", "我会说一点西语。"], ["¿Trabajas aquí?", "你在这里工作吗？"], ["Ellos estudian mucho.", "他们学习很努力。"]],
      tip: "先记 5 个词尾，再换词根：trabajo, trabajas, trabaja, trabajamos, trabajan。" },

    { id: "g7", title: "现在时：-er / -ir 动词", level: "A1",
      body: "comer：como, comes, come, comemos, comen。vivir：vivo, vives, vive, vivimos, viven。-er 与 -ir 只在 nosotros 和 vosotros 处不同，初学可以先合并记。",
      examples: [["Como fruta cada día.", "我每天吃水果。"], ["Vivo en Pekín.", "我住在北京。"], ["¿Dónde vives?", "你住在哪里？"]],
      tip: "看到 -er/-ir 结尾的动词，先套 vivo/vives/vive 的模板，再换词根。" },

    { id: "g8", title: "疑问句与疑问词", level: "A1",
      body: "西语疑问句用 ¿...? 包起来，句首的倒问号不能省略。常用疑问词：qué（什么）、quién（谁）、dónde（哪里）、cuándo（何时）、cómo（怎样）、cuánto（多少）。",
      examples: [["¿Dónde vives?", "你住在哪里？"], ["¿Cuánto cuesta?", "多少钱？"], ["¿Cómo te llamas?", "你叫什么名字？"]],
      tip: "写的时候先写 ¿，再写句子，最后写 ?，养成习惯就不会漏。" },

    { id: "g9", title: "hay 与 está / están", level: "A1",
      body: "hay 表示「存在、有」（泛指或不确定）；está/están 表示已知事物的位置。问「有没有」用 hay，问「在哪里」用 está/están。",
      examples: [["¿Hay un banco cerca?", "附近有银行吗？"], ["El banco está en la esquina.", "银行在街角。"], ["¿Dónde están los baños?", "洗手间在哪里？"]],
      tip: "hay 后面跟单数或复数都不变：hay un libro / hay dos libros。" },

    { id: "g10", title: "数字的拼写规律", level: "A1",
      body: "1 uno, 2 dos, 3 tres, 4 cuatro, 5 cinco, 6 seis, 7 siete, 8 ocho, 9 nueve, 10 diez；11 once, 12 doce, 13 trece, 14 catorce, 15 quince, 16 dieciséis, 17 diecisiete, 18 dieciocho, 19 diecinueve；21 veintiuno, 22 veintidós；30 treinta, 31 treinta y uno；100 cien。注意短尾：un café、veintiún años、ciento uno。",
      examples: [["dieciséis euros", "十六欧元"], ["veintiuno / treinta y uno", "二十一 / 三十一"], ["cien pesos", "一百比索"]],
      tip: "16–19 连写；21–29 连写；31 起用「十位 + y + 个位」。" },

    { id: "g11", title: "时间表达", level: "A1",
      body: "问时间：¿Qué hora es? 回答：Es la una.（1 点）Son las dos.（2 点）问开店/活动时间：¿A qué hora abre? Abre a las nueve.",
      examples: [["Son las tres y media.", "三点半。"], ["Es la una menos cuarto.", "十二点四十五。"], ["El tren sale a las nueve de la mañana.", "火车早上九点出发。"]],
      tip: "只有 1 点用 Es la una，其余都用 Son las...；再说 de la mañana/tarde/noche。" },

    { id: "g12", title: "礼貌请求与点单", level: "A2",
      body: "用 quisiera（我想要）比 quiero 更礼貌；¿Podría...?（您能……吗？）用于请求；Me gustaría...（我想要……）也很常用。",
      examples: [["Quisiera un café, por favor.", "我想要一杯咖啡，谢谢。"], ["¿Podría hablar más despacio?", "您能说慢一点吗？"], ["Me gustaría reservar una mesa.", "我想订一张桌子。"]],
      tip: "在店里、酒店、机场，把 quiero 换成 quisiera，礼貌度立刻提升。" }
  ],
  verbs: [
    { inf: "ser", zh: "是（本质）", irr: true, forms: ["soy", "eres", "es", "somos", "son"], drills: [
      ["Yo ___ estudiante de español.", "soy", "我是西语学生。"],
      ["Ella ___ de México.", "es", "她来自墨西哥。"]
    ]},
    { inf: "estar", zh: "在；处于（状态）", irr: true, forms: ["estoy", "estás", "está", "estamos", "están"], drills: [
      ["Nosotros ___ en casa.", "estamos", "我们在家。"],
      ["¿Dónde ___ el baño?", "está", "洗手间在哪里？"]
    ]},
    { inf: "tener", zh: "有", irr: true, forms: ["tengo", "tienes", "tiene", "tenemos", "tienen"], drills: [
      ["Yo ___ dos hermanos.", "tengo", "我有两个兄弟。"],
      ["¿___ hambre?", "tienes", "你饿了吗？"]
    ]},
    { inf: "ir", zh: "去", irr: true, forms: ["voy", "vas", "va", "vamos", "van"], drills: [
      ["Nosotros ___ al parque.", "vamos", "我们去公园。"],
      ["¿(Tú) ___ al trabajo?", "vas", "你去上班吗？"]
    ]},
    { inf: "hacer", zh: "做", irr: true, forms: ["hago", "haces", "hace", "hacemos", "hacen"], drills: [
      ["¿Qué ___ los domingos?", "haces", "你周日做什么？"],
      ["Yo ___ ejercicio por la mañana.", "hago", "我早上锻炼。"]
    ]},
    { inf: "querer", zh: "想要；爱", irr: true, forms: ["quiero", "quieres", "quiere", "queremos", "quieren"], drills: [
      ["Yo ___ un café.", "quiero", "我想要一杯咖啡。"],
      ["Ellos ___ viajar a España.", "quieren", "他们想去西班牙旅行。"]
    ]},
    { inf: "poder", zh: "能；可以", irr: true, forms: ["puedo", "puedes", "puede", "podemos", "pueden"], drills: [
      ["¿___ repetir más despacio?", "puedes", "你能慢点再说一遍吗？"],
      ["Hoy no ___ ir.", "puedo", "我今天不能去。"]
    ]},
    { inf: "hablar", zh: "说；说话", irr: false, forms: ["hablo", "hablas", "habla", "hablamos", "hablan"], drills: [
      ["Yo ___ un poco de español.", "hablo", "我会说一点西语。"],
      ["Ellos ___ muy rápido.", "hablan", "他们说得很快。"]
    ]},
    { inf: "comer", zh: "吃", irr: false, forms: ["como", "comes", "come", "comemos", "comen"], drills: [
      ["Nosotros ___ a las dos.", "comemos", "我们两点吃饭。"],
      ["¿(Tú) ___ carne?", "comes", "你吃肉吗？"]
    ]},
    { inf: "vivir", zh: "住；生活", irr: false, forms: ["vivo", "vives", "vive", "vivimos", "viven"], drills: [
      ["Yo ___ en Pekín.", "vivo", "我住在北京。"],
      ["Ellos ___ en Madrid.", "viven", "他们住在马德里。"]
    ]},
    { inf: "venir", zh: "来", irr: true, forms: ["vengo", "vienes", "viene", "venimos", "vienen"], drills: [
      ["¿De dónde ___?", "vienes", "你从哪里来？"],
      ["Mis amigos ___ mañana.", "vienen", "我的朋友们明天来。"]
    ]},
    { inf: "saber", zh: "知道；会", irr: true, forms: ["sé", "sabes", "sabe", "sabemos", "saben"], drills: [
      ["No ___ la respuesta.", "sé", "我不知道答案。"],
      ["¿___ dónde está la estación?", "sabes", "你知道车站在哪里吗？"]
    ]}
  ],

  formLabels: ["yo", "tú", "él / ella / usted", "nosotros", "ellos / ustedes"]
};

