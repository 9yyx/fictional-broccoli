"""
电商平台测试数据填充脚本
运行方式: cd Backend && python -m app.db.seed_data
"""
import asyncio
import logging
import random
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.security import get_password_hash
from app.db.base import Base  # noqa: ensure all models are registered
from app.db.session import async_session
from app.models.user import User
from app.models.product import Category, Tag, Product, product_tag
from app.models.product_attribute import Attribute, AttributeValue, SKU, sku_attribute_value
from app.models.order import Cart
from app.models.coupon import CouponTemplate, CouponType
from app.models.promotion import (
    Promotion, PromotionTargetType, PromotionConditionType, PromotionActionType,
)
from app.models.seckill import SeckillActivity, SeckillProduct, SeckillActivityStatus

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

NOW = datetime.now(timezone.utc)


# ============================================================
# 商品分类数据
# ============================================================
CATEGORIES = [
    {"name": "手机数码", "description": "手机、平板、数码配件", "sort_order": 10, "icon_url": "📱"},
    {"name": "电脑办公", "description": "笔记本、台式机、办公设备", "sort_order": 9, "icon_url": "💻"},
    {"name": "家用电器", "description": "空调、冰箱、洗衣机、厨房电器", "sort_order": 8, "icon_url": "🏠"},
    {"name": "服饰鞋包", "description": "男装、女装、鞋子、箱包", "sort_order": 7, "icon_url": "👗"},
    {"name": "食品饮料", "description": "零食、生鲜、酒水、茶叶", "sort_order": 6, "icon_url": "🍜"},
    {"name": "美妆护肤", "description": "面部护理、彩妆、香水、男士护肤", "sort_order": 5, "icon_url": "💄"},
    {"name": "家居家具", "description": "床品、灯具、收纳、厨具", "sort_order": 4, "icon_url": "🛋️"},
    {"name": "图书音像", "description": "小说、教材、音乐、影视", "sort_order": 3, "icon_url": "📚"},
    {"name": "运动户外", "description": "跑步、健身、骑行、露营", "sort_order": 2, "icon_url": "⚽"},
    {"name": "母婴玩具", "description": "奶粉、纸尿裤、益智玩具、童装", "sort_order": 1, "icon_url": "👶"},
]

# ============================================================
# 商品标签
# ============================================================
TAGS = [
    {"name": "热销爆款", "description": "销量排名前列的热门商品", "color": "#ff4d4f"},
    {"name": "新品上市", "description": "最近30天新上架的商品", "color": "#52c41a"},
    {"name": "限时特惠", "description": "正在参与限时优惠活动", "color": "#faad14"},
    {"name": "精选好物", "description": "经过买手精选的优质商品", "color": "#1677ff"},
    {"name": "进口商品", "description": "海外进口原装商品", "color": "#722ed1"},
    {"name": "国产精品", "description": "国内优质品牌商品", "color": "#eb2f96"},
    {"name": "买一送一", "description": "买一送一促销商品", "color": "#fa541c"},
    {"name": "满减专区", "description": "参与满减活动的商品", "color": "#13c2c2"},
    {"name": "免费包邮", "description": "全场满99元包邮商品", "color": "#2f54eb"},
    {"name": "7天无理由", "description": "支持7天无理由退换", "color": "#389e0d"},
]

# ============================================================
# 商品属性定义
# ============================================================
ATTRIBUTE_DEFS = [
    {"name": "颜色", "input_type": "select", "is_sku": True, "sort_order": 1,
     "values": ["深邃黑", "珍珠白", "星空灰", "宝石蓝", "玫瑰金", "曜石绿", "珊瑚粉", "钛银"]},
    {"name": "尺寸", "input_type": "select", "is_sku": True, "sort_order": 2,
     "values": ["S", "M", "L", "XL", "XXL", "均码"]},
    {"name": "容量", "input_type": "select", "is_sku": True, "sort_order": 3,
     "values": ["64GB", "128GB", "256GB", "512GB", "1TB"]},
    {"name": "版本", "input_type": "select", "is_sku": True, "sort_order": 4,
     "values": ["标准版", "高配版", "旗舰版", "青春版"]},
    {"name": "规格", "input_type": "select", "is_sku": True, "sort_order": 5,
     "values": ["单包装", "双包装", "家庭装", "礼盒装", "试用装"]},
    {"name": "尺码", "input_type": "select", "is_sku": True, "sort_order": 6,
     "values": ["35", "36", "37", "38", "39", "40", "41", "42", "43", "44"]},
    {"name": "功率", "input_type": "select", "is_sku": False, "sort_order": 7,
     "values": ["1200W", "1500W", "1800W", "2000W"]},
    {"name": "材质", "input_type": "select", "is_sku": False, "sort_order": 8,
     "values": ["纯棉", "涤纶", "真丝", "羊毛", "皮革", "牛仔布", "亚麻"]},
]

# ============================================================
# 商品数据 (name, description, price, stock, category_index, tag_indices, sku_configs)
# ============================================================
PRODUCTS_DATA = [
    # ---- 手机数码 ----
    ("iPhone 16 Pro Max 256GB", "全新A18 Pro芯片，4800万像素三摄系统，钛金属边框，支持USB-C接口，续航长达33小时", 9999.00, 500, 0, [0, 3, 9],
     [("深邃黑", "256GB", "旗舰版", 9999.00, 150),
      ("珍珠白", "256GB", "旗舰版", 9999.00, 120),
      ("宝石蓝", "512GB", "旗舰版", 10999.00, 100),
      ("钛银", "1TB", "旗舰版", 12999.00, 80)]),
    ("华为 Mate 70 Pro", "麒麟9100芯片，卫星通信，XMAGE影像系统，昆仑玻璃面板，鸿蒙OS 5.0", 7999.00, 400, 0, [0, 5, 9],
     [("曜石绿", "256GB", "高配版", 7999.00, 120),
      ("深邃黑", "512GB", "高配版", 8999.00, 100),
      ("珍珠白", "1TB", "旗舰版", 9999.00, 80)]),
    ("小米14 Ultra", "骁龙8 Gen4处理器，徕卡光学镜头，120W快充，2K LTPO屏幕，澎湃OS系统", 5999.00, 600, 0, [0, 4, 9],
     [("深邃黑", "256GB", "标准版", 5999.00, 200),
      ("珍珠白", "512GB", "高配版", 6499.00, 180),
      ("星空灰", "512GB", "高配版", 6499.00, 150)]),
    ("OPPO Find X7 Ultra", "天玑9300处理器，哈苏影像，100W超级闪充，3D曲面屏，ColorOS 15", 4999.00, 350, 0, [1, 3, 9],
     [("深邃黑", "256GB", "标准版", 4999.00, 120),
      ("珍珠白", "512GB", "高配版", 5499.00, 100)]),
    ("三星 Galaxy S25 Ultra", "骁龙8 Gen4处理器，2亿像素主摄，S Pen手写笔，钛合金机身，OneUI 7.0", 8999.00, 300, 0, [0, 4, 9],
     [("星空灰", "256GB", "高配版", 8999.00, 100),
      ("宝石蓝", "512GB", "旗舰版", 9999.00, 80),
      ("钛银", "1TB", "旗舰版", 11999.00, 60)]),
    ("AirPods Pro 3", "自适应降噪，空间音频，USB-C充电盒，IP54防汗防水，单次续航8小时", 1899.00, 800, 0, [0, 3, 4],
     [("珍珠白", "标准版", "标准版", 1899.00, 500),
      ("深邃黑", "标准版", "标准版", 1899.00, 300)]),

    # ---- 电脑办公 ----
    ("MacBook Pro 16英寸 M4 Max", "Apple M4 Max芯片，36GB统一内存，1TB SSD，Liquid Retina XDR显示屏，续航22小时", 24999.00, 200, 1, [0, 3, 9],
     [("星空灰", "512GB", "高配版", 24999.00, 80),
      ("钛银", "1TB", "旗舰版", 27999.00, 60)]),
    ("ThinkPad X1 Carbon Gen 13", "酷睿Ultra 9处理器，32GB DDR5内存，1TB PCIe 5.0 SSD，2.8K OLED屏，轻至1.09kg", 14999.00, 250, 1, [3, 5, 9],
     [("深邃黑", "512GB", "标准版", 14999.00, 100),
      ("深邃黑", "1TB", "高配版", 16999.00, 80)]),
    ("华为 MateBook X Pro 2025", "酷睿Ultra 7处理器，32GB内存，1TB SSD，3.1K OLED触屏，超级终端互联", 11999.00, 300, 1, [3, 5, 9],
     [("星空灰", "256GB", "标准版", 11999.00, 120),
      ("曜石绿", "512GB", "高配版", 12999.00, 100)]),
    ("iPad Pro M4 13英寸", "M4芯片，OLED全面屏，Apple Pencil Pro支持，雷雳/USB4接口，iPadOS 18", 8999.00, 350, 1, [0, 3, 9],
     [("太空灰", "256GB", "标准版", 8999.00, 130),
      ("银色", "512GB", "高配版", 10499.00, 100),
      ("银色", "1TB", "旗舰版", 12499.00, 70)]),
    ("罗技 MX Master 3S 无线鼠标", "8000DPI，MagSpeed滚轮，USB-C快充，跨屏控制，静音按键，70天续航", 799.00, 1000, 1, [0, 4, 9],
     [("深邃黑", "标准版", "标准版", 799.00, 500),
      ("珍珠白", "标准版", "标准版", 799.00, 400)]),
    ("戴尔 U3224KB 32寸6K显示器", "6K分辨率(6144x3456)，IPS Black面板，Thunderbolt 4，内置4K摄像头，HDR600", 5999.00, 150, 1, [3, 4, 9],
     [("星空灰", "标准版", "标准版", 5999.00, 150)]),

    # ---- 家用电器 ----
    ("海尔智能冰箱 对开门532L", "双变频节能，风冷无霜，DEO净味，WiFi智控，532升大容量对开门", 4299.00, 200, 2, [0, 5, 9],
     [("星空灰", "标准版", "标准版", 4299.00, 100),
      ("珍珠白", "高配版", "高配版", 4799.00, 80)]),
    ("格力变频空调 1.5匹 冷暖两用", "新一级能效，自清洁技术，WiFi智控，18分贝低噪，适用15-22㎡", 3299.00, 300, 2, [0, 5, 9],
     [("珍珠白", "标准版", "标准版", 3299.00, 200),
      ("珍珠白", "高配版", "高配版", 3799.00, 100)]),
    ("美的滚筒洗衣机 10公斤", "DD直驱变频，AI智能投放，紫外线除菌，蒸汽护理，超薄全嵌设计", 3499.00, 250, 2, [0, 3, 9],
     [("珍珠白", "标准版", "标准版", 3499.00, 150),
      ("星空灰", "高配版", "高配版", 3999.00, 100)]),
    ("戴森 V16 Detect 无绳吸尘器", "激光探测微尘，压电传感器，240AW强劲吸力，LCD屏显，续航60分钟", 5990.00, 180, 2, [0, 3, 4],
     [("宝石蓝", "标准版", "标准版", 5990.00, 100),
      ("宝石蓝", "高配版", "高配版", 6990.00, 80)]),
    ("小米智能IH电饭煲 4L", "IH电磁环绕加热，精铸铁釜内胆，NFC智控，24小时预约，120+菜谱", 599.00, 500, 2, [0, 5, 9],
     [("珍珠白", "标准版", "标准版", 599.00, 300),
      ("深邃黑", "标准版", "标准版", 599.00, 200)]),
    ("飞利浦空气炸锅 7.2L大容量", "1700W大功率，360°高速热风循环，12种预设菜单，双层同时烹炸，易清洗", 899.00, 400, 2, [0, 9],
     [("深邃黑", "标准版", "标准版", 899.00, 250),
      ("珍珠白", "标准版", "标准版", 899.00, 150)]),

    # ---- 服饰鞋包 ----
    ("Nike Air Max 270 男款跑步鞋", "Max Air气垫，Flyknit飞织鞋面，橡胶外底，轻盈缓震，潮流百搭", 899.00, 600, 3, [0, 4, 9],
     [("纯黑", "42", "标准版", 899.00, 100), ("纯白", "41", "标准版", 899.00, 90),
      ("黑白", "43", "标准版", 899.00, 80), ("灰蓝", "40", "标准版", 899.00, 70)]),
    ("Adidas Ultraboost 23 跑步鞋", "BOOST中底科技，Primeknit+编织鞋面，Continental橡胶外底，缓震回弹", 1099.00, 500, 3, [0, 3, 4],
     [("珍珠白", "41", "标准版", 1099.00, 100), ("深邃黑", "42", "标准版", 1099.00, 100),
      ("曜石绿", "43", "标准版", 1099.00, 80)]),
    ("优衣库 男士羊绒混纺大衣", "90%羊毛+10%羊绒混纺，经典翻领设计，修身剪裁，双面呢工艺，商务休闲皆宜", 1299.00, 300, 3, [3, 4, 5],
     [("深邃黑", "L", "标准版", 1299.00, 80), ("星空灰", "M", "标准版", 1299.00, 70),
      ("深蓝", "XL", "标准版", 1299.00, 60)]),
    ("Coach 经典标志帆布托特包", "经典C纹帆布，精致牛皮包边，多隔层大容量，可拆卸肩带，通勤百搭", 2980.00, 150, 3, [0, 3, 4],
     [("棕色", "均码", "标准版", 2980.00, 100), ("黑色", "均码", "标准版", 2980.00, 50)]),
    ("Levi's 501 经典直筒牛仔裤", "100%纯棉丹宁，经典直筒版型，五袋设计，铜扣门襟，四季百搭", 799.00, 500, 3, [0, 5, 9],
     [("深蓝", "32", "标准版", 799.00, 100), ("中蓝", "30", "标准版", 799.00, 80),
      ("浅蓝", "34", "标准版", 799.00, 70), ("黑色", "31", "标准版", 799.00, 90)]),
    ("ZARA 女士垂感阔腿裤", "高腰设计，垂感面料，宽松版型，松紧腰带，西装风格，春秋百搭", 459.00, 450, 3, [1, 9],
     [("黑色", "M", "标准版", 459.00, 120), ("卡其色", "L", "标准版", 459.00, 100),
      ("灰色", "S", "标准版", 459.00, 80)]),

    # ---- 食品饮料 ----
    ("三只松鼠 坚果大礼包 2kg", "10种坚果零食组合，每日坚果，原味烘焙，独立小包装，新鲜日期", 168.00, 2000, 4, [0, 3, 5],
     [("礼盒装", "家庭装", "标准版", 168.00, 800), ("简装", "双包装", "标准版", 89.00, 1200)]),
    ("伊利 安慕希原味酸奶 230g×24盒", "希腊风味酸奶，蛋白质含量3.1g/100g，口感丝滑，早餐营养搭档", 129.00, 3000, 4, [0, 5, 9],
     [("原味", "家庭装", "标准版", 129.00, 1500), ("草莓味", "家庭装", "标准版", 139.00, 1000)]),
    ("五粮液 普五第八代 52度 500ml", "经典五粮酿造，浓香型白酒，窖香浓郁，入口绵柔，送礼宴请首选", 1399.00, 400, 4, [3, 4, 5],
     [("单瓶", "礼盒装", "标准版", 1399.00, 200), ("双瓶", "礼盒装", "标准版", 2680.00, 150)]),
    ("小罐茶 特级龙井 礼盒装 200g", "明前头采，一芽一叶，传统手工炒制，嫩栗香持久，鲜爽回甘", 499.00, 800, 4, [3, 5, 9],
     [("特级", "礼盒装", "标准版", 499.00, 500), ("一级", "礼盒装", "标准版", 299.00, 300)]),
    ("良品铺子 肉脯零食大礼包 1.5kg", "猪肉脯、牛肉干、卤味鸭脖等12种零食混合装，看剧追综艺必备", 99.00, 2500, 4, [0, 5, 9],
     [("混合装", "家庭装", "标准版", 99.00, 1500), ("辣味混合", "家庭装", "标准版", 99.00, 1000)]),
    ("星巴克 中度烘焙咖啡豆 1kg", "100%阿拉比卡豆，中度烘焙，焦糖与坚果风味，口感醇厚平衡", 198.00, 600, 4, [3, 4, 9],
     [("中度烘焙", "家庭装", "标准版", 198.00, 400), ("深度烘焙", "家庭装", "标准版", 198.00, 200)]),

    # ---- 美妆护肤 ----
    ("兰蔻 小黑瓶精华肌底液 75ml", "第二代小黑瓶，二裂酵母精华，修护肌肤微生态，提亮肤色，紧致保湿", 1280.00, 400, 5, [0, 3, 4],
     [("75ml", "标准版", "标准版", 1280.00, 200), ("50ml", "标准版", "标准版", 850.00, 150),
      ("30ml", "标准版", "标准版", 580.00, 50)]),
    ("SK-II 神仙水 护肤精华露 230ml", "超过90%天然活酵母精粹PITERA™，改善肌肤五大维度，清爽不油腻", 1590.00, 350, 5, [0, 3, 4],
     [("230ml", "标准版", "标准版", 1590.00, 180), ("160ml", "标准版", "标准版", 1190.00, 120)]),
    ("雅诗兰黛 DW持妆粉底液 30ml", "24小时持妆，哑光妆效，控油遮瑕，SPF10防晒，多色号可选", 420.00, 700, 5, [0, 3, 9],
     [("自然色", "30ml", "标准版", 420.00, 300), ("象牙白", "30ml", "标准版", 420.00, 250),
      ("暖沙色", "30ml", "标准版", 420.00, 150)]),
    ("迪奥 真我香水 女士淡香 100ml", "经典花香调，格拉斯茉莉与大马士革玫瑰交织，优雅迷人，持久留香", 1280.00, 250, 5, [3, 4],
     [("100ml", "礼盒装", "标准版", 1280.00, 150), ("50ml", "标准版", "标准版", 850.00, 100)]),
    ("完美日记 动物眼影盘 12色", "12色高显色哑光+珠光，粉质细腻不飞粉，新手友好，多种妆容搭配", 129.00, 1500, 5, [0, 3, 5, 9],
     [("赤狐盘", "标准版", "标准版", 129.00, 500), ("小猫盘", "标准版", "标准版", 129.00, 500),
      ("小狗盘", "标准版", "标准版", 129.00, 500)]),
    ("资生堂 红妍肌活精华露 75ml", "红腰子精华，灵芝精粹+发酵玫瑰萃取，提升肌肤免疫力，强韧屏障", 1040.00, 400, 5, [0, 3, 4],
     [("75ml", "标准版", "标准版", 1040.00, 200), ("50ml", "标准版", "标准版", 760.00, 200)]),

    # ---- 家居家具 ----
    ("网易严选 乳胶床垫 1.8m×2.0m", "泰国天然乳胶，七区独立弹簧，竹炭纤维面料，透气防螨，软硬两用", 2599.00, 200, 6, [3, 5, 9],
     [("1.8m", "标准版", "标准版", 2599.00, 120), ("1.5m", "标准版", "标准版", 2299.00, 80)]),
    ("小米 LED智能吸顶灯 450mm", "Ra95高显色，支持米家APP/小爱语音/HomeKit，2700K-6500K色温无极调节", 349.00, 600, 6, [0, 3, 5, 9],
     [("450mm", "标准版", "标准版", 349.00, 400), ("350mm", "标准版", "标准版", 249.00, 200)]),
    ("双立人 刀具套装 7件套", "德国进口不锈钢，冰锻工艺，持久锋利，全通一体刀身，经典耐用", 1699.00, 300, 6, [3, 4, 5],
     [("7件套", "礼盒装", "标准版", 1699.00, 300)]),
    ("MUJI 超声波香薰机", "简约设计，超声波雾化技术，30分钟-3小时定时，LED暖光夜灯，静音运行", 380.00, 400, 6, [3, 4, 9],
     [("珍珠白", "标准版", "标准版", 380.00, 300), ("原木色", "标准版", "标准版", 380.00, 100)]),
    ("膳魔师 保温杯 500ml", "316不锈钢内胆，真空断热技术，保热6小时65°C+，保冷12小时10°C-", 289.00, 800, 6, [0, 3, 4, 9],
     [("珍珠白", "500ml", "标准版", 289.00, 300), ("深邃黑", "500ml", "标准版", 289.00, 250),
      ("珊瑚粉", "350ml", "标准版", 249.00, 250)]),
    ("宜家 收纳柜 KALLAX 格柜 4×2", "经典方格设计，可立可卧摆放，搭配收纳盒/抽屉，自由组合收纳方案", 599.00, 250, 6, [3, 9],
     [("白色", "标准版", "标准版", 599.00, 150), ("黑色", "标准版", "标准版", 599.00, 100)]),

    # ---- 图书音像 ----
    ("《三体》全集纪念版（全三册）", "刘慈欣著，雨果奖获奖作品，硬科幻巅峰之作，附精美插画与作者手稿", 168.00, 2000, 7, [0, 3, 5],
     [("精装", "礼盒装", "标准版", 168.00, 1500), ("平装", "标准版", "标准版", 99.00, 500)]),
    ("《Python编程：从入门到实践》第3版", "Python 3.12完全适配，新增AI/ML项目章节，在线资源+习题解答", 89.00, 1500, 7, [3, 5, 9],
     [("纸质+电子", "标准版", "标准版", 89.00, 1000), ("电子版", "标准版", "标准版", 49.00, 500)]),
    ("《小王子》75周年精装纪念版", "安托万·德·圣-埃克苏佩里著，法国经典童话，全彩插图，中英双语对照", 69.00, 1200, 7, [3, 4, 9],
     [("精装", "礼盒装", "标准版", 69.00, 1200)]),
    ("周杰伦《最伟大的作品》CD+DVD", "12首全新力作，收录《Mojito》《等你下课》等经典，附赠MV花絮DVD", 158.00, 800, 7, [3, 9],
     [("CD+DVD", "礼盒装", "标准版", 158.00, 500), ("数字专辑", "标准版", "标准版", 30.00, 300)]),

    # ---- 运动户外 ----
    ("小米 跑步机 M3 家用款", "2.5HP无刷电机，18km/h时速，15档电动坡度，NFC一碰连，折叠收纳不占地", 3299.00, 200, 8, [0, 3, 5, 9],
     [("深邃黑", "标准版", "标准版", 3299.00, 120), ("珍珠白", "标准版", "标准版", 3299.00, 80)]),
    ("迪卡侬 登山背包 40L", "透气背负系统，多隔层分区收纳，防泼水面料，自带防雨罩，轻量仅0.98kg", 349.00, 500, 8, [3, 9],
     [("蓝色", "标准版", "标准版", 349.00, 200), ("黑色", "标准版", "标准版", 349.00, 200),
      ("橙色", "标准版", "标准版", 349.00, 100)]),
    ("Lululemon Align™ 瑜伽裤 女士", "Nulu™面料轻盈柔软，四面弹力，高腰设计，隐形口袋，适合瑜伽及日常穿着", 750.00, 400, 8, [0, 3, 4],
     [("黑色", "S", "标准版", 750.00, 80), ("黑色", "M", "标准版", 750.00, 90),
      ("深蓝", "L", "标准版", 750.00, 70), ("酒红", "M", "标准版", 750.00, 60)]),
    ("探路者 三合一冲锋衣 男女同款", "外件防水透湿10000mm，内件280g抓绒，一衣三穿，适应多种户外环境", 899.00, 350, 8, [0, 3, 5, 9],
     [("黑色", "L", "标准版", 899.00, 80), ("军绿", "M", "标准版", 899.00, 70),
      ("橙色", "XL", "标准版", 899.00, 60)]),
    ("Keep 智能手环 B4", "1.58英寸AMOLED屏，100+运动模式，血氧/心率/睡眠监测，14天超长续航", 269.00, 800, 8, [0, 3, 5, 9],
     [("深邃黑", "标准版", "标准版", 269.00, 400), ("珊瑚粉", "标准版", "标准版", 269.00, 200),
      ("曜石绿", "标准版", "标准版", 269.00, 200)]),
    ("YONEX 羽毛球拍 天斧100ZZ", "日本制造，全新Namd新碳素，回转力生成系统，进攻型拍框设计", 1680.00, 250, 8, [3, 4],
     [("4U/G5", "标准版", "标准版", 1680.00, 150), ("3U/G5", "标准版", "标准版", 1680.00, 100)]),

    # ---- 母婴玩具 ----
    ("LEGO 机械组 兰博基尼Sián 1:8", "3696颗粒，1:8比例还原，V12引擎+8速序列变速箱，可动尾翼+剪刀门", 3799.00, 150, 9, [0, 3, 4],
     [("标准盒装", "标准版", "标准版", 3799.00, 150)]),
    ("好奇 铂金装纸尿裤 L码 136片", "0.2cm超薄吸收芯，弱酸性表层，360°弹力腰围，透气亲肤，12小时干爽", 189.00, 2000, 9, [0, 3, 9],
     [("L码", "家庭装", "标准版", 189.00, 800), ("M码", "家庭装", "标准版", 179.00, 700),
      ("XL码", "家庭装", "标准版", 199.00, 500)]),
    ("美赞臣 蓝臻幼儿配方奶粉 3段 900g", "MFGM乳脂球膜+乳铁蛋白，DHA/ARA+PDX+GOS，支持宝宝脑部与肠道发育", 398.00, 1000, 9, [0, 3, 4, 9],
     [("3段", "标准版", "标准版", 398.00, 600), ("2段", "标准版", "标准版", 388.00, 400)]),
    ("Fisher-Price 婴幼儿摇椅", "多档摇摆速度，12首安抚音乐，可拆卸玩具杆，5点式安全带，0-6个月适用", 599.00, 350, 9, [0, 3, 4],
     [("粉色", "标准版", "标准版", 599.00, 180), ("蓝色", "标准版", "标准版", 599.00, 170)]),
    ("POP MART 泡泡玛特 盲盒 整盒12个", "Molly/Skullpanda/Dimoo等热门IP系列，官方正品，随机发货不重复", 828.00, 600, 9, [0, 1, 3],
     [("整盒12个", "礼盒装", "标准版", 828.00, 600)]),
]

# ============================================================
# 优惠券模板
# ============================================================
COUPON_TEMPLATES = [
    {"name": "新人专享10元券", "code_prefix": "NEW10", "type": CouponType.FIXED, "value": 10.00,
     "min_spend": 50.00, "total_quantity": 5000, "usage_limit_per_user": 1, "valid_days": 30},
    {"name": "满200减30", "code_prefix": "MJ200", "type": CouponType.FIXED, "value": 30.00,
     "min_spend": 200.00, "total_quantity": 3000, "usage_limit_per_user": 3, "valid_days": 60},
    {"name": "满500减80", "code_prefix": "MJ500", "type": CouponType.FIXED, "value": 80.00,
     "min_spend": 500.00, "total_quantity": 2000, "usage_limit_per_user": 2, "valid_days": 30},
    {"name": "满1000减150", "code_prefix": "MJ1K", "type": CouponType.FIXED, "value": 150.00,
     "min_spend": 1000.00, "total_quantity": 1000, "usage_limit_per_user": 1, "valid_days": 14},
    {"name": "全场9折券", "code_prefix": "9ZHE", "type": CouponType.PERCENTAGE, "value": 10.00,
     "min_spend": 100.00, "total_quantity": 3000, "usage_limit_per_user": 2, "valid_days": 30},
    {"name": "全场8.5折券", "code_prefix": "85ZHE", "type": CouponType.PERCENTAGE, "value": 15.00,
     "min_spend": 200.00, "total_quantity": 2000, "usage_limit_per_user": 1, "valid_days": 14},
    {"name": "数码专享满1000减100", "code_prefix": "SM1K", "type": CouponType.FIXED, "value": 100.00,
     "min_spend": 1000.00, "total_quantity": 800, "usage_limit_per_user": 1, "valid_days": 7},
    {"name": "美妆满300减50", "code_prefix": "MZ300", "type": CouponType.FIXED, "value": 50.00,
     "min_spend": 300.00, "total_quantity": 1000, "usage_limit_per_user": 2, "valid_days": 30},
    {"name": "食品满99减15", "code_prefix": "SP99", "type": CouponType.FIXED, "value": 15.00,
     "min_spend": 99.00, "total_quantity": 5000, "usage_limit_per_user": 5, "valid_days": 60},
    {"name": "运动户外满500减60", "code_prefix": "YD500", "type": CouponType.FIXED, "value": 60.00,
     "min_spend": 500.00, "total_quantity": 1500, "usage_limit_per_user": 2, "valid_days": 30},
]

# ============================================================
# 促销活动
# ============================================================
PROMOTIONS = [
    {"name": "618年中大促 满300减50", "description": "跨店满300减50，上不封顶",
     "start_hours_ago": 48, "end_hours_later": 72,
     "target_type": PromotionTargetType.ALL, "condition_type": PromotionConditionType.MIN_AMOUNT,
     "condition_value": 300.00, "action_type": PromotionActionType.FIXED, "action_value": 50.00},
    {"name": "数码狂欢节 满2000减200", "description": "手机/电脑/数码配件专享",
     "start_hours_ago": 24, "end_hours_later": 168,
     "target_type": PromotionTargetType.ALL, "condition_type": PromotionConditionType.MIN_AMOUNT,
     "condition_value": 2000.00, "action_type": PromotionActionType.FIXED, "action_value": 200.00},
    {"name": "美妆护肤 2件8折", "description": "全场美妆护肤产品，满2件打8折",
     "start_hours_ago": 12, "end_hours_later": 120,
     "target_type": PromotionTargetType.ALL, "condition_type": PromotionConditionType.MIN_QUANTITY,
     "condition_value": 2.00, "action_type": PromotionActionType.PERCENTAGE, "action_value": 80.00},
    {"name": "新品尝鲜 满2件减1件", "description": "指定新品专区，买2件只需付1件的价格",
     "start_hours_ago": 6, "end_hours_later": 96,
     "target_type": PromotionTargetType.ALL, "condition_type": PromotionConditionType.MIN_QUANTITY,
     "condition_value": 2.00, "action_type": PromotionActionType.SINGLE_PRODUCT_BUY_N_GET_M_FREE,
     "action_value": 1.00},
    {"name": "周末闪购 全场9.5折", "description": "周末限时特惠，全场商品享9.5折",
     "start_hours_ago": 3, "end_hours_later": 48,
     "target_type": PromotionTargetType.ALL, "condition_type": PromotionConditionType.NO_THRESHOLD,
     "condition_value": 0, "action_type": PromotionActionType.PERCENTAGE, "action_value": 95.00},
    {"name": "满500减60 叠加优惠", "description": "全场满500元立减60元",
     "start_hours_ago": 24, "end_hours_later": 168,
     "target_type": PromotionTargetType.ALL, "condition_type": PromotionConditionType.MIN_AMOUNT,
     "condition_value": 500.00, "action_type": PromotionActionType.FIXED, "action_value": 60.00},
]

# ============================================================
# 秒杀活动
# ============================================================
SECKILL_ACTIVITIES = [
    {"name": "早10点秒杀：iPhone 16 Pro Max", "description": "限量50台，手慢无！",
     "start_hours_from_now": 2, "duration_hours": 2,
     "skus": [("iPhone 16 Pro Max 深邃黑 256GB 旗舰版", 8999.00, 50, 1)]},
    {"name": "晚8点秒杀：小米智能IH电饭煲", "description": "IH电饭煲秒杀价仅需399元！",
     "start_hours_from_now": 12, "duration_hours": 2,
     "skus": [("小米智能IH电饭煲 珍珠白 标准版 标准版", 399.00, 100, 1)]},
    {"name": "限时秒杀：AirPods Pro 3", "description": "限量100件，先到先得！",
     "start_hours_from_now": 6, "duration_hours": 4,
     "skus": [("AirPods Pro 3 珍珠白 标准版 标准版", 1499.00, 80, 2),
              ("AirPods Pro 3 深邃黑 标准版 标准版", 1499.00, 50, 2)]},
    {"name": "食品专场秒杀：三只松鼠坚果礼包", "description": "2kg坚果大礼包秒杀99元！",
     "start_hours_from_now": 4, "duration_hours": 6,
     "skus": [("三只松鼠 坚果大礼包 礼盒装 家庭装 标准版", 99.00, 200, 2)]},
    {"name": "美妆秒杀：完美日记眼影盘", "description": "12色眼影盘秒杀79元！买到就是赚到！",
     "start_hours_from_now": 8, "duration_hours": 4,
     "skus": [("完美日记 动物眼影盘 赤狐盘 标准版 标准版", 79.00, 150, 3),
              ("完美日记 动物眼影盘 小猫盘 标准版 标准版", 79.00, 150, 3)]},
]


async def seed_all():
    """填充所有测试数据"""
    async with async_session() as db:
        try:
            # ---- 1. 测试用户 ----
            logger.info("=" * 50)
            logger.info("1. 创建测试用户...")
            await seed_users(db)

            # ---- 2. 商品分类 ----
            logger.info("=" * 50)
            logger.info("2. 创建商品分类...")
            categories = await seed_categories(db)

            # ---- 3. 商品标签 ----
            logger.info("=" * 50)
            logger.info("3. 创建商品标签...")
            tags = await seed_tags(db)

            # ---- 4. 商品属性 ----
            logger.info("=" * 50)
            logger.info("4. 创建商品属性和属性值...")
            attr_values = await seed_attributes(db)

            # ---- 5. 商品和SKU ----
            logger.info("=" * 50)
            logger.info("5. 创建商品和SKU...")
            await seed_products(db, categories, tags)

            # ---- 6. 优惠券模板 ----
            logger.info("=" * 50)
            logger.info("6. 创建优惠券模板...")
            await seed_coupon_templates(db)

            # ---- 7. 促销活动 ----
            logger.info("=" * 50)
            logger.info("7. 创建促销活动...")
            await seed_promotions(db)

            # ---- 8. 秒杀活动 ----
            logger.info("=" * 50)
            logger.info("8. 创建秒杀活动...")
            await seed_seckill(db)

            logger.info("=" * 50)
            logger.info("✅ 所有测试数据填充完成！")
            logger.info("=" * 50)

        except Exception as e:
            logger.error(f"填充数据时出错: {str(e)}")
            await db.rollback()
            raise


async def seed_users(db: AsyncSession):
    """创建测试用户"""
    test_users = [
        {"username": "admin", "email": "admin@example.com", "password": "123456"},
        {"username": "testuser", "email": "test@example.com", "password": "123456"},
        {"username": "zhangsan", "email": "zhangsan@example.com", "password": "123456"},
        {"username": "lisi", "email": "lisi@example.com", "password": "123456"},
    ]

    for user_data in test_users:
        result = await db.execute(select(User).where(User.username == user_data["username"]))
        if result.scalars().first():
            logger.info(f"  用户 {user_data['username']} 已存在，跳过")
            continue

        user = User(
            email=user_data["email"],
            username=user_data["username"],
            password=get_password_hash(user_data["password"]),
            is_active=True,
        )
        db.add(user)
        await db.flush()

        # 为每个用户创建购物车
        cart = Cart(user_id=user.id)
        db.add(cart)

        logger.info(f"  创建用户: {user_data['username']} / {user_data['password']}")

    await db.commit()
    logger.info(f"  共创建/更新 {len(test_users)} 个测试用户")


async def seed_categories(db: AsyncSession) -> list:
    """创建商品分类"""
    categories = []
    for i, cat_data in enumerate(CATEGORIES):
        result = await db.execute(select(Category).where(Category.name == cat_data["name"]))
        existing = result.scalars().first()
        if existing:
            logger.info(f"  分类 '{cat_data['name']}' 已存在，跳过")
            categories.append(existing)
            continue

        cat = Category(
            name=cat_data["name"],
            description=cat_data["description"],
            is_navigation=True,
            sort_order=cat_data["sort_order"],
            icon_url=cat_data["icon_url"],
        )
        db.add(cat)
        await db.flush()
        categories.append(cat)
        logger.info(f"  创建分类: {cat_data['icon_url']} {cat_data['name']}")

    await db.commit()
    return categories


async def seed_tags(db: AsyncSession) -> list:
    """创建商品标签"""
    tags = []
    for tag_data in TAGS:
        result = await db.execute(select(Tag).where(Tag.name == tag_data["name"]))
        existing = result.scalars().first()
        if existing:
            tags.append(existing)
            continue

        tag = Tag(
            name=tag_data["name"],
            description=tag_data["description"],
            color=tag_data["color"],
        )
        db.add(tag)
        await db.flush()
        tags.append(tag)
        logger.info(f"  创建标签: {tag_data['name']}")

    await db.commit()
    return tags


async def seed_attributes(db: AsyncSession) -> dict:
    """创建商品属性和属性值"""
    result_map = {}
    for attr_def in ATTRIBUTE_DEFS:
        result = await db.execute(select(Attribute).where(Attribute.name == attr_def["name"]))
        attr = result.scalars().first()
        if not attr:
            attr = Attribute(
                name=attr_def["name"],
                input_type=attr_def["input_type"],
                is_sku=attr_def["is_sku"],
                sort_order=attr_def["sort_order"],
            )
            db.add(attr)
            await db.flush()

        value_map = {}
        for i, val_name in enumerate(attr_def["values"]):
            result = await db.execute(
                select(AttributeValue).where(
                    AttributeValue.attribute_id == attr.id,
                    AttributeValue.value == val_name,
                )
            )
            av = result.scalars().first()
            if not av:
                av = AttributeValue(
                    value=val_name,
                    sort_order=i,
                    attribute_id=attr.id,
                )
                db.add(av)
                await db.flush()
            value_map[val_name] = av

        result_map[attr_def["name"]] = value_map
        logger.info(f"  创建属性: {attr_def['name']} ({len(attr_def['values'])} 个值)")

    await db.commit()
    return result_map


async def seed_products(db: AsyncSession, categories: list, tags: list):
    """创建商品和SKU"""
    created = 0
    for prod_data in PRODUCTS_DATA:
        name, description, price, stock, cat_idx, tag_indices, sku_configs = prod_data

        # 检查是否已存在
        result = await db.execute(select(Product).where(Product.name == name))
        if result.scalars().first():
            logger.info(f"  商品 '{name[:20]}...' 已存在，跳过")
            continue

        product = Product(
            name=name,
            description=description,
            price=price,
            stock=stock,
            category_id=categories[cat_idx].id,
            is_active=True,
        )
        db.add(product)
        await db.flush()

        # 关联标签 - use raw text SQL to avoid async issues
        for tag_idx in tag_indices:
            if tag_idx < len(tags):
                await db.execute(
                    text("INSERT INTO product_tag (product_id, tag_id) VALUES (:pid, :tid)"),
                    {"pid": product.id, "tid": tags[tag_idx].id},
                )

        # 创建SKU
        for i, sku_config in enumerate(sku_configs):
            # sku_config: (attr1_value, attr2_value, attr3_value, price, stock)
            sku_name = f"{name} {' '.join(sku_config[:3])}"
            sku = SKU(
                product_id=product.id,
                code=f"SKU-{product.id}-{i}",
                name=sku_name,
                price=sku_config[3],
                stock=sku_config[4],
                is_active=True,
            )
            db.add(sku)

        created += 1
        if created % 10 == 0:
            await db.flush()
        logger.info(f"  创建商品: {name[:30]}... (${price}, {len(sku_configs)} SKU)")

    await db.commit()
    logger.info(f"  共创建 {created} 个商品")


async def seed_coupon_templates(db: AsyncSession):
    """创建优惠券模板"""
    created = 0
    for ct_data in COUPON_TEMPLATES:
        result = await db.execute(select(CouponTemplate).where(CouponTemplate.name == ct_data["name"]))
        if result.scalars().first():
            logger.info(f"  优惠券 '{ct_data['name']}' 已存在，跳过")
            continue

        now = datetime.now(timezone.utc)
        template = CouponTemplate(
            name=ct_data["name"],
            code_prefix=ct_data["code_prefix"],
            type=ct_data["type"],
            value=Decimal(str(ct_data["value"])),
            min_spend=Decimal(str(ct_data["min_spend"])),
            valid_from=now,
            valid_to=now + timedelta(days=ct_data["valid_days"]),
            total_quantity=ct_data["total_quantity"],
            issued_quantity=0,
            usage_limit_per_user=ct_data["usage_limit_per_user"],
            is_active=True,
        )
        db.add(template)
        created += 1
        logger.info(f"  创建优惠券: {ct_data['name']} ({ct_data['type'].value})")

    await db.commit()
    logger.info(f"  共创建 {created} 个优惠券模板")


async def seed_promotions(db: AsyncSession):
    """创建促销活动"""
    created = 0
    for promo_data in PROMOTIONS:
        result = await db.execute(select(Promotion).where(Promotion.name == promo_data["name"]))
        if result.scalars().first():
            logger.info(f"  促销 '{promo_data['name']}' 已存在，跳过")
            continue

        now = datetime.now()
        promotion = Promotion(
            name=promo_data["name"],
            description=promo_data["description"],
            start_time=now - timedelta(hours=promo_data["start_hours_ago"]),
            end_time=now + timedelta(hours=promo_data["end_hours_later"]),
            is_active=True,
            target_type=promo_data["target_type"],
            condition_type=promo_data["condition_type"],
            condition_value=Decimal(str(promo_data["condition_value"])),
            action_type=promo_data["action_type"],
            action_value=Decimal(str(promo_data["action_value"])),
        )
        db.add(promotion)
        created += 1
        logger.info(f"  创建促销: {promo_data['name']}")

    await db.commit()
    logger.info(f"  共创建 {created} 个促销活动")


async def seed_seckill(db: AsyncSession):
    """创建秒杀活动"""
    created = 0
    for act_data in SECKILL_ACTIVITIES:
        result = await db.execute(select(SeckillActivity).where(SeckillActivity.name == act_data["name"]))
        if result.scalars().first():
            logger.info(f"  秒杀 '{act_data['name']}' 已存在，跳过")
            continue

        now = datetime.now()
        start_t = now + timedelta(hours=act_data["start_hours_from_now"])
        end_t = now + timedelta(hours=act_data["start_hours_from_now"] + act_data["duration_hours"])
        # Auto-set status based on time
        if start_t > now:
            status = SeckillActivityStatus.PENDING
        elif end_t < now:
            status = SeckillActivityStatus.ENDED
        else:
            status = SeckillActivityStatus.ACTIVE

        activity = SeckillActivity(
            name=act_data["name"],
            description=act_data["description"],
            start_time=start_t,
            end_time=end_t,
            status=status,
        )
        db.add(activity)
        await db.flush()

        # 添加秒杀商品
        for sku_data in act_data["skus"]:
            sku_name, seckill_price, seckill_stock, purchase_limit = sku_data
            # 查找SKU
            result = await db.execute(
                select(SKU).where(SKU.name.like(f"%{sku_name}%"))
            )
            sku = result.scalars().first()
            if sku:
                sp = SeckillProduct(
                    activity_id=activity.id,
                    sku_id=sku.id,
                    seckill_price=seckill_price,
                    seckill_stock=seckill_stock,
                    purchase_limit=purchase_limit,
                )
                db.add(sp)
                logger.info(f"    添加秒杀商品: {sku_name} → ¥{seckill_price}")

        created += 1
        logger.info(f"  创建秒杀活动: {act_data['name']}")

    await db.commit()
    logger.info(f"  共创建 {created} 个秒杀活动")


if __name__ == "__main__":
    asyncio.run(seed_all())
