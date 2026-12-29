/* ==========================================================================
   十天日本 為你準備 — 預設驗證資料集 v21 (2027年1月11日 – 1月20日)
   Oldfield & Lexie · 東京 3日 × 北海道 6日（全部機票 4/4、酒店 9/9 晚、JR 北海道 5日 Pass + 3 程北斗指定席、2 間餐廳、藍十字旅保及 10 項已確認預訂夾錢已載入！）
   港幣約數匯率：¥1 ≈ HK$0.0484（4.84算）、US$1 ≈ HK$7.84（實際扣款以銀行為準）
   ========================================================================== */

window.DEFAULT_TRIP_DATA = {
  version: 21,
  meta: {
    title: "十天日本 為你準備",
    lyricSubtitle: "「十天日本 為你準備 囊中日圓 埋藏行李」",
    datesLabel: "2027年1月11日（一）– 1月20日（三）",
    departureISO: "2027-01-11T10:00:00+08:00",
    returnISO: "2027-01-20T13:25:00+08:00",
    travelers: ["Oldfield", "Lexie"],
    jpyRatePer100: 4.84, // 4.84算 => 100 JPY = 4.84 HKD (¥1 ≈ HK$0.0484)
    budgetMinPerPerson: 15000,
    budgetMaxPerPerson: 20000
  },

  budgetBreakdown: [
    { item: "✈️ 國際機票（✓ 已訂 CX450 / CX509 · Ref: 5P3TZ4）", rangeHKD: "HK$1,511 + 26,000 Miles", tip: "2人合共 52,000 Asia Miles + HK$3,022 稅項（座位未揀，記得預早劃位！）" },
    { item: "🛫 兩程內陸機（✓ 已訂 AIR DO HD11 & HD44 · Ref: 59SIHQ）", rangeHKD: "HK$906 (¥18,720)", tip: "2人來回 ¥37,440 ≈ HK$1,812（按 4.84 算），連 2 件寄艙行李！" },
    { item: "🏨 9 晚住宿（✓ 6 間 Agoda 免費取消全訂妥，1房2人）", rangeHKD: "HK$4,451 (+到店稅)", tip: "酒店合計約 HK$8,902（US$1≈HK$7.84 / ¥1≈HK$0.0484，未計札幌¥1,800、登別¥800、函館入湯稅；6 間酒店全數已確認！）" },
    { item: "🚄 JR 北海道 5 日 Pass（✓ 已買 14–18/1 ＋ 3 程北斗劃位）", rangeHKD: "HK$1,065 (¥22,000)", tip: "2人共 ¥44,000 ≈ HK$2,130（JR 官網「Your Reservations」查閱）；北斗 6 / 9 / 1 號指定席全劃好 ¥0！" },
    { item: "🏂 手稻 1日 Snowboarding（未 book · walk-up 現場買）", rangeHKD: "HK$1,100 – $1,400", tip: "雪票＋全套租板靴雪衣＋巴士（現場 walk-up 購買，記住帶防水手套同護具）" },
    { item: "🍜 10日餐飲（含已訂 ちんや＋澀谷 Omakase）＋交通門票手信", rangeHKD: "HK$3,000 – $5,000", tip: "ちんや 2人 ¥19,360 ≈ HK$937（到店付）＋ SUSHI TOKYO TEN 2人 ¥19,800 ≈ HK$958（到店付）；未買 eSIM！" }
  ],

  flights: [
    {
      id: "fl-cx450",
      status: "confirmed",
      date: "2027-01-11 (一)",
      flightNo: "CX450",
      airline: "國泰航空 Cathay Pacific",
      fromCode: "HKG",
      fromCity: "香港 T1",
      depTime: "10:00",
      viaText: "經台北 TPE T1 轉機 (11:45–12:50)",
      toCode: "NRT",
      toCity: "東京成田 T2",
      arrTime: "16:50",
      bookingRef: "5P3TZ4",
      note: "✓ 已確認出票（Ref: 5P3TZ4）｜2人共 52,000 Asia Miles + HK$3,022（座位未揀）。同機經停台北桃園 T1 約 1 小時 05 分鐘，抵達成田第 2 客運大樓。",
      officialUrl: "https://www.cathaypacific.com/cx/zh_HK.html"
    },
    {
      id: "fl-dom-in",
      status: "confirmed",
      date: "2027-01-13 (三)",
      flightNo: "HD11",
      airline: "AIR DO 北海道國際航空",
      fromCode: "HND",
      fromCity: "東京羽田 T2",
      depTime: "06:50",
      viaText: "直航 1h30m · 座位 28F/28G · 2件寄艙",
      toCode: "CTS",
      toCity: "札幌新千歲 國內線",
      arrTime: "08:20",
      bookingRef: "59SIHQ",
      note: "✓ 已確認出票（2人來回 ¥37,440 ≈ HK$1,812）｜座位：28F / 28G（各包 2PC 寄艙）。都營淺草站搭 05:03 快特 (05:42抵) 或 05:16 急行 (05:57抵) 免轉車直達羽田 T2！",
      officialUrl: "https://www.airdo.jp/en/"
    },
    {
      id: "fl-dom-out",
      status: "confirmed",
      date: "2027-01-18 (一)",
      flightNo: "HD44",
      airline: "AIR DO 北海道國際航空",
      fromCode: "CTS",
      fromCity: "札幌新千歲 國內線",
      depTime: "21:45",
      viaText: "直航 1h45m · 座位 11E/11F · 2件寄艙",
      toCode: "HND",
      toCity: "東京羽田 T2",
      arrTime: "23:30",
      bookingRef: "59SIHQ",
      note: "✓ 已確認出票（2人來回 ¥37,440 ≈ HK$1,812）｜座位：11E / 11F（各包 2PC 寄艙）。23:30 抵羽田 T2 後，可搭京急空港線急行／普通（切勿搭快特！）約 5 分鐘至「穴守稻荷站」行 4 分鐘，或直接搭的士約 10 分鐘（約 ¥2,000）直達已訂 MYSTAYS 羽田酒店（Ref: 1815705362，✅ 已確認）！",
      officialUrl: "https://www.airdo.jp/en/"
    },
    {
      id: "fl-cx509",
      status: "confirmed",
      date: "2027-01-20 (三)",
      flightNo: "CX509",
      airline: "國泰航空 Cathay Pacific",
      fromCode: "NRT",
      fromCity: "東京成田 T2",
      depTime: "08:50",
      viaText: "直航返港約 5h35m",
      toCode: "HKG",
      toCity: "香港 T1",
      arrTime: "13:25",
      bookingRef: "5P3TZ4",
      note: "✓ 已確認出票（Ref: 5P3TZ4 · 座位未揀）｜2人共 52,000 Asia Miles + HK$3,022。⚠️ 建議 06:45 前抵 T2 寄艙；19/1 入住成田里士滿酒店（1815707215）時記得即預約聽朝 06:10 免費機場巴！",
      officialUrl: "https://www.cathaypacific.com/cx/zh_HK.html"
    }
  ],

  hotels: [
    {
      id: "ht-tokyo",
      status: "confirmed",
      checkIn: "2027-01-11",
      checkOut: "2027-01-13",
      nightsLabel: "1月11日 – 1月13日（2 晚連住 · Day 1–2）",
      city: "東京・淺草駒形",
      name: "KOKO 酒店淺草駒形 (KOKO HOTEL Asakusa Komagata)",
      address: "〒111-0043 東京都台東區駒形 2-7-5 (2-7-5 Komagata, Taito-ku, Tokyo)",
      phone: "+81-3-6777-1188",
      bookingRef: "1815659646",
      note: "✅ Agoda 已確認（Ref: 1815659646｜酒店 Ref: RYa0nwmzmu）｜雙床禁煙 · 免費取消｜US$133.07 ≈ HK$1,043（1月8號扣款）｜都營淺草站 A2b 升降機出口行 2–3 分鐘即達，行去 11/1 淺草ちんや僅約 10 分鐘，13/1 朝早搭都營淺草線直達羽田 T2！",
      officialUrl: "https://www.koko-hotels.com/asakusa_komagata/",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=KOKO+HOTEL+Asakusa+Komagata"
    },
    {
      id: "ht-sapporo",
      status: "confirmed",
      checkIn: "2027-01-13",
      checkOut: "2027-01-16",
      nightsLabel: "1月13日 – 1月16日（3 晚連住 · Day 3–5 免搬酒店）",
      city: "北海道・札幌大通",
      name: "KOKO 酒店-札幌大通 (KOKO HOTEL Sapporo Odori)",
      address: "〒060-0061 北海道札幌市中央區南1條西6丁目8-1 (6-8-1 Minami 1-jo Nishi, Chuo-ku, Sapporo, Hokkaido)",
      phone: "+81-11-200-6720",
      bookingRef: "1815693845",
      note: "✅ Agoda 已確認（Ref: 1815693845）｜高級雙床禁煙 · 免費取消｜¥56,273 ≈ HK$2,724（1月10號扣款）＋住宿稅 ¥1,800 到店付｜地鐵大通站 1 號出口行約 4 分鐘（1 個站到 JR 札幌站），行去大通公園、狸小路、PARCO 同宵夜芭菲「佐藤」都超方便！",
      officialUrl: "https://www.koko-hotels.com/sapporo_odori/",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=KOKO+HOTEL+Sapporo+Odori"
    },
    {
      id: "ht-hakodate",
      status: "confirmed",
      checkIn: "2027-01-16",
      checkOut: "2027-01-17",
      nightsLabel: "1月16日 – 1月17日（1 晚 · Day 6）",
      city: "北海道・函館朝市",
      name: "東急STAY函館早市酒店 燈之湯 (Tokyu Stay Hakodate Asaichi Akarinoyu)",
      address: "〒040-0064 北海道函館市大手町 22-1-1 (22-1-1 Ote-machi, Hakodate, Hokkaido)",
      phone: "+81-138-27-7109",
      bookingRef: "1815696864",
      note: "✅ Agoda 已確認（Ref: 1815696864）｜Hollywood 雙床禁煙（淨房）· 免費取消｜¥16,000 ≈ HK$774（到店付，入湯稅另計）｜JR 函館站行約 4 分鐘、落樓即到函館朝市！頂樓 18F「燈之湯」天然溫泉望函館灣；多數客房設洗烘衣機＋微波爐！",
      officialUrl: "https://www.tokyustay.co.jp/en/hotel/hakodate-asaichi-hokkaido/",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Tokyu+Stay+Hakodate+Asaichi+Akarinoyu"
    },
    {
      id: "ht-noboribetsu",
      status: "confirmed",
      checkIn: "2027-01-17",
      checkOut: "2027-01-18",
      nightsLabel: "1月17日 – 1月18日（1 晚 · Day 7）",
      city: "北海道・登別溫泉",
      name: "登別溫泉 第一滝本館 (Dai-ichi Takimotokan)",
      address: "〒059-0551 北海道登別市登別温泉町 55番地 (55 Noboribetsuonsen-cho, Noboribetsu, Hokkaido)",
      phone: "+81-143-84-2111",
      bookingRef: "1815680912",
      note: "✅ Agoda 已確認（Ref: 1815680912）｜高級日式房南館（包早晚自助餐）· 免費取消｜US$411.29 ≈ HK$3,223（1月10號扣款）＋到店稅 ¥800｜正對地獄谷雪景露天溫泉，18/1 朝早搭北斗 1 號返札幌逛白色戀人公園！",
      officialUrl: "https://takimotokan.co.jp/en/",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Dai-ichi+Takimotokan+Noboribetsu"
    },
    {
      id: "ht-tokyo-hnd",
      status: "confirmed",
      checkIn: "2027-01-18",
      checkOut: "2027-01-19",
      nightsLabel: "1月18日 – 1月19日（1 晚 · Day 8 深夜落機首選）",
      city: "東京・羽田（穴守稻荷）",
      name: "MYSTAYS 羽田酒店 (HOTEL MYSTAYS Haneda)",
      address: "〒144-0043 東京都大田區羽田 5-1-13 (5-1-13 Haneda, Ota-ku, Tokyo)",
      phone: "+81-3-6863-5539",
      bookingRef: "1815705362",
      note: "✅ Agoda 已確認（Ref: 1815705362 · 深夜入住已確認）｜標準雙床禁煙 · 免費取消｜¥10,852 ≈ HK$525（1月15號扣款）｜23:30 HD44 抵羽田 T2 後搭京急急行／普通（⚠️ 快特唔停穴守稻荷！）5 分鐘行 4 分鐘，或直接搭的士約 10 分鐘（約 ¥2,000）最舒服！",
      officialUrl: "https://iconia.co.jp/en-us/hotel-mystays-haneda-tokyo",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=HOTEL+MYSTAYS+Haneda"
    },
    {
      id: "ht-tokyo-nrt",
      status: "confirmed",
      checkIn: "2027-01-19",
      checkOut: "2027-01-20",
      nightsLabel: "1月19日 – 1月20日（1 晚 · Day 9 京成成田站旁）",
      city: "東京・京成成田",
      name: "成田里士滿酒店 (Richmond Hotel Narita)",
      address: "〒286-0033 千葉縣成田市花崎町 970 (970 Hanazakicho, Narita-shi, Chiba)",
      phone: "+81-476-24-6660",
      bookingRef: "1815707215",
      note: "✅ Agoda 已確認（Ref: 1815707215）｜細雙床禁煙 · 免費取消｜¥12,673 ≈ HK$613（1月16號扣款）｜京成成田站東口行 5 分鐘（⚠️ Skyliner 唔停京成成田，搭京成本線特急／Eveningliner！）；Check-in 時預約 20/1 06:10 免費機場巴（後備搭京成線 7–10 分鐘直達 T2）！",
      officialUrl: "https://richmondhotel.jp/narita/",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Richmond+Hotel+Narita"
    }
  ],

  insurance: {
    Oldfield: {
      insuredName: "Oldfield",
      provider: "藍十字 Blue Cross「智在遊」全年保障",
      policyNumber: "TAN-26-NT020185(00)",
      hotline24h: "(852) 2263 7303",
      emergencyContactName: "",
      emergencyContactPhone: "",
      note: "2027年1月1日起生效（全年保障）｜出發前核對涵蓋業餘滑雪／冬季航班延誤條款。"
    },
    Lexie: {
      insuredName: "Lexie",
      provider: "",
      policyNumber: "",
      hotline24h: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      note: "投保提示：記得確認保單涵蓋「業餘滑雪／單板滑雪 (Snowboarding)」及冬季航班延誤保障。"
    }
  },

  days: [
    {
      dayNum: 1,
      date: "2027-01-11",
      weekday: "星期一",
      region: "香港 ➔ 台北轉機 ➔ 東京",
      headline: "啟程抵東京・已訂淺草百年名店「ちんや Chinya」壽喜燒晚餐・東京夜色",
      tip: "⚠️ 20:00 淺草 Chinya 遲到超過 10 分鐘無聯絡會被取消！CX450 16:50 到成田 T2，搭「京成 Access 特急」約 58 分鐘免轉車直達都營淺草站（A2b 升降機出口），行 2–3 分鐘即到已訂嘅 KOKO 酒店淺草駒形 Check-in 放低行李（唔使鎖 Locker！），再輕鬆行約 10 分鐘去食 20:00 壽喜燒（ZEXQGC）。如航班延誤務必即致電 +81-3-3841-0010。",
      photos: [
        { id: "p-d1-1", src: "./photos/d1-1.jpg", title: "國泰 CX450 啟程飛往日本", caption: "香港 T1 出發經台北轉機飛往東京成田", mapUrl: "https://www.google.com/maps/search/?api=1&query=Hong+Kong+International+Airport" },
        { id: "p-d1-2", src: "./photos/d1-2.jpg", title: "成田進東京市區鐵道", caption: "成田 T2 搭京成 Access 特急直達都營淺草站 A2b，行 2–3 分鐘即到酒店", mapUrl: "https://www.google.com/maps/search/?api=1&query=Asakusa+Station+Tokyo" },
        { id: "p-d1-4", src: "./photos/sukiyaki.jpg", title: "✓ 已訂晚餐：淺草 ちんや Chinya 壽喜燒", caption: "1880 年明治創業老店｜20:00 [Sukiyaki] Kaede 套餐（¥8,800/人）", mapUrl: "https://www.google.com/maps/search/?api=1&query=Chinya+2-16-1+Hanakawado+Taito+Tokyo" },
        { id: "p-d1-3", src: "./photos/d1-3.jpg", title: "東京冬日晴空塔／鐵塔夜色", caption: "淺草花川戶隅田川旁食飽壽喜燒散步望東京夜景", mapUrl: "https://www.google.com/maps/search/?api=1&query=Sumida+Park+Asakusa" }
      ],
      items: [
        {
          id: "d1-1",
          time: "10:00",
          category: "航班",
          status: "confirmed",
          title: "國泰 CX450 香港起飛（經台北桃園 T1 轉機）",
          desc: "訂位編號：5P3TZ4（2人共 52,000 Asia Miles + HK$3,022 · 座位未揀）。07:45 到香港機場 T1 寄艙；11:45–12:50 經停台北桃園，預計日本時間 16:50 抵東京成田 T2。",
          officialUrl: "https://www.cathaypacific.com/cx/zh_HK.html",
          officialLabel: "國泰航空官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Narita+Airport+Terminal+2"
        },
        {
          id: "d1-2",
          time: "17:55",
          category: "交通",
          status: "recommended",
          title: "成田 T2 搭京成 Access 特急直達都營淺草站（約 58 分鐘免轉車，A2b 升降機出口）",
          desc: "由成田 T2 搭京成 Access 特急直達都營淺草站（往羽田機場／西馬込方向），出 A2b 升降機出口行 2–3 分鐘即到 KOKO 酒店淺草駒形放低大喼，完全唔使搵 Locker，再輕鬆行去食 20:00 Chinya！",
          officialUrl: "https://www.keisei.co.jp/keisei/tetudou/skyliner/tc/",
          officialLabel: "京成電鐵繁中指南",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Asakusa+Station+Tokyo"
        },
        {
          id: "d1-2b",
          time: "19:05",
          category: "住宿",
          status: "confirmed",
          title: "✓ 已預訂 Check-in：KOKO 酒店淺草駒形 (KOKO HOTEL Asakusa Komagata)",
          desc: "Agoda Ref：1815659646（酒店 Ref：RYa0nwmzmu）｜雙床禁煙 · 免費取消｜US$133.07 ≈ HK$1,043（1月8號扣款）｜地址：〒111-0043 東京都台東區駒形 2-7-5（+81-3-6777-1188）｜放低行李輕裝行約 10 分鐘去淺草ちんや食壽喜燒！",
          officialUrl: "https://www.koko-hotels.com/asakusa_komagata/",
          officialLabel: "KOKO 酒店淺草駒形官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=KOKO+HOTEL+Asakusa+Komagata"
        },
        {
          id: "d1-3",
          time: "20:00",
          category: "美食",
          status: "confirmed",
          title: "✓ 已訂座晚餐：淺草 ちんや (Chinya) 百年壽喜燒老店",
          desc: "TableCheck Ref：ZEXQGC｜20:00 餐桌席 (Table · 2位)｜楓コース ¥19,360 ≈ HK$937（2人合計，到店付）。地址：東京都台東區花川戶 2-16-1（由酒店行約 10 分鐘，+81-3-3841-0010）。⚠️ 重要條款：遲到超過 10 分鐘未致電通知，餐廳有機會自動取消訂座！",
          photoSpot: {
            spot: "飯後漫步隅田川花川戶河畔 ／ 吾妻橋拍夜燈東京晴空塔",
            filmSim: "Nostalgic Neg.",
            tip: "Chinya 門口行 2 分鐘就係隅田川河濱步道，食完壽喜燒喺言問橋／吾妻橋用欄杆借力拍暖光晴空塔倒影超有東京冬夜氣氛！"
          },
          officialUrl: "https://chinya.co.jp/",
          officialLabel: "淺草ちんや Chinya 官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Chinya+2-16-1+Hanakawado+Taito+Tokyo"
        }
      ]
    },
    {
      dayNum: 2,
      date: "2027-01-12",
      weekday: "星期二",
      region: "東京市區",
      headline: "東京冬日 City Walk 攝影路線（明治神宮・貓街・宮下公園・飲兵衛橫丁）・已訂澀谷 Omakase",
      tip: "📸 全日由原宿一路慢行到澀谷，拎住 Fujifilm X-M5 拍勻森林鳥居、潮流窄巷、空中公園天台、昭和紅燈籠小巷同藍調十字路口，最後行 4 分鐘直入 Shibuya Stream 3F 食 19:30 已訂座嘅 SUSHI TOKYO TEN（⚠️ 全無現金店）！",
      photos: [
        { id: "p-d2-1", src: "./photos/d2-1.jpg", title: "明治神宮森林本殿", caption: "新年一月清幽莊嚴嘅東京都心參拜與晨光機位", mapUrl: "https://www.google.com/maps/search/?api=1&query=Meiji+Jingu+Tokyo" },
        { id: "p-d2-2", src: "./photos/miyashita-park.jpg", title: "澀谷 MIYASHITA PARK 空中公園", caption: "免費天台望 JR 列車穿梭＋潮流文青 City Walk 打卡點", mapUrl: "https://www.google.com/maps/search/?api=1&query=MIYASHITA+PARK+Shibuya" },
        { id: "p-d2-3", src: "./photos/d2-3.jpg", title: "澀谷十字路口藍調街拍", caption: "於 Mark City 連廊玻璃橋免費高角度俯拍十字路口人潮", mapUrl: "https://www.google.com/maps/search/?api=1&query=Shibuya+Scramble+Crossing" },
        { id: "p-d2-4", src: "./photos/d5-4.jpg", title: "✓ 已訂晚餐：SUSHI TOKYO TEN Shibuya", caption: "19:30 吧檯席江戶前 Omakase（Shibuya Stream 3F）", mapUrl: "https://www.google.com/maps/search/?api=1&query=SUSHI+TOKYO+TEN+Shibuya+Stream" }
      ],
      items: [
        {
          id: "d2-1",
          time: "09:30",
          category: "景點",
          status: "recommended",
          title: "City Walk 第一站：明治神宮新年參拜（森林晨光）",
          desc: "山手線直達原宿站，由南參道大鳥居一路行入森木清幽本殿，感受東京冬日寧靜一面。",
          photoSpot: {
            spot: "南參道巨型木鳥居 ＋ 清酒菰樽牆（早上側逆光）",
            filmSim: "REALA ACE",
            tip: "09:30 晨光穿過森林斜射落鳥居，拉開 X-M5 側翻芒低角度仰拍，避開人群之餘木紋與膚色極自然通透。"
          },
          officialUrl: "https://www.meijijingu.or.jp/en/",
          officialLabel: "明治神宮官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Meiji+Jingu+Tokyo"
        },
        {
          id: "d2-2",
          time: "11:30",
          category: "購物",
          status: "recommended",
          title: "City Walk 第二站：表參道 ➔ 裏原宿「貓街 Cat Street」精品咖啡＆潮流街拍",
          desc: "由表參道 Tokyu Plaza 漫步轉入無車行人專區「貓街 Cat Street」，逛日系古著、潮流品牌同精品咖啡店（或順路行去神宮前食午餐）。",
          photoSpot: {
            spot: "Tokyu Plaza 萬花筒鏡面扶手梯入口 ＋ 貓街窄巷冬日斜陽背影街拍",
            filmSim: "Classic Neg.",
            tip: "喺扶手梯頂往下或對面斑馬線拍鏡面反射人潮，行入貓街用中焦段影 Lexie 行過斜陽小店街角，Classic Neg. 一扭即出日系雜誌街拍感！"
          },
          officialUrl: "",
          officialLabel: "",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Cat+Street+Harajuku+Tokyo"
        },
        {
          id: "d2-3",
          time: "15:30",
          category: "景點",
          status: "recommended",
          title: "City Walk 第三站：MIYASHITA PARK 天台 ➔ 澀谷「のんべい横丁」➔ 澀谷十字路口藍調街拍",
          desc: "順住貓街行落嚟就係免費入場嘅宮下公園空中天台（望 JR 山手線火車＋澀谷天際線）；16:45 藍調時刻行 2 分鐘轉入高架橋下昭和紅燈籠窄巷「のんべい横丁 (飲兵衛橫丁)」，最後去澀谷 Mark City 連廊玻璃橋免費高角度影十字路口夜色，影完行 4 分鐘直入 Shibuya Stream 食晚飯！",
          photoSpot: {
            spot: "宮下公園天台鐵道景觀位 ＋ 飲兵衛橫丁紅燈籠小巷 ＋ Mark City 免費高空俯拍十字路口",
            filmSim: "Nostalgic Neg. / Classic Neg.",
            tip: "16:45–17:30 藍調時分喺「のんべい横丁」影昭和暖紅燈籠 vs 背後摩天大樓新舊對比超正！喺 Mark City 玻璃橋將鏡頭貼近玻璃＋開 1/60s 穩住機身，免費影到媲美展望台嘅澀谷十字路口夜景！"
          },
          officialUrl: "https://www.miyashita-park.tokyo/",
          officialLabel: "MIYASHITA PARK 官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Shibuya+Nonbei+Yokocho"
        },
        {
          id: "d2-4",
          time: "19:30",
          category: "美食",
          status: "confirmed",
          title: "✓ 已訂座晚餐：SUSHI TOKYO TEN Shibuya（澀谷 Omakase 廚師發辦）",
          desc: "TableCheck Ref：LQLCL9｜19:30 吧檯席 (Counter seats · 2位)｜Evening Omakase ¥19,800 ≈ HK$958（2人合計，到店付）。位於 Shibuya Stream 3F（+81-3-6427-5076）。⚠️ 全無現金店 (Fully Cashless)，只收信用卡或電子支付；24小時內取消收 100%。食完搭銀座線直達淺草返酒店執喼（約 34 分鐘），準備聽朝搭 05:03／05:16 直達羽田 T2 班次！",
          photoSpot: {
            spot: "吧檯席近距離拍師傅手握壽司（務必開靜音快門／關閃光燈）",
            filmSim: "ASTIA / REALA ACE",
            tip: "吧檯暖光下用大光圈近拍江戶前壽司魚生油潤光澤，記得喺 X-M5 設定開啟「電子靜音快門」保持禮儀。"
          },
          officialUrl: "https://sushitokyo-ten.com/",
          officialLabel: "SUSHI TOKYO TEN 官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=SUSHI+TOKYO+TEN+Shibuya+Stream"
        }
      ]
    },
    {
      dayNum: 3,
      date: "2027-01-13",
      weekday: "星期三",
      region: "東京羽田 ✈️ 札幌・三井 Outlet",
      headline: "HD11 早機抵新千歲機場先休息・三井 Outlet 掃貨 2–3 小時・札幌散步・晚餐成吉思汗烤羊肉",
      tip: "❄️ 06:50 羽田 T2 起飛（已出票 HD11），由都營淺草站搭直通京急線免轉車去羽田 T2：首選 05:03 快特（約 05:42 抵）或後備 05:16 急行（約 05:57 抵）！⚠️ 切勿搭錯 05:26／05:36（只到西馬込）；05:47 班次 06:28 先到機場太趕！08:20 抵達新千歲後，因為三井 Outlet 10:00 先開門，剛好喺機場嘆咖啡休息一下再出發，行足 2–3 小時掃貨後入札幌連住 3 晚免搬喼！",
      photos: [
        { id: "p-d3-s1", src: "./photos/mitsui-outlet.jpg", title: "三井 Outlet Park 札幌北廣島", caption: "北海道第一站！由新千歲機場直達巴士 35 分鐘即到血拼掃貨", mapUrl: "https://www.google.com/maps/search/?api=1&query=Mitsui+Outlet+Park+Sapporo+Kitahiroshima" },
        { id: "p-d3-s2", src: "./photos/d8-3.jpg", title: "初見札幌：大通公園與電視塔", caption: "貫穿市中心嘅銀白雪景大道與冬日燈飾", mapUrl: "https://www.google.com/maps/search/?api=1&query=Odori+Park+Sapporo" },
        { id: "p-d3-s3", src: "./photos/sapporo-clock.jpg", title: "札幌市時計台（1月冬日實景）", caption: "北海道最具代表性嘅百年木造鐘樓地標", mapUrl: "https://www.google.com/maps/search/?api=1&query=Sapporo+Clock+Tower" },
        { id: "p-d3-s4", src: "./photos/d9-4.jpg", title: "薄野十字路口 NIKKA 霓虹雪夜", caption: "北海道最繁華不夜城，飄雪配巨型霓虹招牌打卡必到", mapUrl: "https://www.google.com/maps/search/?api=1&query=Susukino+Sapporo" }
      ],
      items: [
        {
          id: "d3-0",
          time: "05:03",
          category: "交通",
          status: "recommended",
          title: "都營淺草站搭直通京急快特／急行直達羽田機場 T2（約 39–41 分鐘免轉車）",
          desc: "平日清晨由都營淺草站免轉車直達羽田 T1·2 站：首選 05:03 快特（約 05:42 抵），後備 05:16 急行（約 05:57 抵）。⚠️ 切勿搭錯 05:26／05:36（只到西馬込）；05:47 班次 06:28 先到機場太趕！AIR DO 國內線建議起飛前 45–60 分鐘到櫃位寄艙。",
          officialUrl: "https://www.airdo.jp/en/",
          officialLabel: "AIR DO 登機須知",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Haneda+Airport+Terminal+2"
        },
        {
          id: "d3-1",
          time: "06:50",
          category: "航班",
          status: "confirmed",
          title: "✓ 已出票：AIR DO HD11 東京羽田 T2 (06:50) ➔ 札幌新千歲 (08:20)",
          desc: "訂位編號：59SIHQ｜座位：Oldfield 28G、Lexie 28F｜各包 2 件寄艙行李 (2PC)。08:20 降落新千歲國內線，準備開啟北海道六日冬雪之旅！",
          officialUrl: "https://www.airdo.jp/en/",
          officialLabel: "AIR DO 官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=New+Chitose+Airport"
        },
        {
          id: "d3-1b",
          time: "08:25",
          category: "美食",
          status: "recommended",
          title: "抵達新千歲機場先休息一下（飲杯咖啡／輕食／換好保暖冬裝）",
          desc: "因為三井 Outlet 朝早 10:00 先開門，今朝又 05:00 早起趕早機，攞完行李正好喺新千歲國內線 2F／3F 搵間 Cafe 嘆杯熱飲或食件北海道牛奶軟雪糕休息 45–60 分鐘，換好厚羽絨同防滑靴再出發！",
          officialUrl: "https://www.hokkaido-airports.com/zh-CHT/new-chitose/",
          officialLabel: "新千歲機場官方網站",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=New+Chitose+Airport"
        },
        {
          id: "d3-1c",
          time: "08:40",
          category: "交通",
          status: "confirmed",
          title: "✓ 新千歲機場 JR 櫃檯換領北海道 5 日 Pass ＋ 領取 3 程北斗指定席車票",
          desc: "落機攞完行李即去國內線 B1F JR Information Desk，憑兩人護照正本換領已買 JR 北海道 5 日 Pass ×2（指定 14/1 開始用，14–18/1），順手領埋北斗 6 號（16/1）、9 號（17/1）、1 號（18/1）指定席實體車票，之後唔使再排隊搞。⚠️ Pass 只可喺北海道換領，成田／羽田換唔到！",
          officialUrl: "https://www.jrhokkaido.co.jp/global/chinese/index.html",
          officialLabel: "JR 北海道繁中官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=New+Chitose+Airport+JR+Information+Desk"
        },
        {
          id: "d3-2",
          time: "09:30",
          category: "購物",
          status: "recommended",
          title: "三井 Outlet Park 札幌北廣島（行足 3 小時掃貨＋美食廣場午餐）",
          desc: "於新千歲國內線 22 號（ANA 側）或 14 號（JAL 側）巴士站搭北海道中央巴士直達「三井アウトレットパーク入口」（約 30–35 分鐘，¥1,400）。大喼可鎖 Clover Mall 1F 西口大型 ¥100 退幣式儲物櫃（免費退幣）；10:00–13:15 逛足約 3 小時，13:15 搭巴士／JR 返札幌市中心掃冬裝／運動雪具牌子，順便喺 2F 大型北海道美食廣場食十勝豚丼／拉麵！",
          officialUrl: "https://mitsui-shopping-park.com/mop/sapporo/tw/",
          officialLabel: "三井 Outlet 札幌官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Mitsui+Outlet+Park+Sapporo+Kitahiroshima"
        },
        {
          id: "d3-3",
          time: "14:00",
          category: "住宿",
          status: "confirmed",
          title: "✓ 已預訂 Check-in（連住 3 晚）：KOKO 酒店-札幌大通 (KOKO HOTEL Sapporo Odori)",
          desc: "Agoda Ref：1815693845｜高級雙床禁煙 · 免費取消｜¥56,273 ≈ HK$2,724（1月10號扣款）＋住宿稅 ¥1,800 到店付｜地址：〒060-0061 北海道札幌市中央區南1條西6丁目8-1（+81-11-200-6720）｜大通站 1 號出口行約 4 分鐘！",
          officialUrl: "https://www.koko-hotels.com/sapporo_odori/",
          officialLabel: "KOKO 札幌大通官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=KOKO+HOTEL+Sapporo+Odori"
        },
        {
          id: "d3-4",
          time: "16:00",
          category: "景點",
          status: "recommended",
          title: "札幌市區輕鬆行下（札幌市時計台・大通公園白色燈樹節・地下歩行空間）",
          desc: "漫步札幌最經典市中心雪景地標，太凍可以隨時落「チ・カ・ホ (地下歩行空間)」避寒逛街！傍晚大通公園亮起冬日燈飾，氣氛超浪漫！",
          photoSpot: {
            spot: "時計台對面 MN ビル二樓免費攝影台 ＋ 大通公園 3 丁目噴水池直望電視塔",
            filmSim: "REALA ACE / Nostalgic Neg.",
            tip: "時計台對面「MN ビル」2 樓露台係官方隱藏版平視打卡位！黃昏大通公園亮燈後轉 Nostalgic Neg. 影雪地燈海人像超靚。"
          },
          officialUrl: "https://www.sapporo.travel/zh-tw/",
          officialLabel: "札幌官方旅遊網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Odori+Park+Sapporo"
        },
        {
          id: "d3-5",
          time: "19:00",
          category: "美食",
          status: "recommended",
          title: "薄野晚餐：成吉思汗烤羊肉（達摩 だるま）＋ 薄野十字路口打卡",
          desc: "炭火烤北海道鮮嫩羊肉配札幌生啤（不設預約建議早啲排隊，有 5.5・6.4・本店等多間分店），食飽喺薄野十字路口影雪夜霓虹，步行約 8 分鐘即返大通酒店休息備戰聽日滑雪！",
          photoSpot: {
            spot: "薄野十字路口（Susukino Crossing）對面馬路拍 NIKKA 威士忌霓虹牌＋雪夜電車",
            filmSim: "Classic Neg.",
            tip: "等札幌市電路面電車駛過十字路口時連拍，Classic Neg. 拍飄雪中嘅五彩霓虹招牌菲林感爆棚！"
          },
          officialUrl: "https://sapporo-jingisukan.info/",
          officialLabel: "成吉思汗達摩官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Susukino+Crossing+NIKKA+Sign"
        }
      ]
    },
    {
      dayNum: 4,
      date: "2027-01-14",
      weekday: "星期四",
      region: "札幌近郊 🏂 手稻滑雪場",
      headline: "手稻滑雪場 1 日粉雪 Snowboarding・晚餐狸小路鮮蠔・札幌雪夜 City Walk",
      tip: "🏂 星期四平日雪場人流最少、練板最爽！手稻分下山【Olympia 區（平緩寬闊最適合新手／熱身）】同上山【Highland 區（海景粉雪道）】。官網提前買雪票平 ¥1,000！滑完雪返市區食北海道厚岸蠔再行個雪夜 City Walk！",
      photos: [
        { id: "p-d4-t1", src: "./photos/d6-1.jpg", title: "札幌手稻滑雪場俯瞰市區與海灣", caption: "距離札幌站僅約 40 分鐘車程嘅冬奧級海景雪場", mapUrl: "https://www.google.com/maps/search/?api=1&query=Sapporo+Teine+Ski+Resort" },
        { id: "p-d4-t2", src: "./photos/d6-2.jpg", title: "北海道頂級粉雪 Snowboarding", caption: "1 月正值北海道雪質最鬆軟綿密嘅 Powder Season", mapUrl: "https://www.google.com/maps/search/?api=1&query=Sapporo+Teine+Olympia+Ski+Center" },
        { id: "p-d4-t3", src: "./photos/oysters.jpg", title: "晚餐：狸小路新鮮北海道厚岸蠔", caption: "生蠔刺身＋招牌鐵盒蒸蠔，滑完雪一秒回血", mapUrl: "https://www.google.com/maps/search/?api=1&query=カキ小屋+ルンゴカーニバル+狸小路" },
        { id: "p-d4-t4", src: "./photos/tanukikoji.jpg", title: "札幌雪夜 City Walk：狸小路商店街", caption: "有蓋拱廊唔怕風雪，順路影札幌市電與街頭霓虹", mapUrl: "https://www.google.com/maps/search/?api=1&query=Tanukikoji+Shopping+Street+Sapporo" }
      ],
      items: [
        {
          id: "d4-1",
          time: "08:00",
          category: "交通",
          status: "recommended",
          title: "前往手稻滑雪場（JR＋手稻山線巴士 或 BIGRUNS 直達巴士）",
          desc: "方案A：JR 札幌站搭 15 分鐘到「手稻站」南口 3 號站牌轉 JR 北海道巴士（約 16 分鐘到 Olympia 區，車費約 ¥1,000）。方案B：提前預約 BIGRUNS 酒店直達巴士＋雪票套票。",
          officialUrl: "https://sapporo-teine.com/snow/lang/en/",
          officialLabel: "手稻滑雪場官方英文網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Sapporo+Teine+Olympia+Ski+Center"
        },
        {
          id: "d4-2",
          time: "09:00",
          category: "滑雪",
          status: "recommended",
          title: "手稻滑雪場 walk-up 買雪票＆租裝備 ＋ 全日北海道粉雪 Snowboarding！",
          desc: "今日開始啟用已買 **JR 北海道 5 日 Pass（14–18/1，¥44,000/2人）**，搭 JR 札幌⇄手稻免再買票！雪票及 Snowboard 全套裝備未 book，計畫 walk-up 現場購買及租借（全套租借約 ¥13,500–¥16,500）。中午喺雪場餐廳食咖喱豬扒飯望石狩灣海景！",
          photoSpot: {
            spot: "手稻雪道遠眺札幌市區與石狩灣海景位",
            filmSim: "REALA ACE / Velvia",
            tip: "雪地陽光極刺眼，將 X-M5 LCD 亮度調至 +4、曝光補償 +1.0 EV、快門 ≥ 1/1000s（亦可轉 Vlog 模式拍 6.2K / 慢動作衝雪片）。⚠️ 滑行時相機務必放有拉鍊防撞內袋，切勿掛頸滑！"
          },
          officialUrl: "https://sapporo-teine.com/snow/lang/en/",
          officialLabel: "官網雪票及雪具預約",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Sapporo+Teine+Ski+Resort"
        },
        {
          id: "d4-3",
          time: "16:30",
          category: "交通",
          status: "recommended",
          title: "歸還裝備・乘巴士＋JR ➔ 地鐵返 KOKO 酒店-札幌大通沖熱水涼回血",
          desc: "滑完一日雪經札幌站轉 1 個站地鐵到大通站即返酒店，沖個熱水涼換輕便衫出門食生蠔！",
          officialUrl: "",
          officialLabel: "",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=KOKO+HOTEL+Sapporo+Odori"
        },
        {
          id: "d4-4",
          time: "19:00",
          category: "美食",
          status: "recommended",
          title: "晚餐：狸小路食北海道新鮮生蠔／鐵盒蒸蠔（カキ小屋 ルンゴカーニバル 狸小路店）",
          desc: "位於狸小路 4 丁目（南3條西4丁目20-1，Donki 隔離），主打每日厚岸直送超抵生蠔同招牌「鐵盒蒸蠔 (牡蠣ガンガン蒸し)」！（⏳ 未 book：入住札幌酒店後請前台協助致電預約；後備「大厚岸」或「牡蠣屋 Wine&Sake」。）",
          officialUrl: "https://www.hotpepper.jp/strJ001278149/",
          officialLabel: "Hot Pepper 預約／店舖頁",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=カキ小屋+ルンゴカーニバル+狸小路"
        },
        {
          id: "d4-5",
          time: "20:45",
          category: "景點",
          status: "recommended",
          title: "札幌雪夜 City Walk（狸小路有蓋拱廊 ➔ 札幌市電 ➔ 大通公園夜色街拍）",
          desc: "食飽鮮蠔順住狸小路商店街一路慢行，逛 Donki／北海道手信店，再沿札幌市電軌道行去大通公園影雪夜燈火！",
          photoSpot: {
            spot: "狸小路 4 丁目有蓋拱廊霓虹 ＋ 札幌市電雪夜電車軌跡 ＋ 大通公園燈飾倒影",
            filmSim: "Classic Neg. / Nostalgic Neg.",
            tip: "夜晚街頭有雪反射補光，將 X-M5 ISO 設 Auto (上限 6400)、快門 1/125s，扭去 Classic Neg. 影拱廊燈牌與市電車廂超有北海道冬夜電影感！"
          },
          officialUrl: "https://www.sapporo.travel/zh-tw/",
          officialLabel: "札幌官方旅遊網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Tanukikoji+Shopping+Street+Sapporo"
        }
      ]
    },
    {
      dayNum: 5,
      date: "2027-01-15",
      weekday: "星期五",
      region: "札幌 🚆 小樽浪漫一日遊",
      headline: "小樽音樂盒堂蒸汽鐘・Chiikawa もぐもぐ本舗・小樽運河雪夜・札幌宵夜芭菲",
      tip: "🎀 滑完雪翌日輕鬆搭 32 分鐘 JR 快速直達小樽！堺町通一次過行勻音樂盒堂蒸汽鐘＋「ちいかわもぐもぐ本舗 小樽店」＋小樽運河藍調雪夜，返札幌再順路逛 PARCO B2F Chiikawa Land，最後嘆杯札幌名物「〆パフェ」宵夜芭菲完美收尾！（⚠️ 星期五宵夜芭菲開到凌晨 01:00–02:00，現場候位不設預約）",
      photos: [
        { id: "p-d5-o1", src: "./photos/d5-1.jpg", title: "小樽運河冬夜雪燈與煤氣燈", caption: "日落藍調時刻倉庫積雪配暖黃燈火，浪漫度滿分", mapUrl: "https://www.google.com/maps/search/?api=1&query=Otaru+Canal" },
        { id: "p-d5-o2", src: "./photos/d5-3.jpg", title: "小樽音樂盒堂本館與蒸汽鐘", caption: "堺町通地標古蹟，旁邊就係 LeTAO 雙層芝士蛋糕總店", mapUrl: "https://www.google.com/maps/search/?api=1&query=Otaru+Music+Box+Museum" },
        { id: "p-d5-o3", src: "./photos/d5-4.jpg", title: "小樽新鮮握壽司與堺町美食", caption: "逛完 Chiikawa もぐもぐ本舗順路嘆北海道握壽司同甜品", mapUrl: "https://www.google.com/maps/search/?api=1&query=Sakaimachi+Street+Otaru" },
        { id: "p-d5-o4", src: "./photos/parfait.jpg", title: "札幌名物「〆パフェ」宵夜芭菲", caption: "星期五開到凌晨 01:00–02:00！必試「佐藤」或「Parfaiteria PaL」", mapUrl: "https://www.google.com/maps/search/?api=1&query=パフェ、珈琲、酒、佐藤+札幌" }
      ],
      items: [
        {
          id: "d5-1",
          time: "09:30",
          category: "交通",
          status: "recommended",
          title: "JR 快速 Airport 號：札幌站 ➔ 南小樽站（約 32 分鐘，海景雪岸）",
          desc: "✓ 可用已買 **JR 北海道 5 日 Pass（14–18/1）** 直接入閘！記住坐車頭右邊窗位睇石狩灣雪海；喺「南小樽站」落車順住微斜路向下行去堺町通最省力唔使行上斜。",
          officialUrl: "https://www.jrhokkaido.co.jp/global/chinese/index.html",
          officialLabel: "JR 北海道繁中官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Minami-Otaru+Station"
        },
        {
          id: "d5-2",
          time: "10:15",
          category: "景點",
          status: "recommended",
          title: "小樽音樂盒堂本館＆蒸汽鐘 ＋ 堺町通散步",
          desc: "參觀百年紅磚木造音樂盒堂，欣賞門口每 15 分鐘噴白煙報時嘅世界最大型蒸汽鐘，順路行北一硝子同 LeTAO 總店！",
          photoSpot: {
            spot: "音樂盒堂門前蒸汽鐘（整點／15／30／45 分噴白煙）＋ 北一硝子三號館煤油燈茶室",
            filmSim: "Nostalgic Neg.",
            tip: "夾準蒸汽鐘噴出白煙配紅磚雪景連拍；北一硝子室內百盞煤油燈用大光圈拍人像超夢幻。"
          },
          officialUrl: "https://otaru.gr.jp/zh-tw",
          officialLabel: "小樽觀光協會官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Otaru+Music+Box+Museum"
        },
        {
          id: "d5-3",
          time: "11:30",
          category: "購物",
          status: "recommended",
          title: "ちいかわもぐもぐ本舗 小樽店 (Chiikawa Mogumogu 本舖) ＋ 堺町通午餐",
          desc: "地址：小樽市堺町 6-1（營業 09:30–17:30）｜大正浪漫和風主題官方概念店，仲有全日本首間獨立 Chiikawa 雞蛋糕外賣店！買完限定公仔同美食手信，順路喺堺町通食小樽握壽司／三角市場海鮮丼同 LeTAO 芝士蛋糕（新商品發售日有機會需事前預約，出發前可留意官網）。",
          officialUrl: "https://www.chiikawamogumogu.jp/stores/otaru/",
          officialLabel: "Chiikawa 本舖小樽店官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=ちいかわもぐもぐ本舗+小樽店"
        },
        {
          id: "d5-4",
          time: "16:25",
          category: "景點",
          status: "recommended",
          title: "小樽運河藍調煤氣燈雪夜（淺草橋 ＆ 中央橋）",
          desc: "1 月約 16:25 日落，運河煤氣燈亮起映照厚雪石倉，係北海道最浪漫嘅經典打卡時刻！",
          photoSpot: {
            spot: "淺草橋正中央（經典全景位）＋ 中央橋／運河散步道（避開人群人像位）",
            filmSim: "Nostalgic Neg.",
            tip: "16:25–17:00 藍調時刻必到！淺草橋影完大景後行落運河邊石板步道，用煤氣燈暖光水面倒影做散景幫 Lexie 影半身人像一流！"
          },
          officialUrl: "",
          officialLabel: "",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Asakusa+Bridge+Otaru+Canal"
        },
        {
          id: "d5-5",
          time: "18:30",
          category: "購物",
          status: "recommended",
          title: "JR 返抵札幌：順路逛 ちいかわらんど 札幌パルコ店 (PARCO B2F) ＋ 狸小路晚餐",
          desc: "由小樽站搭 JR 快速 32 分鐘返札幌！如果時間鬆動可趕 20:00 關門前衝「札幌 PARCO B2F（大通站直結）」逛齊常設 Chiikawa Land 札幌店，再於大通／狸小路附近食晚餐（如湯咖喱 GARAKU／拉麵）。",
          officialUrl: "https://s-garaku.com/",
          officialLabel: "後備晚餐 GARAKU 官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=札幌PARCO"
        },
        {
          id: "d5-6",
          time: "21:00",
          category: "美食",
          status: "recommended",
          title: "札幌名物「〆パフェ」宵夜芭菲（パフェ、珈琲、酒、佐藤 ／ Parfaiteria PaL）",
          desc: "札幌獨有深夜芭菲文化！星期五兩間人氣名店都開到凌晨：①「パフェ、珈琲、酒、佐藤」大通站 36 號出口行 30 秒（週五 13:00–01:00，招牌鹽焦糖開心果）；②「夜パフェ専門店 パフェテリア パル」薄野站 3 分鐘（週五 18:00–02:00，官網 yoru-parfait-gaku.com）。⚠️ 多數店舖不設預約，需現場候位！",
          officialUrl: "https://pf-sato.com/",
          officialLabel: "佐藤芭菲官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=パフェ、珈琲、酒、佐藤+札幌"
        }
      ]
    },
    {
      dayNum: 6,
      date: "2027-01-16",
      weekday: "星期六",
      region: "札幌 🚄 道南函館",
      headline: "南下港都函館・熱帶植物園睇馬騮浸溫泉・函館山百萬夜景・夜遊金森倉庫點燈＆幸運小丑晚餐",
      tip: "⚠️ 函館山山頂冬季夜晚海風極強（體感 -10°C），必戴冷帽、頸巾同手套！函館山纜車 1 月營業 10:00–21:00。另外留意：**金森紅磚倉庫室內店舖 19:00 關門**（室外點燈亮至 22:00），睇完夜景建議 **18:15 前落山**先買手信，再去開到 **22:00**（L.O. 21:30）嘅幸運小丑碼頭末廣店嘆晚餐！",
      photos: [
        { id: "p-d6-h1", src: "./photos/d3-3.jpg", title: "函館山世界三大百萬夜景", caption: "雙海灣夾住璀璨雪夜燈火，16:15 上山睇齊藍調時刻", mapUrl: "https://www.google.com/maps/search/?api=1&query=Mt.+Hakodate+Ropeway" },
        { id: "p-d6-h2", src: "./photos/hakodate-botanical.jpg", title: "函館市熱帶植物園・冬季限定馬騮浸溫泉", caption: "12月至5月限定「サル山温泉」，冬雪中睇成群日本獼猴歎露天溫泉", mapUrl: "https://www.google.com/maps/search/?api=1&query=Hakodate+Tropical+Botanical+Garden" },
        { id: "p-d6-h3", src: "./photos/d3-1.jpg", title: "金森紅磚倉庫冬夜點燈", caption: "夜景後漫步紅磚倉庫與海灣運河點燈（亮燈至 22:00，室內店舖營業至 19:00）", mapUrl: "https://www.google.com/maps/search/?api=1&query=Kanemori+Red+Brick+Warehouse" },
        { id: "p-d6-h4", src: "./photos/d3-4.jpg", title: "晚餐：幸運小丑漢堡 Lucky Pierrot", caption: "碼頭末廣店開到 22:00（L.O. 21:30），睇完夜景慢慢嘆中華雞腿漢堡", mapUrl: "https://www.google.com/maps/search/?api=1&query=Lucky+Pierrot+Marina+Suehiro" }
      ],
      items: [
        {
          id: "d6-1",
          time: "08:43",
          category: "交通",
          status: "confirmed",
          title: "✓ 已劃位：JR 特急北斗 6 號 札幌 (08:43) ➔ 函館 (12:33) · 4號車廂 14A/14B",
          desc: "JR 北海道 5 日 Pass 劃位 ¥0（JR 官網「Your Reservations」查閱，無獨立 Ref，需提前換領實體車票）。（小貼士：如果 Outlet 戰利品唔想拖落函館，可直接用黑貓宅急便寄去 18–19/1 東京／成田酒店！）",
          officialUrl: "https://www.jrhokkaido.co.jp/global/chinese/index.html",
          officialLabel: "JR 北海道繁中官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Hakodate+Station"
        },
        {
          id: "d6-2",
          time: "12:45",
          category: "住宿",
          status: "confirmed",
          title: "✓ 已預訂寄放行李：東急STAY函館早市酒店 燈之湯 ＋ 函館站前輕便午餐",
          desc: "Agoda Ref：1815696864｜Hollywood 雙床禁煙（淨房）· ¥16,000 ≈ HK$774（到店付，入湯稅另計）｜JR 函館站行約 4 分鐘放低行李（+81-138-27-7109），喺站前快食函館鹽味拉麵或輕食即出發去熱帶植物園！",
          officialUrl: "https://www.tokyustay.co.jp/en/hotel/hakodate-asaichi-hokkaido/",
          officialLabel: "東急STAY函館官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Tokyu+Stay+Hakodate+Asaichi+Akarinoyu"
        },
        {
          id: "d6-3",
          time: "13:30",
          category: "景點",
          status: "recommended",
          title: "函館市熱帶植物園：冬季限定「馬騮浸溫泉 (サル山温泉)」",
          desc: "於函館站前搭函館巴士 96 系統約 20 分鐘於「熱帯植物園前」落車行 1 分鐘（或直接搭的士約 15 分鐘）。冬期營業 09:30–16:30，門票 ¥300，可即場買飼料餵浸緊露天溫泉嘅日本獼猴，園內亦有熱帶溫室同免費足湯！ ⚠️ 15:00 前離開，預留時間去八幡坂同函館山纜車，唔好睇馬騮睇到唔捨得走！",
          photoSpot: {
            spot: "サル山温泉池邊平視角（開啟動物偵測眼控對焦）",
            filmSim: "REALA ACE / Classic Chrome",
            tip: "開啟 X-M5「動物偵測＋AF-C」抓拍熱氣蒸騰中成群馬騮浸溫泉嘅趣怪表情，快門 1/500s 以上避免蒸氣同動作模糊。"
          },
          officialUrl: "https://hako-eco.com/",
          officialLabel: "函館市熱帶植物園官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Hakodate+Tropical+Botanical+Garden"
        },
        {
          id: "d6-4",
          time: "15:30",
          category: "景點",
          status: "recommended",
          title: "元町八幡坂打卡（15:30）➔ 16:15 函館山纜車・世界三大百萬夜景",
          desc: "由熱帶植物園搭的士約 20 分鐘（或市電／巴士）直達元町八幡坂影筆直雪坡連大海（斜路結冰小心滑倒），隨即於 16:15 日落前搭函館山纜車上山睇齊黃昏、藍調時刻 (Blue Hour) 同雙海灣百萬夜景！",
          photoSpot: {
            spot: "山頂展望台頂樓露天欄杆正中央（16:25–16:55 藍調黃金半小時）",
            filmSim: "Nostalgic Neg. / PROVIA",
            tip: "唔好等天全黑先影！日落後 20 分鐘天空呈深寶藍色、積雪仲有層次時最震撼。將 X-M5 機底壓實石欄杆＋開 2 秒倒數即零手震！"
          },
          officialUrl: "https://334.co.jp/",
          officialLabel: "函館山纜車官網 (即時運行狀態)",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Mt.+Hakodate+Ropeway"
        },
        {
          id: "d6-5",
          time: "18:15",
          category: "美食",
          status: "recommended",
          title: "夜景後：金森紅磚倉庫冬夜點燈 ＆ 幸運小丑漢堡晚餐 (碼頭末廣店)",
          desc: "落纜車步行約 10 分鐘即達金森紅磚倉庫！⚠️ 室內商店營業至 19:00（想買 Snaffle's 半熟芝士蛋糕記得 18:30 前先入去掃貨），室外紅磚倉庫同運河點燈亮至 22:00 打卡超靚！之後行隔離食函館限定「幸運小丑漢堡 碼頭末廣店」（營業至 22:00，L.O. 21:30；海灣本店只開至 21:00），食飽中華雞腿漢堡同芝士肉醬薯條再返東急STAY 18F「燈之湯」浸天然露天溫泉望函館灣夜景（房內多數有洗烘衣機，啱晒中途洗衫！）。",
          photoSpot: {
            spot: "金森 BAY 運河木橋夜景倒影（亮燈至 22:00）",
            filmSim: "Nostalgic Neg.",
            tip: "暖黃燈光映照紅磚牆同運河白雪，Nostalgic Neg. 一拍即出復古冬夜港都味道！"
          },
          officialUrl: "https://luckypierrot.jp/ch/",
          officialLabel: "幸運小丑官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Lucky+Pierrot+Marina+Suehiro"
        }
      ]
    },
    {
      dayNum: 7,
      date: "2027-01-17",
      weekday: "星期日",
      region: "函館朝市 🚄 登別雪見溫泉",
      headline: "函館朝市海膽活魷魚・JR 北上中途停登別・地獄谷白雪露天溫泉一泊二食",
      tip: "由函館北上途中喺「登別」停一晚浸雪見溫泉，完美將回程斬開兩截（今日坐 2.5 小時，聽朝返札幌逛白色戀人公園並提早去新千歲機場行街！）。",
      photos: [
        { id: "p-d7-n1", src: "./photos/d4-4.jpg", title: "登別地獄谷火山白煙絕景", caption: "冬季白雪覆蓋火山谷加上硫磺蒸氣湧起，震撼感十足", mapUrl: "https://www.google.com/maps/search/?api=1&query=Noboribetsu+Jigokudani" },
        { id: "p-d7-n2", src: "./photos/d4-2.jpg", title: "函館朝市海膽三文魚籽海鮮丼", caption: "必食新鮮馬糞海膽與晶瑩三文魚籽早餐", mapUrl: "https://www.google.com/maps/search/?api=1&query=Hakodate+Morning+Market" },
        { id: "p-d7-n3", src: "./photos/d4-1.jpg", title: "函館朝市早市釣活魷魚", caption: "東急STAY函館早市酒店落樓即到函館朝市，即釣即切透明活魷魚刺身", mapUrl: "https://www.google.com/maps/search/?api=1&query=Hakodate+Morning+Market" },
        { id: "p-d7-n4", src: "./photos/d4-3.jpg", title: "冬雪中奔馳嘅 JR 特急北斗號", caption: "全車指定席沿內浦灣雪岸北上登別溫泉", mapUrl: "https://www.google.com/maps/search/?api=1&query=Noboribetsu+Station" }
      ],
      items: [
        {
          id: "d7-1",
          time: "08:30",
          category: "美食",
          status: "recommended",
          title: "函館朝市早餐：現釣活魷魚刺身 ＋ 海膽三文魚籽海鮮丼",
          desc: "東急STAY函館早市酒店落樓即達函館朝市（冬季約 06:00–14:00 營業），必試きくよ食堂／一花亭たびじ海鮮丼同夕張蜜瓜。",
          officialUrl: "https://www.hakodate-asaichi.com/",
          officialLabel: "函館朝市官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Hakodate+Morning+Market"
        },
        {
          id: "d7-2",
          time: "10:45",
          category: "交通",
          status: "confirmed",
          title: "✓ 已劃位：JR 特急北斗 9 號 函館 (10:45) ➔ 登別 (13:19) · 3號車廂 14A/14B",
          desc: "JR 北海道 5 日 Pass 劃位 ¥0（JR 官網「Your Reservations」查閱）。抵達 JR 登別站後轉道南巴士約 15 分鐘直達登別溫泉總站。",
          officialUrl: "https://www.jrhokkaido.co.jp/global/chinese/index.html",
          officialLabel: "JR 北海道官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Noboribetsu+Onsen"
        },
        {
          id: "d7-3",
          time: "14:30",
          category: "景點",
          status: "recommended",
          title: "登別地獄谷白雪煙霧步道 ＋ 極樂通溫泉街",
          desc: "行木棧道近距離欣賞白雪火山谷湧出硫磺白煙，溫泉街仲有閻魔堂變臉表演同溫泉布甸。",
          photoSpot: {
            spot: "地獄谷展望台木棧道彎位（逆光拍硫磺白煙）",
            filmSim: "Classic Chrome / ACROS 黑白",
            tip: "除咗彩色 Classic Chrome，強烈推薦扭去 ACROS 黑白模式拍幾張——白雪、黑火山岩同湧起嘅蒸氣層次好似電影劇照！入旅館前記得袋好相機回溫防起霧。"
          },
          officialUrl: "https://noboribetsu-spa.jp/tw/",
          officialLabel: "登別國際觀光協會官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Noboribetsu+Jigokudani"
        },
        {
          id: "d7-4",
          time: "16:30",
          category: "住宿",
          status: "confirmed",
          title: "✓ 已預訂入住：登別溫泉 第一滝本館（高級日式房南館・包早晚自助餐）",
          desc: "Agoda Ref：1815680912｜高級日式房南館 · 免費取消｜US$411.29 ≈ HK$3,223（1月10號扣款）＋到店稅 ¥800（+81-143-84-2111）｜換浴衣嘆豐富自助餐，再浸正對住地獄谷雪景嘅 1,500 坪露天硫磺溫泉！",
          officialUrl: "https://takimotokan.co.jp/en/",
          officialLabel: "第一滝本館官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Dai-ichi+Takimotokan+Noboribetsu"
        }
      ]
    },
    {
      dayNum: 8,
      date: "2027-01-18",
      weekday: "星期一",
      region: "登別 🚆 札幌白色戀人公園 ✈️ 新千歲 ➔ 羽田",
      headline: "早班 JR 返札幌・白色戀人公園玩足半日・札幌湯咖喱 GARAKU 午餐・17:00 先去新千歲機場・HD44 返東京",
      tip: "✅ 取消旭山動物園改行白色戀人公園超輕鬆！08:37 由登別出發 09:47 到札幌站（寄存行李），玩完歐式童話雪堡再食湯咖喱 GARAKU，17:00 出發約 17:40 抵達新千歲機場，預留約 3 小時掃齊北海道限定手信、食拉麵道場晚餐甚至浸空港溫泉！⚠️ 23:30 抵羽田 T2 後，搭京急急行／普通（唔好搭快特）5 分鐘至穴守稻荷站行 4 分鐘，或直接搭的士約 10 分鐘即達 MYSTAYS 羽田酒店。",
      photos: [
        { id: "p-d8-o1", src: "./photos/shiroi-koibito.jpg", title: "白色戀人公園歐式童話園區", caption: "冬季庭園與都鐸式建築，配 X-M5 拍攝滿滿歐洲小鎮氣氛", mapUrl: "https://www.google.com/maps/search/?api=1&query=Shiroi+Koibito+Park+Sapporo" },
        { id: "p-d8-o2", src: "./photos/new-chitose.jpg", title: "新千歲機場：北海道最強機場購物街", caption: "預留約 3 小時掃勻六花亭、北菓樓、LeTAO、SNOWS 同 Royce' 朱古力工廠", mapUrl: "https://www.google.com/maps/search/?api=1&query=New+Chitose+Airport" },
        { id: "p-d8-o3", src: "./photos/d9-2.jpg", title: "新千歲機場：北海道拉麵道場晚餐", caption: "登機 HD44 前嘆埋濃郁札幌牛油粟米味噌拉麵／一幻鮮蝦湯拉麵", mapUrl: "https://www.google.com/maps/search/?api=1&query=Hokkaido+Ramen+Dojo+New+Chitose+Airport" },
        { id: "p-d8-o4", src: "./photos/d10-1.jpg", title: "晚機 HD44 飛返東京羽田 T2", caption: "23:30 降落後搭京急／的士 5–10 分鐘直達 MYSTAYS 羽田酒店", mapUrl: "https://www.google.com/maps/search/?api=1&query=HOTEL+MYSTAYS+Haneda" }
      ],
      items: [
        {
          id: "d8-1",
          time: "08:37",
          category: "交通",
          status: "confirmed",
          title: "✓ 已劃位：JR 特急北斗 1 號 登別 (08:37) ➔ 札幌 (09:47) · 3號車廂 1A/1B",
          desc: "JR 北海道 5 日 Pass（最後一日 18/1）劃位 ¥0！抵達札幌站先將大喼鎖入 Coin Locker，再轉地鐵東西線至終點「宮の沢駅」4 號出口行約 7 分鐘即到白色戀人公園！",
          officialUrl: "https://www.jrhokkaido.co.jp/global/chinese/index.html",
          officialLabel: "JR 北海道官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Sapporo+Station"
        },
        {
          id: "d8-2",
          time: "10:15",
          category: "景點",
          status: "recommended",
          title: "白色戀人公園 (Shiroi Koibito Park) 歐式童話雪堡・朱古力工廠見學",
          desc: "整體園區營業 10:00–18:00（付費工廠見學區營業至 17:30，最後入場 16:30）。影都鐸式紅磚城堡與冬季點燈庭園，行生產線見學走廊，仲可以食限定白色戀人朱古力軟雪糕同買定制餅乾盒！",
          photoSpot: {
            spot: "歐式中庭噴水池望向鐘樓城堡 ＋ 玫瑰花園冬季彩燈",
            filmSim: "REALA ACE / ASTIA",
            tip: "冬季紅磚白雪撞色極靚，開 ASTIA 令紅磚同暖光更柔和童話感！如逢整點「木偶嘉年華」音樂鐘表演記得轉 Vlog 拍短片。"
          },
          officialUrl: "https://www.shiroikoibitopark.jp/",
          officialLabel: "白色戀人公園官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Shiroi+Koibito+Park+Sapporo"
        },
        {
          id: "d8-2b",
          time: "13:30",
          category: "美食",
          status: "recommended",
          title: "札幌湯咖喱午餐：SOUP CURRY GARAKU 本店（大通）",
          desc: "白色戀人公園玩到約 12:45，搭地鐵東西線返大通食札幌名物湯咖喱 GARAKU（南3條東2丁目，雞腿湯咖喱招牌；不設預約，攞籌排隊，第一次食揀辣度 3–4）。食飽慢慢行去札幌站攞行李，17:00 先出發去機場都仲有成 3 個幾鐘買手信！",
          officialUrl: "https://s-garaku.com/",
          officialLabel: "GARAKU 官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=SOUP+CURRY+GARAKU+Sapporo"
        },
        {
          id: "d8-3",
          time: "16:30",
          category: "交通",
          status: "recommended",
          title: "返回札幌站取行李 ➔ 17:00 搭 JR 快速 Airport 號去新千歲機場（約 37 分鐘）",
          desc: "預留充裕時間慢慢行勻有「全日本最強機場」之稱嘅新千歲國內線商場！",
          officialUrl: "https://www.jrhokkaido.co.jp/global/chinese/index.html",
          officialLabel: "JR 北海道官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=New+Chitose+Airport"
        },
        {
          id: "d8-4",
          time: "17:40",
          category: "購物",
          status: "recommended",
          title: "預留約 3 小時玩新千歲機場 (CTS) ＋ 北海道拉麵道場晚餐",
          desc: "國內線 2F 一次掃勻六花亭、北菓樓、LeTAO、SNOWS、CALBEE+、美瑛選果粟米麵包；3F 逛 Royce' Chocolate World＋「北海道拉麵道場」（一幻／白樺山莊／弟子屈）晚餐；想更歎仲可以去 4F 新千歲機場溫泉浸返個湯再上機！",
          officialUrl: "https://www.hokkaido-airports.com/zh-CHT/new-chitose/spend/",
          officialLabel: "新千歲美食購物指南",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Hokkaido+Ramen+Dojo+New+Chitose+Airport"
        },
        {
          id: "d8-5",
          time: "21:45",
          category: "航班",
          status: "confirmed",
          title: "✓ 已出票：AIR DO HD44 札幌新千歲 (21:45) ➔ 東京羽田 T2 (23:30)",
          desc: "訂位編號：59SIHQ｜座位：11E / 11F｜各包 2PC 寄艙。⚠️ 23:30 抵羽田 T2 後搭京急急行／普通（切勿搭快特！）5 分鐘至穴守稻荷站行 4 分鐘，或搭的士約 10 分鐘（約 ¥2,000）直達 MYSTAYS 羽田酒店（Ref: 1815705362，¥10,852 ≈ HK$525，✅ 已確認）！",
          officialUrl: "https://www.airdo.jp/en/",
          officialLabel: "AIR DO 官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Haneda+Airport+Terminal+2"
        }
      ]
    },
    {
      dayNum: 9,
      date: "2027-01-19",
      weekday: "星期二",
      region: "東京全日血拼 🚆 入住京成成田酒店",
      headline: "淺草寺雷門仲見世通・銀座與東京站一番街最後掃貨・傍晚搭京成線入住成田里士滿酒店",
      tip: "朝早由 MYSTAYS 羽田退房後，先把大喼鎖喺「京成上野站」Coin Locker 輕鬆玩足一日東京！傍晚搭 **京成本線特急／Eveningliner**（⚠️ **Skyliner 唔停京成成田！**）約 60–65 分鐘直達京成成田站行 5 分鐘入住成田里士滿酒店；**Check-in 時記得即場預約聽朝 06:10 免費機場接駁巴！**",
      photos: [
        { id: "p-d9-t1", src: "./photos/sensoji.jpg", title: "淺草寺雷門與冬日晴空", caption: "由上野搭銀座線 5 分鐘直達，感受江戶下町新春氣息", mapUrl: "https://www.google.com/maps/search/?api=1&query=Senso-ji+Temple+Asakusa" },
        { id: "p-d9-t2", src: "./photos/ginza-dusk.jpg", title: "銀座黃昏都會街景", caption: "東京最後全日自由行！銀座旗艦店、Loft、Uniqlo 總店掃貨", mapUrl: "https://www.google.com/maps/search/?api=1&query=Ginza+Tokyo" },
        { id: "p-d9-t3", src: "./photos/d1-4.jpg", title: "東京站丸之內與東京一番街", caption: "一次買齊紐約起司奶油脆餅 (NY Perfect Cheese) 等東京限定手信", mapUrl: "https://www.google.com/maps/search/?api=1&query=Tokyo+Station+Ichibangai" },
        { id: "p-d9-t4", src: "./photos/skyliner.jpg", title: "傍晚搭京成線往成田里士滿酒店", caption: "由京成上野搭特急／Eveningliner 直達京成成田站（Skyliner 唔停！）", mapUrl: "https://www.google.com/maps/search/?api=1&query=Richmond+Hotel+Narita" }
      ],
      items: [
        {
          id: "d9-1",
          time: "09:30",
          category: "景點",
          status: "recommended",
          title: "寄存行李於京成上野站 ➔ 淺草寺雷門 ＆ 仲見世通商店街",
          desc: "朝早由 MYSTAYS 羽田行 4 分鐘去穴守稻荷站搭京急線出市區，將大喼鎖喺「京成上野站」Coin Locker（傍晚直接攞喼上京成線去京成成田超順路！）。搭東京 Metro 銀座線 5 分鐘即達淺草影雷門大燈籠、求籤祈福、食即炸炸肉餅同抹茶雪糕。",
          photoSpot: {
            spot: "雷門正前方低角度仰拍 ＋ 淺草文化觀光中心 8F 免費展望台俯瞰仲見世通與晴空塔",
            filmSim: "Classic Neg.",
            tip: "淺草文化觀光中心 8 樓（雷門斜對面）免費入場，可以一次過影晒整條仲見世通、五重塔同晴空塔同框！轉 Classic Neg. 紅金對比超有味道。"
          },
          officialUrl: "https://www.senso-ji.jp/english/",
          officialLabel: "淺草寺官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Senso-ji+Temple+Asakusa"
        },
        {
          id: "d9-2",
          time: "13:00",
          category: "購物",
          status: "recommended",
          title: "銀座 ／ 東京站一番街 ／ 上野阿美橫丁 最後 Shopping ＋ 東京晚餐（玩到 20:30）",
          desc: "買齊東京限定手信（NY Perfect Cheese、Press Butter Sand）、藥妝同心水服飾；合單免稅記得開【夾錢記帳】用「自訂各自金額」分清楚！",
          officialUrl: "",
          officialLabel: "",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Ginza+Six+Tokyo"
        },
        {
          id: "d9-2b",
          time: "20:30",
          category: "交通",
          status: "recommended",
          title: "京成上野站攞返行李 ➔ 21:00 Evening Liner 去京成成田",
          desc: "玩足全日東京，20:30 返京成上野站 Coin Locker 攞喼，搭 21:00 Evening Liner（全指定席，約 68 分鐘，基本車費＋Liner 券）直達京成成田站，約 22:08 到。⚠️ Skyliner 同 Access Express 唔停京成成田，唔好搭錯！再夜一班 22:00 Evening Liner 就 23:20 先到酒店，第二朝 06:10 巴士瞓得嗰 5 個鐘，唔建議。",
          officialUrl: "https://www.keisei.co.jp/keisei/tetudo/skyliner/",
          officialLabel: "京成電鐵官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Keisei+Ueno+Station"
        },
        {
          id: "d9-3",
          time: "22:20",
          category: "住宿",
          status: "confirmed",
          title: "✓ 已預訂 Check-in：成田里士滿酒店 (Richmond Hotel Narita)",
          desc: "Agoda Ref：1815707215｜細雙床禁煙 · ¥12,673 ≈ HK$613（1月16號扣款）｜21:00 京成上野搭 Evening Liner 約 22:08 到京成成田站，東口行 5 分鐘，約 22:20 check-in（前台 24 小時）。⚠️ Check-in 時立即預約聽朝 06:10 免費機場接駁巴！",
          officialUrl: "https://richmondhotel.jp/narita/",
          officialLabel: "成田里士滿酒店官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Richmond+Hotel+Narita"
        }
      ]
    },
    {
      dayNum: 10,
      date: "2027-01-20",
      weekday: "星期三",
      region: "京成成田 🚌/🚆 成田 T2 ✈️ 香港",
      headline: "免費接駁巴／京成線直達成田 T2・輕鬆搭早機 CX509 返港・一鍵夾錢清數",
      tip: "✅ 住成田里士滿酒店輕鬆好多！首選搭已於 Check-in 預約嘅 **06:10 免費接駁巴**（約 15–20 分鐘直達 T2；06:40 後備）；萬一滿座仲有最強後備：行 5 分鐘去「京成成田站」搭 **京成線 7–10 分鐘**直達成田 T2！",
      photos: [
        { id: "p-d10-1", src: "./photos/skyliner.jpg", title: "由京成成田站／酒店輕鬆出發", caption: "免費接駁巴或京成線 7–10 分鐘直達成田 T2", mapUrl: "https://www.google.com/maps/search/?api=1&query=Richmond+Hotel+Narita" },
        { id: "p-d10-2", src: "./photos/d10-1.jpg", title: "東京成田國際機場早機啟程", caption: "國泰 App 預辦登機，輕鬆於 T2 Bag Drop 寄艙出境", mapUrl: "https://www.google.com/maps/search/?api=1&query=Narita+Airport+Terminal+2" },
        { id: "p-d10-3", src: "./photos/d10-2.jpg", title: "萬呎高空飛越雲海歸途", caption: "CX509 直航約 5.5 小時，喺機上回味 X-M5 滿滿靚相", mapUrl: "https://www.google.com/maps/search/?api=1&query=Narita+Airport+Terminal+2" },
        { id: "p-d10-4", src: "./photos/d10-4.jpg", title: "熟悉嘅香港維多利亞港・完美收官", caption: "返屋企打開【夾錢記帳】一鍵複製對帳單，十日旅程圓滿完成！", mapUrl: "https://www.google.com/maps/search/?api=1&query=Victoria+Harbour+Hong+Kong" }
      ],
      items: [
        {
          id: "d10-1",
          time: "06:10",
          category: "交通",
          status: "recommended",
          title: "成田里士滿酒店免費接駁巴士（或京成成田站電車）直達成田 T2",
          desc: "首選 06:10 酒店免費接駁巴（約 15–20 分鐘直達 T2，⚠️ 19/1 Check-in 時必須先於前台預約座位，06:40 後備）。後備方案：行 5 分鐘至京成成田站搭京成線，僅 7–10 分鐘直達 T2 國泰 CX509 寄艙櫃位！",
          officialUrl: "https://richmondhotel.jp/narita/",
          officialLabel: "成田里士滿酒店官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Narita+Airport+Terminal+2"
        },
        {
          id: "d10-2",
          time: "08:50",
          category: "航班",
          status: "confirmed",
          title: "國泰 CX509 東京成田直航返香港（預計 13:25 抵港）",
          desc: "Ref：5P3TZ4（座位未揀 · 2人共 52,000 Asia Miles + HK$3,022）。十天日本圓滿結束！返到香港開返【夾錢記帳】一鍵複製對帳明細，PayMe / FPS 輕鬆清數！",
          photoSpot: {
            spot: "CX509 右側靠窗 K 位（起飛後約 20–35 分鐘天晴可高空俯瞰冠雪富士山！）",
            filmSim: "REALA ACE",
            tip: "由成田飛香港航線坐機艙右邊窗口位（K 位），鏡頭貼近機窗玻璃避開反光，有機會拍到高空富士山雪頂收官之作！"
          },
          officialUrl: "https://www.cathaypacific.com/cx/zh_HK.html",
          officialLabel: "國泰航空官網",
          mapUrl: "https://www.google.com/maps/search/?api=1&query=Hong+Kong+International+Airport"
        }
      ]
    }
  ],

  expenses: [
    {
      id: "exp-pre-cx",
      title: "✈️ 國泰機票 CX450 / CX509 稅項（2人）",
      amount: 3022,
      currency: "HKD",
      date: "出發前預訂",
      category: "交通",
      payer: "Oldfield",
      splitMode: "equal",
      shareOldfield: 1511,
      shareLexie: 1511,
      note: "Ref: 5P3TZ4｜2人合共 52,000 Asia Miles + HK$3,022 稅項（座位未揀）",
      createdAt: 1798545608000,
      updatedAt: "2026-12-29T12:00:00.000Z"
    },
    {
      id: "exp-pre-airdo",
      title: "🛫 AIR DO 內陸機來回 HD11 & HD44（2人）",
      amount: 37440,
      currency: "JPY",
      date: "出發前預訂",
      category: "交通",
      payer: "Oldfield",
      splitMode: "equal",
      shareOldfield: 18720,
      shareLexie: 18720,
      note: "Ref: 59SIHQ｜13/1 HD11 (28F/28G) + 18/1 HD44 (11E/11F)，各包2件寄艙",
      createdAt: 1798545607000,
      updatedAt: "2026-12-29T12:00:00.000Z"
    },
    {
      id: "exp-pre-jrpass",
      title: "🚄 JR 北海道 5 日 Pass × 2（14–18/1）",
      amount: 44000,
      currency: "JPY",
      date: "出發前預訂",
      category: "交通",
      payer: "Oldfield",
      splitMode: "equal",
      shareOldfield: 22000,
      shareLexie: 22000,
      note: "JR 官網「Your Reservations」查閱｜含北斗6號(16/1)、9號(17/1)、1號(18/1)指定席 ¥0",
      createdAt: 1798545606000,
      updatedAt: "2026-12-29T12:00:00.000Z"
    },
    {
      id: "exp-pre-ht-tokyo",
      title: "🏨 KOKO HOTEL Asakusa Komagata（11–13/1，2晚）",
      amount: 1043,
      currency: "HKD",
      date: "2027-01-11",
      category: "住宿",
      payer: "Oldfield",
      splitMode: "equal",
      shareOldfield: 521.5,
      shareLexie: 521.5,
      note: "Agoda Ref: 1815659646（酒店Ref: RYa0nwmzmu）｜原價 US$133.07（1月8號扣款，按約數 US$1≈HK$7.84，實扣以銀行為準）",
      createdAt: 1798545605000,
      updatedAt: "2026-12-29T12:00:00.000Z"
    },
    {
      id: "exp-pre-ht-sapporo",
      title: "🏨 KOKO HOTEL Sapporo Odori（13–16/1，3晚）",
      amount: 56273,
      currency: "JPY",
      date: "2027-01-13",
      category: "住宿",
      payer: "Oldfield",
      splitMode: "equal",
      shareOldfield: 28136.5,
      shareLexie: 28136.5,
      note: "Agoda Ref: 1815693845｜高級雙床禁煙（1月10號扣款；另住宿稅 ¥1,800 到店付）",
      createdAt: 1798545604000,
      updatedAt: "2026-12-29T12:00:00.000Z"
    },
    {
      id: "exp-pre-ht-noboribetsu",
      title: "🏨 登別第一滝本館（17–18/1，1晚包早晚自助餐）",
      amount: 3223,
      currency: "HKD",
      date: "2027-01-17",
      category: "住宿",
      payer: "Oldfield",
      splitMode: "equal",
      shareOldfield: 1611.5,
      shareLexie: 1611.5,
      note: "Agoda Ref: 1815680912｜高級日式房南館包早晚自助餐｜原價 US$411.29（1月10號扣款，按約數 US$1≈HK$7.84；另到店稅 ¥800）",
      createdAt: 1798545603000,
      updatedAt: "2026-12-29T12:00:00.000Z"
    },
    {
      id: "exp-pre-ht-hnd",
      title: "🏨 HOTEL MYSTAYS Haneda（18–19/1，1晚）",
      amount: 10852,
      currency: "JPY",
      date: "2027-01-18",
      category: "住宿",
      payer: "Oldfield",
      splitMode: "equal",
      shareOldfield: 5426,
      shareLexie: 5426,
      note: "Agoda Ref: 1815705362｜標準雙床禁煙（1月15號扣款；✅ 已確認）",
      createdAt: 1798545602000,
      updatedAt: "2026-12-29T15:45:00.000Z"
    },
    {
      id: "exp-pre-ht-nrt",
      title: "🏨 Richmond Hotel Narita（19–20/1，1晚）",
      amount: 12673,
      currency: "JPY",
      date: "2027-01-19",
      category: "住宿",
      payer: "Oldfield",
      splitMode: "equal",
      shareOldfield: 6336.5,
      shareLexie: 6336.5,
      note: "Agoda Ref: 1815707215｜細雙床禁煙（1月16號扣款；入住時預約 06:10 免費機場巴）",
      createdAt: 1798545601000,
      updatedAt: "2026-12-29T12:00:00.000Z"
    },
    {
      id: "exp-pre-chinya",
      title: "🍣 淺草ちんや壽喜燒（11/1 20:00，2人）",
      amount: 19360,
      currency: "JPY",
      date: "2027-01-11",
      category: "餐飲",
      payer: "Oldfield",
      splitMode: "equal",
      shareOldfield: 9680,
      shareLexie: 9680,
      note: "TableCheck Ref: ZEXQGC｜楓コース ¥8,800/人＋10%服務費＝¥19,360（到店付）",
      createdAt: 1798545609000,
      updatedAt: "2026-12-30T00:00:00.000Z"
    },
    {
      id: "exp-pre-sushi-ten",
      title: "🍣 SUSHI TOKYO TEN 澀谷 Omakase（12/1 19:30，2人）",
      amount: 19800,
      currency: "JPY",
      date: "2027-01-12",
      category: "餐飲",
      payer: "Oldfield",
      splitMode: "equal",
      shareOldfield: 9900,
      shareLexie: 9900,
      note: "TableCheck Ref: LQLCL9｜吧檯席 Evening Omakase ¥9,900/人＝¥19,800（到店付，全無現金）",
      createdAt: 1798545610000,
      updatedAt: "2026-12-30T00:00:00.000Z"
    }
  ],
  deletedExpenseIds: [],

  checklist: [
    { id: "ck-1", group: "證件與出發前必辦", text: "特區護照／BNO（確認有效期超過 6 個月）", done: false },
    { id: "ck-2", group: "證件與出發前必辦", text: "填妥 Visit Japan Web 入境及海關申報（截圖儲存 QR Code）", done: false },
    { id: "ck-3", group: "證件與出發前必辦", text: "旅遊保險：Oldfield 藍十字「智在遊」全年保障已填妥（TAN-26-NT020185(00)，2027/1/1 生效）— 記得確認 Lexie 保單及涵蓋滑雪條款", done: false },
    { id: "ck-4", group: "證件與出發前必辦", text: "✓ 9/9 晚酒店全部確認妥當（含 MYSTAYS 羽田 1815705362）！待跟進：國泰 CX450/CX509 (5P3TZ4) 揀位", done: false },
    { id: "ck-4b", group: "證件與出發前必辦", text: "💳 Agoda 自動扣款日程：8/1 淺草 US$133.07｜10/1 札幌 ¥56,273＋登別 US$411.29｜15/1 羽田 ¥10,852｜16/1 成田 ¥12,673（到店付：函館 ¥16,000＋各地住宿／入湯稅）", done: false },
    { id: "ck-5", group: "證件與出發前必辦", text: "✓ JR 北海道 5 日 Pass（14–18/1，¥44,000）及 3 程北斗指定席已劃妥（6/9/1 號）— 抵埗後憑 JR 官網「Your Reservations」領取實體車票", done: false },
    { id: "ck-oyster", group: "證件與出發前必辦", text: "未 book：14/1 狸小路蠔小屋（入住札幌後請酒店前台幫忙打電話預約）", done: false },
    { id: "ck-6", group: "證件與出發前必辦", text: "日圓現金（手稻巴士／朝市小店備用）＋ 海外簽賬信用卡（12/1 澀谷 Omakase 全無現金！）＋ iPhone Apple Pay Suica", done: false },

    { id: "ck-xm5-1", group: "Fujifilm X-M5 攝影裝備 📷", text: "Fujifilm X-M5 機身＋鏡頭＋頸帶／手腕帶（東京 City Walk 街拍及雪地防滑手必備！）", done: false },
    { id: "ck-xm5-2", group: "Fujifilm X-M5 攝影裝備 📷", text: "NP-W126S 電池最少 2–3 粒＋USB-C 線（北海道 -10°C 低溫耗電快，後備電貼身放羽絨內袋保暖）", done: false },
    { id: "ck-xm5-3", group: "Fujifilm X-M5 攝影裝備 📷", text: "大號厚身密實袋 Ziploc 2 個＋防潮包（⚠️ X-M5 無防滴 WR，雪地入暖氣室內前封好機身回溫 15 分鐘防鏡頭起霧！）", done: false },
    { id: "ck-xm5-4", group: "Fujifilm X-M5 攝影裝備 📷", text: "高速 SD 記憶卡 128GB+（拍 6.2K Open Gate / 4K Vlog 必備 V30+）＋氣吹＋拭鏡布（吹走雪花水珠）", done: false },

    { id: "ck-7", group: "1日 Snowboarding 滑雪裝備 🏂", text: "防水滑雪手套（必備！多數雪場基於衛生唔出租貼身配件）", done: false },
    { id: "ck-8", group: "1日 Snowboarding 滑雪裝備 🏂", text: "過小腿長滑雪襪 1–2 對 ＋ 快乾排汗發熱底衫褲（切忌著純棉出汗會凍親）", done: false },
    { id: "ck-9", group: "1日 Snowboarding 滑雪裝備 🏂", text: "保暖護頸套 Neck Warmer / 面罩 ＋ 冷帽（防風雪刮面）", done: false },
    { id: "ck-10", group: "1日 Snowboarding 滑雪裝備 🏂", text: "防摔護臀墊（小烏龜／內穿防摔褲）＋ 護膝（新手單板護尾龍骨救星！）", done: false },
    { id: "ck-11", group: "1日 Snowboarding 滑雪裝備 🏂", text: "雪鏡 Goggles（自備或確認雪場租借）＋ 高倍數防曬及防曬潤唇膏（雪地紫外線反射極強）", done: false },
    { id: "ck-12", group: "1日 Snowboarding 滑雪裝備 🏂", text: "手稻滑雪票／裝備（未 book · 計畫 walk-up 現場購買及租借，記得提早出門口）", done: false },

    { id: "ck-13", group: "1月北海道嚴冬穿搭 (-5°C 至 -12°C)", text: "防風防水羽絨／Gore-Tex 外套 ＋ 中層抓毛絨／羊毛衫（洋蔥式穿法應付室內強暖氣）", done: false },
    { id: "ck-14", group: "1月北海道嚴冬穿搭 (-5°C 至 -12°C)", text: "防水防滑深坑紋雪靴 ＋ 簡易套鞋冰爪（函館八幡坂／小樽結冰斜路防滑必備！）", done: false },
    { id: "ck-15", group: "1月北海道嚴冬穿搭 (-5°C 至 -12°C)", text: "貼身暖包 ＋ 鞋墊暖包（上函館山夜景及行熱帶植物園好有用）", done: false },
    { id: "ck-16", group: "1月北海道嚴冬穿搭 (-5°C 至 -12°C)", text: "高滋潤補濕面霜、Body Lotion、護手霜（日本冬天加暖氣極乾燥）", done: false },

    { id: "ck-17", group: "電子產品與隨身藥品", text: "日本上網 eSIM（未買！）＋ 雙腳扁插叉電器", done: false },
    { id: "ck-18", group: "電子產品與隨身藥品", text: "外置充電器尿袋（⚠️ 必須手提上機；雪地低溫手機掉電快記得貼身放內袋保暖）", done: false },
    { id: "ck-19", group: "電子產品與隨身藥品", text: "個人平安藥（止痛退燒、傷風感冒、腸胃藥、鎮痛貼／肌肉舒緩膏滑雪後用）", done: false }
  ]
};
