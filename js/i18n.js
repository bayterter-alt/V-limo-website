// js/i18n.js - 網站多語系管理系統
class I18nManager {
  constructor(options = {}) {
    // 選項：是否啟用 IP 地理位置偵測（預設關閉）
    this.useIPDetection = options.useIPDetection || false;
    
    if (this.useIPDetection) {
      this.initWithIPDetection();
    } else {
      this.currentLang = this.detectLanguage();
      this.translations = this.getTranslations();
      this.init();
    }
  }
  
  // IP 地理位置偵測初始化（可選功能）
  async initWithIPDetection() {
    this.currentLang = await this.detectLanguageWithIP();
    this.translations = this.getTranslations();
    this.init();
  }
  
  // 使用 IP 地理位置 API 偵測語言
  async detectLanguageWithIP() {
    // 先檢查 URL 參數和 localStorage（優先級最高）
    const urlParams = new URLSearchParams(window.location.search);
    const langParam = urlParams.get('lang');
    if (langParam && this.isValidLang(langParam)) {
      console.log('🌍 語言來源：URL 參數 -', langParam);
      return langParam;
    }
    
    const savedLang = localStorage.getItem('lang');
    if (savedLang && this.isValidLang(savedLang)) {
      console.log('🌍 語言來源：用戶偏好 -', savedLang);
      return savedLang;
    }
    
    // 使用 IP 偵測（免費 API）
    try {
      console.log('🌍 正在透過 IP 偵測地理位置...');
      const response = await fetch('https://ipapi.co/json/', { timeout: 3000 });
      const data = await response.json();
      const countryCode = data.country_code; // 例如：TW, US, HK
      
      console.log('🌍 偵測到的國家/地區:', countryCode);
      
      // 根據國家代碼決定語言
      const englishCountries = ['US', 'GB', 'CA', 'AU', 'NZ', 'IE', 'SG'];
      if (englishCountries.includes(countryCode)) {
        console.log('🌍 IP 偵測：切換到英文');
        return 'en';
      }
      
      // 繁體中文地區
      const traditionalChineseRegions = ['TW', 'HK', 'MO'];
      if (traditionalChineseRegions.includes(countryCode)) {
        console.log('🌍 IP 偵測：切換到繁體中文');
        return 'zh-TW';
      }
      
      // 如果 IP 偵測失敗或不在上述地區，使用瀏覽器語言
      console.log('🌍 IP 偵測結果不明確，使用瀏覽器語言設定');
      return this.detectLanguageFromBrowser();
      
    } catch (error) {
      console.warn('🌍 IP 偵測失敗，使用瀏覽器語言設定:', error);
      return this.detectLanguageFromBrowser();
    }
  }
  
  // 從瀏覽器語言設定偵測
  detectLanguageFromBrowser() {
    const browserLang = navigator.language || navigator.userLanguage;
    console.log('🌍 瀏覽器語言設定:', browserLang);
    
    if (browserLang.toLowerCase().startsWith('en')) {
      return 'en';
    }
    
    return 'zh-TW';
  }

  // 偵測用戶語言
  detectLanguage() {
    // 1. 檢查 URL 參數（最高優先級）
    const urlParams = new URLSearchParams(window.location.search);
    const langParam = urlParams.get('lang');
    if (langParam && this.isValidLang(langParam)) {
      console.log('🌍 語言來源：URL 參數 -', langParam);
      return langParam;
    }

    // 2. 檢查 localStorage（用戶之前的選擇）
    const savedLang = localStorage.getItem('lang');
    if (savedLang && this.isValidLang(savedLang)) {
      console.log('🌍 語言來源：用戶偏好 -', savedLang);
      return savedLang;
    }

    // 3. 智能檢測瀏覽器語言（自動偵測）✨
    const browserLang = navigator.language || navigator.userLanguage;
    console.log('🌍 瀏覽器語言設定:', browserLang);
    
    // 檢測英文（en, en-US, en-GB, en-AU 等）
    if (browserLang.toLowerCase().startsWith('en')) {
      console.log('🌍 自動切換到：英文');
      return 'en';
    }
    
    // 檢測繁體中文（zh-TW, zh-HK 等）
    if (browserLang === 'zh-TW' || browserLang === 'zh-HK' || browserLang === 'zh-Hant') {
      console.log('🌍 自動切換到：繁體中文');
      return 'zh-TW';
    }
    
    // 其他中文變體也返回繁體中文
    if (browserLang.toLowerCase().startsWith('zh')) {
      console.log('🌍 自動切換到：繁體中文（預設）');
      return 'zh-TW';
    }

    // 4. 默認繁體中文
    console.log('🌍 使用預設語言：繁體中文');
    return 'zh-TW';
  }

  isValidLang(lang) {
    return ['zh-TW', 'en'].includes(lang);
  }

  async init() {
    this.applyTranslations();
    this.bindEvents();
    this.updateLangButtons();
  }

  applyTranslations() {
    // 處理普通文字翻譯
    const elements = document.querySelectorAll('[data-i18n]');
    elements.forEach(el => {
      const key = el.dataset.i18n;
      const translation = this.getTranslation(key);
      if (translation) {
        // 處理 HTML 中的 <br> 標籤
        if (translation.includes('<br>')) {
          el.innerHTML = translation;
        } else {
          el.textContent = translation;
        }
      } else {
        // 如果翻譯不存在，保留原有內容（不顯示警告）
        // console.warn(`Translation missing for key: ${key}`);
      }
    });

    // 處理 placeholder 翻譯
    const placeholderElements = document.querySelectorAll('[data-i18n-placeholder]');
    placeholderElements.forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      const translation = this.getTranslation(key);
      if (translation) {
        el.placeholder = translation;
      }
    });
  }

  getTranslation(key) {
    const keys = key.split('.');
    let result = this.translations[this.currentLang];
    for (const k of keys) {
      if (result && result[k] !== undefined) {
        result = result[k];
      } else {
        // 靜默處理缺失的翻譯，避免控制台警告
        return null;
      }
    }
    return result;
  }

  setLanguage(lang) {
    if (!this.isValidLang(lang)) return;
    
    this.currentLang = lang;
    localStorage.setItem('lang', lang);
    this.applyTranslations();
    this.updateLangButtons();

    // 更新 URL (可選)
    const url = new URL(window.location);
    url.searchParams.set('lang', lang);
    window.history.replaceState({}, '', url);
    
    // 觸發語言切換事件，讓其他組件（如 NewsManager）能夠響應
    window.dispatchEvent(new CustomEvent('languageChanged', { 
      detail: { lang: lang } 
    }));
  }

  bindEvents() {
    document.querySelectorAll('.lang-btn').forEach(button => {
      button.addEventListener('click', () => {
        this.setLanguage(button.dataset.lang);
      });
    });
  }

  updateLangButtons() {
    document.querySelectorAll('.lang-btn').forEach(button => {
      button.classList.toggle('active', button.dataset.lang === this.currentLang);
    });
  }

  // 完整翻譯數據
  getTranslations() {
    return {
      'zh-TW': {
        // 導航
        nav: {
          home: '首頁',
          booking: '線上訂車',
          truck: '貨車出租',
          rv: '露營車出租',
          flight: '航班查詢',
          contact: '聯絡我們',
          'book-now': '立即預約'
        },

        // Hero 區塊
        hero: {
          title: '專業、可靠的租賃服務',
          subtitle: '機場接送、旅遊包車、露營車與貨車出租，一次滿足您的所有用車需求。',
          cta: {
            booking: '線上快速預約',
            services: '查看服務項目'
          }
        },

        // 資訊欄
        info: {
          phone: '客服專線',
          hours: '營業時間',
          address: {
            title: '公司地址',
            detail: '台中市豐原區豐原大道七段66號'
          }
        },

        // USP 區塊
        usp: {
          reliable: {
            title: '安心可靠',
            desc: '駕駛經驗豐富，車輛定期保養與清潔，旅程更安心。'
          },
          fast: {
            title: '快速預約',
            desc: '線上即時下單，專人客服即刻回覆，省時又方便。'
          },
          legal: {
            title: '合法經營',
            desc: '依法投保乘客責任險，保障您的每一趟旅程。'
          }
        },

        // 服務區塊
        services: {
          title: '我們的服務',
          subtitle: '無論是商務差旅、家庭出遊或貨物運輸，利盟都能提供最適合您的方案。'
        },
        service: {
          airport: {
            title: '機場接送',
            desc: '專車接送、準時抵達，舒適免煩惱。',
            cta: '立即預約'
          },
          tour: {
            title: '旅遊包車',
            desc: '專屬行程、彈性規劃，輕鬆玩遍全台。',
            cta: '線上訂車'
          },
          rv: {
            title: '露營車出租',
            desc: '開著家去旅行，享受無拘無束的自由。',
            cta: '查看露營車'
          },
          truck: {
            title: '貨車出租',
            desc: '自助搬家、貨物運輸的最佳幫手。',
            cta: '了解詳情'
          }
        },

        // 車輛區塊
        vehicles: {
          title: '精選車型',
          subtitle: '我們提供多樣化、高品質的車輛，滿足您的不同需求。',
          filter: {
            all: '全部',
            business: '商務接送',
            rv: '露營旅行',
            truck: '貨物運輸'
          },
          more: '更多車型介紹'
        },
        vehicle: {
          granvia: {
            category: '豪華商務首選',
            seats: '6–8 人座',
            use: '機場接送 / 商務包車'
          },
          rv: {
            title: '露營車',
            category: '戶外探險家',
            features: '雙床位｜駐車空調｜小廚房',
            use: '家庭旅遊 / 車泊露營'
          },
          truck: {
            title: 'HINO 300 5噸貨車',
            category: '載貨好幫手',
            capacity: '載重約 5 噸',
            use: '自助搬家 / 貨物運輸'
          },
          cta: {
            book: '線上訂車',
            contact: '立即預約',
            specs: '查看規格',
            reserve: '線上預約',
            quick: '快速預約'
          }
        },

        // 步驟區塊
        steps: {
          title: '三步驟，輕鬆預約',
          subtitle: '簡單直覺的預約流程，讓您快速完成訂車，安心等待出發。',
          step1: {
            title: '選擇搭車的地點',
            desc: '依您的需求，挑選你想預定的地點與車輛。'
          },
          step2: {
            title: '填寫預約資訊',
            desc: '輸入日期、時間、地點與聯絡方式。'
          },
          step3: {
            title: '確認訂單出發',
            desc: '結帳送出訂單，平台24小時為您服務。'
          },
          cta: '現在就預約'
        },

        // 關於區塊
        about: {
          title: '自 1990 年起，<br>您的最佳用車夥伴',
          quote: '我們始終堅持「以客為尊、服務至上」的初衷。',
          desc: '利盟提供租賃、定點接送、包車旅遊等全方位用車服務。我們是您的專家，致力於讓每一段旅程更安心、舒適、便利。',
          feature1: '透明報價，流程清楚無隱憂',
          feature2: '車輛齡新，內裝乾淨又舒適',
          feature3: '專人服務，溝通迅速最貼心'
        },

        // 評價區塊
        testimonials: {
          title: '客戶的聲音',
          subtitle: '您的滿意是我們前進的最大動力。',
          item1: {
            quote: '司機大哥人很好，開車技術也很棒，讓我們在旅途中感到非常安心。車內空間寬敞，座椅舒適，下次有機會一定會再選擇利盟！',
            author: '– 志明（Google 評論）'
          },
          item2: {
            quote: '第一次使用利盟的露營車服務，車況非常好，設備齊全。客服人員很專業，事前說明得很詳細，讓我們的家庭旅行留下美好回憶！',
            author: '– 美惠（露營車租賃客戶）'
          },
          item3: {
            quote: '搬家時租借貨車，車況新穎，價格合理。司機還主動幫忙搬運重物，服務超出預期。推薦給需要貨車服務的朋友！',
            author: '– 建華（貨車租賃客戶）'
          },
          item4: {
            quote: '機場接送準時又舒適，司機路線很熟悉，還會主動介紹台中的景點。價格透明，沒有額外費用，非常值得信賴的服務！',
            author: '– 雅雯（機場接送客戶）'
          },
          item5: {
            quote: '公司聚餐包車使用，Toyota Granvia的空間很大，大家坐得很舒服。司機很有禮貌，開車也很穩，整體體驗很好！',
            author: '– 永豐（企業包車客戶）'
          },
          item6: {
            quote: '線上預約系統很方便，客服回覆很快。用車當天司機提前到達，服務態度親切專業。會持續使用利盟的服務！',
            author: '– 淑芬（Line 客服評價）'
          }
        },

        // FAQ 區塊
        faq: {
          title: '常見問答',
          q1: {
            question: '如何預約？',
            answer: '您可以透過網站上的「立即預約」按鈕，到我們的平台上進行線上預約，或直接撥打客服專線，我們將有專人盡快為您服務並完成派車。'
          },
          q2: {
            question: '是否提供發票或收據？',
            answer: '是的，我們可以依您的需求開立收據或統一發票，請於預約時主動告知並提供抬頭與統編。'
          },
          q3: {
            question: '接送地點有限制嗎？',
            answer: '我們提供全台各地的接送服務，包含機場、高鐵站、飯店、住家等指定地點，費用將依您的實際路線計價。'
          }
        },

        // CTA 區塊
        cta: {
          title: '準備好出發了嗎？',
          subtitle: '行程規劃交給我們，您只需享受旅程。',
          consult: '線上諮詢',
          book: '立即預約'
        },

        // 最新消息區塊
        news: {
          title: '最新消息',
          subtitle: '關注利盟租車的最新資訊、優惠活動及服務公告。'
        },

        // Footer
        footer: {
          company: '利盟小客車租賃有限公司',
          contact: {
            title: '聯絡我們',
            phone: '電話',
            fax: '傳真',
            email: '聯絡信箱',
            hours: '營業時間'
          },
          explore: {
            title: '探索',
            booking: '線上訂車',
            vehicles: '交通接送車型介紹'
          },
          support: {
            title: '支援',
            flight: '航班查詢',
            contact: '聯絡我們',
            privacy: '隱私權政策',
            terms: '服務條款'
          },
          quick: {
            title: '快速操作',
            call: '立即來電預約',
            message: '線上留言'
          },
          cta: {
            call: '立即來電',
            contact: '聯絡我們'
          },
          copyright: 'Copyright © 利盟小客車租賃有限公司',
          meta: {
            privacy: '隱私權政策',
            terms: '服務條款',
            top: '回到頂端'
          }
        },

        // 手機底部固定按鈕
        sticky: {
          book: '一鍵快速預約'
        },

        // 露營車頁面
        rv: {
          hero: {
            title1: '開啟您的',
            title2: '自由旅程',
            subtitle: '駕駛著家，探索台灣每個角落。專業配備的露營車，讓您的旅程充滿無限可能。家庭出遊、情侶旅行、朋友探險，都能找到最適合的選擇。',
            cta1: '查看車款',
            cta2: '租賃規範'
          },
          features: {
            title: '為什麼選擇我們的露營車',
            subtitle: '專業配備，貼心服務，讓您的旅程安心無憂',
            feature1: {
              title: '移動的家',
              desc: '床鋪、空調、露營器具一應俱全，讓您在旅途中享受家的溫馨舒適。'
            },
            feature2: {
              title: '自由行程',
              desc: '不受飯店預訂限制，想去哪就去哪，隨心所欲規劃專屬旅程。'
            },
            feature3: {
              title: '專業維護',
              desc: '定期保養檢查，確保車況良好，讓您的旅程安全又安心。'
            }
          },
          vehicles: {
            title: '精選露營車款',
            subtitle: '每台車都是您冒險旅程的完美夥伴'
          },
          vehicle1: {
            name: 'A180-快樂版',
            slogan: '可愛外型，萬全裝備，上山下海，唯我獨尊!',
            type: '車型：A180',
            mileage: '里程：400km/日',
            deposit: '押金：10,000元'
          },
          vehicle2: {
            name: '中華菱利A180-輕鬆版',
            slogan: '可愛外型，萬全裝備，上山下海，唯我獨尊!',
            type: '車型：中華菱利A180',
            mileage: '里程：400KM/日',
            deposit: '押金：10,000元'
          },
          location: {
            title: '租用據點',
            taichung: '台中取車點：',
            taichung_address: '台中市神岡區神洲路131巷22號',
            search: '（Google 地圖搜尋：利盟小客車/小貨車/Rutrip出租取車點）'
          },
          pricing: {
            title: '租賃價格',
            weekday: '平日租金',
            weekend: '假日租金',
            per24h: '/24H（兩天一夜）',
            weekday_note: '星期一至星期四',
            weekend_note: '星期五六日，政府公告之國定假日及連續假日',
            overtime: '逾時還車計價：',
            overtime_val: '400元/每小時',
            overdue: '逾期加收費用：',
            overdue_val: '逾時未滿1小時以1小時計價，逾時超過6小時以24小時計價',
            insurance: '保險：',
            insurance_val: '需額外收費，本公司只提供強制險'
          },
          interior: {
            title: '內裝配備展示'
          },
          equipment: {
            title: '隨車配件',
            basic: '基礎設備',
            power: '電力系統',
            lighting: '照明系統',
            camping: '露營用品',
            items: {
              rack: 'Travellife 靜音型車頂置放架',
              awning: 'FIMMA 車邊帳',
              bed_area: '平整化中後排床鋪/客廳區',
              sofa_bed: '雙折型床椅',
              battery: '12V 280A 鋰鐵電池',
              charger: '50A 鋰鐵充電器',
              inlet: '市電取電插座/線',
              ac: '駐車空調',
              inverter: 'AC 110V 2000W 逆變器',
              tesla_adapter: '特斯拉充電樁慢衝轉接頭',
              panel: '多功能型控置面板/點菸器/USB PD充電器/庫侖計/全車控制開關',
              interior_lights: '室內燈×6',
              tail_lights: '車尾燈×2',
              ambient_lights: '車內氛圍燈/夜燈',
              multi_sockets: '多用型插座×2 AC 110V/USB/PD',
              fridge: '15L車用冰箱',
              lanterns: 'USB 復古手提LED露營燈×2',
              induction: 'AC 110V 電磁爐×1',
              cookware: '整套式鍋具/鍋鏟/湯勺/面勺',
              cups: '不銹鋼杯×4',
              sink_table: '車尾外掛桌/簡易水槽',
              faucet: '輕便型水桶/輕便型電動水龍頭',
              table_chairs: '蛋捲桌×1/高背椅×2'
            }
          },
          actions: {
            book: '立即預約',
            rules: '查看規範'
          },
          bottom_pricing: {
            title: '租賃價格',
            subtitle: '透明合理的價格，多種方案任您選擇',
            perday: '/日',
            card1: {
              title: '平日租賃',
              desc: '週一至週四，適合平日出遊',
              cta: '預約平日'
            },
            card2: {
              title: '假日租賃',
              desc: '週五至週日、國定假日',
              cta: '預約假日'
            },
            card3: {
              title: '長期租賃',
              desc: '多天以上享優惠價格',
              cta: '聯繫專員'
            }
          },
          specs: {
            title: '車輛規格',
            model: '車型：',
            mileage: '里程：',
            deposit: '押金：',
            passengers: '乘客數：',
            beds: '床位數：'
          }
        },

        // 貨車頁面
        truck: {
          hero: {
            title: '專業貨車出租服務',
            subtitle: '無論是大量物品搬運、趟送貨物、臨時調車或短期專案，我們都為您準備就緒。備有多款廂車、貨卡與3.5T大貨車，租期彈性，為您提供最高效的解決方案。',
            cta1: '查看車款與價目',
            cta2: '了解租賃規範'
          },
          pricing: {
            title: '車款與價目',
            subtitle: '請注意：下列價目為新台幣，實際以當日庫存與現場說明為準。超時與費率規則依各車款卡片標示為準。',
            tabs: {
              all: '全部車款',
              small: '廂車 / 小型',
              canvas: '貨卡 / 帆布',
              large: '3.5T / 大貨車',
              acc: '配件加購'
            }
          },
          common: {
            period24: '/ 24H 定價',
            periodUse: '/ 次',
            specsTitle: '主要規格',
            overtime250: '超時 1 小時 +$250',
            overtime300: '超時 1 小時 +$300',
            overtime500: '超時 1 小時 +$500',
            desc1h: '逾時未滿 1 小時，以 1 小時計價；逾時超過 1 小時，以 24 小時計價。',
            desc6h: '逾時未滿 1 小時，以 1 小時計價；逾時超過 6 小時，以 24 小時計價。',
            btnBook: '立即預訂',
            btnAdd: '加購',
            btnRules: '規範'
          },
          badges: {
            auto: '自排',
            canvas: '帆布',
            ton5: '5噸',
            acc: '配件'
          },
          chips: {
            auto: '自排',
            frontCam: '前行車紀錄器',
            rearCam: '後倒車顯影',
            dualCam: '前/後行車紀錄',
            dashcam: '行車記錄器',
            tailLift: '升降尾門',
            cruise: '定速系統',
            canvas5: '五面開帆布',
            visionAssist: '視野輔助系統',
            antiUnderrun: '防捲入裝置',
            singleGate: '單尾門',
            longDualGate: '升降加長雙折尾門'
          },
          cards: {
            transAT: '自排 / AT',
            delicaVan: { name: 'Mitsubishi DELICA 廂車', trans: '自排' },
            veryca: { name: '中華菱利' },
            delica: { name: '中華得利卡' },
            delica271: { name: '中華得利卡 2.71T' },
            hino300: { name: 'HINO 300 5噸14呎', trans: '<自排/AT><六期環保>' },
            porter: { name: '現代 小霸王' },
            trolley: {
              name: '配件：手推車',
              desc: '圖片僅供參考，顏色樣式請依現場實際租借為主。'
            }
          },
          terms: {
            title: '租賃規範 (重點摘要)',
            li1: '價目以新台幣計價，車況/配備以現場實車為準；部分車款之超時計價門檻不同，請以各車款卡片內說明為準。',
            li2: '逾時未滿 1 小時以 1 小時計價；逾時超過 6 小時通常以 24 小時計價（若該車款標示為「超過 1 小時」則依該車款規則）。',
            li3: '常見超時加價（僅供參考）：$250～$400/時，實際依車款卡片標示及現場契約。',
            li4: '若需加購配件（如手推車、帆布、升降尾門使用等）或長租報價，請於預約時註明。',
            li5: '取還車流程、保險/押金與事故處理方式依合約與現場人員說明執行。',
            ctaTitle: '需要協助或立即預約？',
            ctaDesc: '告訴我們您的載重、尺寸需求與搬運環境，我們將為您快速媒合最適合的車款。',
            ctaBtn: '聯絡我們'
          }
        },

        // 聯絡我們頁面
        contact: {
          hero: {
            title: '與我們聯繫',
            subtitle: '我們很樂意聽見您的聲音，歡迎透過以下方式與我們聯繫。'
          },
          info: {
            phone: {
              title: '客服專線',
              hours: '營業時間：09:00 - 18:00'
            },
            email: {
              title: '電子郵件'
            },
            line: {
              title: 'LINE 官方帳號',
              service: '快速預約服務'
            },
            address: {
              title: '公司地址',
              detail: '台中市豐原區豐原大道七段66號'
            },
            website: {
              title: '線上訂車系統',
              available: '24小時線上預約'
            }
          },
          form: {
            title: '傳送訊息給我們',
            subtitle: '有任何問題或建議，請填寫右方表單，我們的客服團隊將會盡快回覆您。',
            name: '您的姓名',
            email: '電子郵件',
            phone: '聯絡電話',
            service: {
              label: '服務類型',
              placeholder: '請選擇服務類型',
              airport: '機場接送',
              tour: '旅遊包車',
              rv: '露營車出租',
              truck: '貨車出租',
              other: '其他諮詢'
            },
            subject: '主旨',
            message: {
              label: '訊息內容',
              placeholder: '請詳細描述您的需求，包含日期、時間、地點等資訊'
            },
            submit: '確認送出'
          }
        },

        // 交通接送車型介紹頁面
        'vehicles-page': {
          hero: {
            title: '頂級車隊陣容',
            subtitle: '頂級車隊陣容，滿足您所有的交通需求。從豪華保母車到商務轎車，我們提供最舒適、安全的交通服務。'
          },
          tab: {
            exterior: '外觀',
            interior: '內裝'
          },
          'features-title': '車輛特色',
          spec: {
            capacity: '乘載人數',
            size: '車身尺寸',
            ac: '空調系統',
            luggage: '行李空間',
            safety: '安全配備',
            seating: '座椅配置',
            route: '適用路線'
          },
          // Vehicle 1: VW Crafter 2022
          v1: {
            'img-ext': '展示豪華保母車外觀設計',
            'img-int': '展示頭等艙豪華內裝空間',
            category: '頂級豪華',
            name: '豪華保母車 Volkswagen Crafter 2022',
            slogan: '陸地頭等艙豪華享受',
            'capacity-val': '8人 (含行李)',
            'ac-val': '獨立後座冷氣',
            'f1-title': '超大空間',
            'f1-desc': '後車廂空間達3,201-4,051mm，連身高190cm成人都可輕鬆站立行走',
            'f2-title': '智能座椅系統',
            'f2-desc': '鋁合金滑軌地板，6張快拆獨立座椅可靈活調整',
            'f3-title': '全景式窗戶',
            'f3-desc': '兩側大型固定窗提供乘客絕佳觀景視野',
            'f4-title': '車艙收納',
            'f4-desc': '天花板收納空間設計，方便存放個人物品'
          },
          // Vehicle 2: VW Crafter 2015
          v2: {
            'img-ext': '明星保母車高級外觀設計',
            'img-int': '9人座豪華座椅與寬敞行李空間',
            category: '高級首選',
            name: '豪華保母車 Volkswagen Crafter 2015',
            slogan: '移動式豪華頭等艙',
            'capacity-val': '8人 (含行李)',
            'luggage-val': '超大行李置放空間',
            features: '明星保母車特色',
            desc: '明星保母車高級首選，Crafter擁有無與倫比的乘客艙空間，提供舒適的9人座配置。已成為明星保母車、高級遊覽車的首選車款。除了9人座配置，更擁有超大行李空間，輕鬆容納所有乘客的大型行李。'
          },
          // Vehicle 3: VW T6
          v3: {
            'img-ext': '包車首選頂級車種外觀',
            'img-int': '寬敞明亮座艙與頂級安全配備',
            category: '包車首選',
            name: 'Volkswagen T6',
            slogan: '包車首選頂級車種',
            'capacity-val': '7人',
            'safety-val': '全頂級安全系統',
            'safety-title': '安全配備',
            s1: '電子行車穩定系統',
            s2: '防鎖死煞車系統',
            s3: '電子煞車力道分配系統',
            s4: '電子防滑差速器',
            s5: '加速循跡控制系統',
            s6: '減速循跡控制系統',
            desc: '寬敞、明亮的福斯T6座艙，配載全最頂級的安全配備，讓每一趟旅程都安全舒適。'
          },
          // Vehicle 4: Toyota Granvia
          v4: {
            'img-ext': '禮遇不凡的豪華外觀設計',
            'img-int': 'Captain豪華皮質座椅與舒適懸吊',
            category: '禮遇不凡',
            name: 'Toyota Granvia',
            slogan: '禮遇不凡的豪華體驗',
            'capacity-val': '5人 (含行李)',
            'seating-val': 'Captain豪華皮質座椅',
            'cabin-title': '豪華座艙',
            desc: '為滿足急速成長的高品質旅遊需求，Granvia全車系標配後座第1、2排Captain豪華皮質座椅，獨立的座椅與扶手讓乘客擁有個人專屬的乘坐空間，賦予如家一般自在、舒適的安全感，降低長時間乘車的負擔與疲勞。',
            'suspension-title': '前麥花臣後四連桿懸吊',
            'suspension-desc': '有效減緩來自路面的震動，帶給後座乘客舒適的乘坐體驗'
          },
          // Vehicle 5: IVECO Medium Bus
          v5: {
            'img-ext': '歐系IVECO中型客車專業外觀',
            'img-int': '豪華三排大座椅與專業配備',
            category: '山區專用',
            name: '歐系 IVECO 中型客車',
            slogan: '豪華寬敞的舒適乘坐體驗',
            'capacity-val': '23人 (含專業司機)',
            'route-val': '特定山區路線',
            'equip-title': '專業配備',
            'f1-title': '豪華三排大座椅',
            'f1-desc': '寬敞舒適的乘坐空間',
            'f2-title': '氣壓式懸吊系統',
            'f2-desc': '提供更穩定舒適的行駛體驗',
            'f3-title': '油壓減速器',
            'f3-desc': '避免山區煞車溫度過高，確保安全',
            'route-title': '特定路線服務',
            r1: '司馬庫斯',
            r2: '大雪山',
            r3: '嘉義梅山',
            r4: '明池森林遊樂區'
          },
          // Vehicle 6: Mercedes V250D
          v6: {
            'img-ext': '豪華舒適的選擇',
            'img-int': 'M-Benz V-Class V250d',
            category: '舒適奢華',
            name: 'Mercedes V250D',
            slogan: '新時代的智慧奢華行車體驗',
            'capacity-val': '6人 (含專業司機)',
            'luggage-val': '4件 (27吋)',
            'luxury-title': 'Maybach 級奢華配備',
            desc: 'M-BENZ V-CLASS V250D 是一款豪華六人座廂型車，擁有寬敞舒適的內裝與高質感配備，非常適合商務接送與家庭旅遊使用。',
            l1: '頂級航太座椅',
            l2: '娛樂系統',
            l3: '全景式電動天窗',
            l4: 'Burmester 3D環繞音響',
            l5: '電動門',
            l6: '室內環景照明系統'
          },
          // Vehicle 7: Toyota Camry Hybrid
          v7: {
            'img-ext': '雅致舒適的高級房車外觀',
            'img-int': 'Toyota Safety Sense 2.0智能內裝',
            category: '環保節能',
            name: 'Toyota Camry Hybrid',
            slogan: '雅致舒適的高級房車',
            'capacity-val': '3人 (含專業司機)',
            'luggage-val': '2件 (27吋)',
            'tech-title': 'Toyota Safety Sense 2.0',
            desc: '升級「Toyota Safety Sense 2.0智動駕駛輔助系統」，全車最高搭載34項主、被動安全防護系統，提供駕駛與乘客更完整的安全防護。',
            t1: 'AHB智慧型遠光燈自動切換',
            t2: 'PCS預警式防護系統',
            t3: '緊急閃避轉向輔助',
            t4: 'ACC全速域主動式車距維持',
            t5: 'LTA車道循跡輔助系統',
            t6: 'Stop & Go功能'
          },
          notice: {
            title: '重要提醒',
            content: '以上車輛內裝僅供參考，實際內裝以現場車輛為主。我們保證提供的每台車輛都經過嚴格檢查，確保安全與舒適。'
          },
          cta: {
            title: '立即預約專屬用車',
            subtitle: '專業司機、頂級車輛、貼心服務，讓每趟旅程都成為美好回憶',
            book: '線上預約',
            call: '立即來電'
          }
        },

        // 航班查詢頁面
        flight: {
          title: '✈️ 航班資訊查詢',
          subtitle: '輸入航班號碼，快速查詢航班資訊並預約機場接送',
          input: {
            placeholder: '例如：BR123, CI001, EVA001'
          },
          search: '查詢航班',
          quickLinks: '快速查詢：',
          tpe: '桃園機場',
          result: {
            departure: '起飛時間',
            arrival: '抵達時間',
            terminal: '航廈',
            airline: '航空公司'
          },
          useInfo: '使用此航班資訊預約接送',
          notice: {
            title: '提示：',
            content: '查詢到航班資訊後，點擊「使用此航班資訊預約接送」按鈕，系統將自動跳轉至預約表單並填入航班資訊，您只需補充姓名、聯絡方式等基本資料即可完成預約。'
          }
        },

        // 服務條款頁面
        terms: {
          title: '服務條款',
          intro: '當您在線上訂車點選「同意」，表示已同意遵守「服務條款」及「隱私權政策」，為確保您的權益，請詳閱以下服務條款。',
          disclaimerLabel: '重要聲明：',
          disclaimerText: '如訂車人非乘客本人，訂車人將居於代理人地位，亦即有義務充分告知乘客本人各行程訂車須知與限制約定，在預約完成後其法律效力及於乘客本人，本公司不接受事後乘客本人以不知或未瞭解等事由做為抗辯理由。',
          s1: { title: '一、網路訂車付款方式', p1: '本系統為24小時全天開放，付款方式分為「乘車時付現金給司機」及「信用卡付款(預約前付費)」。' },
          s2: { title: '二、送機乘車', p1: '乘車地點依網頁上所填寫的地址為準，司機會在預約時間前10分鐘抵達地址(如有加點以第一點為準)，司機會依照約的時間等候乘客30分鐘，如果30分鐘後仍未連繫上乘客，司機會先行離開，如果仍需要服務，請聯繫客服。', note: '※ 如未能於預約乘車時間前與訂車人取得連繫者，本公司有權取消此次訂車服務！' },
          s3: { title: '三、接機乘車', p1: '乘車地點依網頁上所填寫機場之入境候車處為準，司機會依照約的時間等候乘客30分鐘，如果30分鐘後仍未連繫上乘客，司機會先行離開，如果仍需要服務，請聯繫客服。', note: '※ 如未能於乘車前與訂車人取得連繫者，本公司有權取消此次訂車服務！' },
          s4: { title: '四、點對點接送服務', p1: '乘車地點依網頁上所填寫的地址為準，司機會在預約時間前10分鐘抵達地址(如有加點以第一點為準)，司機會依照約的時間等候乘客30分鐘，如果30分鐘後仍未連繫上乘客，司機會先行離開，如果仍需要服務，請聯繫客服。', note: '※ 如未能於乘車前與訂車人取得連繫者，本公司有權取消此次訂車服務！' },
          s5: { title: '五、包車或特殊規格車種需求', p1: '如有包車或特殊規格車種需求請致電本公司會有專員服務。' },
          s6: {
            title: '六、更改訂車資料',
            p1: '訂單成立後無法自行更改時間，如欲更改請聯繫客服中心修改資料。',
            li1: '變更事宜，至遲應於乘車時間48小時前完成變更。',
            li2: '變更資料為「人數增加」或「行李箱數量增加」原車型無法承載，需升級更大的車款。',
            li3: '如為信用卡付款之訂單在辦理變更資料後，其差額補收及退還方式：',
            li3a: '訂單變更後之總車資低於原車資時，車資差額將退回原付款之信用卡帳戶。',
            li3b: '訂單變更後之總車資高於原車資時，車資款差額將於乘車時以現金收取費用。',
            note: '※ 信用卡退費作業流程需 2-3 個工作天（扣除假日期間）'
          },
          s7: {
            title: '七、乘車時需遵守及配合下列事項',
            li1: '車輛行駛時乘客應依「汽車駕駛人及乘客繫安全帶實施及宣導辦法」規定使用安全帶。',
            li2: '車輛行駛時乘客應依「小型車附載幼童安全乘坐實施及宣導辦法」規定使用嬰兒座椅。'
          },
          s8: { title: '八、取消訂車', p1: '需於預約乘車服務時間前48小時取消訂車，請利用本公司聯繫窗口，聯繫客服中心辦理取消作業，不需任何手續費。' },
          s9: { title: '九、會員帳號及密碼', p1: '凡經本公司同意成為本訂車平台會員者，均可自行建立之一組帳號及密碼，每一個人會員僅得申請一組帳號及密碼。' },
          s10: { title: '十、會員資料之提供', p1: '您同意提供並維持正確、精確、最新及完整的個人資料，若您提供任何錯誤、不實、過時或不完整的資料，或者本公司有合理理由懷疑個人基本資料為錯誤、不實、過時或不完整，本公司有權終止您的帳號並暫停本服務，並拒絕您於現在和未來使用本服務之全部或一部分。' },
          s11: { title: '十一、會員規範之修改', p1: '本公司保留隨時修改本會員規範之權利，將於修改會員規範時，於本網站首頁公告之，不另作會員個別通知。如果會員不同意修改的內容，請勿繼續使用本網站服務。如會員繼續使用本網站服務，即視為會員已同意接受修改後之會員規範。預約完成後即為本公司之基礎會員，如須方便查詢紀錄等服務須註冊為註冊會員，方可完整體驗會員服務之便利性。' },
          s12: {
            title: '十二、服務之停止',
            p1: '於發生下列情形之一時，本公司有權停止或中斷提供服務：',
            li1: '乘車人數增加，並超過可乘載人數(超載)，為了確保司機跟乘客安全，違反法規情況下，司機有權拒載，並連繫公司取消訂單。',
            li2: '對本訂車平台之電子通信設備進行必要之保養及施工時。',
            li3: '由於天災等不可抗力之因素致使無法提供服務時。',
            li4: '會員應了解並同意，本公司雖盡力維持本訂車平台之正常運作，但仍可能因故導致全部或一部分之系統中斷、暫時無法使用、遲延、資料傳輸或儲存上之錯誤、或遭第三人侵入系統篡改或偽造變造資料等，會員不得因此要求任何補償或賠償。',
            li5: '因訂單資料不正確，導致無法連繫訂車人或乘客時，不得因此要求任何補償或賠償。'
          },
          s13: { title: '十三、風險承擔', p1: '會員同意使用本訂車平台各項服務係基於會員的個人意願，並同意自負風險。' },
          s14: { title: '十四、保管及通知義務', p1: '會員有義務妥善保管在本訂車平台之帳號與密碼，並為使用該帳號與密碼登入系統後所進行負責。為維護會員自身權益，請勿將帳號與密碼洩露或提供予第三之一切活動人知悉，或出借或轉讓他人使用。若會員發現帳號或密碼遭人非法使用或有任何異常破壞使用安全之情形時，應立即通知本公司。' },
          s15: {
            title: '十五、會員資料保護',
            p1: '會員所登錄或留存之個人資料，除下列情況外，同意本公司在未獲得會員同意前，不對外揭露會員之姓名、地址、電子郵件地址及其他依法受保護之個人資料：',
            li1: '基於法律之規定。',
            li2: '受司法機關或其他有權機關基於法定程序之要求。',
            li3: '為保障本公司之財產及權益。',
            li4: '為維護其他會員或第三人之人身安全所採取之必要措施。'
          },
          s16: { title: '十六、會員資料之使用', p1: '會員登錄留存之資料，本公司得於前條【會員資料保護】之前提下，於合理範圍內使用相關會員資料、或為其他合法之使用。' },
          s17: { title: '十七、賠償責任限制', p1: '本公司對於會員使用各項服務、或無法使用各項服務所產生之任何直接、間接、衍生、或特別損害，不負任何賠償責任。若會員使用之服務係有對價者，本公司於會員所付之對價範圍內，負賠償責任，惟依法不得限制賠償責任者，則該限制規定不予適用。' },
          s18: { title: '十八、連結', p1: '在網站或所有服務相關網頁上所提供之所有連結，可能連結到其他個人、公司或組織之網站，提供該等連結之目的，僅係為便利會員自行搜集或取得資訊，本公司對於被連結之該等個人、公司或組織之網站上所提供之產品、服務或資訊，既不擔保其真實性、完整性、即時性或可信度，該等個人、公司或組織亦不因此而當然與本網站有任何僱佣、委任、代理、合夥或其他類似之關係。' },
          s19: { title: '十九、個別條款之效力', p1: '本同意書所定之任何會員條款之全部或一部分無效時，不影響其他條款之效力。' },
          general: {
            title: '一般聲明',
            p1: '利盟小客車租賃有限公司保留隨時修改本條款的權利，修改後的條款將公佈在本網站上，不另外個別通知。如果您繼續在本網站進行交易，就表示您已經了解、並同意遵守修改後的約定條款。',
            p2: '我們可能不定時更改我們的全部或部分的服務，及有權修改這些條款及細則，並保留權利在我們的網站發佈已修訂的條款及細則。如您繼續取用或使用我們的服務，即表示您確認您同意已修訂的使用條款。'
          }
        },

        // 隱私權政策頁面
        privacy: {
          title: '隱私權政策',
          intro: '為保護您的隱私權，請您詳細閱讀以下有關利盟小客車租賃有限公司之「隱私權政策」，請注意本《隱私權政策》將不定時變更。我們不會在未經您同意的情況下，削減本《隱私權政策》賦予您的權利，並且會隨時在利盟小客車租賃有限公司登載最新版本的《隱私權政策》，提供您隨時查閱。',
          s1: {
            title: '一、個人資料蒐集、處理、利用及修改',
            h1: '1. 個人資料之蒐集與目的',
            p1: '在您下載使用利盟小客車租賃有限公司相關服務時，軟體系統將依您所要求的服務內容，擷取提供該等服務所必須蒐集之可供辨識個人之資料，倘若您不同意提供上述個人資料，請勿繼續使用利盟小客車租賃有限公司服務。',
            h2: '2. 個人資料之處理及利用',
            p2: '當系統擷取您的個人資料時起至您要求刪除時止，您的個人資料會被我們蒐集、並安全地集體儲存在利盟小客車租賃有限公司資料庫系統中，供軟體系統使用、處理，用以進行科技管理、資(通)訊業務與資料庫管理。利盟小客車租賃有限公司亦可能將個人資料與其他資料合併，用以提供並改進或開發我們的服務、內容及廣告。舉例而言，我們會將您的個人資料作為以下之處理及利用：',
            li1: '利盟小客車租賃有限公司為服務營運與管理之需求，使用您的個人資料，例如：稽核、資料分析及研究等，以改進利盟小客車租賃有限公司之服務及客戶溝通，通知您有關利盟小客車租賃有限公司軟體系統最新服務公告以及最新訊息。',
            li2: '協助我們開發、交付及改進我們的服務、內容及廣告。',
            li3: '傳送重要通知，例如有關重大訊息或使用條款或政策修改之通知，但這並不代表我們因此有將各種訊息逐一通知您的義務。',
            h3: '3. 個人資料之修改',
            p3: '您可隨時修改個人利盟小客車租賃有限公司帳號資料，但不得假冒他人，或冒用他人名義。',
            h4: '4. 個人資料之刪除',
            p4: '您可隨時要求刪除您的帳號及內含的個人資料，在您要求刪除帳號及個人資訊後，依系統運作流程經過一段時間才會從伺服器中完全刪除，而我們的備份系統為避免利用利盟小客車租賃有限公司進行詐騙或違法行為將保留其檔案備份。',
            h5: '5. 您得以書面主張下列權利',
            r1: '查詢或請求閱覽。',
            r2: '請求製給複製本。',
            r3: '請求補充或更正。',
            r4: '請求停止蒐集、處理或利用。',
            r5: '請求刪除。'
          },
          s2: {
            title: '二、個人資訊的揭露',
            p1: '除了下述情況，或依據相關法律或政府機構之命令外，在未獲得您的同意之前，利盟小客車租賃有限公司不會向任何第三人販賣、出租、交易或轉讓您所提供的個人資料、流量資料或通訊內容：',
            li1: '任何您自願在個人資料中公開，在聊天室、討論區中透露、張貼的資訊或評論，將有可能被他人轉貼或使用。',
            li2: '利盟小客車租賃有限公司依法律規定或為主張權利或對任何指控提出抗辯、為保護利盟小客車租賃有限公司的利益、打擊詐欺、執行我們的政策、保護第三人的合法權利、財產或為安全需要而揭露您的個人資料。',
            li3: '為了向您提供您所要求的利盟小客車租賃有限公司服務，利盟小客車租賃有限公司會依實際狀況，與利盟小客車租賃有限公司之關係企業或合作廠商分享您的個人資料與流量資訊，利盟小客車租賃有限公司將要求其關係企業或合作廠商遵守相關法律，並採取適當的措施來保護您的個人資料與流量資訊，但利盟小客車租賃有限公司並不因此為關係企業或合作廠商之行為承擔法律責任。',
            li4: '利盟小客車租賃有限公司之服務可能顯示合作廠商之品牌，若您註冊或使用該合作廠商之服務時，您同意讓利盟小客車租賃有限公司與合作廠商使用您的個人資料。',
            li5: '在取得您同意之下，利盟小客車租賃有限公司得使用您在利盟小客車租賃有限公司所持有的帳號中所有活動之詳細資訊，包括但不限於流量資訊、任何通訊及交易之詳細資料。您可以隨時撤回同意。',
            li6: '若日後利盟小客車租賃有限公司轉換經營者，被第三人收購或合併，利盟小客車租賃有限公司將依法移交您的個人資料，倘若因此適用不同隱私權政策者，利盟小客車租賃有限公司將事先通知您。'
          },
          s3: {
            title: '三、聯絡與溝通',
            li1: '利盟小客車租賃有限公司有時會要求您提供有關使用經驗的資訊，這些資訊將用於衡量與改善品質。您在任何時候都沒有提供上述資料的義務。',
            li2: '凡是在利盟小客車租賃有限公司透過回饋意見表或調查而主動送出的任何及全部資訊，將會被用來審查所回饋的意見和改善利盟小客車租賃有限公司軟體及系統。',
            li3: '利盟小客車租賃有限公司可能會針對服務問題與您聯絡，傳送相關訊息。利盟小客車租賃有限公司得以利盟小客車租賃有限公司軟體或簡訊進行通知，使您知悉關於使用利盟小客車租賃有限公司軟體、系統的服務公告、管理訊息、最終求償資訊，包括但不限於侵犯第三方權利的侵權求償。您不能選擇拒絕接受上述訊息。',
            li4: '利盟小客車租賃有限公司可能以利盟小客車租賃有限公司軟體或簡訊，通知您有關利盟小客車租賃有限公司服務最新訊息，或是其他利盟小客車租賃有限公司相關資訊。若您不願意接受上述訊息，請告知我們。',
            li5: '如果您註冊或使用利盟小客車租賃有限公司的聯名品牌服務，您收到的電子郵件或簡訊，可能由我們的合作夥伴廠商以利盟小客車租賃有限公司的名義發出。'
          },
          s4: {
            title: '四、聯繫我們',
            p1: '如果您有任何關於隱私權政策的問題，請隨時利用利盟小客車租賃有限公司網站系統或撥打公司電話將意見回饋給我們；公司連絡電話:+886-4-25208777。'
          }
        },

        // 分頁標題
        pageTitle: {
          home: '利盟租車 – 機場接送 | 露營車出租 | 貨車出租',
          rv: '露營車出租 - 開啟您的自由旅程 | 利盟租車',
          truck: '貨車出租與價目 | 利盟租車',
          vehicles: '交通接送車型介紹 | 利盟租車',
          contact: '聯絡我們 | 利盟租車',
          flight: '航班查詢 | 利盟租車',
          faq: '常見問答 | 利盟租車',
          truckRules: '貨車出租規範 | 利盟租車',
          rvRules: '露營車出租規範 | 利盟租車',
          terms: '服務條款 | 利盟租車',
          privacy: '隱私權政策 | 利盟租車',
          thankYou: '訊息已送出 | 利盟租車'
        },

        // 常見問答頁面
        faqPage: {
          title: '常見問答',
          subtitle: '關於我們的服務，您可能會有的疑問。',
          q1: {
            q: '小客車租賃暨附帶駕駛使用服務規範為何？',
            a1: '「利盟小客車租賃有限公司」的客戶，同意其訂車行為以「利盟小客車租賃有限公司」所示之線上訂車資料為準，如有任何糾紛產生，以該線上訂車資料為認定標準。',
            a2: '欲在線上訂車的客戶，須遵守「利盟小客車租賃有限公司」各項交易規定並同意遵守下列內容所示之約定。客戶資料如有變更時（如地址、電話），應即刻更正其所留存的資料，並不得以資料不符為理由，否認其訂車行為或拒絕付款。',
            a3: '本內容如有調整時，雙方同意遵守調整後之約定。如果您不同意「利盟小客車租賃有限公司」的內容，請勿繼續使用線上訂車系統服務。如果您繼續使用線上訂車系統服務，則表示您同意並接受本系統之任何修改。'
          },
          q2: { q: '可以提前多久預訂？', a: '出發前48小時的任何時間皆可訂車。' },
          q3: { q: '如何取消已預定？', a: '請在出發前48小時前來電至 04-25208777 由專人為您取消預訂。' },
          q4: { q: '目前的預訂方式', a: '可由本公司客服報價後取得匯款資訊或專屬付款連結使用信用卡結帳。' },
          q5: { q: '取消預定的費用是多少?', a: '無需任何費用，我們提供全額退款。然而您必須在出發前48小時前取消，若超過該指定時間，將不提供任何退費。若為天災因素可享全額退款。' },
          q6: {
            q: '可以攜帶多少行李?',
            a1: '確切行李攜帶數量與車型選擇相關，請試著選擇不同的車型達到行李放置數量的需求。若攜帶行李箱時，尺寸以28吋以下為主。如有特殊的需求，請在預訂之前與我們聯繫。',
            a2: '請注意：如果您有攜帶折疊式嬰兒車或折疊式輪椅或其他特殊需求，請在預訂之前與我們聯繫，以確保車輛的行李擺放空間符合您的需要。'
          },
          q7: { q: '行李如果在接送過程中的損壞怎麼辦?', a: '行李由您自行保管的，本公司僅協助安置但不負理賠的責任，除非該行李之損壞或遺失是由於本公司人員的疏失所造成。' },
          q8: { q: '選擇人數時，嬰兒也算在內嗎?', a: '12歲以下孩童皆算在內，並且依據法規必須選擇兒童安全座椅。' },
          q9: {
            q: '司機的等待時間?',
            a1: '司機等待時間為預約時間後30分鐘內，若您需更多時間請聯繫客服中心。',
            a2Label: '送機：',
            a2: '等候 15 分鐘以半小時計費，等候超過 30 分鐘未滿一小時者則以一小時計費。逾時費用：八人座車 1H/400 元，四人座車 1H/300 元。',
            a3Label: '接機：',
            a3: '駕駛依訂車人指定時間接機最長等候時間為 90 分鐘；經向訂車人確認後，駕駛人員得離開，「利盟小客車租賃有限公司」並將依約向訂車人請領該次約定之款項。',
            a4: '如臨時更換地點，請與本公司聯繫，將依更換後的地點重新計費。',
            a5: '如司機遲到，煩請立即來電通知客服 04-25208777，我們會立即為您重新派車，或協助您解決問題。'
          },
          q10: { q: '跟一般叫車服務有什麼不一樣?', a: '用車前48小時預約制，不提供當日、前日預約以及機場接送服務依據航班起降時間為準，計算超時費用。' }
        },

        // 貨車出租規範頁面
        truckRules: {
          title: '貨車出租規範',
          s1: {
            title: '承租人資格及證件說明',
            li1: '承租人須年滿18歲，取車需出示中華民國身分證及有效駕照，並以信用卡、現金付款。',
            li2: '本國國民：身分證、駕照。',
            li3: '非本國國民：',
            li3a: '入境30天內還車：護照、互惠國有效國際駕照、原國駕照、信用卡。',
            li3aLink: '查詢互惠國',
            li3b: '無法於30天內還車：護照、國際駕照簽證或台灣本國駕照、信用卡。'
          },
          s2: {
            title: '平假日定義',
            li1: '平日：週一至週四',
            li2: '假日：週五至週日、國定假日及前一日'
          },
          s3: {
            title: '租車內容說明',
            li1: '日租金：24小時制。逾時歸還：每小時收訂價1/10日租金，逾6小時以一日租金計算。如需續租請提前通知本公司。',
            li2: '日租限行：400KM，超過部分每KM加收$10。',
            li3: '道路通行費：由遠通電收計算還車時結算。',
            li4: '保險：僅提供強制險，建議可另行投保責任險。'
          },
          s4: {
            title: '承租人責任與義務',
            li1: '承租期間產生之停車費、交通罰單、損失等自行負責。',
            li2: '須善良管理車輛，若有瑕疵請即時告知，行駛超過40KM或1小時仍計算日租金。'
          },
          s5: {
            title: '預約訂車',
            li1Prefix: '官方LINE ',
            li1Suffix: ' 或電子表單預約，客服確認車款＋付訂金30%才算預約成功。',
            li2: '更改取車日：請10天前電話聯繫，可更改1次，三個月內有效。',
            li3: '更改訂車人資料：請10天前聯絡利盟客服。',
            li4: '取消：須依定型化契約規範辦理。'
          },
          s6: {
            title: '取消訂單手續費說明',
            th1: '取消時點',
            th2: '退還訂金',
            r1a: '當日取消/未通知', r1b: '不退訂金',
            r2a: '取車日前1日內', r2b: '退20%',
            r3a: '2-3日前', r3b: '退30%',
            r4a: '4-6日前', r4b: '退40%',
            r5a: '7-9日前', r5b: '退50%',
            r6a: '10日前(含)', r6b: '退100%',
            fee: '取消時，需自行負擔退款手續費：匯費+行政費共100元，刷卡退費3%。'
          },
          s7: {
            title: '取車與還車',
            li1: '取車：繳交身分證與駕照辦理簽約，由服務人員說明車況、陪同檢查外觀，繳交押金10,000元始可取車。',
            li2: '還車：還車時請保持車內整潔，否則酌收清潔費NT$2,000。車輛無損後全數退還押金。',
            note: '※ 未盡事宜依定型化契約為主'
          }
        },

        // 露營車出租規範頁面
        rvRules: {
          title: '露營車出租規範',
          subtitle: '詳細了解露營車租賃相關規範，確保您的租車體驗安心順利。',
          s1: {
            title: '承租人資格及證件說明',
            p1: '承租人須年滿18歲，取車時須出示中華民國身分證及個人有效駕照，並以信用卡、現金付款取車。承租人須備以下證明文件，始得承租車輛。',
            h1: '本國國民',
            li1: '身分證',
            li2: '駕照',
            h2: '非本國國民',
            h2a: '於入境 30 天內還車者，租車時須出示：',
            li3: '護照',
            li4: '互惠國所發有效之國際駕照',
            li5: '原國駕照',
            li6: '信用卡(有效期限六個月以上)',
            h2b: '無法於入境 30 天之內還車者，租車時須出示：',
            li7: '護照',
            li8: '國際駕照簽證或台灣本國駕照',
            li9: '信用卡(有效期限六個月以上)'
          },
          s2: {
            title: '平假日定義說明',
            h1: '假日定義',
            p1: '星期五六日，政府公告之國定假日及連續假日',
            h2: '平日定義',
            p2: '星期一至星期四'
          },
          s3: {
            title: '租車內容說明',
            h0: '日租金、行駛里程、道路通行費',
            h1: '日租金',
            p1: '日租金為24小時制，若逾時歸還，逾1小時以上者，每小時收取訂價十分之一日租金，逾6小時以上者，以一日(24H)租金計算。承租人如欲續租，敬請在約定還車時間前通知本公司(本公司保留是否續租之權利)，租金不含油料、保險、過路費、停車費等。',
            h2: '行駛里程',
            p2: '日租限行里程400KM，如有超過需加收1KM/新台幣10元。',
            h3: '道路通行費',
            p3: '短租車輛租約期間所產生之通行費，將由遠通電收計算於還車時收取費用。',
            h4: '保險',
            p4: '本公司之車輛均僅提供強制險，建議取車時另行投保責任保險，責任保險可以自行上網投保，明台產物、吉時保、富邦產險、新安東京海上。'
          },
          s4: {
            title: '承租人應負之責任及義務',
            li1: '承租期間衍生之停車費、交通罰鍰及交通違規導致之費用或車輛損失皆由承租人負擔。',
            li2: '承租人應盡善良管理人之義務使用及維護本車輛。',
            li3: '車輛若有瑕疵或操作不良時，請立即告知，行駛超過40KM或1小時後，將仍須負擔日租金。'
          },
          s5: {
            title: '預約訂車',
            p1: '預約訂車可透過本公司官方LINE: @limo86536170 或透過電子表單線上預約，經本公司客服人員確認車款後並支付租金總額30%訂金，始得預約成功並保留車輛。',
            h1: '變更取車日期',
            p2: '如欲更改取車日期，請於十天前與本公司客服人員電話(04-25208777)聯繫更改日期，更改之日期以三個月內指定日期有效(以一次更改為限、六個月內有效)。',
            h2: '變更訂車人資料',
            p3: '如欲更改訂車人或取車人資料請於十天前與利盟/RuTrip露營車客服人員電話聯繫更改人員資料(以一次更改為限、六個月內有效)。',
            h3: '取消租車',
            p4: '預訂後如欲取消租車，需提前聯繫利盟租車/RuTrip露營車客服人員，按行政院消費者保護處公布小客車租賃定型化契約範本等規定辦理。'
          },
          s6: {
            title: '取消訂單手續費收取說明',
            p1: '承租人未依約定時間取車，則依下表向承租人酌收營業損失費用。',
            h1: '取消交易須酌收營業損失：',
            th1: '取消時間',
            th2: '退還訂金比例',
            r1a: '於預定取車日當日或不通知取消', r1b: '不退還訂金',
            r2a: '於預定取車日前1日內取消(不含取車當日)', r2b: '退還訂金20%',
            r3a: '於預定取車日前2-3日前取消(不含取車當日)', r3b: '退還訂金30%',
            r4a: '於預定取車日前4-6日前取消(不含取車當日)', r4b: '退還訂金40%',
            r5a: '於預定取車日前7-9日前取消(不含取車當日)', r5b: '退還訂金50%',
            r6a: '於預定取車日10日前(含第10日)取消(不含取車當日)', r6b: '退還訂金100%',
            fee: '如欲取消訂單，需支付行政作業費與匯款手續費共100元以及刷卡退費手續費3%。'
          },
          s7: {
            title: '露營車取車',
            li1: '繳交身分證及有效駕駛執照由本公司辦理定型化契約簽訂手續。',
            li2: '由本公司服務人員說明車輛使用方式、注意事項，並陪同檢查車輛外觀有無受損，並繳交車輛押金新台幣10,000元後完成取車。'
          },
          s8: {
            title: '露營車還車',
            li1: '還車時請確認污水箱已清空、垃圾、廚餘妥當清理並確認車內環境乾淨整潔，如還車時未維持車內整潔，公司會依狀況酌收清潔費用新台幣 2,000 元。',
            li2: '押金於還車時，經檢查車輛無損後全數退還。',
            note: '※ 未盡事宜依定型化契約為主'
          }
        }
      },

      'en': {
        // Navigation
        nav: {
          home: 'Home',
          booking: 'Online Booking',
          truck: 'Truck Rental',
          rv: 'RV Rental',
          flight: 'Flight Search',
          contact: 'Contact Us',
          'book-now': 'Book Now'
        },

        // Hero Section
        hero: {
          title: 'Professional & Reliable Rental Services',
          subtitle: 'Airport transfers, chartered tours, RV & truck rentals. All your car rental needs met in one place.',
          cta: {
            booking: 'Quick Online Booking',
            services: 'View Our Services'
          }
        },

        // Info Bar
        info: {
          phone: 'Customer Service',
          hours: 'Business Hours',
          address: {
            title: 'Company Address',
            detail: 'No. 66, Sec. 7, Fengyuan Blvd., Fengyuan Dist., Taichung City'
          }
        },

        // USP Section
        usp: {
          reliable: {
            title: 'Safe & Reliable',
            desc: 'Experienced drivers with regularly maintained and cleaned vehicles for a worry-free trip.'
          },
          fast: {
            title: 'Fast Booking',
            desc: 'Instant online booking with prompt customer service response—saving you time and effort.'
          },
          legal: {
            title: 'Licensed Operation',
            desc: 'Legally insured with passenger liability coverage to protect every journey you take.'
          }
        },

        // Services Section
        services: {
          title: 'Our Services',
          subtitle: 'Whether for business travel, family trips, or cargo transport, Limo offers the best solution for you.'
        },
        service: {
          airport: {
            title: 'Airport Transfer',
            desc: 'Private transfer with punctual arrival for a comfortable, hassle-free ride.',
            cta: 'Book Now'
          },
          tour: {
            title: 'Chartered Tours',
            desc: 'Customized itineraries and flexible planning to explore Taiwan with ease.',
            cta: 'Online Booking'
          },
          rv: {
            title: 'RV Rental',
            desc: 'Travel with your home on wheels and enjoy unrestricted freedom.',
            cta: 'View RVs'
          },
          truck: {
            title: 'Truck Rental',
            desc: 'Your best partner for self-moving and cargo transportation.',
            cta: 'Learn More'
          }
        },

        // Vehicles Section
        vehicles: {
          title: 'Featured Vehicles',
          subtitle: 'We offer a diverse selection of high-quality vehicles to meet your various needs.',
          filter: {
            all: 'All',
            business: 'Business Transfer',
            rv: 'RV Camping',
            truck: 'Cargo Transport'
          },
          more: 'View More Vehicles'
        },
        vehicle: {
          granvia: {
            category: 'Luxury Business Choice',
            seats: '6–8 Passengers',
            use: 'Airport Transfer / Business Charter'
          },
          rv: {
            title: 'Campervan / RV',
            category: 'Outdoor Explorer',
            features: 'Double Beds | Parking AC | Mini Kitchen',
            use: 'Family Travel / Car Camping'
          },
          truck: {
            title: 'HINO 300 5-Ton Truck',
            category: 'Cargo Helper',
            capacity: 'Payload: ~5 tons',
            use: 'Self-Moving / Cargo Transport'
          },
          cta: {
            book: 'Online Booking',
            contact: 'Reserve Now',
            specs: 'View Specs',
            reserve: 'Online Booking',
            quick: 'Quick Reserve'
          }
        },

        // RV Rental Page
        rv: {
          hero: {
            title1: 'Start Your',
            title2: 'Freedom Journey',
            subtitle: 'Drive your home and explore every corner of Taiwan. Professionally equipped RVs make your journey full of possibilities. Perfect for family trips, couple travels, and friend adventures.',
            cta1: 'View Vehicles',
            cta2: 'Rental Terms'
          },
          features: {
            title: 'Why Choose Our RVs',
            subtitle: 'Professional equipment and thoughtful service for a worry-free journey',
            feature1: {
              title: 'Mobile Home',
              desc: 'Equipped with beds, air conditioning, and camping gear for a cozy journey.'
            },
            feature2: {
              title: 'Freedom Journey',
              desc: 'No hotel booking restrictions. Go wherever you want with your own itinerary.'
            },
            feature3: {
              title: 'Professional Maintenance',
              desc: 'Regular maintenance and inspections ensure vehicle safety for peace of mind.'
            }
          },
          vehicles: {
            title: 'Featured RV Fleet',
            subtitle: 'Every vehicle is your perfect adventure partner'
          },
          vehicle1: {
            name: 'A180 - Happy Edition',
            slogan: 'Cute design, fully equipped for mountains and coastlines!',
            type: 'Model: A180',
            mileage: 'Mileage: 400 km/day',
            deposit: 'Deposit: NT$ 10,000'
          },
          vehicle2: {
            name: 'CMC Veryca A180 - Easy Edition',
            slogan: 'Cute design, fully equipped for mountains and coastlines!',
            type: 'Model: CMC Veryca A180',
            mileage: 'Mileage: 400 km/day',
            deposit: 'Deposit: NT$ 10,000'
          },
          location: {
            title: 'Pickup Locations',
            taichung: 'Taichung Pickup:',
            taichung_address: 'No. 22, Ln. 131, Shenzhou Rd., Shengang Dist., Taichung City',
            search: '(Google Maps Search: Limo Car/Truck/Rutrip Rental Pickup Point)'
          },
          pricing: {
            title: 'Rental Pricing',
            weekday: 'Weekday Rate',
            weekend: 'Weekend Rate',
            per24h: '/24H (2 Days 1 Night)',
            weekday_note: 'Monday to Thursday',
            weekend_note: 'Friday, Saturday, Sunday, and Public Holidays',
            overtime: 'Late Return Fee:',
            overtime_val: 'NT$ 400 / hour',
            overdue: 'Overdue Charge:',
            overdue_val: 'Under 1 hour charged as 1 hour; over 6 hours charged as 24 hours',
            insurance: 'Insurance:',
            insurance_val: 'Extra fee applies; compulsory insurance provided'
          },
          interior: {
            title: 'Interior & Equipment'
          },
          equipment: {
            title: 'Included Equipment',
            basic: 'Basic Equipment',
            power: 'Power System',
            lighting: 'Lighting System',
            camping: 'Camping Gear',
            items: {
              rack: 'Travellife Silent Roof Rack',
              awning: 'FIMMA Awning',
              bed_area: 'Flat Mid-Rear Bed & Living Area',
              sofa_bed: 'Bi-Fold Sofa Bed',
              battery: '12V 280Ah LiFePO4 Battery',
              charger: '50A LiFePO4 Battery Charger',
              inlet: 'Mains Power Inlet & Extension Cable',
              ac: 'Parking Air Conditioner',
              inverter: 'AC 110V 2000W Inverter',
              tesla_adapter: 'Tesla Destination Charger Adapter',
              panel: 'Multifunction Control Panel (USB-PD, Coulomb Meter, Master Switches)',
              interior_lights: 'Interior Lights × 6',
              tail_lights: 'Tailgate Lights × 2',
              ambient_lights: 'Ambient & Night Lights',
              multi_sockets: 'Multi-Sockets × 2 (AC 110V / USB / PD)',
              fridge: '15L Portable Car Refrigerator',
              lanterns: 'USB Vintage LED Camping Lanterns × 2',
              induction: 'AC 110V Induction Cooker × 1',
              cookware: 'Complete Cookware Set (Pots, Spatula, Ladles)',
              cups: 'Stainless Steel Cups × 4',
              sink_table: 'Tailgate External Table & Sink',
              faucet: 'Portable Water Bucket & Electric Faucet',
              table_chairs: 'Roll-Top Camping Table × 1 / High-Back Chairs × 2'
            }
          },
          actions: {
            book: 'Book Now',
            rules: 'View Rental Terms'
          },
          bottom_pricing: {
            title: 'Rental Pricing',
            subtitle: 'Transparent and reasonable rates with flexible rental plans',
            perday: '/ Day',
            card1: {
              title: 'Weekday Rental',
              desc: 'Monday to Thursday, ideal for weekday getaways',
              cta: 'Book Weekday'
            },
            card2: {
              title: 'Weekend Rental',
              desc: 'Friday to Sunday & Public Holidays',
              cta: 'Book Weekend'
            },
            card3: {
              title: 'Long-term Rental',
              desc: 'Discounted rates for multi-day rentals',
              cta: 'Contact Agent'
            }
          },
          specs: {
            title: 'Vehicle Specifications',
            model: 'Model:',
            mileage: 'Mileage:',
            deposit: 'Deposit:',
            passengers: 'Passengers:',
            beds: 'Beds:'
          }
        },

        // Steps Section
        steps: {
          title: 'Easy Booking in 3 Steps',
          subtitle: 'Simple and intuitive booking process to quickly complete your reservation.',
          step1: {
            title: 'Choose Your Location',
            desc: 'Select your desired pickup location and vehicle based on your needs.'
          },
          step2: {
            title: 'Fill in Details',
            desc: 'Enter date, time, location, and contact information.'
          },
          step3: {
            title: 'Confirm & Go',
            desc: 'Complete payment and submit your order. 24/7 service available.'
          },
          cta: 'Book Now'
        },

        // About Section
        about: {
          title: 'Since 1990,<br>Your Best Transportation Partner',
          quote: 'We always uphold the principle of "Customer First, Service First".',
          desc: 'Limo Car Rental provides comprehensive car services including rental, point-to-point transfer, and charter tours. As your transportation expert, we are committed to making every journey safer, more comfortable, and more convenient.',
          feature1: 'Transparent pricing with clear processes',
          feature2: 'New vehicles with clean and comfortable interiors',
          feature3: 'Dedicated service with fast communication'
        },

        // Testimonials Section
        testimonials: {
          title: 'Customer Reviews',
          subtitle: 'Your satisfaction is our greatest motivation.',
          item1: {
            quote: 'The driver was very kind and skilled, making us feel completely safe throughout the trip. The interior was spacious and the seats were comfortable. We will definitely choose Limo again!',
            author: '– Chih-Ming (Google Review)'
          },
          item2: {
            quote: 'First time using Limo\'s RV rental service—the vehicle was in great condition and fully equipped. The staff was professional and explained everything in detail beforehand, giving our family trip wonderful memories!',
            author: '– Mei-Hui (RV Rental Customer)'
          },
          item3: {
            quote: 'Rented a truck for moving—the vehicle was new and reasonably priced. The driver even proactively helped carry heavy items, exceeding our expectations. Highly recommended for anyone needing truck services!',
            author: '– Chien-Hua (Truck Rental Customer)'
          },
          item4: {
            quote: 'The airport transfer was punctual and comfortable. The driver knew the routes well and even recommended Taichung attractions. Transparent pricing with no hidden fees—a truly trustworthy service!',
            author: '– Ya-Wen (Airport Transfer Customer)'
          },
          item5: {
            quote: 'Chartered a vehicle for our company dinner—the Toyota Granvia was spacious and comfortable for everyone. The driver was polite and drove very smoothly. Great overall experience!',
            author: '– Yung-Feng (Corporate Charter Customer)'
          },
          item6: {
            quote: 'The online booking system is very convenient and customer service replies quickly. On the day of the trip, the driver arrived early with a friendly and professional attitude. Will keep using Limo\'s service!',
            author: '– Shu-Fen (LINE Customer Review)'
          }
        },

        // FAQ Section
        faq: {
          title: 'FAQ',
          q1: {
            question: 'How to make a reservation?',
            answer: 'You can click the "Book Now" button on our website to make an online reservation through our platform, or call our customer service hotline directly. Our staff will serve you promptly and arrange the vehicle.'
          },
          q2: {
            question: 'Do you provide invoices or receipts?',
            answer: 'Yes, we can issue receipts or unified invoices according to your needs. Please inform us and provide the header and tax ID number when making a reservation.'
          },
          q3: {
            question: 'Are there restrictions on pickup/drop-off locations?',
            answer: 'We provide transfer services throughout Taiwan, including airports, HSR stations, hotels, residences, and other designated locations. Fees are calculated based on your actual route.'
          }
        },

        // CTA Section
        cta: {
          title: 'Ready to Go?',
          subtitle: 'Leave the planning to us, just enjoy the journey.',
          consult: 'Online Inquiry',
          book: 'Book Now'
        },

        // News Section
        news: {
          title: 'Latest News',
          subtitle: 'Stay updated with Limo\'s latest information, promotions, and service announcements.'
        },

        // Footer
        footer: {
          company: 'Limo Car Rental Co., Ltd.',
          contact: {
            title: 'Contact Us',
            phone: 'Phone',
            fax: 'Fax',
            email: 'Email',
            hours: 'Business Hours'
          },
          explore: {
            title: 'Explore',
            booking: 'Online Booking',
            vehicles: 'Vehicle Introduction'
          },
          support: {
            title: 'Support',
            flight: 'Flight Search',
            contact: 'Contact Us',
            privacy: 'Privacy Policy',
            terms: 'Terms of Service'
          },
          quick: {
            title: 'Quick Actions',
            call: 'Call to Reserve',
            message: 'Online Message'
          },
          cta: {
            call: 'Call Now',
            contact: 'Contact Us'
          },
          copyright: 'Copyright © Limo Car Rental Co., Ltd.',
          meta: {
            privacy: 'Privacy Policy',
            terms: 'Terms of Service',
            top: 'Back to Top'
          }
        },

        // Mobile Sticky Bar
        sticky: {
          book: 'Quick Booking'
        },

        // RV Rental Page
        rv: {
          hero: {
            title1: 'Start Your',
            title2: 'Freedom Journey',
            subtitle: 'Drive your home and explore every corner of Taiwan. Professionally equipped RVs make your journey full of possibilities. Perfect for family trips, couple travels, and friend adventures.',
            cta1: 'View Vehicles',
            cta2: 'Rental Terms'
          },
          features: {
            title: 'Why Choose Our RVs',
            subtitle: 'Professional equipment and thoughtful service for a worry-free journey',
            feature1: {
              title: 'Mobile Home',
              desc: 'Equipped with beds, air conditioning, and camping gear for a cozy journey.'
            },
            feature2: {
              title: 'Freedom Journey',
              desc: 'No hotel booking restrictions. Go wherever you want with your own itinerary.'
            },
            feature3: {
              title: 'Professional Maintenance',
              desc: 'Regular maintenance and inspections ensure vehicle safety for peace of mind.'
            }
          },
          vehicles: {
            title: 'Featured RV Fleet',
            subtitle: 'Every vehicle is your perfect adventure partner'
          },
          vehicle1: {
            name: 'A180 - Happy Edition',
            slogan: 'Cute design, fully equipped for mountains and coastlines!',
            type: 'Model: A180',
            mileage: 'Mileage: 400 km/day',
            deposit: 'Deposit: NT$ 10,000'
          },
          vehicle2: {
            name: 'CMC Veryca A180 - Easy Edition',
            slogan: 'Cute design, fully equipped for mountains and coastlines!',
            type: 'Model: CMC Veryca A180',
            mileage: 'Mileage: 400 km/day',
            deposit: 'Deposit: NT$ 10,000'
          },
          location: {
            title: 'Pickup Locations',
            taichung: 'Taichung Pickup:',
            taichung_address: 'No. 22, Ln. 131, Shenzhou Rd., Shengang Dist., Taichung City',
            search: '(Google Maps Search: Limo Car/Truck/Rutrip Rental Pickup Point)'
          },
          pricing: {
            title: 'Rental Pricing',
            weekday: 'Weekday Rate',
            weekend: 'Weekend Rate',
            per24h: '/24H (2 Days 1 Night)',
            weekday_note: 'Monday to Thursday',
            weekend_note: 'Friday, Saturday, Sunday, and Public Holidays',
            overtime: 'Late Return Fee:',
            overtime_val: 'NT$ 400 / hour',
            overdue: 'Overdue Charge:',
            overdue_val: 'Under 1 hour charged as 1 hour; over 6 hours charged as 24 hours',
            insurance: 'Insurance:',
            insurance_val: 'Extra fee applies; compulsory insurance provided'
          },
          interior: {
            title: 'Interior & Equipment'
          },
          equipment: {
            title: 'Included Equipment',
            basic: 'Basic Equipment',
            power: 'Power System',
            lighting: 'Lighting System',
            camping: 'Camping Gear',
            items: {
              rack: 'Travellife Silent Roof Rack',
              awning: 'FIMMA Awning',
              bed_area: 'Flat Mid-Rear Bed & Living Area',
              sofa_bed: 'Bi-Fold Sofa Bed',
              battery: '12V 280Ah LiFePO4 Battery',
              charger: '50A LiFePO4 Battery Charger',
              inlet: 'Mains Power Inlet & Extension Cable',
              ac: 'Parking Air Conditioner',
              inverter: 'AC 110V 2000W Inverter',
              tesla_adapter: 'Tesla Destination Charger Adapter',
              panel: 'Multifunction Control Panel (USB-PD, Coulomb Meter, Master Switches)',
              interior_lights: 'Interior Lights × 6',
              tail_lights: 'Tailgate Lights × 2',
              ambient_lights: 'Ambient & Night Lights',
              multi_sockets: 'Multi-Sockets × 2 (AC 110V / USB / PD)',
              fridge: '15L Portable Car Refrigerator',
              lanterns: 'USB Vintage LED Camping Lanterns × 2',
              induction: 'AC 110V Induction Cooker × 1',
              cookware: 'Complete Cookware Set (Pots, Spatula, Ladles)',
              cups: 'Stainless Steel Cups × 4',
              sink_table: 'Tailgate External Table & Sink',
              faucet: 'Portable Water Bucket & Electric Faucet',
              table_chairs: 'Roll-Top Camping Table × 1 / High-Back Chairs × 2'
            }
          },
          actions: {
            book: 'Book Now',
            rules: 'View Rental Terms'
          },
          bottom_pricing: {
            title: 'Rental Pricing',
            subtitle: 'Transparent and reasonable rates with flexible rental plans',
            perday: '/ Day',
            card1: {
              title: 'Weekday Rental',
              desc: 'Monday to Thursday, ideal for weekday getaways',
              cta: 'Book Weekday'
            },
            card2: {
              title: 'Weekend Rental',
              desc: 'Friday to Sunday & Public Holidays',
              cta: 'Book Weekend'
            },
            card3: {
              title: 'Long-term Rental',
              desc: 'Discounted rates for multi-day rentals',
              cta: 'Contact Agent'
            }
          },
          specs: {
            title: 'Vehicle Specifications',
            model: 'Model:',
            mileage: 'Mileage:',
            deposit: 'Deposit:',
            passengers: 'Passengers:',
            beds: 'Beds:'
          }
        },

        // Truck Rental Page
        truck: {
          hero: {
            title: 'Professional Truck Rental Service',
            subtitle: 'Whether for bulk cargo transport, deliveries, temporary transfers, or short-term projects, we are ready to serve you. With various vans, cargo trucks, and 3.5T large trucks, flexible rental periods provide the most efficient solution for you.',
            cta1: 'View Vehicles & Pricing',
            cta2: 'Rental Terms'
          },
          pricing: {
            title: 'Vehicles & Pricing',
            subtitle: 'Note: All prices below are in NTD and subject to daily availability and on-site confirmation. Overtime rates follow each vehicle card\'s terms.',
            tabs: {
              all: 'All Vehicles',
              small: 'Van / Small',
              canvas: 'Pickup / Canvas',
              large: '3.5T / Large Truck',
              acc: 'Accessories'
            }
          },
          common: {
            period24: '/ 24H Rate',
            periodUse: '/ Trip',
            specsTitle: 'Key Specs',
            overtime250: 'Overtime +$250 / hr',
            overtime300: 'Overtime +$300 / hr',
            overtime500: 'Overtime +$500 / hr',
            desc1h: 'Under 1 hr overtime charged as 1 hr; over 1 hr charged as 24 hrs.',
            desc6h: 'Under 1 hr overtime charged as 1 hr; over 6 hrs charged as 24 hrs.',
            btnBook: 'Book Now',
            btnAdd: 'Add-on',
            btnRules: 'Terms'
          },
          badges: {
            auto: 'Auto',
            canvas: 'Canvas',
            ton5: '5 Ton',
            acc: 'Accessory'
          },
          chips: {
            auto: 'Auto',
            frontCam: 'Front Dashcam',
            rearCam: 'Rear Camera',
            dualCam: 'Front/Rear Dashcam',
            dashcam: 'Dashcam',
            tailLift: 'Hydraulic Tailgate',
            cruise: 'Cruise Control',
            canvas5: '5-Side Canvas',
            visionAssist: 'Blind-Spot Vision',
            antiUnderrun: 'Side Underrun Guard',
            singleGate: 'Single Tailgate',
            longDualGate: 'Extended Bi-Fold Tailgate'
          },
          cards: {
            transAT: 'Auto / AT',
            delicaVan: { name: 'Mitsubishi DELICA Van', trans: 'Auto' },
            veryca: { name: 'CMC Veryca' },
            delica: { name: 'CMC Delica' },
            delica271: { name: 'CMC Delica 2.71T' },
            hino300: { name: 'HINO 300 5-Ton 14ft', trans: '<AT><Euro 6>' },
            porter: { name: 'Hyundai Porter' },
            trolley: {
              name: 'Accessory: Hand Trolley',
              desc: 'Images are for reference only; actual color and style are subject to on-site availability.'
            }
          },
          terms: {
            title: 'Rental Terms (Key Summary)',
            li1: 'All prices are in NTD and subject to actual vehicle availability; overtime thresholds vary by vehicle, please refer to each card.',
            li2: 'Overtime under 1 hr is charged as 1 hr; over 6 hrs is generally charged as 24 hrs (unless marked as "over 1 hr" on the card).',
            li3: 'Typical overtime fee (for reference): $250–$400/hr, subject to vehicle card and on-site contract.',
            li4: 'Please specify in advance if you need add-on accessories (e.g., hand trolley, canvas, hydraulic tailgate) or long-term quotes.',
            li5: 'Pickup/return procedures, insurance/deposit, and incident handling follow the rental agreement and staff instructions.',
            ctaTitle: 'Need Assistance or Ready to Book?',
            ctaDesc: 'Tell us your payload, size requirements, and moving environment, and we will quickly match you with the best vehicle.',
            ctaBtn: 'Contact Us'
          }
        },

        // Contact Us Page
        contact: {
          hero: {
            title: 'Contact Us',
            subtitle: 'We\'d love to hear from you. Feel free to reach out through any of the following methods.'
          },
          info: {
            phone: {
              title: 'Customer Service',
              hours: 'Business Hours: 09:00 - 18:00'
            },
            email: {
              title: 'Email'
            },
            line: {
              title: 'LINE Official Account',
              service: 'Quick Booking Service'
            },
            address: {
              title: 'Address',
              detail: 'No. 66, Sec. 7, Fengyuan Ave., Fengyuan Dist., Taichung City'
            },
            website: {
              title: 'Online Booking System',
              available: '24/7 Online Reservations'
            }
          },
          form: {
            title: 'Send Us a Message',
            subtitle: 'If you have any questions or suggestions, please fill out the form and our customer service team will respond as soon as possible.',
            name: 'Your Name',
            email: 'Email',
            phone: 'Phone Number',
            service: {
              label: 'Service Type',
              placeholder: 'Please select service type',
              airport: 'Airport Transfer',
              tour: 'Charter Service',
              rv: 'RV Rental',
              truck: 'Truck Rental',
              other: 'Other Inquiry'
            },
            subject: 'Subject',
            message: {
              label: 'Message',
              placeholder: 'Please describe your needs in detail, including date, time, location, etc.'
            },
            submit: 'Submit'
          }
        },
        
        // Vehicles Introduction Page
        'vehicles-page': {
          hero: {
            title: 'Premium Transportation Fleet',
            subtitle: 'Top-tier fleet lineup to meet all your transportation needs. From luxury vans to business sedans, we provide the most comfortable and safe transportation services.'
          },
          tab: {
            exterior: 'Exterior',
            interior: 'Interior'
          },
          'features-title': 'Vehicle Features',
          spec: {
            capacity: 'Passenger Capacity',
            size: 'Vehicle Size',
            ac: 'Air Conditioning',
            luggage: 'Luggage Space',
            safety: 'Safety Features',
            seating: 'Seating Configuration',
            route: 'Applicable Routes'
          },
          // Vehicle 1: VW Crafter 2022
          v1: {
            'img-ext': 'Showcasing the luxury van exterior design',
            'img-int': 'Showcasing first-class luxury interior space',
            category: 'Top Luxury',
            name: 'Luxury Van Volkswagen Crafter 2022',
            slogan: 'Land First Class Luxury',
            'capacity-val': '8 Passengers (with luggage)',
            'ac-val': 'Independent Rear A/C',
            'f1-title': 'Ultra Spacious',
            'f1-desc': 'Rear cabin space up to 3,201-4,051mm, even adults 190cm tall can walk comfortably',
            'f2-title': 'Smart Seating System',
            'f2-desc': 'Aluminum alloy sliding floor, 6 quick-release independent seats with flexible adjustment',
            'f3-title': 'Panoramic Windows',
            'f3-desc': 'Large fixed windows on both sides providing passengers with scenic views',
            'f4-title': 'Cabin Storage',
            'f4-desc': 'Ceiling storage space design for convenient storage of personal items'
          },
          // Vehicle 2: VW Crafter 2015
          v2: {
            'img-ext': 'Celebrity van premium exterior design',
            'img-int': '9-seater luxury seats and spacious luggage space',
            category: 'Premium Choice',
            name: 'Luxury Van Volkswagen Crafter 2015',
            slogan: 'Mobile Luxury First Class',
            'capacity-val': '8 Passengers (with luggage)',
            'luggage-val': 'Extra spacious large luggage compartment',
            features: 'Celebrity Van Features',
            desc: 'The celebrity van premium choice, Crafter boasts unparalleled passenger cabin space, offering comfortable 9-seater configuration. It has become the top choice for celebrity vans and premium tour vehicles. In addition to 9-seat configuration, it features ultra-spacious luggage space that easily accommodates all passengers\' large luggage.'
          },
          // Vehicle 3: VW T6
          v3: {
            'img-ext': 'Premium charter vehicle exterior',
            'img-int': 'Spacious bright cabin with top safety features',
            category: 'Charter Choice',
            name: 'Volkswagen T6',
            slogan: 'Premium Charter Vehicle',
            'capacity-val': '7 Passengers',
            'safety-val': 'Full Premium Safety System',
            'safety-title': 'Safety Features',
            s1: 'Electronic Stability Control',
            s2: 'Anti-lock Braking System',
            s3: 'Electronic Brake Force Distribution',
            s4: 'Electronic Differential Lock',
            s5: 'Acceleration Traction Control',
            s6: 'Deceleration Traction Control',
            desc: 'Spacious and bright VW T6 cabin, equipped with the most premium safety features, ensuring every journey is safe and comfortable.'
          },
          // Vehicle 4: Toyota Granvia
          v4: {
            'img-ext': 'Luxurious exterior design of distinction',
            'img-int': 'Captain luxury leather seats with comfortable suspension',
            category: 'Distinguished Service',
            name: 'Toyota Granvia',
            slogan: 'Distinguished Luxury Experience',
            'capacity-val': '5 Passengers (with luggage)',
            'seating-val': 'Captain Luxury Leather Seats',
            'cabin-title': 'Luxury Cabin',
            desc: 'To meet the rapidly growing demand for high-quality travel, Granvia comes standard with Captain luxury leather seats in the 1st and 2nd rows. Independent seats and armrests give passengers their own personal seating space, providing comfort and security like home, reducing fatigue from long journeys.',
            'suspension-title': 'MacPherson Front & Four-Link Rear Suspension',
            'suspension-desc': 'Effectively reduces road vibrations, providing rear passengers with a comfortable riding experience'
          },
          // Vehicle 5: IVECO Medium Bus
          v5: {
            'img-ext': 'European IVECO medium bus professional exterior',
            'img-int': 'Luxury three-row large seats with professional equipment',
            category: 'Mountain Routes',
            name: 'European IVECO Medium Bus',
            slogan: 'Luxurious Spacious Comfortable Ride',
            'capacity-val': '23 Passengers (with professional driver)',
            'route-val': 'Specific Mountain Routes',
            'equip-title': 'Professional Equipment',
            'f1-title': 'Luxury Three-Row Large Seats',
            'f1-desc': 'Spacious and comfortable seating',
            'f2-title': 'Air Suspension System',
            'f2-desc': 'Provides more stable and comfortable driving experience',
            'f3-title': 'Hydraulic Retarder',
            'f3-desc': 'Prevents brake overheating in mountains, ensuring safety',
            'route-title': 'Specific Route Services',
            r1: 'Smangus',
            r2: 'Dasyueshan',
            r3: 'Chiayi Meishan',
            r4: 'Mingchi Forest Recreation Area'
          },
          // Vehicle 6: Mercedes V250D
          v6: {
            'img-ext': 'Luxurious and comfortable choice',
            'img-int': 'M-Benz V-Class V250d',
            category: 'Comfortable Luxury',
            name: 'Mercedes V250D',
            slogan: 'New Era of Smart Luxury Driving Experience',
            'capacity-val': '6 Passengers (with professional driver)',
            'luggage-val': '4 pieces (27 inch)',
            'luxury-title': 'Maybach-Level Luxury Features',
            desc: 'M-BENZ V-CLASS V250D is a luxury 6-seater van with spacious and comfortable interior and high-quality equipment, perfect for business transfers and family travel.',
            l1: 'Premium Aviation Seats',
            l2: 'Entertainment System',
            l3: 'Panoramic Electric Sunroof',
            l4: 'Burmester 3D Surround Sound',
            l5: 'Electric Doors',
            l6: 'Interior Ambient Lighting System'
          },
          // Vehicle 7: Toyota Camry Hybrid
          v7: {
            'img-ext': 'Elegant and comfortable luxury sedan exterior',
            'img-int': 'Toyota Safety Sense 2.0 intelligent interior',
            category: 'Eco-Friendly',
            name: 'Toyota Camry Hybrid',
            slogan: 'Elegant and Comfortable Luxury Sedan',
            'capacity-val': '3 Passengers (with professional driver)',
            'luggage-val': '2 pieces (27 inch)',
            'tech-title': 'Toyota Safety Sense 2.0',
            desc: 'Upgraded with "Toyota Safety Sense 2.0 Intelligent Driving Assistance System", featuring up to 34 active and passive safety protection systems, providing drivers and passengers with comprehensive safety protection.',
            t1: 'AHB Intelligent High Beam Auto Switch',
            t2: 'PCS Pre-Collision System',
            t3: 'Emergency Steering Assist',
            t4: 'ACC Full-Speed Active Cruise Control',
            t5: 'LTA Lane Tracing Assist',
            t6: 'Stop & Go Function'
          },
          notice: {
            title: 'Important Notice',
            content: 'The above vehicle interiors are for reference only. Actual interiors are subject to on-site vehicles. We guarantee that every vehicle provided has undergone strict inspection to ensure safety and comfort.'
          },
          cta: {
            title: 'Book Your Exclusive Ride Now',
            subtitle: 'Professional drivers, premium vehicles, thoughtful service - making every journey a wonderful memory',
            book: 'Online Booking',
            call: 'Call Now'
          }
        },
        
        // Privacy Policy Page
        privacy: {
          title: 'Privacy Policy'
        },
        
        // Terms of Service Page
        terms: {
          title: 'Terms of Service',
          intro: 'By clicking "Agree" when booking online, you agree to comply with the "Terms of Service" and "Privacy Policy". To ensure your rights, please read the following terms of service carefully.'
        },

        // Flight Search Page
        flight: {
          title: '✈️ Flight Information Search',
          subtitle: 'Enter your flight number to quickly search flight information and book airport transfer',
          input: {
            placeholder: 'e.g., BR123, CI001, EVA001'
          },
          search: 'Search Flight',
          quickLinks: 'Quick Links:',
          tpe: 'Taoyuan Airport',
          result: {
            departure: 'Departure Time',
            arrival: 'Arrival Time',
            terminal: 'Terminal',
            airline: 'Airline'
          },
          useInfo: 'Use This Flight Info to Book Transfer',
          notice: {
            title: 'Note:',
            content: 'After finding your flight information, click the "Use This Flight Info to Book Transfer" button. The system will automatically redirect to the booking form with flight details pre-filled. You only need to provide your name, contact information, and other basic details to complete the booking.'
          }
        },

        // Terms of Service Page
        terms: {
          title: 'Terms of Service',
          intro: 'By clicking "Agree" during online booking, you agree to comply with our "Terms of Service" and "Privacy Policy". Please read the following terms carefully to protect your rights.',
          disclaimerLabel: 'Important Notice:',
          disclaimerText: 'If the person making the reservation is not the passenger, the booker acts as an agent and is obligated to fully inform the passenger of all booking notices and restrictions. Once the reservation is completed, its legal effect applies to the passenger, and the company will not accept claims of unawareness or misunderstanding as a defense.',
          s1: { title: '1. Online Booking Payment Methods', p1: 'This system is open 24/7. Payment methods include "Pay cash to the driver upon pickup" and "Credit card payment (prepaid before reservation)".' },
          s2: { title: '2. Airport Drop-off Service', p1: 'The pickup location is based on the address filled in on the website. The driver will arrive 10 minutes before the scheduled time (for multi-stop pickups, based on the first stop) and wait for 30 minutes. If the passenger cannot be reached after 30 minutes, the driver will depart. Please contact customer service if you still need service.', note: '* If we are unable to contact the booker before the scheduled pickup time, the company reserves the right to cancel the reservation!' },
          s3: { title: '3. Airport Pickup Service', p1: 'The pickup location is based on the airport arrival waiting area specified on the website. The driver will wait for 30 minutes from the scheduled time. If the passenger cannot be reached after 30 minutes, the driver will depart. Please contact customer service if you still need service.', note: '* If we are unable to contact the booker before pickup, the company reserves the right to cancel the reservation!' },
          s4: { title: '4. Point-to-Point Transfer Service', p1: 'The pickup location is based on the address filled in on the website. The driver will arrive 10 minutes before the scheduled time (for multi-stop pickups, based on the first stop) and wait for 30 minutes. If the passenger cannot be reached after 30 minutes, the driver will depart. Please contact customer service if you still need service.', note: '* If we are unable to contact the booker before pickup, the company reserves the right to cancel the reservation!' },
          s5: { title: '5. Chartered Tours or Special Vehicle Requests', p1: 'For chartered tours or special vehicle specifications, please call our company and a specialist will assist you.' },
          s6: {
            title: '6. Modifying Booking Information',
            p1: 'Once an order is confirmed, you cannot change the time yourself. Please contact customer service to modify your booking details.',
            li1: 'Any changes must be completed at least 48 hours before the scheduled pickup time.',
            li2: 'If changes involve "additional passengers" or "additional luggage" that exceed the original vehicle capacity, an upgrade to a larger vehicle is required.',
            li3: 'For credit card orders, fare differences after modification are handled as follows:',
            li3a: 'If the modified total fare is lower than the original fare, the difference will be refunded to the original credit card.',
            li3b: 'If the modified total fare is higher than the original fare, the difference will be collected in cash upon pickup.',
            note: '* Credit card refunds take 2–3 business days to process (excluding holidays).'
          },
          s7: {
            title: '7. Passenger Rules During the Ride',
            li1: 'Passengers must wear seatbelts in accordance with traffic safety regulations while the vehicle is in motion.',
            li2: 'Young children must use child safety seats in accordance with applicable small-vehicle child passenger regulations.'
          },
          s8: { title: '8. Cancelling a Reservation', p1: 'Cancellations must be made at least 48 hours before the scheduled pickup time by contacting our customer service center; no handling fee will be charged.' },
          s9: { title: '9. Member Account and Password', p1: 'Anyone approved as a member of this booking platform may create one account and password. Each individual member may only apply for one account and password.' },
          s10: { title: '10. Provision of Member Information', p1: 'You agree to provide and maintain accurate, current, and complete personal information. If you provide any false, inaccurate, outdated, or incomplete information, or if the company has reasonable grounds to suspect so, the company reserves the right to terminate your account, suspend services, and refuse any current or future use.' },
          s11: { title: '11. Modification of Member Terms', p1: 'The company reserves the right to modify these member terms at any time and will announce updates on the website homepage without individual notice. If you do not agree with the changes, please discontinue use of this website. Continued use constitutes acceptance of the revised terms.' },
          s12: {
            title: '12. Suspension of Service',
            p1: 'The company reserves the right to suspend or interrupt services under any of the following circumstances:',
            li1: 'If passenger count increases beyond vehicle capacity (overloading), to ensure safety and legal compliance, the driver has the right to refuse service and contact the company to cancel the order.',
            li2: 'During necessary maintenance or construction of electronic communication equipment for the booking platform.',
            li3: 'When force majeure events such as natural disasters prevent service delivery.',
            li4: 'Members agree that while the company strives to maintain normal operation, system interruptions, delays, data errors, or third-party tampering may occur, and no compensation may be claimed therefor.',
            li5: 'When incorrect order information prevents contacting the booker or passenger, no compensation or damages may be claimed.'
          },
          s13: { title: '13. Assumption of Risk', p1: 'Members agree that using the services of this booking platform is based on personal choice and at their own risk.' },
          s14: { title: '14. Safekeeping and Notification Duty', p1: 'Members are responsible for safeguarding their account and password and for all activities conducted under them. Do not disclose, lend, or transfer your credentials to third parties. Notify the company immediately if unauthorized use or security breaches are discovered.' },
          s15: {
            title: '15. Member Data Protection',
            p1: 'The company will not disclose a member\'s name, address, email, or other legally protected personal data without consent, except under the following circumstances:',
            li1: 'As required by law.',
            li2: 'Upon request by judicial or authorized government agencies through legal procedures.',
            li3: 'To protect the property and rights of the company.',
            li4: 'Necessary measures to protect the personal safety of other members or third parties.'
          },
          s16: { title: '16. Use of Member Data', p1: 'Subject to the Member Data Protection clause above, the company may use registered member data within a reasonable scope or for other lawful purposes.' },
          s17: { title: '17. Limitation of Liability', p1: 'The company is not liable for any direct, indirect, incidental, or special damages arising from the use or inability to use the services. For paid services, liability is limited to the amount paid by the member, except where limitation is prohibited by law.' },
          s18: { title: '18. External Links', p1: 'Links provided on the website may lead to third-party websites solely for convenience. The company does not guarantee the accuracy, completeness, or reliability of third-party content and has no agency or partnership relationship with such third parties.' },
          s19: { title: '19. Severability', p1: 'If any part of these terms is found invalid, the validity of the remaining provisions shall not be affected.' },
          general: {
            title: 'General Statement',
            p1: 'Limo Car Rental Co., Ltd. reserves the right to modify these terms at any time. Revised terms will be published on this website without separate individual notice. Continuing transactions on this website indicates your understanding and acceptance of the revised terms.',
            p2: 'We may modify all or part of our services and revise these terms and conditions from time to time. Continued access or use of our services confirms your acceptance of the updated terms.'
          }
        },

        // Privacy Policy Page
        privacy: {
          title: 'Privacy Policy',
          intro: 'To protect your privacy, please read this Privacy Policy of Limo Car Rental Co., Ltd. carefully. This Privacy Policy may be updated from time to time. We will not reduce your rights under this policy without your consent and will always post the latest version on our website for your review.',
          s1: {
            title: '1. Collection, Processing, Use, and Modification of Personal Data',
            h1: '1. Collection and Purpose of Personal Data',
            p1: 'When you use services provided by Limo Car Rental Co., Ltd., our system collects personally identifiable information necessary to deliver the requested services. If you do not agree to provide such personal data, please discontinue using our services.',
            h2: '2. Processing and Use of Personal Data',
            p2: 'From the time your personal data is collected until you request deletion, it will be securely stored in our database systems for service management, telecommunications, and database administration. We may also use your data to improve or develop our services, content, and communications, including:',
            li1: 'Operational and management needs such as auditing, data analysis, and research to improve services, customer communication, and service announcements.',
            li2: 'Assisting us in developing, delivering, and improving our services, content, and promotions.',
            li3: 'Sending important notices such as major updates or changes to terms and policies.',
            h3: '3. Modification of Personal Data',
            p3: 'You may update your personal account information at any time, provided you do not impersonate others or use another person\'s identity.',
            h4: '4. Deletion of Personal Data',
            p4: 'You may request deletion of your account and personal data at any time. Complete removal from servers takes some time according to system procedures, and backup systems may retain archives to prevent fraud or illegal activities.',
            h5: '5. Rights You May Exercise in Writing',
            r1: 'Inquire or request to review your personal data.',
            r2: 'Request a copy of your personal data.',
            r3: 'Request supplementation or correction.',
            r4: 'Request cessation of collection, processing, or use.',
            r5: 'Request deletion.'
          },
          s2: {
            title: '2. Disclosure of Personal Information',
            p1: 'Except in the following circumstances or as required by law or government authorities, Limo Car Rental Co., Ltd. will not sell, rent, trade, or transfer your personal data, traffic data, or communications to any third party without your consent:',
            li1: 'Information or comments you voluntarily make public in profiles, chat rooms, or forums may be reposted or used by others.',
            li2: 'Disclosure required by law, legal defense, protection of company interests, fraud prevention, policy enforcement, or protection of third-party rights, property, or safety.',
            li3: 'Sharing necessary data with affiliates or partner vendors to provide requested services, who are required to comply with relevant laws and protect your data.',
            li4: 'Co-branded services where you register or use a partner\'s service and consent to data sharing.',
            li5: 'With your consent, using account activity details including traffic, communication, and transaction records; you may withdraw consent at any time.',
            li6: 'If ownership of the company is transferred, acquired, or merged, personal data will be transferred lawfully with prior notice if a different privacy policy applies.'
          },
          s3: {
            title: '3. Contact and Communication',
            li1: 'We may occasionally ask for user experience feedback to measure and improve service quality; providing such information is always optional.',
            li2: 'Any feedback or survey responses submitted will be used to review feedback and improve our software and systems.',
            li3: 'We may contact you via software or SMS regarding service issues, announcements, administrative messages, or legal claims; you may not opt out of essential service notices.',
            li4: 'We may notify you of latest service news or company updates via software or SMS; please inform us if you prefer not to receive promotional messages.',
            li5: 'For co-branded services, emails or SMS messages may be sent by our partners on behalf of Limo Car Rental Co., Ltd.'
          },
          s4: {
            title: '4. Contact Us',
            p1: 'If you have any questions about this Privacy Policy, please contact us through our website or call our office at +886-4-2520-8777.'
          }
        },

        // Page Titles
        pageTitle: {
          home: 'Limo Car Rental – Airport Transfer | RV Rental | Truck Rental',
          rv: 'RV Rental - Start Your Freedom Journey | Limo Car Rental',
          truck: 'Truck Rental & Pricing | Limo Car Rental',
          vehicles: 'Transfer Vehicles | Limo Car Rental',
          contact: 'Contact Us | Limo Car Rental',
          flight: 'Flight Search | Limo Car Rental',
          faq: 'FAQ | Limo Car Rental',
          truckRules: 'Truck Rental Regulations | Limo Car Rental',
          rvRules: 'RV Rental Regulations | Limo Car Rental',
          terms: 'Terms of Service | Limo Car Rental',
          privacy: 'Privacy Policy | Limo Car Rental',
          thankYou: 'Message Sent | Limo Car Rental'
        },

        // FAQ Page
        faqPage: {
          title: 'Frequently Asked Questions',
          subtitle: 'Common questions about our rental and transfer services.',
          q1: {
            q: 'What are the service regulations for car rental with driver?',
            a1: 'Customers of Limo Car Rental Co., Ltd. agree that their reservations are governed by the online booking details displayed on our platform. In the event of any dispute, those booking records shall serve as the basis for determination.',
            a2: 'Customers booking online must comply with all transaction rules and terms. If personal details (such as address or phone number) change, customers must update them immediately and may not deny bookings or refuse payment due to outdated information.',
            a3: 'If these terms are updated, both parties agree to follow the revised terms. If you do not agree, please discontinue using the online booking system. Continued use indicates your acceptance of any modifications.'
          },
          q2: { q: 'How far in advance can I book?', a: 'You can book anytime at least 48 hours before departure.' },
          q3: { q: 'How do I cancel an existing reservation?', a: 'Please call 04-2520-8777 at least 48 hours before departure and our staff will assist you with cancellation.' },
          q4: { q: 'What are the current booking and payment methods?', a: 'After receiving a quote from our customer service, you can pay via bank transfer or through a dedicated credit card payment link.' },
          q5: { q: 'What is the cancellation fee?', a: 'There is no cancellation fee and we offer a full refund if cancelled at least 48 hours before departure. Cancellations made within 48 hours are non-refundable, except in cases of natural disasters.' },
          q6: {
            q: 'How much luggage can I bring?',
            a1: 'Luggage capacity depends on the vehicle model selected. Standard suitcase size is up to 28 inches. Please choose a suitable vehicle or contact us before booking if you have special luggage needs.',
            a2: 'Note: If you are bringing a foldable stroller, foldable wheelchair, or other special items, please inform us before booking to ensure sufficient trunk space.'
          },
          q7: { q: 'What if luggage is damaged during the transfer?', a: 'Passengers are responsible for their own luggage. We assist with loading and unloading but are not liable for damage or loss unless caused by our staff\'s negligence.' },
          q8: { q: 'Do infants count toward the passenger limit?', a: 'Yes, all children under 12 count toward passenger capacity and must use a child safety seat as required by law.' },
          q9: {
            q: 'How long will the driver wait?',
            a1: 'The driver will wait up to 30 minutes past the scheduled pickup time. Please contact customer service if you need more time.',
            a2Label: 'Airport Drop-off: ',
            a2: 'Waiting 15 minutes is billed as half an hour; waiting over 30 minutes up to 1 hour is billed as 1 hour. Overtime rates: NT$400/hr for 8-seaters, NT$300/hr for 4-seaters.',
            a3Label: 'Airport Pickup: ',
            a3: 'The driver waits up to 90 minutes from the scheduled pickup time. After confirming with the booker, the driver may depart and the agreed fare will still apply.',
            a4: 'If you need to change the destination on short notice, please contact us to recalculate the fare.',
            a5: 'If the driver is late, please call customer service at 04-2520-8777 immediately and we will dispatch another vehicle or resolve the issue right away.'
          },
          q10: { q: 'How is this different from regular ride-hailing apps?', a: 'We operate by advance reservation at least 48 hours prior (no same-day or next-day walk-in orders), and airport transfers track actual flight arrival/departure times for overtime calculation.' }
        },

        // Truck Rental Regulations Page
        truckRules: {
          title: 'Truck Rental Regulations',
          s1: {
            title: 'Renter Eligibility & Required Documents',
            li1: 'Renters must be at least 18 years old and present a valid Taiwan ID and driver\'s license at pickup, paying by credit card or cash.',
            li2: 'Taiwan Citizens: National ID and driver\'s license.',
            li3: 'Foreign Nationals:',
            li3a: 'Returning within 30 days of entry: Passport, valid International Driving Permit (reciprocal countries), home driver\'s license, and credit card.',
            li3aLink: 'Check Reciprocal Countries',
            li3b: 'Returning after 30 days of entry: Passport, IDP visa permit or Taiwan driver\'s license, and credit card.'
          },
          s2: {
            title: 'Weekday & Weekend Definitions',
            li1: 'Weekdays: Monday to Thursday',
            li2: 'Weekends/Holidays: Friday to Sunday, national holidays, and the day before a holiday'
          },
          s3: {
            title: 'Rental Details',
            li1: 'Daily Rate: 24-hour basis. Overtime: 1/10 of the daily rate per hour; over 6 hours is billed as a full day. Please notify us in advance to extend.',
            li2: 'Mileage Limit: 400 km/day; excess mileage is charged at NT$10/km.',
            li3: 'Highway Tolls: Calculated via eTag (FETC) and settled upon vehicle return.',
            li4: 'Insurance: Compulsory insurance only; additional liability insurance is recommended.'
          },
          s4: {
            title: 'Renter Responsibilities & Obligations',
            li1: 'Renters are responsible for all parking fees, traffic tickets, and damages incurred during the rental period.',
            li2: 'Renters must care for the vehicle properly and report any defects immediately; driving over 40 km or 1 hour incurs the daily rental fee.'
          },
          s5: {
            title: 'Booking & Modifications',
            li1Prefix: 'Book via official LINE ',
            li1Suffix: ' or online form. Booking is confirmed once staff verifies availability and a 30% deposit is paid.',
            li2: 'Change Pickup Date: Call at least 10 days in advance (1 change allowed, valid within 3 months).',
            li3: 'Change Booker Details: Contact Limo customer service at least 10 days in advance.',
            li4: 'Cancellation: Handled in accordance with Taiwan\'s Standard Car Rental Contract.'
          },
          s6: {
            title: 'Cancellation Fee Schedule',
            th1: 'Cancellation Notice',
            th2: 'Deposit Refund',
            r1a: 'Same day / No-show', r1b: 'No refund',
            r2a: 'Within 1 day before pickup', r2b: '20% refund',
            r3a: '2–3 days before pickup', r3b: '30% refund',
            r4a: '4–6 days before pickup', r4b: '40% refund',
            r5a: '7–9 days before pickup', r5b: '50% refund',
            r6a: '10+ days before pickup', r6b: '100% refund',
            fee: 'Cancellation refunds are subject to a NT$100 transfer/admin fee, or a 3% fee for credit card refunds.'
          },
          s7: {
            title: 'Pickup & Return',
            li1: 'Pickup: Present ID and driver\'s license to sign the contract, inspect the vehicle with staff, and pay a NT$10,000 security deposit.',
            li2: 'Return: Keep the interior clean or a NT$2,000 cleaning fee will apply. The deposit is refunded in full once the vehicle passes inspection.',
            note: '* Any matters not covered herein are governed by the Standard Car Rental Contract.'
          }
        },

        // RV Rental Regulations Page
        rvRules: {
          title: 'RV Rental Regulations',
          subtitle: 'Learn the full RV rental guidelines to ensure a safe and smooth journey.',
          s1: {
            title: 'Renter Eligibility & Required Documents',
            p1: 'Renters must be at least 18 years old, present a valid ID and driver\'s license at pickup, and pay by credit card or cash. The following documents are required:',
            h1: 'Taiwan Citizens',
            li1: 'National ID',
            li2: 'Driver\'s License',
            h2: 'Foreign Nationals',
            h2a: 'Returning within 30 days of entry:',
            li3: 'Passport',
            li4: 'Valid International Driving Permit (reciprocal countries)',
            li5: 'Home Country Driver\'s License',
            li6: 'Credit Card (valid for at least 6 months)',
            h2b: 'Unable to return within 30 days of entry:',
            li7: 'Passport',
            li8: 'IDP Visa Permit or Taiwan Driver\'s License',
            li9: 'Credit Card (valid for at least 6 months)'
          },
          s2: {
            title: 'Weekday & Weekend Definitions',
            h1: 'Weekends & Holidays',
            p1: 'Friday, Saturday, Sunday, government-announced national holidays, and consecutive holidays',
            h2: 'Weekdays',
            p2: 'Monday to Thursday'
          },
          s3: {
            title: 'Rental Details',
            h0: 'Daily Rate, Mileage, and Tolls',
            h1: 'Daily Rate',
            p1: 'Calculated on a 24-hour basis. Late returns over 1 hour are charged 1/10 of the daily rate per hour; over 6 hours is billed as a full day (24H). Please notify us in advance to extend (subject to availability). Rates exclude fuel, insurance, tolls, and parking.',
            h2: 'Mileage Limit',
            p2: 'Limited to 400 km/day; excess mileage is charged at NT$10/km.',
            h3: 'Highway Tolls',
            p3: 'Tolls incurred during the rental period are calculated via eTag (FETC) and settled upon return.',
            h4: 'Insurance',
            p4: 'All vehicles include compulsory insurance only. Renters are encouraged to purchase additional liability insurance online (e.g., MSIG Mingtai, JiShiBao, Fubon, Tokio Marine Newa).'
          },
          s4: {
            title: 'Renter Responsibilities & Obligations',
            li1: 'All parking fees, traffic fines, violation costs, or vehicle damages during the rental period are borne by the renter.',
            li2: 'Renters must exercise due care in operating and maintaining the vehicle.',
            li3: 'Please report any vehicle defect or malfunction immediately; driving over 40 km or 1 hour still incurs the daily rental fee.'
          },
          s5: {
            title: 'Booking & Modifications',
            p1: 'Book via official LINE (@limo86536170) or our online form. Your reservation is confirmed and vehicle reserved once staff confirms availability and a 30% deposit is paid.',
            h1: 'Change Pickup Date',
            p2: 'To change your pickup date, call customer service (04-2520-8777) at least 10 days in advance (1 change allowed, valid within 3–6 months).',
            h2: 'Change Booker Details',
            p3: 'To change booker or driver information, call Limo/RuTrip customer service at least 10 days in advance (1 change allowed, valid within 6 months).',
            h3: 'Cancel Reservation',
            p4: 'To cancel after booking, contact Limo/RuTrip customer service in advance. Cancellations follow Taiwan\'s Standard Passenger Car Rental Contract regulations.'
          },
          s6: {
            title: 'Cancellation Fee Schedule',
            p1: 'If the renter fails to pick up the vehicle as scheduled, cancellation fees apply as follows:',
            h1: 'Deposit Refund Schedule:',
            th1: 'Cancellation Notice',
            th2: 'Deposit Refund Rate',
            r1a: 'Same day / No-show', r1b: 'No refund',
            r2a: 'Within 1 day before pickup (excl. pickup day)', r2b: '20% deposit refund',
            r3a: '2–3 days before pickup (excl. pickup day)', r3b: '30% deposit refund',
            r4a: '4–6 days before pickup (excl. pickup day)', r4b: '40% deposit refund',
            r5a: '7–9 days before pickup (excl. pickup day)', r5b: '50% deposit refund',
            r6a: '10+ days before pickup (excl. pickup day)', r6b: '100% deposit refund',
            fee: 'Cancelled orders incur a NT$100 admin/transfer fee and a 3% credit card refund processing fee.'
          },
          s7: {
            title: 'RV Pickup',
            li1: 'Present your ID and valid driver\'s license to complete the Standard Car Rental Contract.',
            li2: 'Our staff will brief you on vehicle operation, inspect the exterior with you, and collect a NT$10,000 security deposit before handover.'
          },
          s8: {
            title: 'RV Return',
            li1: 'Ensure the wastewater tank is emptied, trash and food waste are cleared, and the interior is clean; otherwise a NT$2,000 cleaning fee will apply.',
            li2: 'The security deposit is refunded in full upon return after confirming no damage.',
            note: '* Any matters not covered herein are governed by the Standard Car Rental Contract.'
          }
        }
      }
    };
  }
}

// 初始化多語系系統
document.addEventListener('DOMContentLoaded', () => {
  // ========================================
  // 語言偵測設定
  // ========================================
  // 方案 1：使用瀏覽器語言偵測（推薦✨，預設）
  window.i18n = new I18nManager();
  
  // 方案 2：啟用 IP 地理位置偵測（需要取消註釋）
  // window.i18n = new I18nManager({ useIPDetection: true });
});
